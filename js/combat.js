/* ================= 5E RULES, SPELLS, ACTION ECONOMY & COMBAT LOOP ================= */
function isDamageRollLabel(label = '', purpose = '', isAttack = false) {
  if (isAttack || purpose === 'attack' || purpose === 'initiative') return false;
  if (purpose === 'damage') return true;
  return /\bdamage\b|\bdmg\b|\bburning\s*hands\b|\btoll\s*the\s*dead\b/i.test(String(label || ''));
}

function parseRollFormula(formulaStr, fallbackMod = 0) {
  const raw = String(formulaStr || '1d20').trim();
  let rollMode = 'normal';
  if (/\b(?:disadvantage|dis)\b|\bkl\d*/i.test(raw)) rollMode = 'disadvantage';
  else if (/\b(?:advantage|adv)\b|\bkh\d*/i.test(raw)) rollMode = 'advantage';
  const cleaned = raw
    .replace(/\b(?:kh|kl)\d*\b/gi, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\b(?:advantage|disadvantage|adv|dis)\b/gi, '')
    .trim();
  const dMatch = cleaned.match(/(\d*)\s*d\s*(\d+)/i);
  if (!dMatch) return { diceCount: 1, sides: 20, mod: Number(fallbackMod) || 0, rollMode };
  let diceCount = Math.max(1, Math.min(8, Number(dMatch[1]) || 1));
  const sides = Math.max(2, Math.min(100, Number(dMatch[2]) || 20));
  if (sides === 20 && rollMode !== 'normal' && diceCount === 2) diceCount = 1;
  const afterDice = cleaned.slice(dMatch.index + dMatch[0].length);
  const modMatch = afterDice.match(/([+-])\s*(\d+)/);
  return {
    diceCount,
    sides,
    mod: modMatch ? (modMatch[1] === '-' ? -Number(modMatch[2]) : Number(modMatch[2])) : (Number(fallbackMod) || 0),
    rollMode
  };
}

