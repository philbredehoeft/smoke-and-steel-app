/* ================= UNIFIED GEMINI & OPENROUTER CLIENT ================= */
function parseGeminiError(status, errText, modelName) {
  try { return `${modelName} (${status}): ${JSON.parse(errText)?.error?.message || errText}`; }
  catch (_) { return `${modelName} (${status}): ${String(errText || '').slice(0, 260)}`; }
}

async function callOpenRouterFallback(cfg, systemPrompt, messages = [], jsonMode = true, temp = 0.7, timeoutMs = 45000) {
  if (!cfg.openrouterKey) throw new Error('No OpenRouter backup key configured.');
  const startM = cfg.openrouterModel || 'google/gemma-4-31b-it:free';
  const models = [startM, ...OPENROUTER_PRESETS.filter((m) => m !== startM)], errs = [];
  for (const model of models) {
    const body = { model, messages: [{ role: 'system', content: systemPrompt }, ...messages], temperature: temp };
    if (jsonMode) body.response_format = { type: 'json_object' };
    try {
      const res = await fetchWithTimeout('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${cfg.openrouterKey}`, 'Content-Type': 'application/json', 'HTTP-Referer': location.href || 'https://localhost', 'X-Title': 'Solo Campaign Engine' },
        body: JSON.stringify(body)
      }, timeoutMs);
      if (!res.ok) { const errTxt = await res.text(); errs.push(`${model} (${res.status}): ${errTxt.slice(0, 160)}`); if (res.status === 401) throw new Error('OpenRouter key invalid (401).'); continue; }
      const data = await res.json();
      let text = String(data.choices?.[0]?.message?.content || '').trim();
      if (jsonMode) text = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
      if (!text) { errs.push(`${model}: empty response`); continue; }
      return { text, modelUsed: `OR:${model}` };
    } catch (err) {
      if (/invalid \(401\)/i.test(err.message)) throw err;
      errs.push(`${model}: ${err.message}`);
    }
  }
  throw new Error(`OpenRouter backup failed (${errs.join(' | ')})`);
}