function getCharacterLevel() {
  const sub = String(state.parsedChar?.subtitle || '');
  const md = typeof getCombinedCharacterMarkdown === 'function' ? getCombinedCharacterMarkdown() : '';
  const explicit =
    sub.match(/(?:Level|Lvl)\s*:?\s*(\d+)/i) ||
    md.match(/(?:^|\n|\|)\s*(?:[-*]\s*)?(?:\*\*|__)?(?:Total\s+)?(?:Character\s+)?(?:Level|Lvl)(?:\*\*|__)?\s*[:|]\s*(\d+)/i);
  if (explicit) return Math.max(1, Math.min(20, Number(explicit[1])));
  const classLine = (typeof extractStatValue === 'function' ? extractStatValue(md, 'Class(?:\\s*&\\s*Level)?|Class\\s*/\\s*Level|Archetype') : '') || sub;
  let sum = 0;
  const rx = /[A-Za-z][A-Za-z\s'()-]{1,28}?\s+(\d{1,2})(?=\s*(?:\/|,|$|\|))/g;
  let m;
  while ((m = rx.exec(classLine)) !== null) {
    const n = Number(m[1]);
    if (n >= 1 && n <= 20) sum += n;
  }
  if (sum >= 1 && sum <= 20) return sum;
  const mdM = md.match(/(?:Level|Lvl)\s*:?\s*(\d+)/i);
  return mdM ? Math.max(1, Math.min(20, Number(mdM[1]))) : 1;
}

function getProficiencyBonus() {
  return 2 + Math.floor((getCharacterLevel() - 1) / 4);
}

function getCantripDiceCount(level = getCharacterLevel()) {
  const l = Number(level) || 1;
  return l >= 17 ? 4 : l >= 11 ? 3 : l >= 5 ? 2 : 1;
}

function hasTwoWeaponFighting(md = typeof getCombinedCharacterMarkdown === 'function' ? getCombinedCharacterMarkdown() : '') {
  return /\btwo[-\s]*weapon\s+fighting\b/i.test(String(md || ''));
}

function parseSneakAttackDice(md = typeof getCombinedCharacterMarkdown === 'function' ? getCombinedCharacterMarkdown() : '') {
  const text = String(md || '');
  const m = text.match(/Sneak\s*Attack[^\n\d]{0,18}(\d+)\s*d\s*6/i);
  if (m) return Math.max(1, Math.min(10, Number(m[1]) || 1));
  const rogueM = text.match(/\bRogue\b[^\n\d]{0,16}(\d+)/i);
  if (rogueM) return Math.max(1, Math.ceil(Number(rogueM[1]) / 2));
  return /\bsneak\s*attack\b/i.test(text) ? 1 : 0;
}

function getSpellSaveDC(md = typeof getCombinedCharacterMarkdown === 'function' ? getCombinedCharacterMarkdown() : '') {
  const m = String(md || '').match(/(?:Spell\s*Save\s*DC|Save\s*DC)\s*[:(]?\s*(\d+)/i);
  if (m) return Math.max(8, Math.min(30, Number(m[1])));
  const intM = String(md || '').match(/\b(?:INT|WIS|CHA)\b[^\n\d+-]{0,12}([+-]\d+)/i);
  return 8 + getProficiencyBonus() + (intM ? Number(intM[1]) : 3);
}

function getSpellAttackMod(md = typeof getCombinedCharacterMarkdown === 'function' ? getCombinedCharacterMarkdown() : '') {
  const m =
    String(md || '').match(/Spell\s*Attack[^\n\d+-]{0,14}([+-]\d+)/i) ||
    String(md || '').match(/(?:Fire\s*Bolt|Scorching\s*Ray|Toll\s*the\s*Dead|Eldritch\s*Blast)[^\n\d+-]{0,20}([+-]\d+)\s*(?:to\s*hit|atk|attack)?/i);
  if (m) return Number(m[1]) || 0;
  const intM = String(md || '').match(/\b(?:INT|WIS|CHA)\b[^\n\d+-]{0,12}([+-]\d+)/i);
  return getProficiencyBonus() + (intM ? Number(intM[1]) : 3);
}

function extractWeaponDamageForAction(md, skillText = '', actionText = '') {
  const primary = typeof getActiveWeaponProfile === 'function'
    ? getActiveWeaponProfile()
    : { name: 'Weapon', count: 1, sides: 6, dmgMod: 0, atkMod: 0 };
  const cantripDice = getCantripDiceCount(getCharacterLevel());
  const twf = hasTwoWeaponFighting(md);
  const matchSpec = (txt) => {
    const s = String(txt || '').toLowerCase();
    if (!s) return null;
    if (/\bscorching\s*ray\b/i.test(s)) return { name: 'Scorching Ray', count: 2, sides: 6, mod: 0, isSpell: true };
    if (/\bburning\s*hands\b/i.test(s)) return { name: 'Burning Hands', count: 3, sides: 6, mod: 0, isSpell: true };
    if (/\bmagic\s*missile\b/i.test(s)) return { name: 'Magic Missile', count: 3, sides: 4, mod: 3, isSpell: true };
    if (/\bfire\s*bolt\b/i.test(s)) return { name: 'Fire Bolt', count: cantripDice, sides: 10, mod: 0, isSpell: true };
    if (/\beldritch\s*blast\b/i.test(s)) return { name: 'Eldritch Blast', count: 1, sides: 10, mod: 0, isSpell: true };
    if (/\bray\s*of\s*frost\b/i.test(s)) return { name: 'Ray of Frost', count: cantripDice, sides: 8, mod: 0, isSpell: true };
    if (/\bshocking\s*grasp\b/i.test(s)) return { name: 'Shocking Grasp', count: cantripDice, sides: 8, mod: 0, isSpell: true };
    if (/\bchill\s*touch\b/i.test(s)) return { name: 'Chill Touch', count: cantripDice, sides: 8, mod: 0, isSpell: true };
    if (/\btoll\s*the\s*dead\b/i.test(s)) return { name: 'Toll the Dead', count: cantripDice, sides: 12, mod: 0, isSpell: true };
    if (/\bdagger\b|\bnick\b|\boff[-\s]*hand\b/i.test(s) && !/\b(?:shortsword|longsword)\b/i.test(s)) {
      return { name: 'Off-Hand Dagger', count: 1, sides: 4, mod: twf ? primary.dmgMod : 0, isOffHand: true };
    }
    if (/\bjavelin\b/i.test(s)) return { name: 'Javelin', count: 1, sides: 6, mod: primary.dmgMod };
    if (/\b(?:shortsword|shortbow|hand\s*crossbow|handaxe|scimitar|mace|spear)\b/i.test(s)) {
      return {
        name: /hand\s*crossbow/i.test(s) ? 'Hand Crossbow' : (/shortsword/i.test(s) ? 'Shortsword' : 'Weapon'),
        count: 1,
        sides: 6,
        mod: primary.dmgMod
      };
    }
    if (/\b(?:greatsword|maul)\b/i.test(s)) return { name: 'Greatsword', count: 2, sides: 6, mod: primary.dmgMod };
    if (/\bgreataxe\b/i.test(s)) return { name: 'Greataxe', count: 1, sides: 12, mod: primary.dmgMod };
    if (/\b(?:longsword|rapier|warhammer|battleaxe|hellreaver)\b/i.test(s)) {
      return {
        name: primary.name || 'Longsword',
        count: primary.count || 1,
        sides: (!state.shieldEquipped && /\btwo[-\s]*hand|versatile/i.test(s)) ? 10 : (primary.sides || 8),
        mod: primary.dmgMod
      };
    }
    return null;
  };
  return matchSpec(skillText) || matchSpec(actionText) || {
    name: primary.name,
    count: primary.count,
    sides: primary.sides,
    mod: primary.dmgMod
  };
}

function getSpellSlotResource(level = 1, preferPact = false) {
  const resources = Array.isArray(state.parsedChar?.resources) ? state.parsedChar.resources : [];
  const slotPool = resources.filter((r) => /\b(?:slots?|pact\s*magic|pact)\b/i.test(r.name) && Number(r.cur) > 0);
  if (slotPool.length === 0) return null;
  const pactSlots = slotPool.filter((r) => /\bpact\b/i.test(r.name));
  const normalSlots = slotPool.filter((r) => !/\bpact\b/i.test(r.name));
  const lvlRx = level === 1
    ? /\b(?:1st|lvl\s*1|level\s*1|first)\b/i
    : level === 2
      ? /\b(?:2nd|lvl\s*2|level\s*2|second)\b/i
      : new RegExp(`\\b(?:${level}(?:rd|th)|lvl\\s*${level}|level\\s*${level})\\b`, 'i');
  const exactNormal = normalSlots.find((r) => lvlRx.test(r.name));
  const higherNormal = normalSlots.find((r) => {
    const m = r.name.match(/(\d+)/);
    return m ? Number(m[1]) >= level : false;
  });
  const matchingPact = pactSlots.find((r) => {
    const m = r.name.match(/(\d+)/);
    return m ? Number(m[1]) >= level : true;
  }) || pactSlots[0] || null;
  if (preferPact) return matchingPact || exactNormal || higherNormal || null;
  return exactNormal || matchingPact || higherNormal || null;
}

function deductSpellSlot(level = 1, preferPact = false) {
  const res = getSpellSlotResource(level, preferPact);
  if (!res || Number(res.cur) <= 0) return { ok: false, reason: `No Level ${level} spell or Pact slots remaining.` };
  res.cur = Math.max(0, Number(res.cur) - 1);
  if (typeof mutateCharFile === 'function' && typeof replaceResourceInMarkdown === 'function') {
    mutateCharFile('state', (md) => replaceResourceInMarkdown(md, res.name, res.cur, res.max));
  }
  if (typeof renderCharacterUI === 'function') renderCharacterUI(state.parsedChar);
  if (typeof scheduleCharacterStatCommit === 'function') scheduleCharacterStatCommit();
  return { ok: true, resourceName: res.name, current: res.cur, max: res.max };
}

function characterKnowsShield() {
  const md = typeof getCombinedCharacterMarkdown === 'function' ? getCombinedCharacterMarkdown() : '';
  if (!md) return false;
  const spellSec = md.match(/#{2,3}\s*[^\n]*(?:Spells?|Magic|Cantrips?|Prepared\s*Spells?|Known\s*Spells?)[^\n]*\n([\s\S]*?)(?=\n#{1,3}\s|$)/i);
  if (spellSec && /\bshield\b(?!\s*(?:wall|bash|master|proficiency|\+\s*2))/i.test(spellSec[1])) return true;
  if (/\bshield\s*\(\s*(?:1st|spell|reaction)\b|\bspell[^\n]{0,30}\bshield\b/i.test(md)) return true;
  const stripped = md
    .replace(/(?:Equipment|Gear|Inventory|Armor|Shield\s*Equipped)[^\n]*/gi, '')
    .replace(/\bshield\s*(?:\(\s*\+?2\s*AC\s*\)|wall|bash|master|proficiency)\b/gi, '');
  return /\bshield\b/i.test(stripped);
}

function getEffectiveAc() {
  const baseAc = Number(state.parsedChar?.ac);
  const safeBase = Number.isFinite(baseAc) && baseAc > 0 ? baseAc : 10;
  return safeBase + (state.combatState?.active ? (Number(state.combatState?.economy?.tempAcBonus) || 0) : 0);
}

function setPhysicalShieldEquipped(equipped, announce = true) {
  const next = Boolean(equipped);
  if (state.shieldEquipped === next) return false;
  state.shieldEquipped = next;
  if (state.parsedChar && state.parsedChar.ac !== null) {
    const nextAc = Math.max(10, Number(state.parsedChar.ac) + (next ? 2 : -2));
    state.parsedChar.ac = nextAc;
    if (typeof mutateCharFile === 'function' && typeof replaceStatInMarkdown === 'function') {
      mutateCharFile('state', (md) => replaceStatInMarkdown(md, 'AC|Armor\\s*Class|Defense', String(nextAc)));
    }
    if (typeof renderCharacterUI === 'function') renderCharacterUI(state.parsedChar);
    if (typeof scheduleCharacterStatCommit === 'function') scheduleCharacterStatCommit();
    if (announce && typeof appendSystemMessage === 'function') {
      appendSystemMessage(`Physical Shield ${next ? 'equipped (+2 AC)' : 'stowed (-2 AC)'} — Base AC is now ${nextAc}.`, 'success');
    }
  }
  if (typeof renderStatusStripUI === 'function') renderStatusStripUI();
  if (typeof saveCampaignMemory === 'function') saveCampaignMemory();
  return true;
}

function castShieldReaction(preferPact = false) {
  const econ = ensureCombatEconomy();
  if (state.combatState?.active && econ.reactionUsed) return { ok: false, reason: 'Reaction already used this round.' };
  const slotRes = deductSpellSlot(1, preferPact);
  if (!slotRes.ok) return slotRes;
  if (econ.tempAcBonus < 5) econ.tempAcBonus = 5;
  econ.tempAcExpiresAtTurnStart = true;
  econ.tempAcSource = 'Shield';
  if (state.combatState?.active) econ.reactionUsed = true;
  if (typeof renderCharacterUI === 'function') renderCharacterUI(state.parsedChar);
  if (typeof renderCombatTrackerUI === 'function') renderCombatTrackerUI();
  if (typeof renderStatusStripUI === 'function') renderStatusStripUI();
  if (typeof saveCampaignMemory === 'function') saveCampaignMemory();
  return { ok: true, effectiveAc: getEffectiveAc(), slot: slotRes };
}

function clearTurnStartTempAc() {
  const econ = ensureCombatEconomy();
  let expiredSource = '';
  if (econ.tempAcExpiresAtTurnStart) {
    expiredSource = econ.tempAcSource || 'Shield';
    econ.tempAcBonus = 0;
    econ.tempAcExpiresAtTurnStart = false;
    econ.tempAcSource = '';
  }
  econ.reactionUsed = false;
  if (typeof renderCharacterUI === 'function') renderCharacterUI(state.parsedChar);
  if (typeof renderStatusStripUI === 'function') renderStatusStripUI();
  return expiredSource;
}

function resolveIncomingAttack(attackRollTotal, isCrit, isFumble, dmgSpec) {
  const effectiveAc = getEffectiveAc();
  const hit = Boolean(isCrit) || (!Boolean(isFumble) && Number(attackRollTotal) >= effectiveAc);
  if (!hit) return { hit: false, damageDealt: 0, effectiveAc, dmgRoll: null, critNote: '' };
  const dmg1 = rollDiceExpr(dmgSpec || '1d6+2');
  let totalDmg = dmg1.total;
  let critNote = '';
  if (isCrit) {
    const dmg2 = rollDiceExpr(dmgSpec || '1d6+2');
    totalDmg = Math.max(1, dmg1.total + dmg2.total - dmg2.mod);
    critNote = ' CRIT!';
  }
  return { hit: true, damageDealt: Math.max(0, totalDmg), effectiveAc, dmgRoll: dmg1, critNote };
}

function promptShieldReactionModal(enemyName, attackTotal, baseAc) {
  return new Promise((resolve) => {
    const modal = document.getElementById('reaction-modal');
    const desc = document.getElementById('reaction-modal-desc');
    const castBtn = document.getElementById('btn-cast-shield-reaction');
    const declineBtn = document.getElementById('btn-decline-shield-reaction');
    if (!modal || !desc || !castBtn || !declineBtn) {
      resolve(false);
      return;
    }
    const slotRes = getSpellSlotResource(1, false);
    const slotInfo = slotRes ? `${slotRes.name}: ${slotRes.cur}/${slotRes.max}` : '1 slot';
    const safeName = typeof escapeHtml === 'function' ? escapeHtml(enemyName) : String(enemyName);
    const safeSlotInfo = typeof escapeHtml === 'function' ? escapeHtml(slotInfo) : String(slotInfo);
    desc.innerHTML = `<strong>${safeName}</strong> rolled <strong>${attackTotal}</strong> to hit against your AC <strong>${baseAc}</strong>.<br/><br/>Casting <strong>Shield</strong> boosts your AC by <strong>+5</strong> (to <strong>${baseAc + 5}</strong>) until the start of your next turn, turning this hit into a <strong>Miss</strong>! (${safeSlotInfo})`;
    const cleanup = (choice) => {
      castBtn.removeEventListener('click', onCast);
      declineBtn.removeEventListener('click', onDecline);
      modal.classList.add('hidden');
      resolve(choice);
    };
    const onCast = () => cleanup(true);
    const onDecline = () => cleanup(false);
    castBtn.addEventListener('click', onCast);
    declineBtn.addEventListener('click', onDecline);
    modal.classList.remove('hidden');
  });
}

function applyPlayerSpellSlotsAndReaction(actionText) {
  const logs = [];
  const act = String(actionText || '').trim();
  if (!act) return logs;
  const preferPact = /\bpact\b/i.test(act);
  if (/\b(?:check\s+(?:if|how|my)|how\s+many|whether|still\s+active|wearing\s+off|look\s+at|inspect|examine|recall|remember)\b/i.test(act)) return logs;
  if (/\bcast\s+shield\b|\bshield\s+reaction\b|\buse\s+shield\b/i.test(act)) {
    const res = castShieldReaction(preferPact);
    if (res.ok) {
      const msg = `${state.characterName || 'Player'} cast Shield (+5 AC -> effective AC ${res.effectiveAc} until start of next turn; spent 1× ${res.slot.resourceName}, ${res.slot.current}/${res.slot.max} left).`;
      logs.push(msg);
      if (typeof appendSystemMessage === 'function') appendSystemMessage(msg, 'success');
    } else if (res.reason && typeof appendSystemMessage === 'function') {
      appendSystemMessage(`Shield unavailable: ${res.reason}`, 'warn');
    }
    return logs;
  }
  if (/\bhexblade'?s\s*curse\b/i.test(act) && state.combatState?.active) {
    const target = findTargetEnemyFromText(act, state.combatState.enemies);
    if (target && !/\bcursed\b/i.test(target.status || '')) {
      target.status = (target.status && target.status !== 'Active') ? `${target.status}, Cursed` : 'Cursed';
      logs.push(`${state.characterName || 'Player'} invoked Hexblade's Curse on ${target.name} (+${getProficiencyBonus()} dmg, 19–20 Crit).`);
      if (typeof renderCombatTrackerUI === 'function') renderCombatTrackerUI();
    }
    const curseRes = (state.parsedChar?.resources || []).find((r) => /hexblade'?s?\s*curse/i.test(r.name) && Number(r.cur) > 0);
    if (curseRes) {
      curseRes.cur = Math.max(0, Number(curseRes.cur) - 1);
      if (typeof mutateCharFile === 'function' && typeof replaceResourceInMarkdown === 'function') {
        mutateCharFile('state', (md) => replaceResourceInMarkdown(md, curseRes.name, curseRes.cur, curseRes.max));
      }
      if (typeof renderCharacterUI === 'function') renderCharacterUI(state.parsedChar);
      if (typeof scheduleCharacterStatCommit === 'function') scheduleCharacterStatCommit();
    }
  }
  if (/\bhex\b/i.test(act)) {
    const isShifting = /\b(shift|move|transfer|reapply|switch)\b/i.test(act) || (/hex/i.test(state.concentrationSpell || '') && !/\bcast\s+hex\b/i.test(act));
    state.concentrationSpell = 'Hex';
    if (typeof renderConcentrationUI === 'function') renderConcentrationUI();
    if (typeof renderStatusStripUI === 'function') renderStatusStripUI();
    if (!isShifting) {
      const res = deductSpellSlot(1, preferPact);
      if (res.ok) logs.push(`${state.characterName || 'Player'} cast Hex (+1d6 necrotic on hits; spent 1× ${res.resourceName}, ${res.current}/${res.max} left).`);
    } else {
      logs.push(`${state.characterName || 'Player'} shifted Hex onto the new target (+1d6 necrotic on hits).`);
    }
  }
  if (/\bfaerie\s*fire\b/i.test(act)) {
    state.concentrationSpell = 'Faerie Fire';
    if (typeof renderConcentrationUI === 'function') renderConcentrationUI();
    if (typeof renderStatusStripUI === 'function') renderStatusStripUI();
    if (state.combatState?.active) {
      (state.combatState.enemies || []).forEach((e) => {
        if ((Number(e.hp) || 0) > 0 && !/faerie\s*fire/i.test(e.status || '')) {
          e.status = (e.status && e.status !== 'Active') ? `${e.status}, Faerie Fire` : 'Faerie Fire';
        }
      });
    }
    const drowRes = (state.parsedChar?.resources || []).find((r) => /faerie\s*fire|drow/i.test(r.name) && Number(r.cur) > 0);
    if (drowRes) {
      drowRes.cur = Math.max(0, Number(drowRes.cur) - 1);
      if (typeof mutateCharFile === 'function' && typeof replaceResourceInMarkdown === 'function') {
        mutateCharFile('state', (md) => replaceResourceInMarkdown(md, drowRes.name, drowRes.cur, drowRes.max));
      }
      if (typeof renderCharacterUI === 'function') renderCharacterUI(state.parsedChar);
      if (typeof scheduleCharacterStatCommit === 'function') scheduleCharacterStatCommit();
      logs.push(`${state.characterName || 'Player'} cast Faerie Fire (${drowRes.cur}/${drowRes.max} left).`);
    } else if (!/\bdrow\s+free|innate/i.test(act)) {
      const res = deductSpellSlot(1, preferPact);
      if (res.ok) logs.push(`${state.characterName || 'Player'} cast Faerie Fire (spent 1× ${res.resourceName}, ${res.current}/${res.max} left).`);
    }
    if (typeof renderCombatTrackerUI === 'function') renderCombatTrackerUI();
    return logs;
  }
  if (/\bdarkness\b/i.test(act)) {
    const drowDark = (state.parsedChar?.resources || []).find((r) => /\bdarkness\b/i.test(r.name) && Number(r.cur) > 0);
    if (drowDark && !preferPact) {
      drowDark.cur = Math.max(0, Number(drowDark.cur) - 1);
      if (typeof mutateCharFile === 'function' && typeof replaceResourceInMarkdown === 'function') {
        mutateCharFile('state', (md) => replaceResourceInMarkdown(md, drowDark.name, drowDark.cur, drowDark.max));
      }
      if (typeof renderCharacterUI === 'function') renderCharacterUI(state.parsedChar);
      if (typeof scheduleCharacterStatCommit === 'function') scheduleCharacterStatCommit();
      state.concentrationSpell = 'Darkness';
      if (typeof renderConcentrationUI === 'function') renderConcentrationUI();
      if (typeof renderStatusStripUI === 'function') renderStatusStripUI();
      logs.push(`${state.characterName || 'Player'} cast Darkness (${drowDark.cur}/${drowDark.max} left).`);
      return logs;
    }
    state.concentrationSpell = 'Darkness';
    if (typeof renderConcentrationUI === 'function') renderConcentrationUI();
    if (typeof renderStatusStripUI === 'function') renderStatusStripUI();
    const res = deductSpellSlot(2, true);
    if (res.ok) logs.push(`${state.characterName || 'Player'} cast Darkness (spent 1× ${res.resourceName}, ${res.current}/${res.max} left).`);
    return logs;
  }
  if (/\beldritch\s*smite\b/i.test(act)) {
    const res = deductSpellSlot(1, true);
    if (res.ok) logs.push(`${state.characterName || 'Player'} triggered Eldritch Smite (spent 1× ${res.resourceName}, ${res.current}/${res.max} left).`);
    return logs;
  }
  if (/\bshadow\s*blade\b/i.test(act)) {
    state.concentrationSpell = 'Shadow Blade';
    if (typeof renderConcentrationUI === 'function') renderConcentrationUI();
    if (typeof renderStatusStripUI === 'function') renderStatusStripUI();
    const res = deductSpellSlot(2, true);
    if (res.ok) logs.push(`${state.characterName || 'Player'} cast Shadow Blade (spent 1× ${res.resourceName}, ${res.current}/${res.max} left).`);
    return logs;
  }
  if (/\b(burning\s*hands|magic\s*missile|mage\s*armor|chromatic\s*orb|sleep|thunderwave|healing\s*word|grease|shield\s+of\s+faith|bless|cure\s*wounds|armor\s+of\s+agathys|arms\s+of\s+hadar|hellish\s+rebuke|witch\s+bolt|expeditious\s+retreat|wrathful\s*smite|cause\s*fear)\b/i.test(act)) {
    if (/\b(?:cause\s*fear|wrathful\s*smite)\b/i.test(act)) {
      state.concentrationSpell = /\bwrathful/i.test(act) ? 'Wrathful Smite' : 'Cause Fear';
      if (typeof renderConcentrationUI === 'function') renderConcentrationUI();
      if (typeof renderStatusStripUI === 'function') renderStatusStripUI();
    }
    const res = deductSpellSlot(1, preferPact);
    if (res.ok) logs.push(`${state.characterName || 'Player'} spent 1× ${res.resourceName} (${res.current}/${res.max} left).`);
    return logs;
  }
  if (/\b(scorching\s*ray|misty\s*step|shatter|hold\s*person|web|mirror\s*image|blur|invisibility|spiritual\s*weapon|lesser\s*restoration|suggestion)\b/i.test(act)) {
    if (/\b(hold\s*person|web|blur|invisibility|suggestion)\b/i.test(act)) {
      const sp = act.match(/\b(hold\s*person|web|blur|invisibility|suggestion)\b/i)[1];
      state.concentrationSpell = typeof titleCaseName === 'function' ? titleCaseName(sp) : sp;
      if (typeof renderConcentrationUI === 'function') renderConcentrationUI();
      if (typeof renderStatusStripUI === 'function') renderStatusStripUI();
    }
    const res = deductSpellSlot(2, true);
    if (res.ok) logs.push(`${state.characterName || 'Player'} spent 1× ${res.resourceName} (${res.current}/${res.max} left).`);
    return logs;
  }
  if (/\b(fireball|lightning\s*bolt|counterspell|dispel\s*magic|haste|fly|hypnotic\s*pattern|spirit\s*guardians|hunger\s*of\s*hadar|fear|blink)\b/i.test(act)) {
    if (/\b(haste|fly|hypnotic\s*pattern|spirit\s*guardians|hunger\s*of\s*hadar|fear)\b/i.test(act)) {
      const sp = act.match(/\b(haste|fly|hypnotic\s*pattern|spirit\s*guardians|hunger\s*of\s*hadar|fear)\b/i)[1];
      state.concentrationSpell = typeof titleCaseName === 'function' ? titleCaseName(sp) : sp;
      if (typeof renderConcentrationUI === 'function') renderConcentrationUI();
      if (typeof renderStatusStripUI === 'function') renderStatusStripUI();
    }
    const res = deductSpellSlot(3, true);
    if (res.ok) logs.push(`${state.characterName || 'Player'} spent 1× ${res.resourceName} (${res.current}/${res.max} left).`);
    return logs;
  }
  return logs;
}

function addActiveCondition(cond) {
  const clean = String(cond || '').trim();
  if (!clean) return;
  state.activeConditions = Array.isArray(state.activeConditions) ? state.activeConditions : [];
  if (!state.activeConditions.some((c) => c.toLowerCase() === clean.toLowerCase())) state.activeConditions.push(clean);
}

function removeActiveCondition(cond) {
  const clean = String(cond || '').trim().toLowerCase();
  if (!clean || !Array.isArray(state.activeConditions)) return;
  state.activeConditions = state.activeConditions.filter((c) => c.toLowerCase() !== clean && !c.toLowerCase().includes(clean));
}

function hasHiddenCondition() {
  return (state.activeConditions || []).some((c) => /^hidden$/i.test(String(c).trim()));
}

function applyImmediateStateDelta(delta, actionText = '') {
  if (!delta || typeof delta !== 'object') return false;
  let charChanged = false;
  const notes = [];
  if (typeof delta.hpChange === 'number' && delta.hpChange !== 0 && state.parsedChar?.hp !== null && state.parsedChar?.maxHp !== null) {
    const oldHp = state.parsedChar.hp;
    const nextHp = Math.max(0, Math.min(state.parsedChar.maxHp, oldHp + Math.round(delta.hpChange)));
    if (nextHp !== oldHp) {
      state.parsedChar.hp = nextHp;
      charChanged = true;
      if (typeof mutateCharFile === 'function' && typeof replaceStatInMarkdown === 'function') {
        mutateCharFile('state', (md) => replaceStatInMarkdown(md, '(?:Current\\s+)?HP|Hit\\s*Points', `${nextHp} / ${state.parsedChar.maxHp}`));
      }
      notes.push(`HP ${nextHp - oldHp > 0 ? `+${nextHp - oldHp}` : nextHp - oldHp} (${oldHp} -> ${nextHp})`);
    }
  }
  if (/\bpotion\b/i.test(actionText) && (Number(delta.hpChange) || 0) > 0 && adjustInventoryItemCount('Potion of Healing', -1)) {
    charChanged = true;
    notes.push('Consumed 1 Potion of Healing');
  }
  if (typeof delta.tempHp === 'number' && delta.tempHp > 0) notes.push(`Gained ${Math.round(delta.tempHp)} Temp HP`);
  if (delta.addCondition && String(delta.addCondition).trim()) {
    const cond = String(delta.addCondition).trim();
    addActiveCondition(cond);
    if (/dodge/i.test(cond) && state.combatState?.active) ensureCombatEconomy().dodging = true;
    if (/disengage/i.test(cond) && state.combatState?.active) ensureCombatEconomy().disengaged = true;
    notes.push(`Condition: +${cond}`);
  }
  if (delta.removeCondition && String(delta.removeCondition).trim()) {
    removeActiveCondition(String(delta.removeCondition).trim());
    notes.push(`Condition removed: ${String(delta.removeCondition).trim()}`);
  }
  if (delta.notes && String(delta.notes).trim()) notes.push(String(delta.notes).trim());
  if (charChanged) {
    if (typeof renderCharacterUI === 'function') renderCharacterUI(state.parsedChar);
    if (typeof scheduleCharacterStatCommit === 'function') scheduleCharacterStatCommit();
  }
  if (typeof renderStatusStripUI === 'function') renderStatusStripUI();
  if (notes.length > 0 && typeof appendSystemMessage === 'function') {
    appendSystemMessage(`Immediate Action Update: ${notes.join(' · ')}`, 'success');
  }
  return charChanged;
}

function detectToolsAndSynergy(md, labelText = '', actionText = '') {
  const sheet = String(md || '');
  const combined = `${labelText} ${actionText}`.toLowerCase();
  const toolRules = [
    { name: "Thieves' Tools", sheetRx: /thieves'?\s*tools?/i, actRx: /\b(thieves'?\s*tools?|lockpick|pick\s*(?:the\s*)?lock|disarm|trap|tumbler|lock)\b/i, skills: ['sleight of hand', 'investigation'] },
    { name: 'Forgery Kit', sheetRx: /forgery\s*kit/i, actRx: /\b(forgery|forge|counterfeit|documents?|papers?|seal|signature)\b/i, skills: ['deception', 'investigation'] },
    { name: 'Disguise Kit', sheetRx: /disguise\s*kit|mask\s+of\s+many\s+faces/i, actRx: /\b(disguise|impersonat|facade|bluff)\b/i, skills: ['deception', 'performance'] },
    { name: 'Herbalism Kit', sheetRx: /herbalism\s*kit/i, actRx: /\b(herbalism|antitoxin|poultice|herbs?)\b/i, skills: ['medicine', 'nature'] },
    { name: "Poisoner's Kit", sheetRx: /poisoner'?s?\s*kit/i, actRx: /\b(poison|toxin|venom)\b/i, skills: ['medicine', 'nature'] }
  ];
  for (const tr of toolRules) {
    if (tr.sheetRx.test(sheet) && tr.actRx.test(combined)) {
      const hasSkill = (state.parsedChar?.skills || []).some((s) => tr.skills.includes(s.name.toLowerCase()) && Number(s.mod) >= getProficiencyBonus());
      return { toolName: tr.name, synergyAdv: hasSkill, reason: hasSkill ? `${tr.name} + Skill` : '' };
    }
  }
  if (/\bactor\b/i.test(sheet) && /\b(deception|performance|mimic|voice|disguise|bluff|pretend|impersonat)\b/i.test(combined)) {
    return { toolName: 'Actor Feat', synergyAdv: true, reason: 'Actor Feat' };
  }
  return { toolName: '', synergyAdv: false, reason: '' };
}

function isEnemyOutOfFight(en) {
  return !en || (Number(en.hp) || 0) <= 0 || /\b(defeated|dead|slain|fled|surrendered|unconscious|bound|incapacitated|captured)\b/i.test(String(en.status || ''));
}

function ensureCombatEconomy() {
  if (!state.combatState || typeof state.combatState !== 'object') {
    state.combatState = { active: false, round: 0, enemies: [] };
  }
  if (!state.combatState.economy || typeof state.combatState.economy !== 'object') {
    state.combatState.economy = {
      phase: state.combatState.active ? 'player_turn' : 'story',
      lastRollType: null,
      lastRollHit: null,
      lastRollCrit: false,
      lastRollTotal: null,
      actionsRemaining: 1,
      actionUsed: false,
      actionSurgeUsed: false,
      bonusActionUsed: false,
      reactionUsed: false,
      sneakAttackUsedThisTurn: false,
      boomingBladeUsedThisTurn: false,
      tempAcBonus: 0,
      tempAcExpiresAtTurnStart: false,
      tempAcSource: '',
      movementUsed: false,
      disengaged: false,
      dodging: false
    };
  }
  if (!Number.isFinite(Number(state.combatState.economy.actionsRemaining))) {
    state.combatState.economy.actionsRemaining = state.combatState.economy.actionUsed ? 0 : 1;
  }
  if (!Number.isFinite(Number(state.combatState.economy.tempAcBonus))) {
    state.combatState.economy.tempAcBonus = 0;
  }
  if (!state.combatState.active) {
    Object.assign(state.combatState.economy, {
      phase: 'story',
      actionsRemaining: 1,
      actionUsed: false,
      actionSurgeUsed: false,
      bonusActionUsed: false,
      reactionUsed: false,
      sneakAttackUsedThisTurn: false,
      boomingBladeUsedThisTurn: false,
      tempAcBonus: 0,
      tempAcExpiresAtTurnStart: false,
      tempAcSource: '',
      movementUsed: false,
      disengaged: false,
      dodging: false
    });
  }
  return state.combatState.economy;
}

function getPrimaryEnemyObj() {
  const enemies = (Array.isArray(state.combatState?.enemies) ? state.combatState.enemies : []).filter((e) => !isEnemyOutOfFight(e));
  const targetName = String(state.combatState?.pendingTargetName || '').toLowerCase();
  return (targetName ? enemies.find((e) => e.name.toLowerCase().includes(targetName)) : null) || enemies[0] || null;
}

function getPrimaryEnemyAC() {
  const ac = Number(getPrimaryEnemyObj()?.ac);
  return Number.isFinite(ac) && ac > 0 ? ac : 14;
}

function hasProneEnemyTarget() {
  const en = getPrimaryEnemyObj();
  return Boolean(en && /\bprone\b/i.test(String(en.status || '')));
}

function targetHasAdvantageCondition() {
  const en = getPrimaryEnemyObj();
  return Boolean(en && /\b(faerie\s*fire|restrained|blinded|paralyzed|stunned|unconscious)\b/i.test(String(en.status || '')));
}

function getPlayerInitMod() {
  const sk = (state.parsedChar?.skills || []).find((s) => /\binitiative\b/i.test(s.name));
  return sk ? (Number(sk.mod) || 0) : 0;
}

function rollDiceExpr(expr = '1d6+2') {
  const m = String(expr || '1d6+2').trim().match(/(\d+)\s*d\s*(\d+)(?:\s*([+-])\s*(\d+))?/i);
  if (!m) return { rolls: [3], mod: 0, total: 3, expr: '1d6' };
  const count = Math.max(1, Math.min(12, Number(m[1]) || 1));
  const sides = Math.max(2, Math.min(100, Number(m[2]) || 6));
  const mod = m[3] ? (m[3] === '-' ? -Number(m[4]) : Number(m[4])) : 0;
  const rolls = Array.from({ length: count }, () => Math.floor(Math.random() * sides) + 1);
  return {
    rolls,
    mod,
    total: Math.max(0, rolls.reduce((a, b) => a + b, 0) + mod),
    expr: `${count}d${sides}${mod === 0 ? '' : (mod > 0 ? `+${mod}` : mod)}`
  };
}

function rollEngineD20(mod = 0, mode = 'normal') {
  const r1 = Math.floor(Math.random() * 20) + 1;
  if (mode === 'normal') return { raw: r1, rolls: [r1], mod, total: r1 + mod, isCrit: r1 === 20, isFumble: r1 === 1, mode };
  const r2 = Math.floor(Math.random() * 20) + 1;
  const raw = mode === 'disadvantage' ? Math.min(r1, r2) : Math.max(r1, r2);
  return { raw, rolls: [r1, r2], mod, total: raw + mod, isCrit: raw === 20, isFumble: raw === 1, mode };
}

function findTargetEnemyFromText(text, enemies) {
  const living = (Array.isArray(enemies) ? enemies : []).filter((e) => !isEnemyOutOfFight(e));
  if (living.length === 0) return null;
  const low = String(text || '').toLowerCase();
  if (/\bwounded|hurt|injured|bleeding\b/i.test(low)) {
    const wounded = living.find((e) => (Number(e.hp) < Number(e.max_hp)) || /wounded|hurt|bleeding/i.test(e.status || ''));
    if (wounded) return wounded;
  }
  const safeRx = typeof escapeRegex === 'function' ? escapeRegex : (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return (
    living.find((e) => low.includes(e.name.toLowerCase())) ||
    living.find((e) => {
      const nM = e.name.match(/\b(\d+|[a-c])\b$/i);
      return nM && new RegExp(`(?:skirmisher|goblin|sentry|orc|scavenger|spider|enemy|target)?\\s*#?${safeRx(nM[1])}\\b`, 'i').test(low);
    }) ||
    living[0]
  );
}

function isBonusActionText(text) {
  return /\b(bonus\s*action|second\s*wind|healing\s*word|misty\s*step|cunning\s*action|patient\s*defense|step\s*of\s*the\s*wind|hunter'?s\s*mark|hexblade'?s\s*curse|\bhex\b|off-?hand|pact\s+of\s+the\s+blade|potion\s+of\s+healing|healing\s+potion|wrathful\s*smite)\b/i.test(String(text || ''));
}

function spendOneAction(econ) {
  const cur = Number.isFinite(Number(econ.actionsRemaining)) ? Number(econ.actionsRemaining) : (econ.actionUsed ? 0 : 1);
  econ.actionsRemaining = Math.max(0, cur - 1);
  econ.actionUsed = econ.actionsRemaining <= 0;
}

function openNextQueuedRoll() {
  const q = state.rollQueueState;
  if (!q || !Array.isArray(q.requests) || q.currentIndex >= q.requests.length) return;
  const req = q.requests[q.currentIndex];
  const parsedFormula = parseRollFormula(req.formula, 0);
  const combinedChar = typeof getCombinedCharacterMarkdown === 'function' ? getCombinedCharacterMarkdown() : '';
  if (req.chainedAttack) {
    if (typeof syncTurnPhaseUI === 'function') syncTurnPhaseUI();
    if (typeof openRollModal === 'function') {
      openRollModal({
        label: req.label,
        displayName: req.label,
        subtitle: req.isCritDamage ? `CRITICAL HIT! (${parsedFormula.diceCount}d${parsedFormula.sides} Doubled)` : `Attack Hit (${req.chainedAttack.targetAc || getPrimaryEnemyAC()} AC) — Roll Damage`,
        mod: parsedFormula.mod,
        dc: 0,
        sides: parsedFormula.sides,
        diceCount: parsedFormula.diceCount,
        mode: 'normal',
        purpose: 'damage',
        isAttack: false,
        isCritDamage: Boolean(req.isCritDamage),
        actionText: q.actionText,
        chainedAttack: req.chainedAttack
      });
    }
    return;
  }
  const isDmg = isDamageRollLabel(req.label, req.purpose, false);
  const isInit = req.purpose === 'initiative' || /\binitiative\b/i.test(`${req.label} ${req.skillOrStat}`);
  const isAtk = !isDmg && !isInit && (req.purpose === 'attack' || /\battack\b/i.test(`${req.label} ${req.skillOrStat}`));
  const isSave = !isDmg && !isInit && !isAtk && (req.purpose === 'save' || /\bsave\b|\bsaving\s*throw\b/i.test(`${req.label} ${req.skillOrStat}`));
  const rollPurpose = isDmg ? 'damage' : isInit ? 'initiative' : isAtk ? 'attack' : isSave ? 'save' : 'skill';
  const dcNum = (isDmg || isInit) ? 0 : (Number(req.dcOrAc) || 0);
  const dmgSpec = isAtk ? extractWeaponDamageForAction(combinedChar, req.label || req.skillOrStat, q.actionText) : null;
  const stepLabel = q.requests.length > 1 ? `[Roll ${q.currentIndex + 1}/${q.requests.length}] ${req.label}` : req.label;
  let finalDiceCount = parsedFormula.diceCount;
  let finalSides = parsedFormula.sides;
  let finalMod = parsedFormula.mod;
  if (isAtk && finalMod === 0) {
    const isSpell = /\b(fire\s*bolt|scorching\s*ray|eldritch\s*blast|ray\s*of\s*frost|shocking\s*grasp|chill\s*touch|spell)\b/i.test(`${req.label} ${req.skillOrStat}`);
    const fallbackWeapon = typeof getActiveWeaponProfile === 'function' ? getActiveWeaponProfile().atkMod : 0;
    finalMod = isSpell ? getSpellAttackMod(combinedChar) : fallbackWeapon;
  }
  if (isDmg && /\bfire\s*bolt\b/i.test(`${req.label} ${req.skillOrStat} ${q.actionText}`)) { finalDiceCount = getCantripDiceCount(getCharacterLevel()); finalSides = 10; finalMod = 0; }
  else if (isDmg && /\bburning\s*hands\b/i.test(`${req.label} ${req.skillOrStat} ${q.actionText}`)) { finalDiceCount = 3; finalSides = 6; finalMod = 0; }
  else if (isDmg && /\bscorching\s*ray\b/i.test(`${req.label} ${req.skillOrStat} ${q.actionText}`)) { finalDiceCount = 2; finalSides = 6; finalMod = 0; }
  else if (isDmg && /\btoll\s*the\s*dead\b/i.test(`${req.label} ${req.skillOrStat} ${q.actionText}`)) {
    const en = getPrimaryEnemyObj();
    const hurt = Boolean(en && Number(en.hp) < Number(en.max_hp));
    finalDiceCount = getCantripDiceCount(getCharacterLevel());
    finalSides = hurt ? 12 : 8;
    finalMod = 0;
  }

  let rollMode = parsedFormula.rollMode || 'normal';
  let modeReason = rollMode !== 'normal' ? 'Roll Rule' : '';
  const labelCue = `${req.label} ${req.skillOrStat}`;
  if (rollMode === 'normal') {
    if (/\bdisadvantage\b/i.test(labelCue)) { rollMode = 'disadvantage'; modeReason = 'Condition'; }
    else if (/\badvantage\b/i.test(labelCue)) { rollMode = 'advantage'; modeReason = /\bfaerie\b/i.test(labelCue) ? 'Faerie Fire' : /\bvex\b/i.test(labelCue) ? 'Vex' : 'Advantage'; }
    else if (isAtk && /\bfaerie\s*fire\b/i.test(labelCue)) { rollMode = 'advantage'; modeReason = 'Faerie Fire'; }
    else if (isAtk && /\bvex\b/i.test(labelCue)) { rollMode = 'advantage'; modeReason = 'Vex'; }
    else if (isAtk && (/\b(hidden|unseen|ambush)\b/i.test(`${labelCue} ${q.actionText}`) || hasHiddenCondition())) { rollMode = 'advantage'; modeReason = 'Unseen Attacker (Hidden)'; }
  }
  if (isAtk && rollMode === 'normal') {
    const isRanged = /\b(fire\s*bolt|scorching\s*ray|eldritch\s*blast|ray|bow|crossbow|javelin|ranged)\b/i.test(`${req.label} ${q.actionText}`);
    if (hasProneEnemyTarget()) { rollMode = isRanged ? 'disadvantage' : 'advantage'; modeReason = isRanged ? 'Target Prone (Ranged)' : 'Target Prone'; }
    else if (state.vexAdvantage) { rollMode = 'advantage'; modeReason = 'Vex'; }
    else if (targetHasAdvantageCondition()) { rollMode = 'advantage'; modeReason = /faerie/i.test(getPrimaryEnemyObj()?.status || '') ? 'Faerie Fire' : 'Condition'; }
  }
  const toolInfo = (!isDmg && !isAtk) ? detectToolsAndSynergy(combinedChar, labelCue, q.actionText) : { toolName: '', synergyAdv: false, reason: '' };
  if (rollMode === 'normal' && toolInfo.synergyAdv) { rollMode = 'advantage'; modeReason = toolInfo.reason; }
  const subtitleText = isAtk
    ? `Attack Roll${dcNum > 0 ? ` · Target AC ${dcNum}` : ''}`
    : isInit
      ? 'Combat Initiative'
      : isDmg
        ? (/\bburning\s*hands\b/i.test(`${req.label} ${q.actionText}`) ? `Target DEX Save vs DC ${getSpellSaveDC()} · Damage Roll` : 'Damage Roll')
        : (dcNum > 0 ? `DC ${dcNum} · ${String(req.purpose || 'check').toUpperCase()}` : `${req.skillOrStat || 'Skill'} Check`);
  if (typeof syncTurnPhaseUI === 'function') syncTurnPhaseUI();
  if (typeof openRollModal === 'function') {
    openRollModal({
      label: req.label || req.skillOrStat || 'Check',
      displayName: stepLabel,
      subtitle: subtitleText,
      stakesIfFail: req.stakesIfFail || '',
      mod: finalMod,
      dc: dcNum,
      sides: finalSides,
      diceCount: finalDiceCount,
      mode: rollMode,
      modeReason,
      toolName: toolInfo.toolName,
      purpose: rollPurpose,
      isAttack: isAtk,
      actionText: q.actionText,
      dmgSpec
    });
  }
}

function cancelRollQueue(announce = true) {
  if (typeof closeRollModal === 'function') closeRollModal();
  if (typeof clearPendingRoll === 'function') clearPendingRoll();
  state.rollQueueState = null;
  state.turnPhase = 'IDLE';
  if (typeof syncTurnPhaseUI === 'function') syncTurnPhaseUI();
  if (announce && typeof appendSystemMessage === 'function') {
    appendSystemMessage('Cancelled pending rolls. Choose or type a different action.', 'info');
  }
}

function actionLikelyNeedsRollFallback(actionText) {
  const t = String(actionText || '').trim().toLowerCase();
  if (!t) return false;
  if (/^(?:where\s+am\s+i|look\s+around|check\s+inventory|status|end\s+turn|drop\s+concentration|short\s+rest|long\s+rest|cast\s+shield|dodge|disengage|dash)\b/.test(t)) return false;
  return /\b(attack|strike|slash|shoot|throw|javelin|stab|smite|cast|fire\s*bolt|scorching\s*ray|burning\s*hands|toll\s*the\s*dead|booming\s*blade|eldritch|search|inspect|investigate|examine|read|decipher|trap|disarm|lockpick|pick\s+lock|sneak|hide|stealth|persuade|convince|negotiate|intimidate|threaten|goad|taunt|deceive|bluff|lie|leap|jump|climb|swim|balance|shove|grapple|escape|lure|oil|hazard|listen|eavesdrop|perception|arcana|insight|medicine|survival|nature|religion|history)\b/.test(t);
}

function pickFallbackSkillForAction(actionText, skillsList) {
  const t = String(actionText || '').toLowerCase();
  const list = Array.isArray(skillsList) ? skillsList : [];
  const rules = [
    { rx: /\b(sneak|hide|stealth|unseen|unnoticed|shadow|creep|silent|quietly)\b/, skill: 'stealth' },
    { rx: /\b(search|inspect|investigate|examine|clues?|decipher|trap|map|book|ledger|cipher|read)\b/, skill: 'investigation' },
    { rx: /\b(listen|eavesdrop|spot|watch|look\s+around|notice|perception|scout|peek|peer)\b/, skill: 'perception' },
    { rx: /\b(persuade|convince|negotiate|bribe|haggle|charm|diplomacy|request|probe|ask)\b/, skill: 'persuasion' },
    { rx: /\b(lie|bluff|deceive|disguise|impersonate|feign|fake|mislead)\b/, skill: 'deception' },
    { rx: /\b(intimidate|threaten|menace|coerce|bully|taunt|goad)\b/, skill: 'intimidation' },
    { rx: /\b(insight|motive|read\s+(?:him|her|them)|truth|lying|sense)\b/, skill: 'insight' },
    { rx: /\b(lockpick|pick\s+(?:the\s+)?lock|sleight|pickpocket|palm|steal|untie|disarm)\b/, skill: 'sleight of hand' },
    { rx: /\b(climb|jump|leap|swim|shove|grapple|push|lift|break|force|pry)\b/, skill: 'athletics' },
    { rx: /\b(balance|tumble|flip|acrobat|squeeze|roof|ledge)\b/, skill: 'acrobatics' },
    { rx: /\b(arcana|magic|spell|ritual|arcane|rune|glyph|ward|enchant)\b/, skill: 'arcana' },
    { rx: /\b(medicine|wound|stabilize|poison|disease|heal|diagnose)\b/, skill: 'medicine' },
    { rx: /\b(track|trail|weather|forage|survival|camp|navigate|footprints)\b/, skill: 'survival' },
    { rx: /\b(history|lore|noble|crest|lineage|ancient|king)\b/, skill: 'history' },
    { rx: /\b(religion|temple|god|deity|prayer|unholy|undead|fiend|symbol)\b/, skill: 'religion' },
    { rx: /\b(nature|beast|plant|herb|animal|forest|wood)\b/, skill: 'nature' }
  ];
  const tc = typeof titleCaseName === 'function' ? titleCaseName : (s) => s.replace(/\b\w/g, (ch) => ch.toUpperCase());
  for (const r of rules) {
    if (r.rx.test(t)) return list.find((s) => s.name.toLowerCase().includes(r.skill)) || { name: tc(r.skill), mod: 0 };
  }
  return list.find((s) => /perception/i.test(s.name)) || list[0] || { name: 'Skill Check', mod: 0 };
}

function recordTextActionEconomy(actionText) {
  const econ = ensureCombatEconomy();
  const text = String(actionText || '').toLowerCase();
  econ.lastRollType = 'intent';
  econ.lastRollHit = null;
  econ.lastRollCrit = false;
  econ.lastRollTotal = null;
  if (!state.combatState?.active) return;
  if (/\bcast\s+shield\b|\bshield\s+reaction\b|\buse\s+shield\b/.test(text)) { econ.reactionUsed = true; econ.phase = 'player_turn'; return; }
  const hasBonus = isBonusActionText(text) && !/\bnick\b/.test(text);
  if (hasBonus) econ.bonusActionUsed = true;
  if (/\bdisengage\b/.test(text)) { econ.disengaged = true; econ.movementUsed = true; if (!/\bcunning\s*action\b|\bbonus\s*action\b/.test(text)) spendOneAction(econ); }
  else if (/\bdodge\b/.test(text)) { econ.dodging = true; if (!/\bpatient\s*defense\b|\bbonus\s*action\b/.test(text)) spendOneAction(econ); }
  else if (/\bdash\b/.test(text)) { econ.movementUsed = true; if (!/\bcunning\s*action\b|\bstep\s*of\s*the\s*wind\b|\bbonus\s*action\b/.test(text)) spendOneAction(econ); }
  else if (/\baction\s*surge\b/.test(text)) {
    if (!econ.actionSurgeUsed) {
      econ.actionSurgeUsed = true;
      econ.actionsRemaining = (Number(econ.actionsRemaining) || 0) + 1;
      econ.actionUsed = econ.actionsRemaining <= 0;
    }
  } else if (/\bend\s*turn|hold\s*position|wait\b/.test(text)) {
    econ.actionsRemaining = 0;
    econ.actionUsed = true;
  } else if (/\b(toll\s*the\s*dead|fire\s*bolt|eldritch\s*blast|ray\s*of\s*frost|shocking\s*grasp|chill\s*touch|sacred\s*flame|vicious\s*mockery|mind\s*sliver|booming\s*blade|burning\s*hands|magic\s*missile|thunderwave|shatter|fireball|web|hold\s*person|mage\s*armor|faerie\s*fire|darkness|shadow\s*blade|hunger\s*of\s*hadar|fear|hypnotic\s*pattern|blur|mirror\s*image|suggestion|cause\s*fear|armor\s+of\s+agathys|arms\s+of\s+hadar)\b/.test(text) && !/\bquicken/i.test(text)) {
    spendOneAction(econ);
  }
  econ.phase = 'player_turn';
}

function recordPlayerRollOutcome(rollObj) {
  const econ = ensureCombatEconomy();
  if (!rollObj) return;
  const labelLower = String(rollObj.label || '').toLowerCase();
  const total = Number(rollObj.total);
  econ.lastRollTotal = Number.isFinite(total) ? total : null;
  if (/\binitiative\b/.test(labelLower)) {
    Object.assign(econ, {
      lastRollType: 'initiative', lastRollHit: null, lastRollCrit: false, phase: 'player_turn',
      actionsRemaining: 1, actionUsed: false, actionSurgeUsed: false, bonusActionUsed: false,
      reactionUsed: false, sneakAttackUsedThisTurn: false, boomingBladeUsedThisTurn: false,
      tempAcBonus: 0, tempAcExpiresAtTurnStart: false, tempAcSource: '',
      movementUsed: false, disengaged: false, dodging: false
    });
    return;
  }
  if (Array.isArray(rollObj.riders)) {
    if (rollObj.riders.some((rd) => rd.id === 'sneak')) econ.sneakAttackUsedThisTurn = true;
    if (rollObj.riders.some((rd) => rd.id === 'booming')) econ.boomingBladeUsedThisTurn = true;
  }
  if (rollObj.chainedAttack) {
    const caLabel = String(rollObj.chainedAttack.label || '');
    if (/\bbooming\s*blade\b/i.test(caLabel)) econ.boomingBladeUsedThisTurn = true;
    if (!/\bray\s*[23]\b/i.test(caLabel)) {
      if (isBonusActionText(caLabel) && !/\bnick\b/i.test(caLabel)) econ.bonusActionUsed = true;
      else if (!/\bnick\b/i.test(caLabel) && econ.actionsRemaining > 0) spendOneAction(econ);
    }
    if (/\bshortsword\b|\bvex\b/i.test(caLabel)) state.vexAdvantage = true;
    econ.lastRollType = 'damage';
    econ.lastRollHit = null;
    econ.lastRollCrit = false;
    econ.phase = 'player_turn';
    return;
  }
  if (isDamageRollLabel(labelLower, '', rollObj.isAttack)) {
    if (!isBonusActionText(labelLower) && econ.actionsRemaining > 0) spendOneAction(econ);
    econ.lastRollType = 'damage';
    econ.lastRollHit = null;
    econ.lastRollCrit = false;
    econ.phase = 'player_turn';
    return;
  }
  if (/\bhealing\b|\bsecond\s*wind\b|\bhit\s*die\b|\bpotion\b/.test(labelLower)) {
    econ.lastRollType = 'healing';
    econ.lastRollHit = null;
    econ.lastRollCrit = false;
    if (isBonusActionText(labelLower)) econ.bonusActionUsed = true;
    else if (econ.actionsRemaining > 0) spendOneAction(econ);
    return;
  }
  const isAttack = Boolean(rollObj.isAttack) || Boolean(state.isAttackRoll) || (
    /\b(attack|strike|slash|shot|javelin|longsword|shortsword|greatsword|dagger|rapier|axe|mace|bow|crossbow|bolt|ray|fire\s*bolt|scorching\s*ray|eldritch\s*blast)\b/.test(labelLower) &&
    !/\bdamage\b/.test(labelLower)
  );
  if (isAttack) {
    const evalRes = typeof evaluateAttackOutcome === 'function' ? evaluateAttackOutcome(rollObj) : { hit: Number(rollObj.total) >= getPrimaryEnemyAC(), isCrit: Boolean(rollObj.isCrit) };
    econ.lastRollType = 'attack';
    econ.lastRollHit = Boolean(evalRes.hit);
    econ.lastRollCrit = Boolean(evalRes.isCrit);
    econ.phase = evalRes.hit ? 'awaiting_damage' : 'player_turn';
    if (!/\bray\s*[23]\b/i.test(labelLower)) {
      if (isBonusActionText(labelLower) && !/\bnick\b/i.test(labelLower)) econ.bonusActionUsed = true;
      else if (!/\bnick\b/i.test(labelLower) && econ.actionsRemaining > 0) spendOneAction(econ);
    }
    return;
  }
  econ.lastRollType = 'other';
  econ.lastRollHit = null;
  econ.lastRollCrit = false;
  if (/\bdisengage\b/.test(labelLower)) { econ.disengaged = true; econ.movementUsed = true; if (econ.actionsRemaining > 0) spendOneAction(econ); }
  else if (/\bdodge\b/.test(labelLower)) { econ.dodging = true; if (econ.actionsRemaining > 0) spendOneAction(econ); }
  else if (/\bdash\b/.test(labelLower)) econ.movementUsed = true;
  else if (isBonusActionText(labelLower)) econ.bonusActionUsed = true;
}

function buildEnemyInitBoard(enemies, playerInitVal) {
  const playerName = String(state.characterName || 'Adventurer').trim();
  const board = [{ name: playerName, initiative: Number(playerInitVal), initMod: getPlayerInitMod(), isPlayer: true }];
  (enemies || []).forEach((en) => {
    if (isEnemyOutOfFight(en)) return;
    const initMod = Number.isFinite(Number(en.init_mod)) ? Number(en.init_mod) : 1;
    const isSurprised = /\bsurprised\b/i.test(en.status || '');
    const r = rollEngineD20(initMod, isSurprised ? 'disadvantage' : 'normal');
    if (isSurprised) en.status = 'Active';
    board.push({ name: en.name, initiative: r.total, initMod, rawRoll: r.raw, initMode: isSurprised ? 'Disadv' : '', isPlayer: false });
  });
  return board.sort((a, b) => (b.initiative - a.initiative) || (b.initMod - a.initMod) || (a.isPlayer ? -1 : 1));
}

function extractCombatantInitiatives(combatObj, dmText = '', playerRoll = null) {
  const prevMap = new Map();
  (Array.isArray(state.initiativeBoard) ? state.initiativeBoard : []).forEach((item) => {
    if (item && item.name) prevMap.set(item.name.toLowerCase(), item.initiative);
  });
  const entries = [];
  const seen = new Set();
  const playerName = String(state.characterName || 'Adventurer').trim();
  const playerFirst = playerName.split(/\s+/)[0].toLowerCase();
  const isSame = (a, b) => {
    const la = String(a || '').toLowerCase().trim();
    const lb = String(b || '').toLowerCase().trim();
    return Boolean(la && lb && (la === lb || la.includes(lb) || lb.includes(la)));
  };
  const addEntry = (name, initVal, isPlayer = false) => {
    const c = String(name || '').trim();
    const n = Number(initVal);
    if (!c || !Number.isFinite(n) || seen.has(c.toLowerCase())) return;
    seen.add(c.toLowerCase());
    entries.push({ name: c, initiative: n, isPlayer });
  };
  let playerInit = (playerRoll && /\binitiative\b/i.test(String(playerRoll.label || '')))
    ? Number(playerRoll.total)
    : (prevMap.has(playerName.toLowerCase()) ? prevMap.get(playerName.toLowerCase()) : null);
  if (Array.isArray(combatObj?.turn_order)) {
    combatObj.turn_order.forEach((slot) => {
      const raw = String(slot || '').trim();
      const m = raw.match(/^(.+?)\s*(?:\(\s*(?:Init(?:iative)?\s*:?\s*)?([+-]?\d+)\s*\)|:\s*([+-]?\d+))$/i);
      const actorName = (m ? m[1] : raw).trim();
      const parsedInit = m ? Number(m[2] ?? m[3]) : NaN;
      const isP = isSame(actorName, playerName) || isSame(actorName, playerFirst);
      const resolvedInit = Number.isFinite(parsedInit) ? parsedInit : (isP && Number.isFinite(playerInit) ? playerInit : (prevMap.get(actorName.toLowerCase()) ?? 10));
      if (isP && !Number.isFinite(playerInit)) playerInit = resolvedInit;
      addEntry(isP ? playerName : actorName, resolvedInit, isP);
    });
  }
  const initPairRx = /\[([^\]]+?)\s+Initiative:\s*[^\]]*?=\s*([+-]?\d+)\]/gi;
  let pm;
  while ((pm = initPairRx.exec(String(dmText || ''))) !== null) {
    const rA = pm[1].trim();
    const val = Number(pm[2]);
    const isP = isSame(rA, playerName) || isSame(rA, playerFirst);
    if (isP) playerInit = val;
    addEntry(isP ? playerName : rA, val, isP);
  }
  if (combatObj?.active && !entries.some((e) => e.isPlayer)) {
    addEntry(playerName, Number.isFinite(playerInit) ? playerInit : 12, true);
  }
  if (Array.isArray(combatObj?.enemies)) {
    combatObj.enemies.forEach((en, idx) => {
      if (en && en.name && !entries.some((e) => !e.isPlayer && isSame(e.name, en.name))) {
        const prevInit = prevMap.get(String(en.name).toLowerCase());
        addEntry(en.name, Number.isFinite(prevInit) ? prevInit : Math.max(1, (Number.isFinite(playerInit) ? playerInit : 12) + 3 - idx), false);
      }
    });
  }
  return entries.sort((a, b) => b.initiative - a.initiative);
}

function adjustInventoryItemCount(nameQuery, delta) {
  const list = Array.isArray(state.parsedChar?.inventory) ? state.parsedChar.inventory : [];
  const q = String(nameQuery || '').trim().toLowerCase();
  if (!q || delta === 0) return false;
  const norm = (s) => s.toLowerCase().replace(/s$/, '');
  let match = list.find((it) => it.name.toLowerCase() === q) || list.find((it) => norm(it.name) === norm(q));
  if (!match && delta > 0) {
    match = { name: String(nameQuery).trim(), count: 0 };
    list.push(match);
    state.parsedChar.inventory = list;
  }
  if (!match) return false;
  const nextCnt = Math.max(0, Math.min(99, (Number(match.count) || 0) + Number(delta)));
  if (nextCnt === match.count) return false;
  match.count = nextCnt;
  if (typeof mutateCharFile === 'function' && typeof upsertInventoryItemInMarkdown === 'function') {
    mutateCharFile('inventory', (md) => upsertInventoryItemInMarkdown(md, match.name, nextCnt));
  }
  return true;
}

async function ensureEnemyCardsLoaded(cfg) {
  const cacheKey = `${cfg.ghOwner}/${cfg.ghRepo}|${cfg.campaignDir || ''}`;
  if (state.enemyCardsLoadedFor === cacheKey) return state.enemyCardsMarkdown || '';
  state.enemyCardsLoadedFor = cacheKey;
  state.enemyCardsMarkdown = '';
  if (!cfg.ghToken || !Array.isArray(state.repoAssets) || state.repoAssets.length === 0) return '';
  const asset = state.repoAssets.find((a) => /enemy|monster|bestiary|state_card|encounter/i.test(a.path) && /\.md$/i.test(a.path));
  if (!asset) return '';
  try {
    let b64 = state.assetCache[asset.sha];
    if (!b64 && typeof ghGetBlobBase64 === 'function') {
      b64 = await ghGetBlobBase64(cfg, asset.sha);
      state.assetCache[asset.sha] = b64;
    }
    if (b64 && typeof decodeBase64Utf8 === 'function') {
      state.enemyCardsMarkdown = decodeBase64Utf8(b64).slice(0, 4500);
    }
  } catch (_) {}
  return state.enemyCardsMarkdown;
}

async function prepareEngineCombatTurn(actionText, rollObj, allQueueResults = []) {
  const engineLog = [];
  const engineRollLines = [];
  let enginePlayerHpDelta = 0;
  let engineKillXp = 0;
  let potionAutoDeducted = false;
  const combat = state.combatState;
  const wasInCombat = Boolean(combat && combat.active);
  const playerName = String(state.characterName || 'Adventurer').trim();
  const rollLabel = String(rollObj?.label || '').toLowerCase();
  const combinedAct = `${actionText || ''} ${rollObj?.label || ''}`.toLowerCase();
  const isHealRoll = Boolean(rollObj && (
    /\bhealing\b|\bsecond\s*wind\b|\bhit\s*die\b|\bpotion\b/i.test(rollLabel) ||
    (Number(rollObj.sides) !== 20 && /\bpotion\b|\bsecond\s*wind\b|\bheal\b/i.test(combinedAct))
  ));
  if (isHealRoll) {
    const healAmt = Math.max(0, Number(rollObj.total) || 0);
    if (healAmt > 0 && state.parsedChar?.hp !== null && state.parsedChar?.maxHp !== null) {
      const oldHp = state.parsedChar.hp;
      state.parsedChar.hp = Math.min(state.parsedChar.maxHp, oldHp + healAmt);
      enginePlayerHpDelta += (state.parsedChar.hp - oldHp);
      if (typeof mutateCharFile === 'function' && typeof replaceStatInMarkdown === 'function') {
        mutateCharFile('state', (md) => replaceStatInMarkdown(md, '(?:Current\\s+)?HP|Hit\\s*Points', `${state.parsedChar.hp} / ${state.parsedChar.maxHp}`));
      }
      const healMsg = `${playerName} healed +${state.parsedChar.hp - oldHp} HP (${oldHp} -> ${state.parsedChar.hp})`;
      engineRollLines.push(healMsg);
      engineLog.push(`${healMsg}.`);
    }
    if (/\bpotion\b/i.test(combinedAct) && adjustInventoryItemCount('Potion of Healing', -1)) {
      potionAutoDeducted = true;
      engineRollLines.push(`${playerName} consumed 1 Potion of Healing`);
      engineLog.push(`${playerName} consumed 1 Potion of Healing.`);
    }
  }
  if (!combat || !combat.active || !Array.isArray(combat.enemies) || combat.enemies.length === 0) {
    if ((potionAutoDeducted || enginePlayerHpDelta !== 0) && typeof renderCharacterUI === 'function') renderCharacterUI(state.parsedChar);
    return { engineLog, engineRollLines, enginePlayerHpDelta, engineKillXp, potionAutoDeducted, displayRound: 0, combatEndedNow: false, wasInCombat };
  }
  const econ = ensureCombatEconomy();
  const isInitRoll = Boolean(rollObj && /\binitiative\b/.test(rollLabel));
  const queueItems = Array.isArray(allQueueResults) && allQueueResults.length > 0
    ? allQueueResults
    : (rollObj ? [{ purpose: rollObj.chainedAttack ? 'damage' : (rollObj.isAttack ? 'attack' : 'other'), roll: rollObj }] : []);
  const hasAnyDamageOrAttackInQueue = queueItems.some((qr) => qr?.roll?.chainedAttack || isDamageRollLabel(qr?.roll?.label, qr?.purpose, qr?.roll?.isAttack) || qr?.purpose === 'attack');
  const isAoeSpellRoll = !isHealRoll && !queueItems.some((qr) => qr?.roll?.chainedAttack) && Boolean(rollObj && Number(rollObj.sides) !== 20 && /\b(burning\s*hands|fireball|thunderwave|shatter|cone\s*of\s*cold|lightning\s*bolt|ice\s*storm|spirit\s*guardians|breathe|aoe|all\s+enemies|pack|group)\b/i.test(combinedAct));
  const isBonusHeal = isHealRoll && isBonusActionText(combinedAct);
  const isEndTurnCmd = !rollObj && /\b(end\s*turn|hold\s*position|wait)\b/i.test(String(actionText || ''));
  const isMainNoRollAction = !rollObj && /\b(dodge|disengage|dash|cast\s+mage\s+armor|faerie\s*fire|darkness|shadow\s*blade|mirror\s*image|blur)\b/i.test(String(actionText || '')) && !isBonusActionText(actionText);
  const isReactionOnlyAction = !rollObj && /\bcast\s+shield\b|\bshield\s+reaction\b|\buse\s+shield\b/i.test(String(actionText || ''));
  if (actionText) {
    const matched = findTargetEnemyFromText(actionText, combat.enemies);
    if (matched) combat.pendingTargetName = matched.name;
  }
  let dealtAnyPlayerDamage = false;
  let missedSingleAttack = false;
  let waitingForChainedDamage = false;
  let initRollTotal = rollObj?.total;
  const initStep = queueItems.find((qr) => qr?.purpose === 'initiative' || /\binitiative\b/i.test(qr?.roll?.label || ''));
  if (initStep?.roll) initRollTotal = initStep.roll.total;
  const combinedCharMd = typeof getCombinedCharacterMarkdown === 'function' ? getCombinedCharacterMarkdown() : '';

  if (!isHealRoll) {
    for (const qr of queueItems) {
      const r = qr?.roll;
      if (!r || qr.purpose === 'initiative' || /\binitiative\b/i.test(r.label || '')) continue;
      const rLabel = String(r.label || '');
      const isChained = Boolean(r.chainedAttack);
      const isDmg = isChained || isDamageRollLabel(rLabel, qr.purpose, r.isAttack);
      const isAtkMiss = !isChained && (r.isAttack || qr.purpose === 'attack') && r.hit === false;
      const isAtkHit = !isChained && (r.isAttack || qr.purpose === 'attack') && r.hit === true;
      if (isAtkMiss) {
        missedSingleAttack = true;
        const mL = `${playerName} ${rLabel}: ${r.total} vs AC ${r.dc || getPrimaryEnemyAC()} — Miss!`;
        engineRollLines.push(mL);
        engineLog.push(mL);
        continue;
      }
      if (isAtkHit) {
        waitingForChainedDamage = true;
        continue;
      }
      if (isChained) {
        const ca = r.chainedAttack;
        const caAc = ca.targetAc || ca.dc || getPrimaryEnemyAC();
        engineLog.push(`${playerName} rolled ${ca.label}: ${ca.total} vs AC ${caAc} — ${ca.isCrit ? 'CRITICAL HIT!' : 'Hit!'}`);
      }
      if (isDmg && isAoeSpellRoll) {
        dealtAnyPlayerDamage = true;
        const dmg = Math.max(0, Math.floor(Number(r.total) || 0));
        const saveDc = getSpellSaveDC(combinedCharMd);
        combat.enemies.filter((e) => !isEnemyOutOfFight(e)).forEach((target) => {
          const oldHp = Number(target.hp) || 0;
          const svMod = Number.isFinite(Number(target.dex_mod)) ? Number(target.dex_mod) : (Number.isFinite(Number(target.init_mod)) ? Number(target.init_mod) : 1);
          const sv = rollEngineD20(svMod, 'normal');
          const saved = sv.total >= saveDc;
          const taken = saved ? Math.max(1, Math.floor(dmg / 2)) : dmg;
          target.hp = Math.max(0, oldHp - taken);
          const statusNote = target.hp <= 0 ? ' — Defeated!' : '';
          if (target.hp <= 0) {
            target.status = 'Defeated';
            target.intent = '';
            if (!target.xpAwarded) { target.xpAwarded = true; engineKillXp += Math.max(0, Number(target.xp) || 50); }
          }
          const dmgLine = `${playerName} ${rLabel} (${target.name} DEX Save ${sv.total} vs DC ${saveDc}: ${saved ? 'Saved, half' : 'Failed'}) -> ${taken} dmg (HP: ${oldHp} -> ${target.hp}${statusNote})`;
          engineRollLines.push(dmgLine);
          engineLog.push(dmgLine);
          engineLog.push(target.hp <= 0 ? `CONFIRMED KILL: ${target.name} is DEAD.` : `STILL ALIVE: ${target.name} has ${target.hp}/${target.max_hp} HP remaining.`);
        });
      } else if (isDmg) {
        dealtAnyPlayerDamage = true;
        let dmg = Math.max(0, Math.floor(Number(r.total) || 0));
        const target = findTargetEnemyFromText(combat.pendingTargetName || actionText, combat.enemies);
        if (target) {
          if (!r.chainedAttack && /\btoll\s*the\s*dead\b/i.test(`${rLabel} ${actionText}`)) {
            const saveDc = getSpellSaveDC(combinedCharMd);
            const wisMod = Number.isFinite(Number(target.wis_mod)) ? Number(target.wis_mod) : 0;
            const sv = rollEngineD20(wisMod, 'normal');
            const saved = sv.total >= saveDc;
            const svLine = `Auto Roll — ${target.name} WIS Save: d20 (${sv.raw})${wisMod >= 0 ? ` + ${wisMod}` : ` - ${Math.abs(wisMod)}`} = ${sv.total} vs DC ${saveDc} — ${saved ? 'Saved (0 dmg)!' : 'Failed!'}`;
            engineRollLines.push(svLine);
            engineLog.push(svLine);
            if (saved) dmg = 0;
          }
          if (dmg > 0 && target.attitude === 'unaware') target.attitude = 'hostile';
          const oldHp = Number(target.hp) || 0;
          const wasCursed = /\bcursed\b/i.test(target.status || '');
          const usedBooming = (Array.isArray(r.riders) && r.riders.some((rd) => rd.id === 'booming')) || /\bbooming\s*blade\b/i.test(`${r.chainedAttack?.label || ''} ${actionText}`);
          target.hp = Math.max(0, oldHp - dmg);
          const statusNote = target.hp <= 0 ? ' — Defeated!' : '';
          if (target.hp > 0 && usedBooming && !/booming\s*sheath/i.test(target.status || '')) {
            target.status = (target.status && target.status !== 'Active') ? `${target.status}, Booming Sheath` : 'Booming Sheath';
          }
          if (target.hp <= 0) {
            target.status = 'Defeated';
            target.intent = '';
            if (!target.xpAwarded) { target.xpAwarded = true; engineKillXp += Math.max(0, Number(target.xp) || 50); }
            if (wasCursed && state.parsedChar?.hp !== null && state.parsedChar?.maxHp !== null) {
              const healM = combinedCharMd.match(/Hexblade'?s?\s*Curse[^\n]*?heal\s*(\d+)/i);
              const curseHeal = healM ? Number(healM[1]) : 7;
              const oldP = state.parsedChar.hp;
              state.parsedChar.hp = Math.min(state.parsedChar.maxHp, oldP + curseHeal);
              enginePlayerHpDelta += (state.parsedChar.hp - oldP);
              if (typeof mutateCharFile === 'function' && typeof replaceStatInMarkdown === 'function') {
                mutateCharFile('state', (md) => replaceStatInMarkdown(md, '(?:Current\\s+)?HP|Hit\\s*Points', `${state.parsedChar.hp} / ${state.parsedChar.maxHp}`));
              }
              const hLine = `Hexblade's Curse harvested ${target.name}: ${playerName} healed +${state.parsedChar.hp - oldP} HP (${oldP} -> ${state.parsedChar.hp})`;
              engineRollLines.push(hLine);
              engineLog.push(hLine);
            }
          }
          const ca = r.chainedAttack;
          const caAc = ca ? (ca.targetAc || ca.dc || getPrimaryEnemyAC()) : null;
          const hitTag = ca ? `${ca.label} (${ca.total} vs AC ${caAc}) ` : '';
          const bdParts = [`Die ${r.raw ?? dmg}`];
          if (r.mod) bdParts.push(`Mod ${r.mod > 0 ? `+${r.mod}` : r.mod}`);
          if (Array.isArray(r.riders) && r.riders.length > 0) r.riders.forEach((rd) => bdParts.push(`${rd.name} +${rd.total}`));
          if (r.bonus && r.bonus.total) bdParts.push(`${r.bonus.label} +${r.bonus.total}`);
          const dmgLine = `${playerName} ${hitTag}Damage -> ${target.name}: ${dmg} dmg [${bdParts.join(' + ')}] (HP: ${oldHp} -> ${target.hp}${statusNote})`;
          engineRollLines.push(dmgLine);
          engineLog.push(dmgLine);
          if (target.hp > 0 && r?.bonus?.effect) {
            const dcVal = Number(r.bonus.saveDc) || 13;
            const svStat = r.bonus.saveStat || 'STR';
            const svMod = Number.isFinite(Number(target.str_mod)) ? Number(target.str_mod) : 0;
            const sv = rollEngineD20(svMod, 'normal');
            const failed = sv.total < dcVal;
            if (failed) target.status = r.bonus.effect;
            const svLine = `${r.bonus.name}: ${target.name} ${svStat} Save d20 (${sv.raw})${svMod >= 0 ? ` + ${svMod}` : ` - ${Math.abs(svMod)}`} = ${sv.total} vs DC ${dcVal} — ${failed ? `Failed! ${target.name} is ${r.bonus.effect}!` : 'Saved!'}`;
            engineRollLines.push(svLine);
            engineLog.push(svLine);
          }
          engineLog.push(target.hp <= 0 ? `CONFIRMED KILL: ${target.name} is DEAD.` : `STILL ALIVE: ${target.name} has ${target.hp}/${target.max_hp} HP remaining.`);
        } else {
          const ca = r.chainedAttack;
          const caAc = ca ? (ca.targetAc || ca.dc || getPrimaryEnemyAC()) : null;
          const hitTag = ca ? `${ca.label} (${ca.total} vs AC ${caAc}) ` : '';
          const followLine = `${playerName} ${hitTag}Damage: ${dmg} dmg (Target already defeated)`;
          engineRollLines.push(followLine);
          engineLog.push(followLine);
        }
      }
    }
  }

  if (combat.enemies.every((e) => isEnemyOutOfFight(e))) {
    const displayRound = Math.max(1, Number(combat.round) || 1);
    combat.active = false;
    combat.awaitingInitiative = false;
    state.vexAdvantage = false;
    Object.assign(econ, {
      phase: 'story', actionsRemaining: 1, actionUsed: false, actionSurgeUsed: false,
      bonusActionUsed: false, reactionUsed: false, sneakAttackUsedThisTurn: false,
      boomingBladeUsedThisTurn: false, tempAcBonus: 0, tempAcExpiresAtTurnStart: false,
      tempAcSource: '', dodging: false, disengaged: false
    });
    engineLog.push('ALL ENEMIES OUT OF COMBAT! Combat ended — return to Story Mode (combat.active: false).');
    if (typeof renderCharacterUI === 'function') renderCharacterUI(state.parsedChar);
    if (typeof renderCombatTrackerUI === 'function') renderCombatTrackerUI();
    return { engineLog, engineRollLines, enginePlayerHpDelta, engineKillXp, potionAutoDeducted, displayRound, combatEndedNow: true, wasInCombat };
  }

  if (combat.awaitingInitiative && !initStep && !isInitRoll) {
    return { engineLog, engineRollLines, enginePlayerHpDelta, engineKillXp, potionAutoDeducted, displayRound: 0, combatEndedNow: false, wasInCombat };
  }
  if (initStep || isInitRoll) {
    combat.awaitingInitiative = false;
    state.initiativeBoard = buildEnemyInitBoard(combat.enemies, initRollTotal ?? 12);
    combat.round = 1;
    combat.roundActorsActed = [];
    state.initiativeBoard.forEach((b) => {
      if (!b.isPlayer) engineRollLines.push(`${b.name} Initiative${b.initMode ? ` (${b.initMode})` : ''}: d20 (${b.rawRoll}) ${b.initMod >= 0 ? `+ ${b.initMod}` : `- ${Math.abs(b.initMod)}`} = ${b.initiative}`);
    });
    engineRollLines.push(`${playerName} Initiative: ${initRollTotal}`);
    engineLog.push(`Initiative Order locked: ${state.initiativeBoard.map((b) => `${b.name} (${b.initiative})`).join(' -> ')}`);
  }

  const actionsLeft = Number.isFinite(Number(econ.actionsRemaining)) ? Number(econ.actionsRemaining) : (econ.actionUsed ? 0 : 1);
  const bonusActionKeepsTurn = isBonusHeal && actionsLeft > 0;
  const hasActionSurgeLeft = !(initStep || isInitRoll) && !isEndTurnCmd && actionsLeft > 0;
  const heldByManualEnd = Boolean(state.manualEndTurn) && !(initStep || isInitRoll) && !isEndTurnCmd;
  const onlyInitNoAction = (initStep || isInitRoll) && !dealtAnyPlayerDamage && !missedSingleAttack && !hasAnyDamageOrAttackInQueue;
  const shouldStepQueue = !isReactionOnlyAction && !bonusActionKeepsTurn && !hasActionSurgeLeft && !heldByManualEnd && !waitingForChainedDamage && (onlyInitNoAction || dealtAnyPlayerDamage || missedSingleAttack || isEndTurnCmd || isMainNoRollAction || isHealRoll || hasAnyDamageOrAttackInQueue);
  const displayRound = Math.max(1, Number(combat.round) || 1);
  if (!shouldStepQueue) {
    if (isReactionOnlyAction) engineLog.push(`${playerName} reacted with Shield (AC ${getEffectiveAc()} until start of next turn).`);
    else if (bonusActionKeepsTurn) engineLog.push(`${playerName} used a Bonus Action and still has Action ${actionsLeft}/1 remaining.`);
    else if (heldByManualEnd) engineLog.push(`${playerName} resolved this step (Hold Turn ON — enemies wait until you click End Turn).`);
    else if (hasActionSurgeLeft && (dealtAnyPlayerDamage || missedSingleAttack || isMainNoRollAction)) engineLog.push(`${playerName} still has Action ${actionsLeft}/1 remaining — enemies wait.`);
    if (typeof renderCharacterUI === 'function') renderCharacterUI(state.parsedChar);
    if (typeof renderCombatTrackerUI === 'function') renderCombatTrackerUI();
    return { engineLog, engineRollLines, enginePlayerHpDelta, engineKillXp, potionAutoDeducted, displayRound, combatEndedNow: false, wasInCombat };
  }

  if (!Array.isArray(state.initiativeBoard) || state.initiativeBoard.length === 0) {
    const autoInit = rollEngineD20(getPlayerInitMod(), 'normal');
    state.initiativeBoard = buildEnemyInitBoard(combat.enemies, autoInit.total);
    combat.round = Math.max(1, Number(combat.round) || 1);
  }
  const board = state.initiativeBoard;
  const acted = new Set(Array.isArray(combat.roundActorsActed) ? combat.roundActorsActed : []);
  let idx = onlyInitNoAction ? 0 : (board.findIndex((b) => b.isPlayer) + 1);
  if (!onlyInitNoAction) acted.add('player');
  let steps = 0;
  const maxSteps = board.length * 2 + 2;

  while (steps < maxSteps) {
    steps++;
    if (idx >= board.length) {
      idx = 0;
      combat.round = (Number(combat.round) || 1) + 1;
      acted.clear();
      engineLog.push(`--- Round ${combat.round} Begins ---`);
    }
    const slot = board[idx];
    if (!slot) break;
    if (slot.isPlayer) {
      combat.current_turn = slot.name;
      combat.roundActorsActed = Array.from(acted);
      const expiredSource = clearTurnStartTempAc();
      if (expiredSource) engineLog.push(`${expiredSource} expired at the start of ${playerName}'s turn (AC returns to ${getEffectiveAc()}).`);
      Object.assign(econ, {
        phase: 'player_turn', actionsRemaining: 1, actionUsed: false, actionSurgeUsed: false,
        bonusActionUsed: false, sneakAttackUsedThisTurn: false, boomingBladeUsedThisTurn: false,
        movementUsed: false, dodging: false, disengaged: false
      });
      break;
    }
    const enemy = combat.enemies.find((e) => e.name.toLowerCase() === slot.name.toLowerCase());
    if (!enemy || isEnemyOutOfFight(enemy)) { idx++; continue; }
    acted.add(enemy.name.toLowerCase());
    acted.add(enemy.name.split(/\s+/)[0].toLowerCase());
    if (/booming\s*sheath/i.test(enemy.status || '')) {
      const bbDice = getCantripDiceCount(getCharacterLevel());
      engineLog.push(`[Round ${combat.round}] ${enemy.name} has Booming Sheath active (${bbDice}d8 thunder if it willingly moves).`);
      enemy.status = enemy.status.replace(/,?\s*booming\s*sheath/i, '').trim() || 'Active';
    }
    if (enemy.attitude === 'unaware' || (hasHiddenCondition() && !dealtAnyPlayerDamage && !missedSingleAttack)) {
      engineLog.push(`[R${combat.round}] ${enemy.name} has not spotted ${playerName} (Hidden) and scans the area.`);
      idx++;
      continue;
    }
    if (enemy.attitude === 'fighting_enemies') {
      engineLog.push(`[R${combat.round}] ${enemy.name} is locked in a brawl with nearby creatures instead of attacking ${playerName}.`);
      idx++;
      continue;
    }
    const wasSapped = /\bsapped\b/i.test(enemy.status || '');
    if (wasSapped) enemy.status = enemy.status.replace(/\bsapped\b[,\s]*/i, '').trim() || 'Active';
    const hasDisadv = Boolean(econ.dodging) || wasSapped || /\b(restrained|poisoned|frightened|blinded)\b/i.test(enemy.status || '');
    if (/\bprone\b/i.test(enemy.status || '')) {
      enemy.status = 'Active';
      engineLog.push(`[Round ${combat.round}] ${enemy.name} stands up from Prone.`);
    }
    const atkMod = Number.isFinite(Number(enemy.atk_mod)) ? Number(enemy.atk_mod) : 3;
    const atk = rollEngineD20(atkMod, hasDisadv ? 'disadvantage' : 'normal');
    const disadvNote = hasDisadv ? ' (Disadv)' : '';
    let shieldBlockedThisHit = false;
    const currentEffectiveAc = getEffectiveAc();
    const canTriggerShield = !atk.isCrit && !atk.isFumble && atk.total >= currentEffectiveAc && atk.total < currentEffectiveAc + 5 && !econ.reactionUsed && (state.parsedChar?.hp === null || state.parsedChar?.hp > 0) && characterKnowsShield() && Boolean(getSpellSlotResource(1, false));
    if (canTriggerShield) {
      if (typeof endBusyState === 'function') await endBusyState();
      const choseShield = await promptShieldReactionModal(enemy.name, atk.total, currentEffectiveAc);
      if (typeof beginBusyState === 'function') await beginBusyState('Resolving Outcome...', 'Updating combat & consulting Dungeon Master', 'combat');
      if (choseShield) {
        const shieldRes = castShieldReaction(false);
        if (shieldRes.ok) {
          shieldBlockedThisHit = true;
          const sNote = `${playerName} cast Shield (Reaction)! AC boosted +5 -> ${shieldRes.effectiveAc} (spent 1× ${shieldRes.slot.resourceName}, ${shieldRes.slot.current}/${shieldRes.slot.max} left).`;
          engineRollLines.push(sNote);
          engineLog.push(sNote);
        }
      }
    }
    const outcome = resolveIncomingAttack(atk.total, atk.isCrit, atk.isFumble, enemy.dmg_dice || '1d6+2');
    const acLabel = econ.tempAcBonus > 0 ? `${outcome.effectiveAc} (${econ.tempAcSource || 'Shield'})` : `${outcome.effectiveAc}`;
    if (outcome.hit) {
      const oldHp = state.parsedChar?.hp;
      if (oldHp !== null && oldHp !== undefined) {
        state.parsedChar.hp = Math.max(0, oldHp - outcome.damageDealt);
        enginePlayerHpDelta -= (oldHp - state.parsedChar.hp);
        if (state.parsedChar.maxHp !== null && typeof mutateCharFile === 'function' && typeof replaceStatInMarkdown === 'function') {
          mutateCharFile('state', (md) => replaceStatInMarkdown(md, '(?:Current\\s+)?HP|Hit\\s*Points', `${state.parsedChar.hp} / ${state.parsedChar.maxHp}`));
        }
      }
      const line = `[R${combat.round}] ${enemy.name} Attack${disadvNote}: d20 (${atk.rolls.join(',')}) + ${atkMod} = ${atk.total} vs AC ${acLabel} — Hit!${outcome.critNote} Damage: ${outcome.damageDealt} (${outcome.dmgRoll.expr})${oldHp !== null && oldHp !== undefined ? ` | ${playerName} HP: ${oldHp} -> ${state.parsedChar.hp}` : ''}`;
      engineRollLines.push(line);
      engineLog.push(line);
    } else {
      const line = `[R${combat.round}] ${enemy.name} Attack${disadvNote}: d20 (${atk.rolls.join(',')}) + ${atkMod} = ${atk.total} vs AC ${acLabel} — Miss!${shieldBlockedThisHit ? ' Blocked by Shield!' : ''}`;
      engineRollLines.push(line);
      engineLog.push(line);
    }
    idx++;
  }
  if (state.parsedChar?.hp !== null && state.parsedChar?.hp <= 0) {
    engineLog.push(`WARNING: ${playerName} dropped to 0 HP and is unconscious! Next turn prompt MUST be a Death Saving Throw (d20, DC 10).`);
  }
  if (typeof renderCharacterUI === 'function') renderCharacterUI(state.parsedChar);
  if (typeof renderCombatTrackerUI === 'function') renderCombatTrackerUI();
  return { engineLog, engineRollLines, enginePlayerHpDelta, engineKillXp, potionAutoDeducted, displayRound, combatEndedNow: false, wasInCombat };
}

function applyGeminiCombatEvents(parsed, rollObj, actionText = '') {
  const incoming = parsed?.combat;
  const events = parsed?.combat_events || {};
  const prevActive = Boolean(state.combatState?.active);
  const safeRx = typeof escapeRegex === 'function' ? escapeRegex : (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const isPeacefulTurn =
    !/\b(attack|strike|slash|charge|kick|open|enter|step|cross|proceed|advance|ambush|throw|javelin|shoot|shout|challenge|burning\s*hands|scorching\s*ray|fire\s*bolt|toll\s*the\s*dead)\b/i.test(actionText || '') &&
    /\b(where\s+am\s+i|short\s+rest|long\s+rest|full\s+night'?s?\s+sleep|drink\s+(?:a\s+)?(?:healing\s+)?potion|potion\s+of\s+healing|loot|search|tend\s+(?:to\s+)?wounds|second\s+wind)\b/i.test(actionText || '');
  if (prevActive && (isPeacefulTurn || (incoming && incoming.active === false && state.combatState.enemies?.every((e) => isEnemyOutOfFight(e))))) {
    state.combatState.active = false;
    state.initiativeBoard = [];
    state.vexAdvantage = false;
    if (typeof renderCombatTrackerUI === 'function') renderCombatTrackerUI();
    return;
  }
  if (!prevActive && incoming && incoming.active && !isPeacefulTurn) {
    const enemies = (Array.isArray(incoming.enemies) ? incoming.enemies : [])
      .filter((e) => e && String(e.name || '').trim())
      .map((e) => {
        const maxHp = Math.max(1, Number(e.max_hp) || Number(e.hp) || 7);
        const hp = Math.max(1, Math.min(maxHp, Number(e.hp) || maxHp));
        return {
          name: String(e.name).trim(),
          ac: Math.max(5, Number(e.ac) || 12),
          hp,
          max_hp: maxHp,
          init_mod: Number.isFinite(Number(e.init_mod)) ? Number(e.init_mod) : 1,
          atk_mod: Number.isFinite(Number(e.atk_mod)) ? Number(e.atk_mod) : 3,
          dmg_dice: /^\d+d\d+/i.test(String(e.dmg_dice || '')) ? String(e.dmg_dice).trim() : '1d6+2',
          xp: Math.max(10, Number(e.xp) || 50),
          status: String(e.status || 'Active').trim(),
          attitude: String(e.attitude || 'hostile').trim(),
          intent: String(e.intent || '').trim(),
          xpAwarded: false
        };
      });
    if (enemies.length > 0) {
      if (typeof saveSectionCheckpoint === 'function') {
        saveSectionCheckpoint(`Before Combat: ${document.getElementById('scene-location')?.textContent?.trim() || 'Encounter'}`);
      }
      const isInitTurn = Boolean(rollObj && /\binitiative\b/i.test(String(rollObj.label || '')));
      state.combatState = {
        active: true,
        awaitingInitiative: !isInitTurn,
        round: 1,
        current_turn: state.characterName || 'Player',
        roundActorsActed: [],
        pendingTargetName: enemies[0].name,
        enemies,
        economy: ensureCombatEconomy()
      };
      if (isInitTurn) {
        state.initiativeBoard = buildEnemyInitBoard(enemies, rollObj.total);
        state.combatState.awaitingInitiative = false;
      }
      if (typeof renderCombatTrackerUI === 'function') renderCombatTrackerUI();
      return;
    }
  }
  if (!state.combatState?.active) return;
  if (Array.isArray(incoming?.enemies)) {
    incoming.enemies.forEach((inc) => {
      const m = state.combatState.enemies.find((e) => e.name.toLowerCase() === String(inc?.name || '').trim().toLowerCase());
      if (m && !isEnemyOutOfFight(m)) {
        if (inc.intent) m.intent = String(inc.intent).trim();
        if (inc.attitude) m.attitude = String(inc.attitude).trim();
      }
    });
  }
  if (Array.isArray(events.spawn_enemies)) {
    events.spawn_enemies.forEach((se) => {
      if (!se || !se.name || state.combatState.enemies.some((e) => e.name.toLowerCase() === String(se.name).trim().toLowerCase())) return;
      const maxHp = Math.max(1, Number(se.max_hp) || Number(se.hp) || 7);
      const added = {
        name: String(se.name).trim(),
        ac: Math.max(5, Number(se.ac) || 12),
        hp: maxHp,
        max_hp: maxHp,
        init_mod: Number.isFinite(Number(se.init_mod)) ? Number(se.init_mod) : 1,
        atk_mod: Number.isFinite(Number(se.atk_mod)) ? Number(se.atk_mod) : 3,
        dmg_dice: /^\d+d\d+/i.test(String(se.dmg_dice || '')) ? String(se.dmg_dice).trim() : '1d6+2',
        xp: Math.max(10, Number(se.xp) || 50),
        status: String(se.status || 'Active').trim(),
        attitude: String(se.attitude || 'hostile').trim(),
        intent: String(se.intent || '').trim(),
        xpAwarded: false
      };
      state.combatState.enemies.push(added);
      const r = rollEngineD20(added.init_mod, 'normal');
      state.initiativeBoard = Array.isArray(state.initiativeBoard) ? state.initiativeBoard : [];
      state.initiativeBoard.push({ name: added.name, initiative: r.total, initMod: added.init_mod, rawRoll: r.raw, isPlayer: false });
      state.initiativeBoard.sort((a, b) => (b.initiative - a.initiative) || (b.initMod - a.initMod));
    });
  }
  const findEnemyByName = (query) => {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return null;
    const enemies = state.combatState.enemies || [];
    return enemies.find((e) => e.name.toLowerCase() === q) || enemies.find((e) => new RegExp(`\\b${safeRx(q)}\\b`, 'i').test(e.name)) || enemies.find((e) => e.name.toLowerCase().includes(q)) || null;
  };
  if (Array.isArray(events.damage_enemies)) {
    events.damage_enemies.forEach((de) => {
      if (!de || !de.target) return;
      const t = findEnemyByName(de.target);
      if (t && !isEnemyOutOfFight(t)) {
        const dmg = Math.max(0, Number(de.damage) || 0);
        t.hp = Math.max(0, (Number(t.hp) || 0) - dmg);
        if (t.hp <= 0) { t.status = 'Defeated'; t.intent = ''; }
        else if (dmg > 0 && /^active$/i.test(t.status || '')) t.status = 'Wounded';
      }
    });
  }
  if (Array.isArray(events.remove_enemies)) {
    events.remove_enemies.forEach((rN) => {
      const t = findEnemyByName(rN);
      if (t && !isEnemyOutOfFight(t)) {
        t.hp = 0;
        t.status = /\b(flee|fled|escap|retreat)\b/i.test(parsed.narrative || '') ? 'Fled' : 'Left Behind';
        t.intent = '';
      }
    });
  }
  if (Array.isArray(events.apply_statuses)) {
    events.apply_statuses.forEach((st) => {
      const t = findEnemyByName(st?.target);
      if (t && st.status) {
        t.status = String(st.status).trim();
        if (isEnemyOutOfFight(t)) t.intent = '';
      }
    });
  }
  if (state.combatState.enemies.every((e) => isEnemyOutOfFight(e))) {
    state.combatState.active = false;
    state.initiativeBoard = [];
    state.vexAdvantage = false;
  }
  if (typeof renderCombatTrackerUI === 'function') renderCombatTrackerUI();
}

function applyRestAndConditionRules(actionText, dmNarrative = '') {
  let changed = false;
  const act = String(actionText || '');
  const nar = String(dmNarrative || '');
  if (/\bmage\s+armor\b/i.test(act) && state.parsedChar?.ac !== null) {
    const mageAc = 13 + getPlayerInitMod() + (state.shieldEquipped ? 2 : 0);
    if (mageAc > Number(state.parsedChar.ac)) {
      state.parsedChar.ac = mageAc;
      if (typeof mutateCharFile === 'function' && typeof replaceStatInMarkdown === 'function') {
        mutateCharFile('state', (m) => replaceStatInMarkdown(m, 'AC|Armor\\s*Class|Defense', String(mageAc)));
      }
      if (typeof appendSystemMessage === 'function') appendSystemMessage(`Mage Armor active — AC increased to ${mageAc}.`, 'success');
      changed = true;
    }
  }
  if (/\b(?:have|equip|strap|ready|draw|use)\s+(?:his|my|the)?\s*shield\b|\bshield\s+out\b/i.test(act) && !/\bcast\s+shield\b/i.test(act)) {
    if (setPhysicalShieldEquipped(true, true)) changed = true;
  } else if (/\b(?:stow|drop|sheathe|remove|unequip)\s+(?:his|my|the)?\s*shield\b/i.test(act)) {
    if (setPhysicalShieldEquipped(false, true)) changed = true;
  }

  if (state.combatState?.active) return changed;
  const isLongRest = /\blong\s+rest\b|\bfull\s+night'?s?\s+sleep\b|\bsleep\s+(?:for\s+the\s+night|until\s+(?:morning|dawn))\b|\bcamp\s+for\s+the\s+night\b|\brestore\s+all\s+spell\s+slots\b/i.test(act) || /\b(?:completes?|finishes?|after)\s+(?:a\s+|an\s+)?(?:long\s+rest|full\s+night'?s?\s+sleep)\b/i.test(nar);
  const isShortRest = !isLongRest && (/\bshort\s+rest\b|\btake\s+a\s+breather\b|\brest\s+for\s+(?:an\s+)?hour\b/i.test(act) || /\b(?:completes?|finishes?|after)\s+(?:a\s+)?short\s+rest\b/i.test(nar));
  if (!isLongRest && !isShortRest) return changed;
  const combChar = typeof getCombinedCharacterMarkdown === 'function' ? getCombinedCharacterMarkdown() : '';
  const parsed = combChar && typeof parseCharacterMarkdown === 'function' ? parseCharacterMarkdown(combChar) : state.parsedChar;
  const rawLines = combChar.split('\n');
  const curHpBeforeRest = state.parsedChar?.hp ?? parsed?.hp ?? null;
  const maxHpRest = state.parsedChar?.maxHp ?? parsed?.maxHp ?? null;
  if (isLongRest && maxHpRest !== null && curHpBeforeRest !== maxHpRest) {
    state.parsedChar.hp = maxHpRest;
    if (typeof mutateCharFile === 'function' && typeof replaceStatInMarkdown === 'function') {
      mutateCharFile('state', (m) => replaceStatInMarkdown(m, '(?:Current\\s+)?HP|Hit\\s*Points', `${maxHpRest} / ${maxHpRest}`));
    }
    if (typeof appendSystemMessage === 'function') appendSystemMessage(`Long Rest complete: HP restored to ${maxHpRest}/${maxHpRest} and all resources recharged.`, 'success');
    changed = true;
  } else if (isShortRest && maxHpRest !== null && curHpBeforeRest !== null && curHpBeforeRest < maxHpRest) {
    const hitDieRes = (state.parsedChar.resources || []).find((r) => /\bhit\s*di(?:e|ce)\b/i.test(r.name) && r.cur > 0);
    const hdMatch = combChar.match(/Hit\s*Dice[^\n]*?\b1?d(6|8|10|12)\b/i);
    const hdSides = hdMatch ? Number(hdMatch[1]) : (/wizard|sorcerer/i.test(parsed?.subtitle || '') ? 6 : /fighter|paladin|ranger/i.test(parsed?.subtitle || '') ? 10 : 8);
    const conMatch = combChar.match(/\bCON\b[^\n\d+-]{0,10}([+-]\d+)/i);
    const conMod = conMatch ? Number(conMatch[1]) : 1;
    let curHp = curHpBeforeRest;
    let diceSpent = 0;
    let totalHealed = 0;
    const maxSpend = hitDieRes ? hitDieRes.cur : 1;
    while (curHp < maxHpRest && diceSpent < maxSpend) {
      const heal = Math.max(1, Math.floor(Math.random() * hdSides) + 1 + conMod);
      const before = curHp;
      curHp = Math.min(maxHpRest, curHp + heal);
      totalHealed += (curHp - before);
      diceSpent++;
    }
    if (totalHealed > 0) {
      state.parsedChar.hp = curHp;
      if (typeof mutateCharFile === 'function' && typeof replaceStatInMarkdown === 'function') {
        mutateCharFile('state', (m) => replaceStatInMarkdown(m, '(?:Current\\s+)?HP|Hit\\s*Points', `${curHp} / ${maxHpRest}`));
        if (hitDieRes && typeof replaceResourceInMarkdown === 'function') {
          hitDieRes.cur = Math.max(0, hitDieRes.cur - diceSpent);
          mutateCharFile('state', (m) => replaceResourceInMarkdown(m, hitDieRes.name, hitDieRes.cur, hitDieRes.max));
        }
      }
      if (typeof appendSystemMessage === 'function') appendSystemMessage(`Short Rest: spent ${diceSpent}d${hdSides} Hit Die and recovered +${totalHealed} HP (${curHp}/${maxHpRest}).`, 'success');
      changed = true;
    }
  }
  (state.parsedChar?.resources || parsed?.resources || []).forEach((res) => {
    const nameLower = String(res.name || '').toLowerCase();
    const resLine = rawLines.find((l) => l.toLowerCase().includes(nameLower)) || '';
    const markedShortRest = /\bshort\s*rest\b/i.test(resLine);
    const markedLongRest = /\blong\s*rest\b/i.test(resLine) || (/\b(1st|2nd|3rd|4th|5th|6th|7th|8th|9th)\b/i.test(nameLower) && !/\bpact\b/i.test(nameLower));
    const isShortRestPool = !markedLongRest && (markedShortRest || /\b(superiority|pact|ki|focus|channel\s*divinity|second\s*wind|arcane\s*recovery|bardic\s*inspiration|wild\s*shape|war\s*priest|bladesong|action\s*surge|hexblade'?s?\s*curse)\b/i.test(nameLower));
    if ((isLongRest || isShortRestPool) && res.cur < res.max) {
      res.cur = res.max;
      if (typeof mutateCharFile === 'function' && typeof replaceResourceInMarkdown === 'function') {
        mutateCharFile('state', (m) => replaceResourceInMarkdown(m, res.name, res.max, res.max));
      }
      changed = true;
    }
  });
  if (state.combatState?.economy) {
    Object.assign(state.combatState.economy, {
      dodging: false, disengaged: false, actionsRemaining: 1, actionUsed: false,
      actionSurgeUsed: false, bonusActionUsed: false, reactionUsed: false,
      sneakAttackUsedThisTurn: false, boomingBladeUsedThisTurn: false,
      tempAcBonus: 0, tempAcExpiresAtTurnStart: false, tempAcSource: '', movementUsed: false
    });
  }
  return changed;
}

function dropConcentration(reasonText = 'Concentration ended.') {
  if (!state.concentrationSpell) return false;
  state.concentrationSpell = '';
  if (typeof renderConcentrationUI === 'function') renderConcentrationUI();
  if (typeof saveCampaignMemory === 'function') saveCampaignMemory();
  if (reasonText && typeof appendSystemMessage === 'function') appendSystemMessage(reasonText, 'warn');
  return true;
}

function applyConcentrationAndDeathSaveRules(actionText, dmResult, rollObj, prevHpBeforeTurn = null) {
  const narrative = String(dmResult?.narrative || '');
  const act = String(actionText || '');
  const combined = `${act} ${narrative}`;
  const curHp = state.parsedChar?.hp;
  if (curHp !== null && curHp !== undefined && Number(curHp) <= 0) {
    if (state.concentrationSpell) state.concentrationSpell = '';
  } else if (/\b(?:drop|end|release|cancel)\s+concentration\b/i.test(act) || /\b(?:concentration|hex)\s+(?:is\s+|was\s+)?(?:broken|lost|ended|dropped|shatters|unravels)\b/i.test(narrative)) {
    state.concentrationSpell = '';
  } else if (/\b(?:malevolent|invisible|cast|shift)?\s*hex\b/i.test(act)) {
    state.concentrationSpell = 'Hex';
  } else if (/\bfaerie\s*fire\b/i.test(act)) {
    state.concentrationSpell = 'Faerie Fire';
  } else {
    const cM = combined.match(/\b(?:concentrat(?:e|ing|ion)\s+(?:on|upon)|casts?)\s+(?:the\s+spell\s+)?([A-Z][A-Za-z'’]+(?:\s+(?:of|the|and|[A-Z][A-Za-z'’]+)){0,3})/);
    const spN = cM ? cM[1].replace(/\s+(?:spell|at\s+\d+(?:st|nd|rd|th)\s+level|on|against|into|for|while).*$/i, '').trim() : '';
    if (spN && /\bconcentrat/i.test(combined) && !/\b(?:drop|end|break|lose|lost|broken)\s+concentration\b/i.test(combined)) {
      state.concentrationSpell = spN;
    }
  }
  const step3HpDelta = Number(dmResult?.state_delta?.hp_delta) || 0;
  const hpDelta = step3HpDelta !== 0 ? step3HpDelta : (Number(dmResult?.hp_delta) || 0);
  const lostHpViaDiff = (prevHpBeforeTurn !== null && curHp !== null && curHp !== undefined && curHp < prevHpBeforeTurn) ? (prevHpBeforeTurn - curHp) : 0;
  if (state.concentrationSpell && curHp > 0 && (hpDelta < 0 || lostHpViaDiff > 0) && typeof appendSystemMessage === 'function') {
    const dmgTaken = Math.max(Math.abs(hpDelta), lostHpViaDiff, 1);
    appendSystemMessage(`${state.characterName || 'Player'} took ${dmgTaken} damage while concentrating on ${state.concentrationSpell} — make a Constitution saving throw (DC ${Math.max(10, Math.floor(dmgTaken / 2))}).`, 'warn');
  }
  if (!state.deathSaves) state.deathSaves = { successes: 0, failures: 0 };
  if (curHp !== null && curHp !== undefined && Number(curHp) > 0) {
    state.deathSaves = { successes: 0, failures: 0 };
  } else if (curHp !== null && curHp !== undefined && Number(curHp) <= 0) {
    if (hpDelta < 0 || lostHpViaDiff > 0) {
      state.deathSaves.failures = Math.min(3, state.deathSaves.failures + ((Boolean(rollObj?.isCrit) || /\bcritical\s+hit\b/i.test(narrative)) ? 2 : 1));
    }
    if (/\bdeath\s*(?:save|saving\s*throw)\b/i.test(String(rollObj?.label || '').toLowerCase()) && rollObj) {
      const isSingleD20 = Number(rollObj.sides) === 20 && (Number(rollObj.diceCount) || 1) === 1;
      if (isSingleD20 && Number(rollObj.raw) === 20) {
        state.deathSaves = { successes: 0, failures: 0 };
        state.parsedChar.hp = 1;
        if (state.parsedChar.maxHp !== null && typeof mutateCharFile === 'function' && typeof replaceStatInMarkdown === 'function') {
          mutateCharFile('state', (m) => replaceStatInMarkdown(m, '(?:Current\\s+)?HP|Hit\\s*Points', `1 / ${state.parsedChar.maxHp}`));
        }
        if (typeof appendSystemMessage === 'function') appendSystemMessage(`Natural 20 on Death Save! ${state.characterName || 'Player'} regains 1 HP!`, 'success');
      } else if (isSingleD20 && Number(rollObj.raw) === 1) {
        state.deathSaves.failures = Math.min(3, state.deathSaves.failures + 2);
      } else if (Number(rollObj.total) >= 10) {
        state.deathSaves.successes = Math.min(3, state.deathSaves.successes + 1);
      } else {
        state.deathSaves.failures = Math.min(3, state.deathSaves.failures + 1);
      }
    }
    if (typeof appendSystemMessage === 'function') {
      if (state.deathSaves.successes >= 3) appendSystemMessage(`${state.characterName || 'Player'} is stabilized (3 Death Save successes)!`, 'success');
      else if (state.deathSaves.failures >= 3) appendSystemMessage(`${state.characterName || 'Player'} suffered 3 Death Save failures. Use OOC or Rewind / Clear to Undo or Redo this section!`, 'error');
    }
  }
  if (typeof renderConcentrationUI === 'function') renderConcentrationUI();
  if (typeof renderDeathSavesUI === 'function') renderDeathSavesUI();
  if (typeof renderStatusStripUI === 'function') renderStatusStripUI();
}

function applyCompanionUpdates(updates) {
  if (!Array.isArray(updates) || updates.length === 0) return;
  state.companions = Array.isArray(state.companions) ? state.companions : [];
  updates.forEach((u) => {
    if (!u || !u.name) return;
    const name = String(u.name).trim();
    const existing = state.companions.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (u.remove) {
      state.companions = state.companions.filter((c) => c.name.toLowerCase() !== name.toLowerCase());
      return;
    }
    const target = existing || { name, hp: Number(u.hp) || 6, maxHp: Number(u.max_hp) || Number(u.hp) || 6, ac: Number(u.ac) || 11, status: 'Active', items: [] };
    if (Number.isFinite(Number(u.hp_delta)) && u.hp_delta !== 0) {
      target.hp = Math.max(0, Math.min(target.maxHp, (Number(target.hp) || 0) + Number(u.hp_delta)));
    }
    if (u.status) target.status = String(u.status).trim();
    if (Array.isArray(u.add_items)) {
      u.add_items.forEach((it) => {
        const cl = String(it || '').trim();
        if (cl && !target.items.some((x) => x.toLowerCase() === cl.toLowerCase())) target.items.push(cl);
      });
    }
    if (Array.isArray(u.remove_items)) {
      u.remove_items.forEach((it) => {
        const cl = String(it || '').trim().toLowerCase();
        target.items = target.items.filter((x) => x.toLowerCase() !== cl);
      });
    }
    if (!existing) state.companions.push(target);
  });
  if (typeof renderCompanionsUI === 'function') renderCompanionsUI();
}

function updateCampaignLocationAndDescInMarkdown(locationStr, sceneDescStr) {
  let changed = false;
  if (!state.files?.campaign?.content || typeof replaceStatInMarkdown !== 'function') return false;
  if (locationStr) {
    const u = replaceStatInMarkdown(state.files.campaign.content, 'Current\\s*Location|Location|Current\\s*Scene', locationStr);
    if (u !== state.files.campaign.content) { state.files.campaign.content = u; changed = true; }
  }
  if (sceneDescStr) {
    const u = replaceStatInMarkdown(state.files.campaign.content, 'Scene\\s*Description|Current\\s*Scene\\s*Description|Location\\s*Description', sceneDescStr);
    if (u !== state.files.campaign.content) { state.files.campaign.content = u; changed = true; }
  }
  return changed;
}

function updateMilestonesInMarkdown(updatesList, promoteNextOnComplete = true) {
  const dirtyKeys = [];
  if (!Array.isArray(updatesList) || updatesList.length === 0) return dirtyKeys;
  ['campaign'].forEach((key) => {
    const md = state.files?.[key]?.content || '';
    if (!md) return;
    let modified = false;
    let completedAny = false;
    const lines = md.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const tagM = line.match(/^(\s*(?:[-*]|\d+\.)?\s*)\[(ACTIVE|UPCOMING|COMPLETED|DONE|FAILED|IN PROGRESS)\](\s*.+)/i);
      const chkM = !tagM ? line.match(/^(\s*(?:[-*]|\d+\.)?\s*)\[([ xX])\](\s*.+)/) : null;
      if (!tagM && !chkM) continue;
      const prefix = (tagM || chkM)[1];
      const body = (tagM || chkM)[3];
      for (const upd of updatesList) {
        const matchText = String(upd.title_match || upd.match || '').trim().toLowerCase();
        const nextStatus = String(upd.status || 'COMPLETED').toUpperCase();
        if (!matchText || body.toLowerCase().includes(matchText)) {
          lines[i] = tagM ? `${prefix}[${nextStatus}]${body}` : `${prefix}[${nextStatus === 'COMPLETED' || nextStatus === 'DONE' ? 'x' : ' '}]${body}`;
          modified = true;
          if (nextStatus === 'COMPLETED' || nextStatus === 'DONE') completedAny = true;
          break;
        }
      }
    }
    if (promoteNextOnComplete && completedAny) {
      for (let i = 0; i < lines.length; i++) {
        const upM = lines[i].match(/^(\s*(?:[-*]|\d+\.)?\s*)\[UPCOMING\](\s*.+)/i);
        if (upM) { lines[i] = `${upM[1]}[ACTIVE]${upM[2]}`; modified = true; break; }
      }
    }
    if (modified) { state.files[key].content = lines.join('\n'); dirtyKeys.push(key); }
  });
  return dirtyKeys;
}

function applyTurnUpdatesToState(dmResult, rollObj, actionText = '', engineMeta = null, allQueueResults = []) {
  const dirty = new Set();
  const meta = engineMeta || {
    engineLog: [], engineRollLines: [], enginePlayerHpDelta: 0, engineKillXp: 0,
    potionAutoDeducted: false, usedSpellSlot: false, displayRound: 0, combatEndedNow: false, wasInCombat: false
  };
  const inCombatNow = Boolean(state.combatState?.active);
  const isMultiRollSeq = Array.isArray(allQueueResults) && allQueueResults.length > 1;
  const useStep3NonCombatDelta = !inCombatNow || isMultiRollSeq;
  const appliedNotes = [];
  const safeRx = typeof escapeRegex === 'function' ? escapeRegex : (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let nextLoc = String(dmResult?.location || '').trim();
  let nextDesc = String(dmResult?.scene_summary || '').trim();

  if (meta.combatEndedNow) {
    const curLoc = nextLoc || document.getElementById('scene-location')?.textContent?.trim() || '';
    if (curLoc && !/cleared|defeated/i.test(curLoc) && curLoc === (state.campaignMeta?.location || curLoc)) {
      nextLoc = `${curLoc} — Cleared`;
    }
    if (!nextDesc) nextDesc = 'The final enemy is out of the fight. The path ahead lies open.';
  }
  if (dmResult?.pacing_gear) {
    state.pacingGear = dmResult.pacing_gear;
    if (state.files?.campaign?.content && typeof replaceStatInMarkdown === 'function') {
      const u = replaceStatInMarkdown(state.files.campaign.content, 'Active\\s*Pacing\\s*Mode|Pacing\\s*Mode', dmResult.pacing_gear);
      if (u !== state.files.campaign.content) { state.files.campaign.content = u; dirty.add('campaign'); }
    }
  }
  if (dmResult?.time_weather && state.files?.campaign?.content && typeof replaceStatInMarkdown === 'function') {
    const u = replaceStatInMarkdown(state.files.campaign.content, 'Time\\s*\\/\\s*Weather|Weather|Time', dmResult.time_weather);
    if (u !== state.files.campaign.content) { state.files.campaign.content = u; dirty.add('campaign'); }
  }
  if (Array.isArray(dmResult?.clock_updates) && dmResult.clock_updates.length > 0 && typeof updateClockInMarkdown === 'function') {
    const clockTargetKey = state.files?.clocks?.path ? 'clocks' : 'campaign';
    dmResult.clock_updates.forEach((cu) => {
      const before = state.files[clockTargetKey]?.content || '';
      const after = updateClockInMarkdown(before, cu.clock_match, cu.delta, cu.set_value);
      if (after !== before) {
        state.files[clockTargetKey].content = after;
        dirty.add(clockTargetKey);
        appliedNotes.push(`Clock: ${cu.clock_match} (${cu.delta >= 0 ? `+${cu.delta}` : cu.delta})`);
      }
    });
  }
  if (Array.isArray(dmResult?.milestone_updates) && dmResult.milestone_updates.length > 0) {
    if (state.files?.threads?.path) {
      let tMd = state.files.threads.content || '# Active Threads\n';
      dmResult.milestone_updates.forEach((mu) => {
        if (mu.text && !tMd.toLowerCase().includes((mu.title_match || mu.text).toLowerCase())) {
          tMd = `${tMd.trim()}\n- [${mu.status || 'ACTIVE'}] ${mu.text}\n`;
        } else {
          tMd = tMd.replace(
            new RegExp(`(\\[(?:ACTIVE|UPCOMING|COMPLETED|DONE|FAILED)\\]\\s*[^\\n]*${safeRx(mu.title_match || '')}[^\\n]*)`, 'i'),
            (ln) => ln.replace(/^\[[^\]]+\]/, `[${mu.status || 'COMPLETED'}]`)
          );
        }
      });
      if (tMd !== state.files.threads.content) { state.files.threads.content = tMd; dirty.add('threads'); }
    } else {
      updateMilestonesInMarkdown(dmResult.milestone_updates, true).forEach((k) => dirty.add(k));
    }
    if (typeof saveSectionCheckpoint === 'function') saveSectionCheckpoint(`Milestone: ${nextLoc || 'Progress'}`);
  }
  if (dmResult?.recap_note && state.files?.recaps?.path) {
    const baseRecap = state.files.recaps.content?.trim() ? state.files.recaps.content.trim() : '# Campaign Recaps';
    state.files.recaps.content = `${baseRecap}\n- ${dmResult.recap_note.trim()}\n`;
    dirty.add('recaps');
  }
  state.pendingWorldPatches = Array.isArray(state.pendingWorldPatches) ? state.pendingWorldPatches : [];
  if (dmResult?.review_required) {
    const rr = dmResult.review_required;
    (rr.npc_axes || []).forEach((npc) => { if (npc?.name) state.pendingWorldPatches.push({ kind: 'npc', data: npc }); });
    (rr.subplots || []).forEach((sp) => { if (String(sp || '').trim()) state.pendingWorldPatches.push({ kind: 'subplot', data: String(sp).trim() }); });
    (rr.retcons || []).forEach((rc) => { if (String(rc || '').trim()) state.pendingWorldPatches.push({ kind: 'retcon', data: String(rc).trim() }); });
  }
  if (Array.isArray(dmResult?.asset_requests) && dmResult.asset_requests.length > 0) {
    const existingIds = new Set((state.files?.assetIndex?.data?.assets || []).map((a) => String(a.id || '').toLowerCase()));
    dmResult.asset_requests.forEach((ar) => {
      if (ar?.prompt && !existingIds.has(String(ar.id || '').toLowerCase())) state.pendingWorldPatches.push({ kind: 'asset', data: ar });
    });
  }
  if (state.pendingWorldPatches.length > 0) {
    if (typeof renderWorldPatchReviewUI === 'function') renderWorldPatchReviewUI();
    if (typeof appendSystemMessage === 'function') {
      appendSystemMessage(`World Patch waiting in Quest panel (${state.pendingWorldPatches.length} item${state.pendingWorldPatches.length > 1 ? 's' : ''} to Approve/Dismiss).`, 'info');
    }
  }
  if (typeof syncSceneHeaderUI === 'function') syncSceneHeaderUI(nextLoc || undefined, nextDesc || undefined);
  if (updateCampaignLocationAndDescInMarkdown(nextLoc, nextDesc)) dirty.add('campaign');

  const step3Delta = (dmResult?.state_delta && typeof dmResult.state_delta === 'object') ? dmResult.state_delta : null;
  const rawStep3Hp = Number(step3Delta?.hp_delta) || 0;
  const rawLegacyHp = Number(dmResult?.hp_delta) || 0;
  const nonCombatHpDelta = (!inCombatNow && !meta.wasInCombat) ? (rawStep3Hp !== 0 ? rawStep3Hp : rawLegacyHp) : 0;
  if (nonCombatHpDelta !== 0 && state.parsedChar?.hp !== null && state.parsedChar?.maxHp !== null) {
    const oldHp = state.parsedChar.hp;
    const nextHp = Math.max(0, Math.min(state.parsedChar.maxHp, oldHp + nonCombatHpDelta));
    if (nextHp !== oldHp) {
      state.parsedChar.hp = nextHp;
      if (typeof mutateCharFile === 'function' && typeof replaceStatInMarkdown === 'function') {
        mutateCharFile('state', (md) => replaceStatInMarkdown(md, '(?:Current\\s+)?HP|Hit\\s*Points', `${nextHp} / ${state.parsedChar.maxHp}`));
      }
      appliedNotes.push(`HP ${nextHp - oldHp > 0 ? `+${nextHp - oldHp}` : nextHp - oldHp} (${oldHp} -> ${nextHp})`);
    }
  }
  if (step3Delta) {
    if (typeof step3Delta.shield_equipped === 'boolean' && setPhysicalShieldEquipped(step3Delta.shield_equipped, false)) {
      appliedNotes.push(step3Delta.shield_equipped ? 'Shield Equipped (+2 AC)' : 'Shield Stowed');
    }
    if (step3Delta.equipped_weapon && step3Delta.equipped_weapon.name && typeof setEquippedWeaponProfile === 'function') {
      setEquippedWeaponProfile(step3Delta.equipped_weapon, false);
      appliedNotes.push(`Equipped: ${step3Delta.equipped_weapon.name}`);
    }
    if (Array.isArray(step3Delta.companion_updates)) applyCompanionUpdates(step3Delta.companion_updates);
    if (useStep3NonCombatDelta) {
      if (Number(step3Delta.temp_hp) > 0) appliedNotes.push(`+${Math.round(Number(step3Delta.temp_hp))} Temp HP`);
      if (Array.isArray(step3Delta.remove_conditions)) {
        step3Delta.remove_conditions.forEach((c) => {
          const cl = String(c || '').trim();
          if (!cl) return;
          if (/^(?:heroic\s+)?inspir(?:ed|ation)$/i.test(cl)) { state.heroicInspiration = false; appliedNotes.push('Used Inspiration'); }
          else { removeActiveCondition(cl); appliedNotes.push(`Removed ${cl}`); }
        });
      }
      if (Array.isArray(step3Delta.add_conditions)) {
        step3Delta.add_conditions.forEach((c) => {
          const cl = String(c || '').trim();
          if (!cl) return;
          if (/^(?:heroic\s+)?inspir(?:ed|ation)$/i.test(cl)) { state.heroicInspiration = true; appliedNotes.push('+Inspired'); }
          else { addActiveCondition(cl); appliedNotes.push(`+${cl}`); }
        });
      }
    }
    if (Array.isArray(step3Delta.inventory_add)) {
      step3Delta.inventory_add.forEach((itemName) => {
        const clean = String(itemName || '').trim();
        if (clean && adjustInventoryItemCount(clean, 1)) appliedNotes.push(`+${clean}`);
      });
    }
    if (Array.isArray(step3Delta.inventory_remove)) {
      step3Delta.inventory_remove.forEach((itemName) => {
        const clean = String(itemName || '').trim();
        if (clean && adjustInventoryItemCount(clean, -1)) appliedNotes.push(`-${clean}`);
      });
    }
  }
  const combinedTurnText = `${actionText || ''} ${rollObj?.label || ''}`;
  if (!meta.potionAutoDeducted && !state.combatState?.active && /\b(?:drink|quaff|use|consume)\s+(?:a\s+|one\s+|the\s+)?(?:healing\s+potion|potion\s+of\s+healing)\b/i.test(combinedTurnText)) {
    adjustInventoryItemCount('Potion of Healing', -1);
  }

  const goldDelta = Number(dmResult?.gold_delta) || 0;
  if (goldDelta !== 0 && state.parsedChar) {
    const nextGold = Math.max(0, (state.parsedChar.gold || 0) + goldDelta);
    state.parsedChar.gold = nextGold;
    if (typeof mutateCharFile === 'function' && typeof replaceStatInMarkdown === 'function') {
      mutateCharFile('state', (md) => {
        const u = replaceStatInMarkdown(md, 'Gold|Currency|Wealth|Coins?|Purse|Credits|Money', `${nextGold} ${state.parsedChar.currencyUnit || 'gp'}`);
        return u !== md ? u : `${md.trim()}\n- **Gold:** ${nextGold} ${state.parsedChar.currencyUnit || 'gp'}\n`;
      });
    }
    appliedNotes.push(`${goldDelta > 0 ? `+${goldDelta}` : goldDelta} ${state.parsedChar.currencyUnit || 'gp'}`);
  }
  const xpDelta = (Number(dmResult?.xp_delta) || 0) + (Number(meta.engineKillXp) || 0);
  if (xpDelta > 0 && state.parsedChar) {
    const combMd = typeof getCombinedCharacterMarkdown === 'function' ? getCombinedCharacterMarkdown() : '';
    const curXp = (typeof parseXpFromMarkdown === 'function' ? parseXpFromMarkdown(combMd) : null) ?? (Number(state.parsedChar.xp) || 0);
    const nextXp = curXp + xpDelta;
    state.parsedChar.xp = nextXp;
    if (typeof mutateCharFile === 'function' && typeof upsertXpInMarkdown === 'function') {
      mutateCharFile('state', (md) => upsertXpInMarkdown(md, nextXp));
    }
  }
  applyRestAndConditionRules(actionText, dmResult?.narrative || '');

  if (state.files?.charState?._dirty) dirty.add('charState');
  if (state.files?.charInventory?._dirty) dirty.add('charInventory');
  if (state.files?.character?._dirty) dirty.add('character');
  if (typeof renderCharacterUI === 'function') renderCharacterUI(state.parsedChar);
  if (meta && appliedNotes.length > 0) meta._stateBadges = appliedNotes;
  if (state.files?.campaign?.path && dmResult?.campaign_note) {
    state.files.campaign.content = `${state.files.campaign.content.trim()}\n- Turn Update: ${dmResult.campaign_note.trim()}\n`;
    dirty.add('campaign');
  }
  if (state.files?.campaign?.path && dmResult?.story_note) {
    state.files.campaign.content = `${state.files.campaign.content.trim()}\n- Arc Note: ${dmResult.story_note.trim()}\n`;
    dirty.add('campaign');
  }
  if (state.files?.character?.path && dmResult?.character_note && !state.files?.charState?.path) {
    state.files.character.content = `${state.files.character.content.trim()}\n- Session Note: ${dmResult.character_note.trim()}\n`;
    dirty.add('character');
  }
  if (typeof renderCampaignTrackerUI === 'function' && typeof parseCampaignTracker === 'function') {
    renderCampaignTrackerUI(
      parseCampaignTracker(state.files?.campaign?.content, state.files?.story?.content, state.files?.clocks?.content, state.files?.threads?.content),
      true
    );
  }
  return dirty;
}