async function callLLMWithFallback(cfg, {
  systemPrompt,
  contents,
  orMessages = null,
  schema = null,
  jsonMode = false,
  jsonHint = '',
  temperature = 0.65,
  timeoutMs = 45000,
  modelOrder = null,
  maxOutputTokens = null,
  retryTransient = false,
  forceLowThinking = false
}) {
  const startModel = cfg.geminiModel || 'gemini-2.5-flash';
  const ordered = modelOrder ? modelOrder : [startModel, ...MODEL_PRESETS.filter((m) => m !== startModel)];
  const candidateModels = cfg.geminiKey ? [...new Set(ordered.filter(Boolean))] : [];
  const failures = [];

  for (const activeModel of candidateModels) {
    const isGemma = /^gemma-/i.test(activeModel);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(activeModel)}:generateContent?key=${encodeURIComponent(cfg.geminiKey)}`;
    const genConfig = { temperature };
    if (jsonMode) genConfig.responseMimeType = 'application/json';
    if (jsonMode && schema && !isGemma) genConfig.responseSchema = schema;
    if (maxOutputTokens) genConfig.maxOutputTokens = maxOutputTokens;
    if (/^gemini-[34]/i.test(activeModel)) {
      if (forceLowThinking) genConfig.thinkingConfig = { thinkingLevel: 'LOW' };
      else if (cfg.thinkingLevel && cfg.thinkingLevel !== 'auto') genConfig.thinkingConfig = { thinkingLevel: cfg.thinkingLevel };
    }
    const sysTxt = (isGemma && jsonHint) ? `${systemPrompt}${jsonHint}` : systemPrompt;
    const payload = JSON.stringify({ systemInstruction: { parts: [{ text: sysTxt }] }, contents, generationConfig: genConfig });
    const attempts = retryTransient ? 2 : 1;

    for (let attempt = 0; attempt < attempts; attempt++) {
      try {
        const res = await fetchWithTimeout(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload }, timeoutMs);
        if (res.status === 503 || res.status === 429) {
          failures.push(parseGeminiError(res.status, await res.text(), activeModel));
          if (attempt + 1 < attempts) { await sleep(900); continue; }
          break;
        }
        if (res.status === 404 || res.status === 403) { failures.push(parseGeminiError(res.status, await res.text(), activeModel)); break; }
        if (!res.ok) throw new Error(parseGeminiError(res.status, await res.text(), activeModel));
        const data = await res.json();
        let text = String(data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
        if (!text) { failures.push(`${activeModel}: empty response`); break; }
        if (jsonMode && isGemma) text = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
        return { text, modelUsed: activeModel };
      } catch (err) {
        const isNetErr = err.name === 'TypeError' || /failed\s+to\s+fetch|load\s+failed|network/i.test(err.message || '');
        if (err.name === 'AbortError') { failures.push(`${activeModel}: timed out`); break; }
        if (isNetErr || /503|429|UNAVAILABLE|overloaded|high demand/i.test(err.message)) {
          failures.push(`${activeModel}: ${err.message}`);
          if (attempt + 1 < attempts) { await sleep(isNetErr ? 1400 : 900); continue; }
          break;
        }
        throw err;
      }
    }
  }

  if (cfg.openrouterKey) {
    const msgs = orMessages || contents.map((c) => ({ role: c.role === 'model' ? 'assistant' : 'user', content: (c.parts || []).map((p) => p.text || '').join('\n') }));
    try { return await callOpenRouterFallback(cfg, `${systemPrompt}${jsonHint || ''}`, msgs, jsonMode, temperature, timeoutMs); }
    catch (orErr) { failures.push(orErr.message); }
  }
  throw new Error(`All AI models unavailable (${failures.join(' | ')})`);
}

async function callFastTextHelper(cfg, sysTxt, userTxt, maxTokens = 3200) {
  const res = await callLLMWithFallback(cfg, {
    systemPrompt: sysTxt,
    contents: [{ role: 'user', parts: [{ text: userTxt }] }],
    jsonMode: false,
    temperature: 0.7,
    timeoutMs: 60000,
    modelOrder: ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', cfg.geminiModel || 'gemini-2.5-flash', ...MODEL_PRESETS],
    maxOutputTokens: maxTokens,
    forceLowThinking: true
  });
  return res.text;
}

async function evaluateOptionWithGemini(cfg, actionText) {
  const combinedChar = getCombinedCharacterMarkdown(), activeChar = state.characterName || 'the player character';
  const charLevel = getCharacterLevel(), initMod = getPlayerInitMod(), spellDc = getSpellSaveDC(combinedChar), spellAtk = getSpellAttackMod(combinedChar), cantripDice = getCantripDiceCount(charLevel);
  const invSummary = (Array.isArray(state.parsedChar?.inventory) && state.parsedChar.inventory.length > 0) ? state.parsedChar.inventory.map((i) => `${i.name}${i.count > 1 ? ` x${i.count}` : ''}`).join(', ') : 'None';
  const resSummary = (Array.isArray(state.parsedChar?.resources) && state.parsedChar.resources.length > 0) ? state.parsedChar.resources.map((r) => `${r.name}: ${r.cur}/${r.max}`).join(', ') : 'None';
  const skillsSummary = (Array.isArray(state.parsedChar?.skills) && state.parsedChar.skills.length > 0) ? state.parsedChar.skills.map((s) => `${s.name} ${s.mod >= 0 ? `+${s.mod}` : s.mod}`).join(', ') : 'None';
  const weap = getActiveWeaponProfile(), econ = ensureCombatEconomy();
  const recentDm = state.storyEntries.filter((e) => e.type === 'dm').slice(-2).map((e) => `${e.playerBeat || ''} ${e.narrative || ''}`.trim().slice(0, 750)).join('\n---\n');
  const compSummary = (state.companions || []).map((c) => `${c.name} (HP ${c.hp}/${c.maxHp}, AC ${c.ac}, Status: ${c.status || 'Active'}, Items: ${(c.items || []).join(', ') || 'None'})`).join('; ') || 'None';

  const authStateSnapshot = {
    character: activeChar, level: charLevel, classAndLevel: state.parsedChar?.subtitle || '', hp: state.parsedChar?.hp, maxHp: state.parsedChar?.maxHp,
    baseAc: state.parsedChar?.ac, shieldEquipped: Boolean(state.shieldEquipped), effectiveAc: getEffectiveAc(), tempAcBonus: econ.tempAcBonus || 0,
    initiativeMod: initMod, spellSaveDc: spellDc, spellAttackMod: spellAtk, cantripScalingDice: `${cantripDice}dX (Level ${charLevel})`,
    concentrationSpell: state.concentrationSpell || 'None', twoWeaponFighting: hasTwoWeaponFighting(combinedChar), sneakAttackDice: parseSneakAttackDice(combinedChar),
    gold: state.parsedChar?.gold, conditions: state.activeConditions || [], isHidden: hasHiddenCondition(),
    primaryWeapon: `${weap.name} (${weap.atkMod >= 0 ? `+${weap.atkMod}` : weap.atkMod} to hit, ${weap.count}d${weap.sides}${weap.dmgMod >= 0 ? `+${weap.dmgMod}` : weap.dmgMod})`,
    skills: skillsSummary, resources: resSummary, inventory: invSummary, companions: compSummary,
    location: document.getElementById('scene-location')?.textContent || 'Unknown',
    combat: state.combatState?.active ? { active: true, round: state.combatState.round, awaitingInitiative: Boolean(state.combatState.awaitingInitiative), currentTurn: state.combatState.current_turn, enemies: state.combatState.enemies || [], economy: econ } : { active: false }
  };

  const step2SystemPrompt = `You are the Rules & Math Evaluator for a solo D&D 5e game (Hard Mode).
Translate the player's action into exact 5e dice/rolls using ONLY the provided authoritative state.
RULES:
- Initiative First: If \`combat.active && combat.awaitingInitiative\` is true, include an \`initiative\` roll (\`1d20${initMod >= 0 ? `+${initMod}` : initMod}\`, \`dcOrAc: 0\`) first.
- Match the EXACT skill for non-combat checks! (Investigation for clues, Perception for spotting, Persuasion for diplomacy, Deception for bluff/disguise, Stealth for hiding).
- Always write standard modifier dice formulas like \`1d20+${weap.atkMod}\` (put Advantage/Disadvantage in \`label\`, NOT inside formula). If \`isHidden\` is true and player attacks, include \`Advantage\` in \`label\`.
- Single attack: request ONLY 1 roll with \`purpose: "attack"\`, \`formula: "1d20+${weap.atkMod}"\` (or \`1d20+${spellAtk}\`), \`dcOrAc: <target AC>\`. NEVER add a separate \`damage\` roll—the engine chains damage automatically on hit!
- Two-Weapon / Nick combo: request 2 \`attack\` rolls (no damage rolls).
- Save-Based Spells (Toll the Dead, Burning Hands, Thunderwave): Targets save in the engine against DC ${spellDc}. Request ONLY \`purpose: "damage"\` with \`dcOrAc: 0\`.
- Non-Roll Actions (Shield, equip/stow shield, Hex, Hexblade's Curse, Faerie Fire, Darkness, Dodge, Disengage, Dash, Mage Armor, resting, drinking potion out of peril): \`requiresRolls: false, rolls: []\`.
=== AUTHORITATIVE GAME STATE ===\n${JSON.stringify(authStateSnapshot, null, 2)}
=== RECENT SCENE CONTEXT ===\n${recentDm || state.campaignMeta?.openingIntro || 'Opening scene.'}
=== WEAPONS, FEATURES & SPELLS ===\n${trimMarkdownNotes(combinedChar, 4).slice(0, 1800)}`;

  const step2Schema = {
    type: 'OBJECT',
    properties: {
      requiresRolls: { type: 'BOOLEAN' }, setupNarration: { type: 'STRING' },
      rolls: { type: 'ARRAY', items: { type: 'OBJECT', properties: { id: { type: 'STRING' }, label: { type: 'STRING' }, skillOrStat: { type: 'STRING' }, formula: { type: 'STRING' }, dcOrAc: { type: 'INTEGER' }, purpose: { type: 'STRING', enum: ['initiative', 'attack', 'damage', 'save', 'skill', 'contested'] }, stakesIfFail: { type: 'STRING' } }, required: ['id', 'label', 'skillOrStat', 'formula', 'dcOrAc', 'purpose', 'stakesIfFail'] } },
      immediateStateDelta: { type: 'OBJECT', properties: { hpChange: { type: 'INTEGER' }, tempHp: { type: 'INTEGER' }, addCondition: { type: 'STRING' }, removeCondition: { type: 'STRING' }, notes: { type: 'STRING' } }, required: ['hpChange', 'tempHp', 'addCondition', 'removeCondition', 'notes'] }
    },
    required: ['requiresRolls', 'setupNarration', 'rolls', 'immediateStateDelta']
  };

  const res = await callLLMWithFallback(cfg, {
    systemPrompt: step2SystemPrompt,
    contents: [{ role: 'user', parts: [{ text: `Chosen Player Action: ${actionText}` }] }],
    schema: step2Schema,
    jsonMode: true,
    jsonHint: '\nReturn ONLY valid JSON with keys: requiresRolls, setupNarration, rolls, immediateStateDelta.',
    temperature: 0.35,
    timeoutMs: 35000,
    modelOrder: [cfg.geminiModel || 'gemini-2.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', ...MODEL_PRESETS]
  });

  const evalRes = JSON.parse(res.text || '{}');
  if (!Array.isArray(evalRes.rolls)) evalRes.rolls = [];
  const actLower = String(actionText || '').toLowerCase();
  if (/\bcast\s+shield\b|\bshield\s+reaction\b|\buse\s+shield\b/i.test(actLower)) { evalRes.requiresRolls = false; evalRes.rolls = []; return evalRes; }
  if (/\btoll\s*the\s*dead\b/i.test(actLower) && !/\b(?:shortsword|dagger|longsword|booming\s*blade)\b/i.test(actLower)) {
    const en = getPrimaryEnemyObj(), hurt = Boolean(en && Number(en.hp) < Number(en.max_hp)), dieS = hurt ? 12 : 8, cDice = getCantripDiceCount(getCharacterLevel());
    evalRes.requiresRolls = true; evalRes.rolls = [{ id: 'ttd_dmg', label: `Toll the Dead (${cDice}d${dieS} Necrotic)`, skillOrStat: 'Toll the Dead', formula: `${cDice}d${dieS}`, dcOrAc: 0, purpose: 'damage', stakesIfFail: '' }];
  } else if (/\bburning\s*hands\b/i.test(actLower)) {
    evalRes.requiresRolls = true; evalRes.rolls = [{ id: 'bh_dmg', label: 'Burning Hands (3d6 Fire)', skillOrStat: 'Burning Hands', formula: '3d6', dcOrAc: 0, purpose: 'damage', stakesIfFail: '' }];
  } else if (/\bscorching\s*ray\b/i.test(actLower)) {
    const targetAc = getPrimaryEnemyAC(), rayAtkMod = getSpellAttackMod(combinedChar), modStr = rayAtkMod >= 0 ? `+${rayAtkMod}` : `${rayAtkMod}`;
    evalRes.requiresRolls = true; evalRes.rolls = [1, 2, 3].map((n) => ({ id: `ray_${n}`, label: `Scorching Ray Attack (Ray ${n})`, skillOrStat: 'Scorching Ray', formula: `1d20${modStr}`, dcOrAc: targetAc, purpose: 'attack', stakesIfFail: `Ray ${n} misses.` }));
  } else {
    const hasAttackRoll = evalRes.rolls.some((r) => r && r.purpose === 'attack');
    evalRes.rolls = evalRes.rolls.filter((r) => r && (!hasAttackRoll || r.purpose !== 'damage')).map((r) => {
      const copy = { ...r };
      if (copy.purpose === 'damage' || copy.purpose === 'initiative') copy.dcOrAc = 0;
      if (copy.purpose === 'attack' && Number(copy.dcOrAc) <= 0) copy.dcOrAc = getPrimaryEnemyAC();
      return copy;
    });
  }
  if (state.combatState?.active && state.combatState?.awaitingInitiative && !evalRes.rolls.some((r) => r.purpose === 'initiative' || /\binitiative\b/i.test(r.label || ''))) {
    const modStr = initMod >= 0 ? `+${initMod}` : `${initMod}`;
    evalRes.requiresRolls = true;
    evalRes.rolls.unshift({ id: 'init_auto', label: 'Initiative', skillOrStat: 'Initiative', formula: `1d20${modStr}`, dcOrAc: 0, purpose: 'initiative', stakesIfFail: 'Enemies may act earlier.' });
  }
  return evalRes;
}

function buildTurnContextPacket(cfg, actionText, rollObj, allQueueResults = [], engineLogs = [], setupBeat = '', preDmRollLines = []) {
  const recentTurns = state.turnHistory.slice(-MAX_GEMINI_TURNS), maxNotes = recentTurns.length <= 2 ? 12 : 6;
  const combat = state.combatState, inCombat = Boolean(combat && combat.active), econ = ensureCombatEconomy();
  const enemySummary = inCombat ? (combat.enemies || []).map((e) => `${e.name} (Zone: ${e.zone || 'near'}, AC ${e.ac}, HP ${e.hp}/${e.max_hp}, InitMod ${e.init_mod >= 0 ? `+${e.init_mod}` : e.init_mod}, Atk ${e.atk_mod >= 0 ? `+${e.atk_mod}` : e.atk_mod}, Dmg ${e.dmg_dice}, Status: ${e.status || 'Active'}, Attitude: ${e.attitude || 'hostile'}${e.intent ? `, Intent: ${e.intent}` : ''})`).join(' | ') : 'None';
  const econSummary = inCombat ? `Round ${combat.round || 1}, Phase: ${econ.phase}, ActionsLeft: ${econ.actionsRemaining ?? 1}, BonusUsed: ${Boolean(econ.bonusActionUsed)}, ReactionUsed: ${Boolean(econ.reactionUsed)}, MoveUsed: ${Boolean(econ.movementUsed)}, EffectiveAC: ${getEffectiveAc()} (Base ${state.parsedChar?.ac ?? '?'}, ShieldEquipped: ${Boolean(state.shieldEquipped)}), LastRoll: ${econ.lastRollType || 'none'}` : 'Out of combat';
  const invSummary = (Array.isArray(state.parsedChar?.inventory) && state.parsedChar.inventory.length > 0)
    ? state.parsedChar.inventory.map((i) => `${i.name}${i.count > 1 ? ` x${i.count}` : ''}`).join(', ')
    : 'None';
  const compSummary = (state.companions || []).length > 0 ? state.companions.map((c) => `${c.name} (HP ${c.hp}/${c.maxHp}, AC ${c.ac}, Status: ${c.status || 'Active'}, Items: ${(c.items || []).join(', ') || 'None'})`).join(' | ') : 'None';
  const compAiProfiles = (Array.isArray(state.companionProfiles) ? state.companionProfiles : [])
    .map((cp) => `- ${cp.name} (${cp.subtitle}): ${[cp.weaponsStr ? `Weapons: ${cp.weaponsStr}` : '', cp.spellsStr ? `Spells: ${cp.spellsStr}` : '', cp.voiceBlock || ''].filter(Boolean).join(' · ')}`)
    .join('\n');

  const tierFn = typeof getSkillRollTier === 'function'
    ? getSkillRollTier
    : (t, dc, raw, sides) => (Number(sides) === 20 && Number(raw) === 20) || t >= dc + 5
      ? { aiTag: 'CRITICAL SUCCESS (+5 over DC)' }
      : t >= dc ? { aiTag: 'CLEAN SUCCESS' }
      : (!(Number(sides) === 20 && Number(raw) === 1) && t >= dc - 4) ? { aiTag: `COSTLY SUCCESS (missed DC ${dc} by ${dc - t}; partial progress + clock/complication)` }
      : { aiTag: 'HARD FAILURE' };

  const rollLines = [];
  if (Array.isArray(allQueueResults) && allQueueResults.length > 0) {
    allQueueResults.forEach((qr, idx) => {
      const r = qr.roll || {}, riderNote = Array.isArray(r.riders) && r.riders.length > 0 ? ` [includes ${r.riders.map((rd) => `${rd.name} +${rd.total}`).join(', ')}]` : '';
      if (r.chainedAttack) {
        const ca = r.chainedAttack, caAc = ca.targetAc || ca.dc || getPrimaryEnemyAC();
        rollLines.push(`Step ${idx + 1}: ${ca.label} = ${ca.total} vs AC ${caAc} [${ca.isCrit ? 'CRIT HIT' : 'HIT'}] -> Damage: ${r.total}${riderNote}`);
      } else {
        const isDmg = isDamageRollLabel(r.label, qr.purpose, r.isAttack);
        let outcomeTag = '';
        if (!isDmg && Number(qr.dcOrAc) > 0) {
          if (qr.purpose === 'attack' || r.isAttack) outcomeTag = qr.passed ? ' [HIT]' : ' [MISS]';
          else outcomeTag = ` [${tierFn(r.total, qr.dcOrAc, r.raw, r.sides).aiTag}]`;
        }
        rollLines.push(`Step ${idx + 1} (${qr.purpose || 'check'}): ${r.label || 'Roll'} = ${r.total}${riderNote}${outcomeTag} (raw: ${r.raw ?? r.total}, mod: ${r.mod >= 0 ? `+${r.mod}` : r.mod}${!isDmg && Number(qr.dcOrAc) > 0 ? `, target: ${qr.dcOrAc}` : ''})`);
      }
    });
  } else if (rollObj) {
    rollLines.push(`${rollObj.label} = ${rollObj.total} (raw: ${rollObj.raw}, mod: ${rollObj.mod >= 0 ? `+${rollObj.mod}` : rollObj.mod}, mode: ${rollObj.mode || 'normal'})`);
  }

  const rollBlock = rollLines.length > 0 ? rollLines.join('\n') : 'No dice rolled this turn.';
  const engineBlock = Array.isArray(engineLogs) && engineLogs.length > 0 ? `\n=== [ENGINE COMBAT & ROLL LOG — AUTHORITATIVE FACTS] ===\n${engineLogs.join('\n')}` : '';
  const assetArt = getSceneArtCandidates();
  const histExcerpt = (!inCombat && state.charFolderExtras?.historyContent) ? `\n=== CHARACTER HISTORY EXCERPT ===\n${state.charFolderExtras.historyContent.slice(0, 700)}` : '';
  const manifestTags = Array.isArray(state.files?.assetIndex?.data?.assets) ? state.files.assetIndex.data.assets.map((a) => `${a.id} (${a.kind}: ${(a.tags || []).join(', ')})`).join('; ') : '';
  const charMd = getCombinedCharacterMarkdown();
  const aiNotes = typeof getNotesForAI === 'function' ? getNotesForAI() : [];

  return {
    recentTurns,
    compactUserTurn: `Location: ${document.getElementById('scene-location').textContent.trim()}\nPlayer Action: ${actionText || 'Act on the roll.'}\nDice: ${rollBlock}`,
    prompt: [
      `Active Character: ${state.characterName || 'Player'} (Level ${getCharacterLevel()}) | Weapon: ${getActiveWeaponProfile().name}`,
      `Effective AC: ${getEffectiveAc()} (Base ${state.parsedChar?.ac ?? '?'}, Physical Shield: ${state.shieldEquipped ? 'Equipped' : 'Stowed'}) | Gold: ${state.parsedChar?.gold ?? 0} ${state.parsedChar?.currencyUnit || 'gp'} | Current Inventory: ${invSummary}`,
      `Companions / Allies: ${compSummary}`,
      compAiProfiles ? `\n=== AI COMPANION PROFILES (ROLEPLAY VOICE & TACTICS) ===\n${compAiProfiles}` : '',
      `Spell Save DC: ${getSpellSaveDC(charMd)} | Spell Attack: +${getSpellAttackMod(charMd)} | Concentration: ${state.concentrationSpell || 'None'} | Conditions: ${(state.activeConditions || []).join(', ') || 'None'}`,
      `Current Location: ${document.getElementById('scene-location').textContent.trim()} | Pacing Gear: ${state.pacingGear || 'NOVEL'}`,
      assetArt.length > 0 ? `Available Scene Art Files: ${assetArt.map((p) => p.split('/').pop()).join(', ')}` : '',
      manifestTags ? `Existing Asset Manifest (do not duplicate): ${manifestTags}` : '',
      `Combat State: ${inCombat ? `ACTIVE (Round ${combat.round || 1}, Turn: ${combat.current_turn || 'Player'})` : 'INACTIVE (Exploration/Social)'}`,
      `Turn Economy: ${econSummary}`,
      `Active Enemies: ${enemySummary}`,
      (inCombat && state.enemyCardsMarkdown) ? `\n=== ENEMY / MONSTER CARDS ===\n${state.enemyCardsMarkdown}` : '',
      aiNotes.length > 0 ? `\n=== PLAYER NOTES (OPT-IN CONTEXT) ===\n${aiNotes.map((n) => `- ${n}`).join('\n')}` : '',
      `\n=== PLAYER ACTION ===\n${actionText || 'Act on the roll.'}`,
      setupBeat ? `\n=== ACTION BUILDUP ===\n${setupBeat}` : '',
      `\n=== DICE ROLL RESULT ===\n${rollBlock}`,
      Array.isArray(preDmRollLines) && preDmRollLines.length > 0 ? `\n=== ROLL LINES TO PLACE INLINE (PLACE TOKEN ONLY) ===\n${preDmRollLines.map((l, i) => `[[ROLL_${i + 1}]] ${l}`).join('\n')}` : '',
      engineBlock,
      state.files.rules.content ? `\n=== RULES / DM INSTRUCTIONS (${state.files.rules.path}) ===\n${trimMarkdownNotes(state.files.rules.content, maxNotes)}` : '',
      state.files.campaign.content ? `\n=== CAMPAIGN STATE (${state.files.campaign.path}) ===\n${trimMarkdownNotes(state.files.campaign.content, maxNotes)}` : '',
      state.files.clocks.content ? `\n=== CLOCKS & DORMANT SEEDS (${state.files.clocks.path}) ===\n${state.files.clocks.content}` : '',
      (!inCombat && state.files.npcs.content) ? `\n=== NPC LEDGER (${state.files.npcs.path}) ===\n${state.files.npcs.content}` : '',
      (!inCombat && state.files.threads.content) ? `\n=== THREADS (${state.files.threads.path}) ===\n${state.files.threads.content}` : '',
      (!inCombat && state.files.trilogyBrief.content && recentTurns.length <= 1) ? `\n=== TRILOGY BRIEF ===\n${state.files.trilogyBrief.content.slice(0, 1200)}` : '',
      state.files.story.content ? `\n=== STORY ENGINE (${state.files.story.path}) ===\n${trimMarkdownNotes(state.files.story.content, maxNotes)}` : '',
      charMd ? `\n=== ACTIVE CHARACTER ===\n${trimMarkdownNotes(charMd, maxNotes)}` : '',
      histExcerpt
    ].filter(Boolean).join('\n')
  };
}

function buildCompactHistoryModel(dmParsed) {
  const raw = String(dmParsed.narrative || '').trim();
  const clipped = raw.length <= 1500 ? raw : `${raw.slice(0, 350)}\n...\n${raw.slice(-1150)}`;
  return JSON.stringify({ location: dmParsed.location || '', scene_summary: dmParsed.scene_summary || '', narrative: clipped, combat_active: Boolean(dmParsed.combat?.active) });
}

async function callGeminiDM(cfg, actionText, rollObj, allQueueResults = [], engineLogs = [], setupBeat = '', preDmRollLines = []) {
  const activeChar = state.characterName || 'the player character', activeFirst = activeChar.split(/\s+/)[0] || 'the adventurer';
  const inCombatNow = Boolean(state.combatState?.active), isMultiRollSequence = Array.isArray(allQueueResults) && allQueueResults.length > 1;

  const systemInstruction = `You are the Dungeon Master for a solo D&D 5e (2024 PHB Rules) campaign (Hard Mode). Keep ${activeChar} (${activeFirst}) as the active character.
CRITICAL RULES FOR NARRATIVE, DIALOGUE, & STATE:
1. MOVE FORWARD — ZERO RECAP: Everything in the prior conversation turns and \`Turn Update\` notes has ALREADY happened. NEVER re-describe the room entrance, re-introduce NPCs already speaking, or re-narrate discoveries from earlier turns (even if still written in \`CAMPAIGN_STATE.md\` Opening Scene). Pick up mid-beat immediately after the previous turn's final sentence as ONE chronological stream. Never write dice numbers/math yourself; whenever \`=== ROLL LINES TO PLACE INLINE ===\` gives tokens like \`[[ROLL_1]]\`, place each token on its own line right where that action occurs.
2. NOVEL-STYLE SPOKEN DIALOGUE: Whenever ${activeFirst} speaks with, questions, threatens, or interacts with NPCs/allies or enemies, write **live spoken dialogue in quotation marks** for BOTH ${activeFirst} and the NPCs! Match ${activeFirst}'s personality and speech style from the character sheet—never summarize conversations indirectly when actual back-and-forth dialogue fits.
3. ENGINE AUTHORITY: Never invent or alter dice numbers, HP math, or kills—treat [ENGINE COMBAT & ROLL LOG] as final fact! Outside combat, use \`state_delta\` for exact \`hp_delta\`, \`gold_delta\`, \`inventory_add\`/\`inventory_remove\`, \`shield_equipped\`, \`equipped_weapon\`, \`add_conditions\`/\`remove_conditions\` (including \`"Inspired"\` or \`"Hidden"\`), and \`companion_updates\`. NEVER re-award gold or items already listed in \`Current Inventory\` / previous turns!
4. COMBAT EVENTS & FACTIONS: If NPCs/traps damage an enemy in narration, record exact damage in \`combat_events.damage_enemies\`. If enemies are unaware of a Hidden player or fighting other creatures, set \`attitude\` to \`"unaware"\` or \`"fighting_enemies"\`. If enemies surrender, are bound unconscious, or are left behind, update \`combat_events.apply_statuses\` or \`remove_enemies\` and set \`combat.active: false\` when no hostile threats remain.
4b. 4-TIER SKILL OUTCOMES: On skill/save rolls tagged [CRITICAL SUCCESS], grant an extra edge (bonus clue, advantage, or clean reposition). On [COSTLY SUCCESS], allow partial progress or a hard bargain while advancing a threat clock (+1 in \`clock_updates\`) or adding a complication—never stonewall! On [HARD FAILURE], impose a real setback.
4c. ZONES (engaged / near / far): Track enemy distance using Zone tags ("engaged" = melee 5 ft, "near" = 30 ft, "far" = 60+ ft). Report enemy movement in \`combat_events.move_enemies\`.
5. STRICT CANON & ANTI-HALLUCINATION: Follow \`STORY_ENGINE.md\` and \`CAMPAIGN_STATE.md\` strictly. Never invent unscripted trapdoors, secret tunnels, or hidden rooms, and NEVER relocate canonical NPCs, bosses, or quest objectives to match where ${activeFirst} happens to look.
6. SCENE ART PROMPT: When entering a distinct new location or dramatic visual set-piece, provide a concise 20–30 word visual \`scene_art_prompt\` (framing, lighting, environment, characters—no UI text). Leave empty string \`""\` for minor routine turns in the same spot.
7. PACING BRAKE: ${inCombatNow ? 'COMBAT MODE: Keep prose kinetic (2-3 crisp paragraphs, or richer on Crits/Kills).' : `STORY MODE: Write like an immersive fantasy novel (3-4 rich paragraphs) weaving in ${activeFirst}'s dialogue, internal voice, and sensory detail.`} Resolve ONLY ${activeFirst}'s immediate action—never fast-forward travel or skip rooms. Do NOT include a "What does ... do next?" sign-off inside \`narrative\`.
8. Provide 3-4 diverse \`suggested_options\` in natural story language (never include dice formulas, DCs, or ACs).`;

  const responseSchema = {
    type: 'OBJECT',
    properties: {
      location: { type: 'STRING' }, scene_summary: { type: 'STRING' }, scene_image: { type: 'STRING' }, scene_art_prompt: { type: 'STRING' },
      pacing_gear: { type: 'STRING', enum: ['NOVEL', 'MID', 'TACTICAL'] }, time_weather: { type: 'STRING' },
      auto_rolls: { type: 'ARRAY', items: { type: 'STRING' } }, narrative: { type: 'STRING' },
      hp_delta: { type: 'INTEGER' }, gold_delta: { type: 'INTEGER' }, xp_delta: { type: 'INTEGER' },
      clock_updates: { type: 'ARRAY', items: { type: 'OBJECT', properties: { clock_match: { type: 'STRING' }, delta: { type: 'INTEGER' }, set_value: { type: 'INTEGER' }, reason: { type: 'STRING' } }, required: ['clock_match', 'delta'] } },
      milestone_updates: { type: 'ARRAY', items: { type: 'OBJECT', properties: { title_match: { type: 'STRING' }, status: { type: 'STRING', enum: ['ACTIVE', 'COMPLETED', 'UPCOMING', 'FAILED'] }, text: { type: 'STRING' } }, required: ['title_match', 'status'] } },
      state_delta: {
        type: 'OBJECT',
        properties: {
          hp_delta: { type: 'INTEGER' }, temp_hp: { type: 'INTEGER' }, shield_equipped: { type: 'BOOLEAN' },
          equipped_weapon: { type: 'OBJECT', properties: { name: { type: 'STRING' }, atkMod: { type: 'INTEGER' }, count: { type: 'INTEGER' }, sides: { type: 'INTEGER' }, dmgMod: { type: 'INTEGER' } } },
          add_conditions: { type: 'ARRAY', items: { type: 'STRING' } }, remove_conditions: { type: 'ARRAY', items: { type: 'STRING' } },
          inventory_add: { type: 'ARRAY', items: { type: 'STRING' } }, inventory_remove: { type: 'ARRAY', items: { type: 'STRING' } },
          companion_updates: { type: 'ARRAY', items: { type: 'OBJECT', properties: { name: { type: 'STRING' }, hp: { type: 'INTEGER' }, max_hp: { type: 'INTEGER' }, ac: { type: 'INTEGER' }, hp_delta: { type: 'INTEGER' }, status: { type: 'STRING' }, add_items: { type: 'ARRAY', items: { type: 'STRING' } }, remove_items: { type: 'ARRAY', items: { type: 'STRING' } }, remove: { type: 'BOOLEAN' } }, required: ['name'] } },
          notes: { type: 'STRING' }
        },
        required: ['hp_delta', 'temp_hp', 'add_conditions', 'remove_conditions', 'notes']
      },
      campaign_note: { type: 'STRING' }, story_note: { type: 'STRING' }, character_note: { type: 'STRING' }, recap_note: { type: 'STRING' },
      review_required: { type: 'OBJECT', properties: { subplots: { type: 'ARRAY', items: { type: 'STRING' } }, npc_axes: { type: 'ARRAY', items: { type: 'OBJECT', properties: { name: { type: 'STRING' }, role: { type: 'STRING' }, status: { type: 'STRING' }, trust: { type: 'STRING' }, familiarity: { type: 'STRING' }, leverage: { type: 'STRING' }, friction: { type: 'STRING' }, notes: { type: 'STRING' } }, required: ['name'] } }, retcons: { type: 'ARRAY', items: { type: 'STRING' } } } },
      asset_requests: { type: 'ARRAY', items: { type: 'OBJECT', properties: { kind: { type: 'STRING' }, id: { type: 'STRING' }, tags: { type: 'ARRAY', items: { type: 'STRING' } }, prompt: { type: 'STRING' } } } },
      combat: { type: 'OBJECT', properties: { active: { type: 'BOOLEAN' }, round: { type: 'INTEGER' }, current_turn: { type: 'STRING' }, turn_order: { type: 'ARRAY', items: { type: 'STRING' } }, enemies: { type: 'ARRAY', items: { type: 'OBJECT', properties: { name: { type: 'STRING' }, ac: { type: 'INTEGER' }, hp: { type: 'INTEGER' }, max_hp: { type: 'INTEGER' }, init_mod: { type: 'INTEGER' }, atk_mod: { type: 'INTEGER' }, dmg_dice: { type: 'STRING' }, xp: { type: 'INTEGER' }, status: { type: 'STRING' }, attitude: { type: 'STRING', enum: ['hostile', 'fighting_enemies', 'unaware', 'surrendered'] }, zone: { type: 'STRING', enum: ['engaged', 'near', 'far'] }, intent: { type: 'STRING' } }, required: ['name', 'ac', 'hp', 'max_hp', 'status'] } } }, required: ['active', 'round', 'current_turn', 'enemies'] },
      combat_events: { type: 'OBJECT', properties: { spawn_enemies: { type: 'ARRAY', items: { type: 'OBJECT', properties: { name: { type: 'STRING' }, ac: { type: 'INTEGER' }, hp: { type: 'INTEGER' }, max_hp: { type: 'INTEGER' }, init_mod: { type: 'INTEGER' }, atk_mod: { type: 'INTEGER' }, dmg_dice: { type: 'STRING' }, xp: { type: 'INTEGER' }, status: { type: 'STRING' }, attitude: { type: 'STRING' }, zone: { type: 'STRING', enum: ['engaged', 'near', 'far'] }, intent: { type: 'STRING' } }, required: ['name', 'ac', 'hp', 'max_hp', 'status'] } }, damage_enemies: { type: 'ARRAY', items: { type: 'OBJECT', properties: { target: { type: 'STRING' }, damage: { type: 'INTEGER' } }, required: ['target', 'damage'] } }, remove_enemies: { type: 'ARRAY', items: { type: 'STRING' } }, apply_statuses: { type: 'ARRAY', items: { type: 'OBJECT', properties: { target: { type: 'STRING' }, status: { type: 'STRING' } }, required: ['target', 'status'] } }, move_enemies: { type: 'ARRAY', items: { type: 'OBJECT', properties: { target: { type: 'STRING' }, zone: { type: 'STRING', enum: ['engaged', 'near', 'far'] } }, required: ['target', 'zone'] } } } },
      suggested_options: { type: 'ARRAY', items: { type: 'OBJECT', properties: { label: { type: 'STRING' }, action: { type: 'STRING' } }, required: ['label', 'action'] } }
    },
    required: ['location', 'scene_summary', 'narrative', 'hp_delta', 'gold_delta', 'xp_delta', 'state_delta', 'combat', 'suggested_options']
  };

  const { recentTurns, compactUserTurn, prompt } = buildTurnContextPacket(cfg, actionText, rollObj, allQueueResults, engineLogs, setupBeat, preDmRollLines);
  const contents = [], orMessages = [];
  recentTurns.forEach((t) => {
    if (t.user) { contents.push({ role: 'user', parts: [{ text: t.user }] }); orMessages.push({ role: 'user', content: t.user }); }
    if (t.model) { contents.push({ role: 'model', parts: [{ text: t.model }] }); orMessages.push({ role: 'assistant', content: t.model }); }
  });
  const finalUserPrompt = isMultiRollSequence ? `${prompt}\n\n[MULTI-ROLL SEQUENCE RESOLVED: ${allQueueResults.length} rolls completed.]` : prompt;
  contents.push({ role: 'user', parts: [{ text: finalUserPrompt }] });
  orMessages.push({ role: 'user', content: finalUserPrompt });

  const res = await callLLMWithFallback(cfg, {
    systemPrompt: systemInstruction,
    contents,
    orMessages,
    schema: responseSchema,
    jsonMode: true,
    jsonHint: '\nReturn ONLY valid JSON with keys: location, scene_summary, scene_image, scene_art_prompt, auto_rolls, narrative, hp_delta, gold_delta, xp_delta, clock_updates, milestone_updates, state_delta, campaign_note, story_note, character_note, combat, combat_events, suggested_options.',
    temperature: inCombatNow ? 0.72 : 0.64,
    timeoutMs: 45000,
    retryTransient: true
  });
  const parsed = JSON.parse(res.text);
  return { parsed, rawJsonText: res.text, modelUsed: res.modelUsed, compactUserTurn, compactModelTurn: buildCompactHistoryModel(parsed) };
}

async function callGeminiOOC(cfg, questionText) {
  const activeChar = state.characterName || 'the player character', inCombatNow = Boolean(state.combatState?.active);
  const recentTurns = state.storyEntries.slice(-3).map((e) => e.type === 'dm' ? `[DM] ${e.narrative || ''}`.slice(0, 600) : e.type === 'player' ? `[Player] ${e.text} (${e.rollBadge || ''})` : '').filter(Boolean).join('\n---\n') || 'None';
  const compProfilesText = (state.companionProfiles || []).map((cp) => `${cp.name}: ${cp.voiceBlock || cp.subtitle}`).join(' | ');
  const compSummary = (state.companions || []).map((c) => `${c.name} (${c.hp}/${c.maxHp} HP, ${c.status}, Items: ${(c.items || []).join(', ')})`).join('; ') || 'None';
  const aiNotes = typeof getNotesForAI === 'function' ? getNotesForAI() : [];
  const sysPrompt = `You are a rules-accurate D&D 5e DM answering an OOC question. Do NOT advance the story.
Character: ${activeChar} (${state.parsedChar?.subtitle || 'Unknown'}) | HP: ${state.parsedChar?.hp ?? '?'}/${state.parsedChar?.maxHp ?? '?'} · Effective AC: ${getEffectiveAc()} (Shield: ${state.shieldEquipped ? 'ON' : 'OFF'}) · Weapon: ${getActiveWeaponProfile().name} · Gold: ${state.parsedChar?.gold ?? 0} ${state.parsedChar?.currencyUnit || 'gp'}
Conditions: ${(state.activeConditions || []).join(', ') || 'None'} | Conc: ${state.concentrationSpell || 'None'} | Companions: ${compSummary}${compProfilesText ? `\nCompanion Voices/Profiles: ${compProfilesText}` : ''}
Combat: ${inCombatNow ? `Yes (Round ${state.combatState.round || 1})` : 'No'} | Enemies: ${inCombatNow ? (state.combatState.enemies || []).map((e) => `${e.name} (Zone: ${e.zone || 'near'}, AC ${e.ac}, HP ${e.hp}/${e.max_hp}, ${e.status})`).join('; ') : 'None'}
${aiNotes.length > 0 ? `=== PLAYER NOTES ===\n${aiNotes.map((n) => `- ${n}`).join('\n')}\n` : ''}=== RECENT TURNS ===\n${recentTurns}\n=== CHARACTER SHEET ===\n${trimMarkdownNotes(getCombinedCharacterMarkdown(), 6)}`;

  const contents = [], orMessages = [];
  (state.oocHistory || []).slice(-4).forEach((h) => {
    if (h.q) { contents.push({ role: 'user', parts: [{ text: h.q }] }); orMessages.push({ role: 'user', content: h.q }); }
    if (h.a) { contents.push({ role: 'model', parts: [{ text: h.a }] }); orMessages.push({ role: 'assistant', content: h.a }); }
  });
  contents.push({ role: 'user', parts: [{ text: questionText }] });
  orMessages.push({ role: 'user', content: questionText });

  const res = await callLLMWithFallback(cfg, { systemPrompt: sysPrompt, contents, orMessages, jsonMode: false, temperature: 0.4, timeoutMs: 30000 });
  return res.text;
}
