/* ================= UI RENDERERS, TURN ORCHESTRATION & EVENT WIRING ================= */
function syncDesktopRightTabsUI() {
  const advBtn = document.getElementById('btn-desktop-tab-adventures'), noteBtn = document.getElementById('btn-desktop-tab-notes');
  const isNotes = state.desktopRightTab === 'notes';
  if (advBtn) advBtn.className = !isNotes ? 'py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/50 text-amber-200 text-xs font-display font-bold uppercase tracking-wider transition' : 'py-1.5 rounded-lg bg-canvas border border-stone-700 text-stone-300 hover:text-stone-100 text-xs font-display font-bold uppercase tracking-wider transition';
  if (noteBtn) noteBtn.className = isNotes ? 'py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/60 text-sky-200 text-xs font-display font-bold uppercase tracking-wider transition' : 'py-1.5 rounded-lg bg-canvas border border-stone-700 text-stone-300 hover:text-stone-100 text-xs font-display font-bold uppercase tracking-wider transition';
}

function setDesktopRightTab(tabName) {
  state.desktopRightTab = tabName === 'notes' ? 'notes' : 'adventures';
  syncDesktopRightTabsUI();
  if (window.matchMedia('(min-width: 1024px)').matches) setOpenDrawer(null);
  if (state.desktopRightTab === 'notes') requestAnimationFrame(() => autoScaleTextarea(document.getElementById('note-composer-input'), 64));
}

function setOpenDrawer(drawerName) {
  const shell = document.getElementById('right-drawer-shell'), backdrop = document.getElementById('drawer-backdrop');
  const charPane = document.getElementById('view-character'), advPane = document.getElementById('view-adventures'), notesPane = document.getElementById('view-notes');
  const tabChar = document.getElementById('tab-drawer-character'), tabAdv = document.getElementById('tab-drawer-adventures'), tabNotes = document.getElementById('tab-drawer-notes');
  if (!shell || !charPane || !advPane || !notesPane) return;

  if (window.matchMedia('(min-width: 1024px)').matches) {
    state.activeDrawer = null; shell.classList.add('translate-x-full'); backdrop?.classList.add('hidden');
    charPane.classList.remove('hidden'); charPane.classList.add('flex');
    const showNotes = state.desktopRightTab === 'notes';
    advPane.classList.toggle('hidden', showNotes); advPane.classList.toggle('flex', !showNotes);
    notesPane.classList.toggle('hidden', !showNotes); notesPane.classList.toggle('flex', showNotes);
    syncDesktopRightTabsUI(); return;
  }

  if (!drawerName || state.activeDrawer === drawerName) {
    state.activeDrawer = null; shell.classList.add('translate-x-full'); shell.classList.remove('translate-x-0'); backdrop?.classList.add('hidden');
  } else {
    state.activeDrawer = drawerName;
    const showChar = drawerName === 'character', showAdv = drawerName === 'adventures', showNotes = drawerName === 'notes';
    charPane.classList.toggle('hidden', !showChar); charPane.classList.toggle('flex', showChar);
    advPane.classList.toggle('hidden', !showAdv); advPane.classList.toggle('flex', showAdv);
    notesPane.classList.toggle('hidden', !showNotes); notesPane.classList.toggle('flex', showNotes);
    shell.classList.remove('translate-x-full'); shell.classList.add('translate-x-0'); backdrop?.classList.remove('hidden');
    if (showNotes) requestAnimationFrame(() => autoScaleTextarea(document.getElementById('note-composer-input'), 64));
  }
  if (tabChar) tabChar.className = state.activeDrawer === 'character' ? 'drawer-tab-btn writing-vertical py-3 px-1.5 rounded-l-xl bg-amber-500 text-stone-950 border border-r-0 border-amber-400 text-[11px] font-display font-bold tracking-wider uppercase shadow-lg transition' : 'drawer-tab-btn writing-vertical py-3 px-1.5 rounded-l-xl bg-surface border border-r-0 border-stone-700 text-[11px] font-display font-bold tracking-wider uppercase text-amber-300 shadow-lg hover:bg-surfaceAlt transition';
  if (tabAdv) tabAdv.className = state.activeDrawer === 'adventures' ? 'drawer-tab-btn writing-vertical py-3 px-1.5 rounded-l-xl bg-amber-500 text-stone-950 border border-r-0 border-amber-400 text-[11px] font-display font-bold tracking-wider uppercase shadow-lg transition' : 'drawer-tab-btn writing-vertical py-3 px-1.5 rounded-l-xl bg-surface border border-r-0 border-stone-700 text-[11px] font-display font-bold tracking-wider uppercase text-stone-300 shadow-lg hover:bg-surfaceAlt transition';
  if (tabNotes) tabNotes.className = state.activeDrawer === 'notes' ? 'drawer-tab-btn writing-vertical py-3 px-1.5 rounded-l-xl bg-sky-500 text-stone-950 border border-r-0 border-sky-400 text-[11px] font-display font-bold tracking-wider uppercase shadow-lg transition' : 'drawer-tab-btn writing-vertical py-3 px-1.5 rounded-l-xl bg-surface border border-r-0 border-stone-700 text-[11px] font-display font-bold tracking-wider uppercase text-sky-300 shadow-lg hover:bg-surfaceAlt transition';
}

function autoScaleTextarea(el, minHeightPx = 64) {
  if (!el) return; el.style.height = 'auto';
  if (el.scrollHeight > 0) el.style.height = `${Math.max(minHeightPx, el.scrollHeight)}px`;
  else el.style.height = `${Math.max(minHeightPx, Math.max(2, String(el.value || '').split('\n').length) * 18 + 20)}px`;
}

function setNotesSyncBadge(label, tone = 'muted') {
  state.notesSyncStatus = label;
  const el = document.getElementById('notes-sync-badge'); if (!el) return;
  el.textContent = label;
  el.className = tone === 'ok' ? 'text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
    : tone === 'busy' ? 'text-[10px] px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-200'
    : tone === 'err' ? 'text-[10px] px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/40 text-rose-300'
    : 'text-[10px] px-2 py-0.5 rounded bg-surfaceAlt border border-stone-700 text-stone-400';
}

function syncNotesAiToggleUI() {
  const btn = document.getElementById('btn-toggle-notes-ai');
  if (!btn) return;
  const enabled = state.includeNotesInAI !== false;
  btn.textContent = enabled ? 'AI Context: ON' : 'AI Context: OFF';
  btn.className = enabled
    ? 'text-[10px] px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/50 text-sky-200 font-semibold transition'
    : 'text-[10px] px-2 py-0.5 rounded bg-surfaceAlt border border-stone-700 text-stone-400 font-medium transition';
}

function getNotesForAI(maxNotes = 12, maxChars = 1600) {
  if (state.includeNotesInAI === false) return [];
  const list = Array.isArray(state.notes) ? state.notes : [];
  if (list.length === 0) return [];
  const out = [];
  let total = 0;
  for (const n of list.slice(0, maxNotes)) {
    const txt = String(n?.text || '').trim();
    if (!txt) continue;
    const clipped = txt.slice(0, 320);
    if (total + clipped.length > maxChars && out.length > 0) break;
    out.push(clipped);
    total += clipped.length;
  }
  return out;
}

function renderNotesUI() {
  const cfg = getConfig(), titleEl = document.getElementById('notes-campaign-title'), fileEl = document.getElementById('notes-file-label'), listEl = document.getElementById('notes-list'), clearBtn = document.getElementById('btn-clear-all-notes'), stripBadge = document.getElementById('strip-notes-count');
  if (titleEl) titleEl.textContent = `${cfg.campaignName || 'Campaign'} Notes`;
  if (fileEl) fileEl.textContent = state.files.notes.path || getCampaignNotesPath(cfg);
  autoScaleTextarea(document.getElementById('note-composer-input'), 64);
  syncNotesAiToggleUI();
  const list = Array.isArray(state.notes) ? state.notes : [];
  if (stripBadge) {
    stripBadge.textContent = String(list.length);
  }
  if (!listEl) return;
  if (clearBtn) { clearBtn.classList.toggle('hidden', list.length === 0); delete clearBtn.dataset.confirmClear; clearBtn.textContent = 'Clear All'; }
  if (list.length === 0) { listEl.innerHTML = '<p class="text-stone-400">No personal notes yet for this campaign.</p>'; return; }
  listEl.innerHTML = list.map((n) => {
    const stamp = new Date(n.updatedAt || n.createdAt || Date.now()).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    return `<div class="p-2.5 rounded-xl bg-surfaceAlt border border-stone-800 space-y-1.5" data-note-card="${escapeHtml(n.id)}"><div class="flex items-center justify-between gap-2 text-[10px] text-stone-400"><span>${escapeHtml(stamp)}</span><div class="flex items-center gap-1.5"><button type="button" data-note-edit="${escapeHtml(n.id)}" class="px-1.5 py-0.5 rounded bg-canvas hover:bg-stone-700 border border-stone-700 text-stone-300 font-medium">Edit</button><button type="button" data-note-del="${escapeHtml(n.id)}" class="px-1.5 py-0.5 rounded bg-canvas hover:bg-rose-950/60 border border-stone-700 text-stone-400 hover:text-rose-300 font-bold">&times;</button></div></div><p class="note-body-text text-xs text-stone-200 whitespace-pre-wrap leading-relaxed break-words">${escapeHtml(n.text)}</p></div>`;
  }).join('');
}

function syncSceneHeaderUI(locationStr, descStr) {
  const locEl = document.getElementById('scene-location'), descEl = document.getElementById('scene-description');
  if (locationStr !== undefined && locationStr !== null && String(locationStr).trim()) { state.campaignMeta.location = String(locationStr).trim(); if (locEl) locEl.textContent = state.campaignMeta.location; }
  if (descStr !== undefined && descStr !== null) { state.campaignMeta.sceneDesc = String(descStr).trim(); if (descEl) { descEl.textContent = state.campaignMeta.sceneDesc; descEl.classList.toggle('hidden', !state.campaignMeta.sceneDesc); } }
}

function syncInitiativeCollapseUI() {
  const body = document.getElementById('initiative-body'), chev = document.getElementById('initiative-chevron'), btn = document.getElementById('btn-toggle-initiative');
  if (!body || !chev || !btn) return;
  const collapsed = Boolean(state.initiativeCollapsed);
  body.classList.toggle('hidden', collapsed); chev.textContent = collapsed ? 'Show ▼' : 'Hide ▲'; btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
}
function syncRestButtonsUI() { const inCombat = Boolean(state.combatState?.active), sr = document.getElementById('btn-short-rest'), lr = document.getElementById('btn-long-rest'); if (sr) sr.disabled = inCombat; if (lr) lr.disabled = inCombat; }

function syncOocModeUI() {
  const on = Boolean(state.oocMode);
  const artOn = on && Boolean(state.oocArtMode);
  const btn = document.getElementById('btn-toggle-ooc');
  const banner = document.getElementById('ooc-mode-banner');
  const artBtn = document.getElementById('btn-ooc-art-toggle');
  const labelEl = document.getElementById('ooc-mode-label');
  const input = document.getElementById('action-input');
  const sendBtn = document.getElementById('btn-send-turn');

  if (btn) {
    btn.textContent = on ? 'OOC: ON' : 'OOC';
    btn.className = on
      ? 'px-2.5 min-h-[44px] rounded-xl bg-sky-500/25 hover:bg-sky-500/35 text-sky-200 border border-sky-400/60 text-xs font-semibold shrink-0 transition'
      : 'px-2.5 min-h-[44px] rounded-xl bg-surfaceAlt hover:bg-stone-700 text-sky-300 border border-stone-700 text-xs font-semibold shrink-0 transition';
  }
  if (banner) {
    banner.classList.toggle('hidden', !on);
    banner.classList.toggle('flex', on);
  }
  document.getElementById('ooc-art-kind')?.classList.toggle('hidden', !artOn);
  if (artBtn) {
    artBtn.innerHTML = artOn ? '&#127912; Art: ON' : '&#127912; Art: OFF';
    artBtn.className = artOn
      ? 'px-2 py-0.5 rounded bg-violet-500/30 hover:bg-violet-500/40 border border-violet-300/70 text-violet-100 font-semibold transition'
      : 'px-2 py-0.5 rounded bg-surfaceAlt hover:bg-stone-700 border border-sky-400/45 text-sky-200 font-semibold transition';
  }
  if (labelEl) {
    labelEl.innerHTML = artOn
      ? '<strong>OOC Art Mode</strong> — Draw scene art to preview.'
      : '<strong>OOC Mode</strong> — Rules, rewind, or art.';
  }
  if (input) {
    const fn = (state.characterName && state.characterName !== 'Active Character') ? state.characterName.trim().split(' ')[0] : '';
    if (artOn) input.placeholder = 'Describe scene art...';
    else if (on) input.placeholder = 'Ask rules, or type "undo", "retry", "save <name>"...';
    else input.placeholder = fn ? `What does ${fn} do next?` : 'What do you do next?';
  }
  if (sendBtn) {
    if (artOn) {
      sendBtn.textContent = 'Draw Art';
      sendBtn.className = 'px-3.5 sm:px-4 min-h-[44px] rounded-xl bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-stone-950 font-semibold text-sm shrink-0 transition';
    } else if (on) {
      sendBtn.textContent = 'Ask DM';
      sendBtn.className = 'px-3.5 sm:px-4 min-h-[44px] rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-stone-950 font-semibold text-sm shrink-0 transition';
    } else {
      sendBtn.textContent = 'Send';
      sendBtn.className = 'px-3.5 sm:px-4 min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-stone-950 font-semibold text-sm shrink-0 transition';
    }
  }
  const oUndo = document.getElementById('btn-ooc-undo');
  const oRetry = document.getElementById('btn-ooc-retry');
  if (oUndo) oUndo.disabled = !(Array.isArray(state.undoStack) && state.undoStack.length > 0);
  if (oRetry) oRetry.disabled = !(state.lastFailedRequest || state.lastDmRenderContext);
}
function setOocMode(enabled) { state.oocMode = Boolean(enabled); if (!state.oocMode) state.oocArtMode = false; syncOocModeUI(); saveCampaignMemory(); if (state.oocMode) document.getElementById('action-input')?.focus(); }

function renderInitiativeWindowUI() {
  syncRestButtonsUI();
  const win = document.getElementById('initiative-window'), listEl = document.getElementById('initiative-list'), defRow = document.getElementById('initiative-defeated-row'), roundEl = document.getElementById('initiative-round-label'), intentsEl = document.getElementById('initiative-enemy-intents');
  if (!win || !listEl || !roundEl) return;
  if (!state.combatState?.active || state.combatState?.awaitingInitiative) {
    if (!state.combatState?.active) { state.initiativeBoard = []; state.initiativeCollapsed = false; }
    win.classList.add('hidden'); listEl.innerHTML = ''; if (defRow) { defRow.classList.add('hidden'); defRow.textContent = ''; } if (intentsEl) intentsEl.innerHTML = ''; return;
  }
  if (!Array.isArray(state.initiativeBoard) || state.initiativeBoard.length === 0) state.initiativeBoard = extractCombatantInitiatives(state.combatState);
  const board = state.initiativeBoard; if (board.length === 0) { win.classList.add('hidden'); listEl.innerHTML = ''; return; }
  const roundNum = Math.max(1, Number(state.combatState?.round) || 1), currentTurnRaw = String(state.combatState?.current_turn || '').trim();
  roundEl.textContent = currentTurnRaw ? `Round ${roundNum} · ${currentTurnRaw}` : `Round ${roundNum}`;
  const econ = state.combatState?.economy || {}, remActions = Number.isFinite(Number(econ.actionsRemaining)) ? Math.max(0, Number(econ.actionsRemaining)) : (econ.actionUsed ? 0 : 1);
  const actPill = document.getElementById('econ-action-pill'), bonPill = document.getElementById('econ-bonus-pill'), reactPill = document.getElementById('econ-reaction-pill'), acPill = document.getElementById('econ-ac-pill'), surgeBtn = document.getElementById('btn-action-surge');
  if (actPill) { actPill.textContent = `A${remActions}`; actPill.className = remActions > 1 ? 'px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/60 text-sky-200 font-bold' : (remActions === 1 ? 'px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 font-semibold' : 'px-1.5 py-0.5 rounded bg-stone-800/80 border border-stone-700 text-stone-400 line-through'); }
  if (bonPill) { bonPill.textContent = econ.bonusActionUsed ? 'B0' : 'B1'; bonPill.className = econ.bonusActionUsed ? 'px-1.5 py-0.5 rounded bg-stone-800/80 border border-stone-700 text-stone-400 line-through' : 'px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 font-semibold'; }
  if (reactPill) { reactPill.textContent = econ.reactionUsed ? 'R0' : 'R1'; reactPill.className = econ.reactionUsed ? 'px-1.5 py-0.5 rounded bg-stone-800/80 border border-stone-700 text-stone-400 line-through' : 'px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 font-semibold'; }
  const movePill = document.getElementById('econ-move-pill');
  if (movePill) { movePill.textContent = econ.movementUsed ? 'M0' : 'M1'; movePill.className = econ.movementUsed ? 'px-1.5 py-0.5 rounded bg-stone-800/80 border border-stone-700 text-stone-400 line-through' : 'px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 font-semibold'; }if (acPill) { const tempAc = Number(econ.tempAcBonus) || 0; if (tempAc > 0) { acPill.textContent = `AC ${getEffectiveAc()} (+${tempAc})`; acPill.classList.remove('hidden'); } else acPill.classList.add('hidden'); }
  if (surgeBtn) { const surgeRes = (state.parsedChar?.resources || []).find((r) => /action\s*surge/i.test(r.name)); surgeBtn.classList.toggle('hidden', !Boolean(surgeRes && (Number(surgeRes.cur) || 0) > 0 && !econ.actionSurgeUsed)); }

  const actedSet = new Set((Array.isArray(state.combatState?.roundActorsActed) ? state.combatState.roundActorsActed : []).map((x) => String(x).toLowerCase()));
  const currentTurn = currentTurnRaw.toLowerCase(), enemies = Array.isArray(state.combatState?.enemies) ? state.combatState.enemies : [], collapseDead = enemies.length >= 5, defeatedNames = [], activeRows = [];
  board.forEach((item, idx) => {
    const isCurrent = currentTurn && (item.name.toLowerCase().includes(currentTurn) || currentTurn.includes(item.name.toLowerCase()));
    let statusHtml = '', hasActed = false, isDefeated = false;
    if (item.isPlayer) {
      hasActed = actedSet.has('player');
      const hp = state.parsedChar?.hp, maxHp = state.parsedChar?.maxHp, effAc = getEffectiveAc(), tempAc = Number(econ.tempAcBonus) || 0;
      const acStr = state.parsedChar?.ac !== null ? `AC ${effAc}${tempAc > 0 ? '+' : ''}` : '', meta = [acStr, (hp !== null && maxHp !== null) ? `HP ${hp}/${maxHp}` : ''].filter(Boolean).join(' · ') + (hasActed ? ' · Acted' : '');
      if (meta) statusHtml = `<span class="text-[10px] ${tempAc > 0 ? 'text-sky-300' : 'text-emerald-300'} font-semibold">${escapeHtml(meta)}</span>`;
    } else {
      hasActed = actedSet.has(item.name.toLowerCase()) || actedSet.has(item.name.split(/\s+/)[0].toLowerCase());
      const matchedEnemy = enemies.find((e) => e && e.name && (e.name.toLowerCase() === item.name.toLowerCase() || e.name.toLowerCase().includes(item.name.toLowerCase()) || item.name.toLowerCase().includes(e.name.toLowerCase())));
      if (matchedEnemy) {
        const hp = Number(matchedEnemy.hp) || 0, maxHp = Math.max(hp, Number(matchedEnemy.max_hp) || 0), st = String(matchedEnemy.status || '').trim();
        isDefeated = isEnemyOutOfFight(matchedEnemy);
        if (isDefeated && collapseDead) { defeatedNames.push(`${item.name} (${st || 'Out'})`); return; }
        const attNote = matchedEnemy.attitude === 'fighting_enemies' ? ' · Brawl' : (matchedEnemy.attitude === 'unaware' ? ' · Unaware' : '');
        const stTag = st && !/^active|healthy|alive|defeated|dead|slain|fled$/i.test(st) ? ` (${st})` : '';
        const z = String(matchedEnemy.zone || 'near').toLowerCase();
        const zTag = `<span class="px-1 rounded text-[9px] font-semibold uppercase ${z === 'engaged' ? 'bg-rose-500/20 text-rose-200' : z === 'far' ? 'bg-stone-800 text-stone-400' : 'bg-sky-500/15 text-sky-200'}">${escapeHtml(z)}</span>`;
        statusHtml = isDefeated ? `<span class="text-[10px] text-stone-500 font-semibold">${hp}/${maxHp} · ${escapeHtml(st || 'Dead')}</span>` : `${zTag}<span class="text-[10px] text-rose-200">AC ${Number(matchedEnemy.ac) || '?'} · <strong class="text-emerald-300">${hp}/${maxHp}</strong>${escapeHtml(stTag + attNote)}${hasActed ? ' · Acted' : ''}</span>`;
      }
    }
    const badgeClass = isDefeated ? 'bg-stone-900/60 border-stone-800 text-stone-500' : (item.isPlayer ? 'bg-amber-500/20 border-amber-400/60 text-amber-200' : 'bg-rose-500/15 border-rose-500/40 text-rose-200');
    const activeRing = isCurrent && !isDefeated ? 'ring-1 ring-amber-300/80 bg-amber-500/15' : (isDefeated ? 'bg-black/15 opacity-55' : 'bg-black/25');
    const nameClass = isDefeated ? 'line-through text-stone-500' : (hasActed ? 'text-stone-300' : 'text-stone-100');
    activeRows.push(`<li class="flex items-center justify-between gap-1.5 px-2 py-0.5 rounded-md border border-stone-800/90 text-[11px] leading-tight ${activeRing}"><div class="flex items-center gap-1.5 min-w-0"><span class="text-[9px] font-bold text-stone-500 w-3">${idx + 1}.</span><span class="font-medium truncate ${nameClass}">${isCurrent && !isDefeated ? '► ' : (hasActed && !isDefeated ? '✓ ' : '')}${escapeHtml(item.name)}</span></div><div class="flex items-center gap-1.5 shrink-0">${statusHtml}<span class="px-1.5 py-0.5 rounded border text-[10px] font-bold ${badgeClass}">${item.initiative}</span></div></li>`);
  });
  listEl.innerHTML = activeRows.join('');
  if (defRow) { if (defeatedNames.length > 0) { defRow.textContent = `Out of combat: ${defeatedNames.join(', ')}`; defRow.classList.remove('hidden'); } else { defRow.textContent = ''; defRow.classList.add('hidden'); } }
  if (intentsEl) { const activeIntents = enemies.filter((en) => !isEnemyOutOfFight(en) && String(en.intent || '').trim()).map((en) => `<span class="px-1.5 py-0.5 rounded bg-black/35 border border-stone-800 text-stone-300"><strong class="text-rose-200">${escapeHtml(en.name)}:</strong> ${escapeHtml(en.intent.trim())}</span>`); intentsEl.innerHTML = activeIntents.join(''); intentsEl.classList.toggle('hidden', activeIntents.length === 0); }
  syncInitiativeCollapseUI(); win.classList.remove('hidden');
}
function movePlayerZone(direction) {
  const combat = state.combatState;
  if (!combat?.active) return;
  combat.economy = combat.economy || {};
  const econ = combat.economy;
  if (econ.movementUsed) {
    appendSystemMessage('Movement already spent (M0) this turn.', 'warn');
    renderInitiativeWindowUI();
    return;
  }
  const enemies = Array.isArray(combat.enemies) ? combat.enemies : [];
  const target = enemies.find((e) => e && !isEnemyOutOfFight(e)) || enemies[0];
  if (!target) return;

  const current = String(target.zone || 'near').toLowerCase();
  const nextZone =
    direction === 'engage'
      ? 'engaged'
      : current === 'engaged'
      ? 'near'
      : 'far';

  target.zone = nextZone;
  econ.movementUsed = true;
  saveCampaignMemory();
  renderInitiativeWindowUI();
  appendSystemMessage(`${target.name || 'Target'} zone set to ${nextZone.toUpperCase()} (M0).`, 'info');
}

function renderCombatTrackerUI() { renderInitiativeWindowUI(); }

function renderStatusStripUI() {
  const stripEl = document.getElementById('story-status-strip'), hpEl = document.getElementById('strip-hp'), acEl = document.getElementById('strip-ac'), concEl = document.getElementById('strip-conc'), condEl = document.getElementById('strip-conditions');
  if (hpEl) {
    const hp = state.parsedChar?.hp, maxHp = state.parsedChar?.maxHp;
    if (hp !== null && maxHp !== null) { hpEl.textContent = `${hp}/${maxHp}`; const r = maxHp > 0 ? hp / maxHp : 1; hpEl.className = r <= 0.25 ? 'text-rose-400' : r <= 0.5 ? 'text-amber-300' : 'text-emerald-400'; }
    else { hpEl.textContent = '--/--'; hpEl.className = 'text-stone-400'; }
  }
  if (acEl) {
    const baseAc = state.parsedChar?.ac, effAc = getEffectiveAc(), tempAc = state.combatState?.active ? (Number(state.combatState?.economy?.tempAcBonus) || 0) : 0;
    acEl.textContent = baseAc !== null ? `${effAc}${tempAc > 0 ? ' (Shield)' : state.shieldEquipped ? ' (Shd)' : ''}` : '--';
    acEl.className = tempAc > 0 ? 'text-sky-300' : 'text-stone-100';
  }
  if (concEl) { const sp = String(state.concentrationSpell || '').trim(); concEl.textContent = sp ? `Conc: ${sp}` : ''; concEl.classList.toggle('hidden', !sp); }
  const isHid = hasHiddenCondition(), isInsp = Boolean(state.heroicInspiration), otherConds = (state.activeConditions || []).filter((c) => !/^hidden$/i.test(c));
  if (stripEl) {
    stripEl.className = otherConds.length > 0 ? 'flex flex-wrap items-center gap-1.5 text-[11px] p-1 rounded-lg bg-rose-500/10 ring-1 ring-rose-400/70 transition'
      : isHid ? 'flex flex-wrap items-center gap-1.5 text-[11px] p-1 rounded-lg bg-violet-500/10 ring-1 ring-violet-400/75 transition'
      : isInsp ? 'flex flex-wrap items-center gap-1.5 text-[11px] p-1 rounded-lg bg-amber-500/10 ring-1 ring-amber-400/75 transition'
      : 'flex flex-wrap items-center gap-1.5 text-[11px] transition';
  }
  if (condEl) {
    const pills = [];
    if (isInsp) pills.push(`<button type="button" data-open-drawer="character" class="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/60 text-amber-200 font-semibold">&#10024; Inspired</button>`);
    (state.activeConditions || []).forEach((c) => { const hid = /^hidden$/i.test(c); pills.push(`<button type="button" data-open-drawer="character" class="px-2 py-0.5 rounded-md border font-semibold ${hid ? 'bg-violet-500/20 border-violet-400/60 text-violet-200' : 'bg-rose-500/15 border-rose-400/50 text-rose-200'}">${escapeHtml(c)}</button>`); });
    condEl.innerHTML = pills.join('');
  }
  const condPanel = document.getElementById('conditions-pills'), hidBtn = document.getElementById('btn-toggle-hidden'), inspBtn = document.getElementById('btn-toggle-inspiration');
  if (condPanel) { const list = Array.isArray(state.activeConditions) ? state.activeConditions : []; condPanel.innerHTML = list.length > 0 ? list.map((c, idx) => `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-canvas border border-stone-700 text-stone-200">${escapeHtml(c)}<button type="button" data-cond-rm="${idx}" class="text-stone-400 hover:text-rose-300 leading-none">&times;</button></span>`).join('') : 'None'; }
  if (hidBtn) { hidBtn.textContent = isHid ? 'Hidden: ON' : 'Hidden'; hidBtn.className = isHid ? 'px-2 py-0.5 rounded bg-violet-500/25 border border-violet-400/60 text-[10px] font-semibold text-violet-200' : 'px-2 py-0.5 rounded bg-canvas hover:bg-stone-700 border border-stone-700 text-[10px] font-semibold text-stone-300'; }
  if (inspBtn) { inspBtn.textContent = isInsp ? 'Insp: READY' : 'Insp: OFF'; inspBtn.className = isInsp ? 'px-2 py-0.5 rounded bg-amber-500/25 border border-amber-400/60 text-[10px] font-semibold text-amber-200' : 'px-2 py-0.5 rounded bg-canvas hover:bg-stone-700 border border-stone-700 text-[10px] font-semibold text-stone-300'; }
}

function renderConcentrationUI() { const w = document.getElementById('concentration-wrap'), s = document.getElementById('concentration-spell'); if (!w || !s) return; const sp = String(state.concentrationSpell || '').trim(); w.classList.toggle('hidden', !sp); s.textContent = sp; renderStatusStripUI(); }
function renderDeathSavesUI() {
  const w = document.getElementById('death-saves-wrap'), sE = document.getElementById('ds-success-count'), fE = document.getElementById('ds-failure-count'), sP = document.getElementById('ds-success-pips'), fP = document.getElementById('ds-failure-pips');
  if (!w || !sE || !fE || !sP || !fP) return;
  const hp = state.parsedChar?.hp, ds = state.deathSaves || { successes: 0, failures: 0 }, succ = Math.max(0, Math.min(3, Number(ds.successes) || 0)), fail = Math.max(0, Math.min(3, Number(ds.failures) || 0));
  if (!((hp !== null && Number(hp) <= 0) || succ > 0 || fail > 0)) { w.classList.add('hidden'); return; }
  sE.textContent = `${succ}/3`; fE.textContent = `${fail}/3`;
  sP.innerHTML = [0, 1, 2].map((i) => `<span class="h-2.5 w-2.5 rounded-full border ${i < succ ? 'bg-emerald-400 border-emerald-300' : 'bg-canvas border-stone-600'}"></span>`).join('');
  fP.innerHTML = [0, 1, 2].map((i) => `<span class="h-2.5 w-2.5 rounded-full border ${i < fail ? 'bg-rose-500 border-rose-400' : 'bg-canvas border-stone-600'}"></span>`).join('');
  w.classList.remove('hidden');
}

function findCompanionPortraitAsset(c, profHit = null) {
  const rawName = String(c?.name || '').trim();
  if (!rawName) return null;
  const norm = (s) => String(s || '').toLowerCase().replace(/[\s'_-]+/g, '');
  const sheetPathStr = String(c?.sheetPath || profHit?.sheetPath || '');
  const sheetDirNorm = sheetPathStr.includes('/') ? norm(sheetPathStr.split('/').slice(-2, -1)[0] || '') : '';
  const fullNorm = norm(rawName), firstNorm = norm(rawName.split(/\s+/)[0]);
  const imgs = Array.isArray(state.repoImageFiles) ? state.repoImageFiles : [];
  const treeImgs = (state.repoTree || []).filter((i) => i.type === 'blob' && /\.(png|jpe?g|webp|gif|svg)$/i.test(i.path));
  const pool = [], seen = new Set();
  [...imgs, ...treeImgs].forEach((f) => {
    if (f?.path && !seen.has(f.path.toLowerCase())) { seen.add(f.path.toLowerCase()); pool.push(f); }
  });
  if (pool.length === 0) return null;

  const explicit = String(c?.portrait || c?.portraitPath || profHit?.portrait || '').trim().toLowerCase();
  if (explicit) {
    const hit = pool.find((f) => f.path.toLowerCase() === explicit || f.path.toLowerCase().endsWith('/' + explicit));
    if (hit) return hit;
  }

  const manifest = Array.isArray(state.files?.assetIndex?.data?.assets) ? state.files.assetIndex.data.assets : [];
  const bestManifest = manifest
    .map((a) => {
      const idNorm = norm(a?.id || ''), tags = Array.isArray(a?.tags) ? a.tags.map(norm) : [];
      const matched = idNorm.includes(fullNorm) || (sheetDirNorm.length >= 3 && (idNorm.includes(sheetDirNorm) || tags.includes(sheetDirNorm))) || (firstNorm.length >= 3 && (idNorm.includes(firstNorm) || tags.includes(firstNorm) || tags.includes(fullNorm)));
      const sc = !matched ? 0 : (/portrait/i.test(a?.kind || '') ? 2 : (/character/i.test(a?.kind || '') ? 1 : 0));
      return { a, sc };
    })
    .filter((x) => x.sc > 0)
    .sort((x, y) => y.sc - x.sc)[0]?.a;
  if (bestManifest?.path) {
    const hit = pool.find((f) => f.path.toLowerCase() === String(bestManifest.path).toLowerCase());
    if (hit) return hit;
  }

  return pool
    .map((f) => {
      const p = f.path.toLowerCase(), file = p.split('/').pop(), stem = norm(file.replace(/\.[^.]+$/, '').replace(/_(prt|chr)$/i, ''));
      const dirNorm = norm(p.split('/').slice(0, -1).join('/'));
      const matched = stem === fullNorm || (sheetDirNorm.length >= 3 && (stem === sheetDirNorm || stem.startsWith(sheetDirNorm))) || (firstNorm.length >= 3 && (stem === firstNorm || stem.startsWith(firstNorm))) || (firstNorm.length >= 3 && dirNorm.includes(firstNorm) && /_(prt|chr)\./i.test(file));
      const sc = !matched ? 0 : (/_prt\./i.test(file) ? 3 : (/_chr\./i.test(file) ? 2 : 1));
      return { f, sc };
    })
    .filter((x) => x.sc > 0)
    .sort((x, y) => y.sc - x.sc)[0]?.f || null;
}

function hydrateCompanionPortraits() {
  const cfg = getConfig();
  document.querySelectorAll('#companions-box img[data-ally-portrait-sha]').forEach(async (img) => {
    const sha = img.dataset.allyPortraitSha, path = img.dataset.allyPortraitPath || '';
    if (!sha) return;
    try {
      let b64 = state.assetCache[sha];
      if (!b64 && cfg.ghToken) { b64 = await ghGetBlobBase64(cfg, sha); state.assetCache[sha] = b64; }
      if (b64) img.src = `data:${getMimeTypeFromPath(path)};base64,${b64}`;
    } catch (_) {}
  });
}

function renderCompanionsUI() {
  const box = document.getElementById('companions-box'); if (!box) return;
  const list = Array.isArray(state.companions) ? state.companions : [];
  if (list.length === 0) { box.innerHTML = '<p class="text-stone-400">No active companions tracked.</p>'; return; }
  box.innerHTML = list.map((c, idx) => {
    const itemsHtml = Array.isArray(c.items) && c.items.length > 0 ? c.items.map((it, iIdx) => `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-canvas border border-stone-700 text-[10px] text-stone-200">${escapeHtml(it)}<button type="button" data-ally-idx="${idx}" data-item-rm="${iIdx}" class="text-stone-400 hover:text-rose-300">&times;</button></span>`).join('') : '<span class="text-[10px] text-stone-500">No items</span>';
    const profHit = (state.companionProfiles || []).find((p) => p.name.toLowerCase() === String(c.name || '').toLowerCase());
    const sheetPath = c.sheetPath || profHit?.sheetPath || '';
    const portraitAsset = findCompanionPortraitAsset(c, profHit);
    const cachedB64 = portraitAsset?.sha ? state.assetCache[portraitAsset.sha] : '';
    const portraitSrcAttr = cachedB64 ? `src="data:${getMimeTypeFromPath(portraitAsset.path)};base64,${cachedB64}"` : '';
    const portraitHtml = portraitAsset
      ? `<button type="button" data-ally-portrait-path="${escapeHtml(portraitAsset.path)}" title="View ${escapeHtml(c.name)} portrait" class="w-11 h-11 rounded-xl overflow-hidden border border-stone-700/80 hover:border-amber-400/70 bg-canvas shrink-0 transition"><img ${portraitSrcAttr} data-ally-portrait-sha="${escapeHtml(portraitAsset.sha)}" data-ally-portrait-path="${escapeHtml(portraitAsset.path)}" alt="${escapeHtml(c.name)}" class="w-full h-full object-cover" /></button>`
      : `<button type="button" data-ally-gen-art="${idx}" title="Draw portrait for ${escapeHtml(c.name)}" class="w-11 h-11 rounded-xl border border-dashed border-stone-700 hover:border-violet-400/70 bg-canvas/70 text-stone-400 hover:text-violet-200 text-sm flex items-center justify-center shrink-0 transition">&#127912;</button>`;
    const nameHtml = sheetPath
      ? `<button type="button" data-ally-sheet="${escapeHtml(sheetPath)}" class="font-display text-sm font-bold text-sky-200 hover:text-amber-200 underline decoration-sky-400/40 truncate text-left block w-full">${escapeHtml(c.name)}</button>`
      : `<span class="font-display text-sm font-bold text-sky-200 truncate block">${escapeHtml(c.name)}</span>`;
    const subText = c.status || profHit?.subtitle || '';
    const hpRatio = (Number(c.maxHp) || 1) > 0 ? (Number(c.hp) || 0) / (Number(c.maxHp) || 1) : 1;
    const hpTone = hpRatio <= 0.25 ? 'text-rose-400' : hpRatio <= 0.5 ? 'text-amber-300' : 'text-emerald-400';

    return `<div class="p-2.5 rounded-xl bg-surfaceAlt border border-stone-800 space-y-2">
      <div class="flex items-start justify-between gap-2.5">
        <div class="flex items-center gap-2.5 min-w-0 flex-1">
          ${portraitHtml}
          <div class="min-w-0 flex-1">
            ${nameHtml}
            ${subText ? `<p class="text-[11px] text-amber-200/85 truncate mt-0.5">${escapeHtml(subText)}</p>` : ''}
          </div>
        </div>
        <button type="button" data-ally-rm="${idx}" title="Remove companion" class="text-stone-400 hover:text-rose-300 text-sm leading-none shrink-0 px-1">&times;</button>
      </div>
      <div class="grid grid-cols-2 gap-1.5 text-xs">
        <div class="px-2 py-1 rounded-lg bg-canvas/85 border border-stone-800 flex items-center justify-between gap-1">
          <span class="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">HP</span>
          <div class="flex items-center gap-1">
            <button type="button" data-ally-idx="${idx}" data-hp-d="-1" class="ally-hp-btn w-4 h-4 rounded bg-surfaceAlt hover:bg-stone-700 border border-stone-700 text-[10px] leading-none">-</button>
            <span class="font-bold ${hpTone}">${c.hp}/${c.maxHp}</span>
            <button type="button" data-ally-idx="${idx}" data-hp-d="1" class="ally-hp-btn w-4 h-4 rounded bg-surfaceAlt hover:bg-stone-700 border border-stone-700 text-[10px] leading-none">+</button>
          </div>
        </div>
        <div class="px-2 py-1 rounded-lg bg-canvas/85 border border-stone-800 flex items-center justify-between gap-1">
          <span class="text-[10px] uppercase tracking-wider text-stone-400 font-semibold">AC</span>
          <span class="font-bold text-stone-100">${Number(c.ac) || 10}</span>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-1">${itemsHtml}</div>
    </div>`;
  }).join('');
  hydrateCompanionPortraits();
}

function renderWorldPatchReviewUI() {
  const box = document.getElementById('world-patch-review-box'); if (!box) return;
  const list = Array.isArray(state.pendingWorldPatches) ? state.pendingWorldPatches : [];
  if (list.length === 0) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  box.classList.remove('hidden');
  box.innerHTML = `<p class="font-semibold text-amber-300">Pending World Patches (${list.length})</p>` + list.map((p, idx) => {
    const desc = p.kind === 'npc' ? `NPC ${p.data.name}: Trust=${p.data.trust || '?'}, Fam=${p.data.familiarity || '?'}, Lev=${p.data.leverage || '?'}, Fric=${p.data.friction || '?'}` : p.kind === 'asset' ? `Art Request (${p.data.kind || 'scene'}): ${p.data.prompt}` : `${p.kind.toUpperCase()}: ${p.data}`;
    return `<div class="p-2.5 rounded-xl bg-amber-950/25 border border-amber-500/40 space-y-1.5"><p class="text-[11px] text-stone-200 leading-snug">${escapeHtml(desc)}</p><div class="flex items-center gap-1.5"><button type="button" data-wp-act="approve" data-wp-idx="${idx}" class="flex-1 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 font-semibold text-[11px]">${p.kind === 'asset' ? 'Draw Art' : 'Approve'}</button><button type="button" data-wp-act="dismiss" data-wp-idx="${idx}" class="px-2.5 py-1 rounded bg-canvas hover:bg-stone-700 border border-stone-700 text-stone-300 text-[11px]">Dismiss</button></div></div>`;
  }).join('');
}

function renderCampaignTrackerUI(parsed, preserveLiveHeader = false) {
  state.campaignMeta.tagline = parsed.tagline || state.campaignMeta.tagline || ''; state.campaignMeta.openingIntro = parsed.openingIntro || state.campaignMeta.openingIntro || '';
  const subEl = document.getElementById('app-subtitle'); if (subEl) { subEl.textContent = state.campaignMeta.tagline; subEl.classList.toggle('hidden', !state.campaignMeta.tagline); }
  const nextLoc = (preserveLiveHeader && state.campaignMeta.location) ? state.campaignMeta.location : (parsed.location || state.campaignMeta.location);
  const nextDesc = (preserveLiveHeader && state.campaignMeta.sceneDesc) ? state.campaignMeta.sceneDesc : (parsed.sceneDesc || state.campaignMeta.sceneDesc);
  syncSceneHeaderUI(nextLoc || undefined, nextDesc !== undefined ? nextDesc : undefined);
  if (!state.storyEntries.some((e) => e.type === 'dm')) renderStoryLogFromState();
  document.getElementById('clocks-box').innerHTML = parsed.clocks.length > 0 ? parsed.clocks.map((c) => `<div class="p-3 rounded-xl bg-surfaceAlt border border-stone-800"><div class="flex justify-between gap-2 mb-1.5"><span class="font-medium text-stone-200 truncate">${escapeHtml(c.label)}</span><span class="text-amber-400 font-semibold shrink-0">${c.cur} / ${c.max}</span></div><div class="h-2 rounded-full bg-canvas overflow-hidden"><div class="h-full bg-amber-500 rounded-full transition-all" style="width: ${Math.max(0, Math.min(100, Math.round((c.cur / c.max) * 100)))}%"></div></div></div>`).join('') : '<p class="text-stone-400">No clocks found in campaign files.</p>';
  document.getElementById('milestones-box').innerHTML = parsed.milestones.length > 0 ? `<p class="font-semibold text-stone-300">Milestones &amp; Quests</p>` + parsed.milestones.map((m, idx) => `<p class="${(m.status === 'COMPLETED' || m.status === 'DONE') ? 'text-emerald-400/80 line-through' : (m.status === 'ACTIVE' || m.status === 'IN PROGRESS') ? 'text-amber-300' : 'text-stone-400'}">${idx + 1}. [${escapeHtml(m.status)}] ${escapeHtml(m.text)}</p>`).join('') : '<p class="font-semibold text-stone-300">Milestones &amp; Quests</p><p class="text-stone-400">No milestones found.</p>';
  renderWorldPatchReviewUI();
}

function renderCheckpointsUI() {
  const list = Array.isArray(state.checkpoints) ? [...state.checkpoints].reverse() : [];
  const renderInto = (el) => {
    if (!el) return;
    if (list.length === 0) { el.innerHTML = '<p class="text-[11px] text-stone-400">No section checkpoints yet.</p>'; return; }
    el.innerHTML = list.map((cp) => {
      const t = new Date(cp.savedAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return `<div class="p-2 rounded-xl bg-surfaceAlt border border-stone-800 flex items-center justify-between gap-2 text-[11px]"><div class="min-w-0"><p class="font-semibold text-stone-200 truncate">${escapeHtml(cp.label || 'Checkpoint')}</p><p class="text-[10px] text-stone-400">${escapeHtml(t)}</p></div><div class="flex items-center gap-1 shrink-0"><button type="button" data-cp-id="${escapeHtml(cp.id)}" class="cp-load-btn px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-500/50 text-amber-200 font-semibold">Redo</button><button type="button" data-cp-id="${escapeHtml(cp.id)}" class="cp-del-btn px-1.5 py-1 rounded bg-canvas hover:bg-rose-950/60 border border-stone-700 text-stone-400 hover:text-rose-300">&times;</button></div></div>`;
    }).join('');
  };
  renderInto(document.getElementById('tracker-checkpoints-list')); renderInto(document.getElementById('modal-checkpoints-list'));
  const undoBtn = document.getElementById('btn-undo-last-turn'); if (undoBtn) undoBtn.disabled = !(Array.isArray(state.undoStack) && state.undoStack.length > 0);
  const oocSel = document.getElementById('ooc-cp-select'), oocLoad = document.getElementById('btn-ooc-load-cp');
  if (oocSel) oocSel.innerHTML = list.length > 0 ? list.map((cp) => `<option value="${escapeHtml(cp.id)}" class="bg-surface text-stone-100">${escapeHtml(cp.label || 'Checkpoint')}</option>`).join('') : '<option value="">No checkpoints yet</option>';
  if (oocLoad) oocLoad.disabled = list.length === 0;
  syncOocModeUI();
}

function renderXpTrackerUI() {
  const statusEl = document.getElementById('char-xp-status'), barEl = document.getElementById('char-xp-bar'), nextEl = document.getElementById('char-xp-next');
  if (!statusEl || !barEl || !nextEl) return;
  const parsedXp = parseXpFromMarkdown(getCombinedCharacterMarkdown()), xp = typeof parsedXp === 'number' ? parsedXp : Math.max(0, Number(state.parsedChar?.xp) || 0);
  if (state.parsedChar) state.parsedChar.xp = xp;
  const declaredLvl = getCharacterLevel(), declaredFloor = DND_5E_XP_THRESHOLDS[declaredLvl - 1] || 0, nextTarget = declaredLvl < 20 ? DND_5E_XP_THRESHOLDS[declaredLvl] : declaredFloor;
  statusEl.textContent = `${xp} XP · Lvl ${declaredLvl}`;
  if (declaredLvl >= 20) { barEl.style.width = '100%'; nextEl.textContent = 'Max 5e Level (20) reached'; }
  else if (xp < declaredFloor) { const tierSpan = Math.max(1, nextTarget - declaredFloor); barEl.style.width = `${Math.max(0, Math.min(100, Math.round((xp / tierSpan) * 100)))}%`; nextEl.textContent = xp >= tierSpan ? `Level Up Ready! (${xp}/${tierSpan} XP)` : `${tierSpan - xp} XP to Level ${declaredLvl + 1}`; }
  else { const span = Math.max(1, nextTarget - declaredFloor); barEl.style.width = `${Math.max(0, Math.min(100, Math.round(((xp - declaredFloor) / span) * 100)))}%`; nextEl.textContent = xp >= nextTarget ? `Level Up Ready! (${xp}/${nextTarget} XP)` : `${nextTarget - xp} XP to Level ${declaredLvl + 1}`; }
}

function renderCharacterSwitcher() {
  const wrap = document.getElementById('char-switcher-wrap'), select = document.getElementById('char-switcher'), activePath = state.files.character.path || getConfig().charPath;
  if (!Array.isArray(state.repoCharacters) || state.repoCharacters.length <= 1) { wrap.classList.add('hidden'); select.innerHTML = ''; return; }
  select.innerHTML = state.repoCharacters.map((path) => `<option value="${escapeHtml(path)}" ${path === activePath ? 'selected' : ''}>Switch Character: ${escapeHtml(formatCharSwitcherLabel(path))}</option>`).join('');
  wrap.classList.remove('hidden');
}

function renderCharacterExtrasUI() {
  const bar = document.getElementById('char-extras-bar'), histBtn = document.getElementById('btn-view-char-history'), strip = document.getElementById('char-gallery-strip');
  const traitsInline = document.getElementById('char-traits-inline'), traitsCount = document.getElementById('char-traits-count');
  const combinedMd = getCombinedCharacterMarkdown();
  const traitGroups = typeof parseTraitsAndFeats === 'function' ? parseTraitsAndFeats(combinedMd) : [];
  if (traitsCount) traitsCount.textContent = String(traitGroups.length);
  if (traitsInline) traitsInline.innerHTML = buildCharacterTraitsHtml(combinedMd, traitGroups);
  if (!bar || !histBtn || !strip) return;
  const hasHist = Boolean(state.charFolderExtras?.historyFile), imgs = Array.isArray(state.charFolderExtras?.images) ? state.charFolderExtras.images : [];
  histBtn.classList.toggle('hidden', !hasHist);
  strip.innerHTML = imgs.slice(0, 6).map((img, idx) => {
    const fName = img.path.split('/').pop(), tag = /_prt\./i.test(fName) ? 'Portrait' : /_chr\./i.test(fName) ? 'Full Art' : fName.replace(/\.[^.]+$/, '').slice(0, 14);
    return `<button type="button" data-char-img-idx="${idx}" class="char-gal-btn px-2 py-0.5 rounded-lg bg-surfaceAlt hover:bg-stone-700 border border-stone-700 text-stone-200 text-[11px] transition">&#128444; ${escapeHtml(tag)}</button>`;
  }).join('');
  bar.classList.toggle('hidden', !hasHist && imgs.length === 0);
}

function buildCharacterTraitsHtml(md, preParsedGroups = null) {
  const groups = Array.isArray(preParsedGroups) ? preParsedGroups : (typeof parseTraitsAndFeats === 'function' ? parseTraitsAndFeats(md) : []);
  if (groups.length > 0) {
    return groups.map((g) => {
      const itemsHtml = (g.items || []).map((it) => {
        const meta = it.source ? ` <span class="text-[10px] text-amber-300/80">(${escapeHtml(it.source)})</span>` : '';
        return `<li class="text-xs leading-relaxed text-stone-200"><strong class="text-amber-100">${escapeHtml(it.name)}</strong>${meta}${it.detail ? `: <span class="text-stone-300">${escapeHtml(it.detail)}</span>` : ''}</li>`;
      }).join('');
      return `<div class="p-2.5 rounded-xl bg-surfaceAlt border border-stone-800 space-y-1.5"><h5 class="text-[10px] uppercase tracking-wider font-bold text-amber-300">${escapeHtml(g.category)}</h5><ul class="space-y-1 list-disc pl-4">${itemsHtml}</ul></div>`;
    }).join('');
  }
  if (!md || !md.trim()) return '<p class="text-xs text-stone-400">Load a character sheet to view traits and feats.</p>';
  const sections = md.split(/\n(?=##\s+)/).map((blk) => { const m = blk.match(/^##\s+([^\n]+)\n([\s\S]*)$/); return m ? { title: m[1].trim(), body: m[2].trim() } : null; }).filter(Boolean);
  const wantedRx = /(?:Feature|Feat|Trait|Invocation|Persona|Appearance|Playstyle|Tactical|Background|Lineage|Ability|Notes)/i;
  const matched = sections.filter((s) => wantedRx.test(s.title) && s.body);
  if (matched.length === 0) return `<div class="font-serif text-[15px] leading-relaxed text-stone-200 space-y-3">${formatProseHtml(md)}</div>`;
  return matched.map((s) => {
    const cleanBody = s.body.replace(/^\s*[-*]\s+/gm, '• ').replace(/^\s*\d+\.\s+/gm, (m) => m.trim() + ' ');
    return `<div class="p-3.5 rounded-xl bg-surfaceAlt border border-stone-800 space-y-2"><h4 class="text-[11px] uppercase tracking-wider font-bold text-amber-300">${escapeHtml(s.title)}</h4><div class="text-xs sm:text-[13px] leading-relaxed text-stone-200 space-y-1.5">${formatProseHtml(cleanBody)}</div></div>`;
  }).join('');
}

async function renderCharacterPortrait(parsed) {
  const btn = document.getElementById('char-portrait-btn'), img = document.getElementById('char-portrait-img');
  if (!btn || !img) return;
  const cfg = getConfig(), charPath = state.files.character.path || cfg.charPath || '', rawHint = String(parsed?.portrait || '').trim(), folderImgs = state.charFolderExtras?.images || [];
  const renderKey = `${cfg.ghOwner}/${cfg.ghRepo}|${charPath}|${rawHint}|${state.repoImageFiles.length}|${folderImgs.length}`;
  if (state.activePortraitKey === renderKey) return;
  state.activePortraitKey = renderKey;
  const hidePortrait = () => { state.activePortraitAsset = null; img.removeAttribute('src'); btn.classList.add('hidden'); };
  let match = folderImgs.find((f) => /_prt\.[^.]+$/i.test(f.path)) || null;
  if (!match && /^https?:\/\//i.test(rawHint)) { state.activePortraitAsset = { url: rawHint, path: rawHint }; img.src = rawHint; btn.classList.remove('hidden'); return; }
  const imgs = Array.isArray(state.repoImageFiles) ? state.repoImageFiles : [];
  const allTreeImgs = (state.repoTree || []).filter((i) => i.type === 'blob' && /\.(png|jpe?g|webp|gif|svg)$/i.test(i.path));
  const searchPool = allTreeImgs.length > 0 ? [...imgs, ...allTreeImgs] : imgs;
  if (!match && rawHint && searchPool.length > 0) {
    const cleanHint = rawHint.replace(/^\.?\//, '').toLowerCase(), hintBase = cleanHint.split('/').pop();
    match = searchPool.find((f) => f.path.toLowerCase() === cleanHint) || searchPool.find((f) => f.path.toLowerCase().endsWith('/' + cleanHint)) || searchPool.find((f) => f.path.split('/').pop().toLowerCase() === hintBase);
  }
  if (!match && folderImgs.length > 0) match = folderImgs.find((f) => /_chr\.[^.]+$/i.test(f.path)) || folderImgs[0];
  const manifestAssets = Array.isArray(state.files?.assetIndex?.data?.assets) ? state.files.assetIndex.data.assets : [];
  if (!match && manifestAssets.length > 0 && searchPool.length > 0) {
    const stem = getCharStem(charPath), firstN = String(parsed?.name || '').split(/\s+/)[0].replace(/[^a-z0-9]/gi, '').toLowerCase();
    const entry = manifestAssets.find((a) => /portrait/i.test(a.kind || '') && Array.isArray(a.tags) && a.tags.some((t) => { const lt = String(t || '').toLowerCase().replace(/[^a-z0-9]/g, ''); return lt && (lt === stem || (firstN && lt === firstN)); }));
    if (entry?.path) match = searchPool.find((f) => f.path.toLowerCase() === entry.path.toLowerCase()) || null;
  }
  if (!match && charPath && imgs.length > 0) {
    const norm = (s) => String(s || '').toLowerCase().replace(/[\s_-]+/g, ''), fileStem = norm(getCharStem(charPath)), nameStem = norm(parsed?.name || '');
    match = imgs.find((f) => { const imgStem = norm(f.path.split('/').pop().replace(/\.[^.]+$/, '')); return imgStem === fileStem || (nameStem && imgStem === nameStem); });
  }
  if (!match) { hidePortrait(); return; }
  try { let b64 = state.assetCache[match.sha]; if (!b64) { b64 = await ghGetBlobBase64(cfg, match.sha); state.assetCache[match.sha] = b64; } state.activePortraitAsset = match; img.src = `data:${getMimeTypeFromPath(match.path)};base64,${b64}`; btn.classList.remove('hidden'); }
  catch (_) { hidePortrait(); }
}

function renderCharacterPreparedMovesUI() {
  const box = document.getElementById('char-prepared-moves-box'); if (!box) return;
  const moves = Array.isArray(state.preparedMoves) ? state.preparedMoves : [];
  if (moves.length === 0) { box.innerHTML = '<p class="text-[11px] text-stone-400">No tactics yet. Tap + Add above.</p>'; return; }
  box.innerHTML = moves.map((mv, idx) => `<div class="px-2.5 py-1.5 rounded-xl bg-surfaceAlt border border-stone-800 flex items-center justify-between gap-1.5 text-xs"><button type="button" data-cmove-idx="${idx}" title="${escapeHtml(mv.action)}" class="cmove-run-btn text-left font-medium text-amber-200 hover:text-amber-100 truncate flex-1">${escapeHtml(mv.label)}</button><div class="flex items-center gap-1 shrink-0"><button type="button" data-cmove-idx="${idx}" title="Add to input box" class="cmove-mix-btn w-5 h-5 rounded bg-canvas hover:bg-stone-700 border border-stone-700 text-stone-300 text-[11px] leading-none">+</button><button type="button" data-cmove-idx="${idx}" title="Remove" class="cmove-del-btn w-5 h-5 rounded bg-canvas hover:bg-rose-950/60 border border-stone-700 text-stone-400 hover:text-rose-300 text-[11px] leading-none">&times;</button></div></div>`).join('');
  syncTurnPhaseUI();
}

function renderCharacterUI(parsed) {
  state.parsedChar = parsed; state.characterName = parsed.name || 'Player';
  renderCharacterPortrait(parsed);
  const weap = getActiveWeaponProfile();
  document.getElementById('equipped-weapon-name').textContent = weap.name || 'Weapon';
  document.getElementById('equipped-weapon-stats').textContent = `${weap.atkMod >= 0 ? `+${weap.atkMod}` : weap.atkMod} · ${weap.count}d${weap.sides}${weap.dmgMod === 0 ? '' : (weap.dmgMod > 0 ? `+${weap.dmgMod}` : weap.dmgMod)}`;
  const wList = (Array.isArray(parsed.weapons) && parsed.weapons.length > 0) ? parsed.weapons : [weap];
  if (!Array.isArray(state.equippedWeaponNames) || (state.equippedWeaponNames.length === 0 && !state._handsTouched)) {
    state.equippedWeaponNames = wList[0]?.name ? [wList[0].name] : []; state._handsTouched = true;
  }
  const eqSet = new Set((state.equippedWeaponNames || []).map((n) => n.toLowerCase()));
  const activeHands = [...(state.equippedWeaponNames || [])];
  if (state.shieldEquipped) activeHands.push('Shield');
  const handsLabelEl = document.getElementById('active-hands-label');
  if (handsLabelEl) handsLabelEl.textContent = activeHands.length > 0 ? activeHands.join(' + ') : 'Empty Hands';
  const wMinBtn = document.getElementById('btn-toggle-weapons-min');
  if (wMinBtn) wMinBtn.textContent = state.weaponsMinimized ? 'All' : 'Min';
  const weaponsBox = document.getElementById('weapons-box');
  if (weaponsBox) {
    const rows = wList.map((w, idx) => ({ w, idx, isEq: eqSet.has(w.name.toLowerCase()) }));
    const visibleRows = (state.weaponsMinimized && rows.some((r) => r.isEq)) ? rows.filter((r) => r.isEq) : rows;
    weaponsBox.innerHTML = visibleRows.map(({ w, idx, isEq }) => {
      const atkStr = w.atkMod >= 0 ? `+${w.atkMod}` : String(w.atkMod), dmgStr = `${w.count}d${w.sides}${w.dmgMod === 0 ? '' : (w.dmgMod > 0 ? `+${w.dmgMod}` : w.dmgMod)}`;
      return `<div class="px-2 py-1 rounded-xl bg-canvas/85 border ${isEq ? 'border-amber-500/50' : 'border-stone-800'} flex items-center justify-between gap-1.5"><input type="checkbox" data-weapon-idx="${idx}" ${isEq ? 'checked' : ''} title="Check if equipped in hand" class="weapon-equip-chk rounded bg-surfaceAlt border-stone-600 text-amber-500 cursor-pointer shrink-0" /><button type="button" data-weapon-idx="${idx}" class="weapon-atk-btn min-w-0 flex-1 text-left group"><div class="flex items-center gap-1"><span class="font-semibold text-stone-100 group-hover:text-amber-200 truncate">${escapeHtml(w.name)}</span>${w.tags ? `<span class="text-[10px] text-stone-400 truncate">· ${escapeHtml(w.tags)}</span>` : ''}</div></button><span class="text-[11px] font-mono text-amber-300 font-semibold shrink-0">${atkStr} · ${dmgStr}</span></div>`;
    }).join('');
  }
  const spellsWrap = document.getElementById('spells-wrap'), spellsBox = document.getElementById('spells-box'), spellsBadge = document.getElementById('spells-dc-badge'), spellsMinBtn = document.getElementById('btn-toggle-spells-min');
  if (spellsWrap && spellsBox) {
    const sList = Array.isArray(parsed.spells) ? parsed.spells : [];
    if (sList.length > 0) {
      if (spellsBadge) spellsBadge.textContent = `DC ${getSpellSaveDC()} · +${getSpellAttackMod()} Atk`;
      if (spellsMinBtn) spellsMinBtn.textContent = state.spellsCollapsed ? 'Show' : 'Hide';
      spellsBox.classList.toggle('hidden', Boolean(state.spellsCollapsed));
      spellsBox.innerHTML = sList.map((sp, idx) => {
        const tags = [sp.levelTag, sp.isConc ? 'Conc' : '', sp.isBonus ? 'Bonus' : (sp.isReaction ? 'React' : '')].filter(Boolean).join(' · ');
        return `<div class="px-2 py-1 rounded-xl bg-canvas/85 border border-stone-800 flex items-center justify-between gap-2"><button type="button" data-spell-idx="${idx}" title="${escapeHtml(sp.summary || sp.name)}" class="spell-cast-btn min-w-0 flex-1 text-left group"><div class="flex items-center gap-1.5"><span class="font-semibold text-violet-100 group-hover:text-amber-200 truncate">${escapeHtml(sp.name)}</span><span class="text-[10px] px-1.5 rounded bg-violet-500/15 text-violet-300 shrink-0">${escapeHtml(tags)}</span></div>${sp.summary ? `<p class="text-[10px] text-stone-400 truncate mt-0.5">${escapeHtml(sp.summary)}</p>` : ''}</button><button type="button" data-spell-mix-idx="${idx}" title="Add to action bar" class="spell-mix-btn w-5 h-5 rounded bg-surfaceAlt hover:bg-stone-700 border border-stone-700 text-stone-300 text-[11px] leading-none shrink-0">+</button></div>`;
      }).join('');
      spellsWrap.classList.remove('hidden');
    } else { spellsWrap.classList.add('hidden'); spellsBox.innerHTML = ''; }
  }
  const invBodyEl = document.getElementById('inventory-body'), invColBtn = document.getElementById('btn-toggle-inventory-collapse');
  if (invBodyEl) invBodyEl.classList.toggle('hidden', Boolean(state.inventoryCollapsed));
  if (invColBtn) invColBtn.textContent = state.inventoryCollapsed ? 'Open' : 'Hide';
  state.preparedMoves = parsePreparedMoves(getCombinedCharacterMarkdown(), parsed);
  renderCharacterPreparedMovesUI();
  document.getElementById('char-name').textContent = parsed.name; document.getElementById('char-class').textContent = parsed.subtitle;
  const input = document.getElementById('action-input'); if (input && !state.oocMode) input.placeholder = parsed.name && parsed.name !== 'Active Character' ? `What does ${parsed.name.split(/\s+/)[0]} do next?` : 'What do you do next?';
  const hpEl = document.getElementById('char-hp');
  if (parsed.hp !== null && parsed.maxHp !== null) { hpEl.textContent = `${parsed.hp} / ${parsed.maxHp}`; const r = parsed.maxHp > 0 ? parsed.hp / parsed.maxHp : 1; hpEl.className = r <= 0.25 ? 'text-sm font-semibold text-rose-400 mt-0.5' : r <= 0.5 ? 'text-sm font-semibold text-amber-400 mt-0.5' : 'text-sm font-semibold text-emerald-400 mt-0.5'; }
  else { hpEl.textContent = '-- / --'; hpEl.className = 'text-sm font-semibold text-stone-400 mt-0.5'; }
  const acEl = document.getElementById('char-ac'), tempAcBonus = (state.combatState?.active && Number(state.combatState?.economy?.tempAcBonus)) ? Number(state.combatState.economy.tempAcBonus) : 0;
  if (parsed.ac !== null) { acEl.textContent = tempAcBonus > 0 ? `${Number(parsed.ac) + tempAcBonus} (${parsed.ac}+${tempAcBonus})` : String(parsed.ac); acEl.className = tempAcBonus > 0 ? 'text-sm font-semibold text-sky-300 mt-0.5' : 'text-sm font-semibold text-stone-100 mt-0.5'; }
  else { acEl.textContent = '--'; acEl.className = 'text-sm font-semibold text-stone-100 mt-0.5'; }
  const shdBtn = document.getElementById('btn-toggle-shield-equip');
  if (shdBtn) { shdBtn.textContent = state.shieldEquipped ? 'Shd: ON' : 'Shd: OFF'; shdBtn.className = state.shieldEquipped ? 'px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/60 text-[9px] font-semibold text-emerald-200 leading-none transition' : 'px-1.5 py-0.5 rounded bg-canvas hover:bg-stone-700 border border-stone-700 text-[9px] font-semibold text-stone-300 leading-none transition'; }
  document.getElementById('char-gold').textContent = `${parsed.gold} ${parsed.currencyUnit}`;
  const resWrap = document.getElementById('resources-wrap'), resBox = document.getElementById('resources-box');
  if (Array.isArray(parsed.resources) && parsed.resources.length > 0) {
    resBox.innerHTML = parsed.resources.map((r, idx) => `<div class="px-2.5 py-1.5 rounded-xl bg-surfaceAlt border border-stone-800 flex items-center justify-between gap-2 text-xs"><span class="truncate text-stone-200 font-medium">${escapeHtml(r.name)}</span><div class="flex items-center gap-1.5 shrink-0"><button type="button" data-res-idx="${idx}" data-res-delta="-1" class="res-adj-btn w-5 h-5 rounded bg-canvas hover:bg-stone-700 border border-stone-700 text-stone-300 text-xs leading-none">-</button><span class="${r.cur <= 0 ? 'text-rose-300' : 'text-amber-300'} font-semibold min-w-[28px] text-center">${r.cur}/${r.max}</span><button type="button" data-res-idx="${idx}" data-res-delta="1" class="res-adj-btn w-5 h-5 rounded bg-canvas hover:bg-stone-700 border border-stone-700 text-stone-300 text-xs leading-none">+</button></div></div>`).join('');
    resWrap.classList.remove('hidden');
  } else { resWrap.classList.add('hidden'); resBox.innerHTML = ''; }
  const invBox = document.getElementById('inventory-box');
  if (invBox) {
    if (Array.isArray(parsed.inventory) && parsed.inventory.length > 0) {
      const weaponNames = new Set((parsed.weapons || []).map((w) => w.name.toLowerCase())), activeWeapName = String(getActiveWeaponProfile().name || '').toLowerCase();
      invBox.innerHTML = parsed.inventory.map((it, idx) => {
        const low = it.name.toLowerCase(), norm = low.replace(/s$/, '');
        const isShield = /\bshield\b/i.test(it.name) && !/spell/i.test(it.name);
        const isArmor = /\b(?:leather\s*armor|studded\s*leather|chain\s*(?:shirt|mail)|scale\s*mail|breastplate|half\s*plate|ring\s*mail|hide\s*armor|padded\s*armor|splint|plate\s*armor)\b/i.test(it.name);
        const isWeapon = !/\b(?:bolts|arrows)\b/i.test(it.name) && (weaponNames.has(low) || weaponNames.has(norm) || /\b(?:sword|dagger|bow|crossbow|axe|mace|spear|javelin|rapier|hammer|glaive|halberd)\b/i.test(it.name));
        const isEquipped = (isShield && state.shieldEquipped) || (isWeapon && activeWeapName && (activeWeapName === low || activeWeapName === norm || low.includes(activeWeapName)));
        let actionPill = '';
        if (isShield) actionPill = `<button type="button" data-inv-idx="${idx}" data-inv-act="shield" class="px-2 py-0.5 rounded bg-sky-500/15 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-[10px] font-semibold shrink-0">${state.shieldEquipped ? 'Stow' : 'Equip'}</button>`;
        else if (isArmor) actionPill = `<button type="button" data-inv-idx="${idx}" data-inv-act="armor" class="px-2 py-0.5 rounded bg-sky-500/15 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-[10px] font-semibold shrink-0">Equip</button>`;
        else if (isWeapon) actionPill = `<button type="button" data-inv-idx="${idx}" data-inv-act="weapon" class="px-2 py-0.5 rounded ${isEquipped ? 'bg-amber-500/25 border-amber-400 text-amber-200' : 'bg-surfaceAlt hover:bg-stone-700 border-stone-600 text-stone-200'} border text-[10px] font-semibold shrink-0">${isEquipped ? 'Active' : 'Equip'}</button>`;
        else actionPill = `<button type="button" data-inv-idx="${idx}" data-inv-act="use" ${it.count <= 0 ? 'disabled' : ''} class="inv-quick-use-btn px-2 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/30 disabled:opacity-35 border border-emerald-500/40 text-emerald-200 text-[10px] font-semibold shrink-0">Use</button>`;
        return `<div class="px-2.5 py-1.5 rounded-xl bg-surfaceAlt border border-stone-800 flex items-center justify-between gap-1.5 text-xs"><button type="button" data-inv-use="${escapeHtml(it.name)}" title="Tap to mix into message bar" class="inv-use-btn text-left truncate text-stone-200 hover:text-amber-200 font-medium flex-1 min-w-0">${escapeHtml(it.name)}</button>${actionPill}<div class="flex items-center gap-1 shrink-0"><button type="button" data-inv-idx="${idx}" data-inv-delta="-1" class="inv-adj-btn w-5 h-5 rounded bg-canvas hover:bg-stone-700 border border-stone-700 text-stone-300 text-xs leading-none">-</button><span class="${it.count <= 0 ? 'text-rose-300' : 'text-emerald-300'} font-semibold min-w-[22px] text-center">x${it.count}</span><button type="button" data-inv-idx="${idx}" data-inv-delta="1" class="inv-adj-btn w-5 h-5 rounded bg-canvas hover:bg-stone-700 border border-stone-700 text-stone-300 text-xs leading-none">+</button></div></div>`;
      }).join('');
    } else invBox.innerHTML = '<p class="text-[11px] text-stone-400">No items tracked yet.</p>';
  }
  document.getElementById('skills-grid').innerHTML = parsed.skills.map((sk) => `<button type="button" data-skill="${escapeHtml(sk.name)}" data-mod="${sk.mod}" class="skill-btn min-h-[34px] px-2 rounded-lg bg-surfaceAlt hover:bg-stone-700/70 border border-stone-700/80 text-[11px] font-medium flex items-center justify-between gap-1"><span class="truncate">${escapeHtml(sk.name)}</span><span class="text-amber-400 shrink-0">${sk.mod >= 0 ? `+${sk.mod}` : sk.mod}</span></button>`).join('');
  const savesGrid = document.getElementById('saves-grid');
  if (savesGrid) savesGrid.innerHTML = (parsed.saves || []).map((sv) => `<button type="button" data-save="${escapeHtml(sv.name)}" data-mod="${sv.mod}" class="save-btn min-h-[32px] px-2 rounded-lg bg-surfaceAlt hover:bg-stone-700/70 border border-stone-700/80 text-[11px] font-medium flex items-center justify-between gap-1"><span>${escapeHtml(sv.name)}</span><span class="text-sky-300">${sv.mod >= 0 ? `+${sv.mod}` : sv.mod}</span></button>`).join('');
  renderCharacterExtrasUI(); renderXpTrackerUI(); renderStatusStripUI(); syncTurnPhaseUI();
}

function adjustCharacterStat(kind, delta) {
  if (kind === 'hp') {
    if (state.parsedChar.hp === null || state.parsedChar.maxHp === null) return;
    const nextHp = Math.max(0, Math.min(state.parsedChar.maxHp, state.parsedChar.hp + delta)); if (nextHp === state.parsedChar.hp) return;
    state.parsedChar.hp = nextHp; mutateCharFile('state', (md) => replaceStatInMarkdown(md, '(?:Current\\s+)?HP|Hit\\s*Points', `${nextHp} / ${state.parsedChar.maxHp}`));
    renderCharacterUI(state.parsedChar); renderConcentrationUI(); renderDeathSavesUI(); scheduleCharacterStatCommit();
  } else if (kind === 'gold') {
    const nextGold = Math.max(0, (state.parsedChar.gold || 0) + delta); if (nextGold === state.parsedChar.gold) return;
    const unit = state.parsedChar.currencyUnit || 'gp'; state.parsedChar.gold = nextGold;
    mutateCharFile('state', (md) => { const u = replaceStatInMarkdown(md, 'Gold|Currency|Wealth|Coins?|Purse|Credits|Money', `${nextGold} ${unit}`); return u !== md ? u : `${md.trim()}\n- **Gold:** ${nextGold} ${unit}\n`; });
    renderCharacterUI(state.parsedChar); scheduleCharacterStatCommit();
  }
}

function adjustCharacterXp(delta) {
  const currentXp = parseXpFromMarkdown(getCombinedCharacterMarkdown()) ?? (Number(state.parsedChar?.xp) || 0), nextXp = Math.max(0, currentXp + (Number(delta) || 0));
  if (nextXp === currentXp) return; if (state.parsedChar) state.parsedChar.xp = nextXp;
  mutateCharFile('state', (md) => upsertXpInMarkdown(md, nextXp));
  renderXpTrackerUI(); scheduleCharacterStatCommit();
}

function equipArmorFromInventory(armorName) {
  const md = getCombinedCharacterMarkdown(), dexM = md.match(/\bDEX\b[^\n\d+-]{0,12}\(?([+-]\d+)\)?/i), dexMod = dexM ? Number(dexM[1]) : 0, n = String(armorName || '').toLowerCase();
  let baseAc = null;
  if (/studded\s*leather/.test(n)) baseAc = 12 + dexMod;
  else if (/padded|leather/.test(n)) baseAc = 11 + dexMod;
  else if (/hide/.test(n)) baseAc = 12 + Math.min(2, dexMod);
  else if (/chain\s*shirt/.test(n)) baseAc = 13 + Math.min(2, dexMod);
  else if (/scale\s*mail|breastplate/.test(n)) baseAc = 14 + Math.min(2, dexMod);
  else if (/half\s*plate/.test(n)) baseAc = 15 + Math.min(2, dexMod);
  else if (/ring\s*mail/.test(n)) baseAc = 14;
  else if (/chain\s*mail/.test(n)) baseAc = 16;
  else if (/splint/.test(n)) baseAc = 17;
  else if (/plate/.test(n)) baseAc = 18;
  if (baseAc === null) return;
  const nextAc = baseAc + (state.shieldEquipped ? 2 : 0);
  state.parsedChar.ac = nextAc;
  mutateCharFile('state', (m) => replaceStatInMarkdown(m, 'AC|Armor\\s*Class|Defense', String(nextAc)));
  renderCharacterUI(state.parsedChar); scheduleCharacterStatCommit(); saveCampaignMemory();
  appendSystemMessage(`Equipped ${armorName} — AC is now ${nextAc}.`, 'success');
}

/* ================= SESSION LOG & STORY RENDERER ================= */
function buildSessionLogMarkdown(cfg) {
  const snap = exportEngineState({ includeFiles: false, maxLog: MAX_REPO_LOG_ENTRIES });
  const recentEntries = snap.storyEntries.filter((e) => e.type === 'player' || e.type === 'dm');
  const location = snap.location || document.getElementById('scene-location').textContent.trim();
  const compLines = (snap.companions || []).length > 0 ? snap.companions.map((c) => `${c.name} (${c.hp}/${c.maxHp} HP, ${c.status || 'Active'}, Items: ${(c.items || []).join(', ') || 'None'})`).join(' | ') : 'None';
  const existingMd = String(state.files?.sessionLog?.content || '').trim();
  const splitIdx = existingMd.search(/(?:^|\n)##\s+Recent\s+Turns\b|<!--\s*SOLO_RPG_STATE_JSON/i);
  const customPrefix = existingMd && !/^- \*\*Current Location:\*\*/m.test(existingMd) ? (splitIdx >= 0 ? existingMd.slice(0, splitIdx).trim() : existingMd) : '';
  const headerLines = customPrefix
    ? [customPrefix, '', '---', '', `- **Current Location:** ${location}`, `- **Pacing Gear:** ${snap.pacingGear}`, `- **Active Character:** ${state.characterName || 'Player'}`, `- **Active Conditions:** ${(snap.activeConditions || []).join(', ') || 'None'}`, `- **Companions:** ${compLines}`, `- **Last Updated:** ${new Date(snap.updatedAt || Date.now()).toISOString()}`, '', '## Recent Turns', '']
    : [`# Session Log — ${cfg.campaignName}`, '', `- **Current Location:** ${location}`, `- **Active Character:** ${state.characterName || 'Player'}`, `- **Active Conditions:** ${(snap.activeConditions || []).join(', ') || 'None'}`, `- **Companions:** ${compLines}`, `- **Last Updated:** ${new Date(snap.updatedAt || Date.now()).toISOString()}`, '', '## Recent Turns', ''];
  const lines = [...headerLines];
  recentEntries.forEach((entry) => {
    if (entry.type === 'player') lines.push(`### ${entry.label || 'Player'}${entry.rollBadge ? ` [${entry.rollBadge}]` : ''}`, entry.text || '', '');
    else if (entry.type === 'dm') { lines.push(`### Dungeon Master${entry.roundNum ? ` (Round ${entry.roundNum})` : ''}`); if (entry.playerBeat) lines.push(entry.playerBeat); if (entry.narrative) lines.push(entry.narrative); lines.push(''); }
  });
  const embedded = JSON.stringify({ ...snap, entries: recentEntries, updatedAt: snap.updatedAt || Date.now() }).replace(/-->/g, '--\\u003e');
  lines.push('<!-- SOLO_RPG_STATE_JSON', embedded, '-->', '');
  return lines.join('\n');
}

function hydrateFromSessionLogMarkdown(md) {
  if (!md) return false;
  const match = md.match(/<!--\s*SOLO_RPG_STATE_JSON\s*\n([\s\S]*?)\n\s*-->/); if (!match) return false;
  try {
    const remote = JSON.parse(match[1]), remoteEntries = Array.isArray(remote.entries) ? remote.entries : [], remoteUpdatedAt = Number(remote.updatedAt) || 0;
    if (remoteEntries.length === 0 || (state.logClearedAt && remoteUpdatedAt <= state.logClearedAt)) return false;
    if (state.storyEntries.length === 0 || remoteUpdatedAt > state.logUpdatedAt) {
      applyEngineState({ ...remote, storyEntries: remoteEntries, updatedAt: remoteUpdatedAt || Date.now() });
      saveCampaignMemory(); renderCombatTrackerUI(); renderCompanionsUI(); renderConcentrationUI(); renderDeathSavesUI(); renderStatusStripUI(); renderStoryLogFromState();
      return true;
    }
  } catch (_) {}
  return false;
}

function buildRecapFromMarkdownFiles() {
  const updates = [];
  (state.files.campaign.content || '').split('\n').forEach((l) => { const m = l.match(/^\s*[-*]\s*Turn Update:\s*(.+)/i); if (m) updates.push(m[1].trim()); });
  (state.files.story.content || '').split('\n').forEach((l) => { const m = l.match(/^\s*[-*]\s*Arc Note:\s*(.+)/i); if (m) updates.push(m[1].trim()); });
  if (updates.length === 0) return false;
  state.storyEntries = [{ id: `dm_recap_${Date.now().toString(36)}`, type: 'dm', label: 'Session Recap (From Repo)', narrative: updates.slice(-5).map((u) => `• ${u}`).join('\n'), suggestedOptions: [] }];
  renderStoryLogFromState(); return true;
}

function renderCardArtDraftBlock(entry) {
  const cd = state.cardArtDrafts?.[entry.id];
  if (!cd) return '';
  if (cd.loading) {
    return `<div class="mt-3 p-3 rounded-xl bg-violet-950/25 border border-violet-400/40 text-xs text-violet-200 flex items-center gap-2"><span class="inline-block h-2.5 w-2.5 rounded-full bg-violet-400 animate-ping"></span><span>Illustrating scene with STYLE_GUIDE...</span></div>`;
  }
  if (cd.error && !cd.draft) {
    const freeBtns = cd.offerFree ? `<div class="flex flex-wrap gap-1.5 pt-1"><button type="button" data-entry-id="${escapeHtml(entry.id)}" data-art-mode="free_raster" class="card-art-free-btn px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-200 text-[11px] font-semibold">&#128444; Free AI Painting</button><button type="button" data-entry-id="${escapeHtml(entry.id)}" data-art-mode="svg" class="card-art-free-btn px-2.5 py-1 rounded-lg bg-violet-500/20 hover:bg-violet-500/35 border border-violet-400/60 text-violet-200 text-[11px] font-semibold">&#127912; Fast SVG Art</button><button type="button" data-entry-id="${escapeHtml(entry.id)}" class="card-art-discard-btn px-2.5 py-1 rounded-lg bg-canvas border border-stone-700 text-stone-400 text-[11px]">Dismiss</button></div>` : '';
    return `<div class="mt-3 p-3 rounded-xl bg-rose-950/20 border border-rose-500/35 text-xs text-rose-200 space-y-2"><p>${escapeHtml(cd.error)}</p>${freeBtns}</div>`;
  }
  const d = cd.draft;
  if (!d) return '';
  return `<div class="mt-3 p-3 rounded-xl bg-violet-950/25 border border-violet-400/45 space-y-2.5">
    <div class="flex items-center justify-between gap-2 text-[10px]"><span class="uppercase tracking-wider text-violet-300 font-bold">Scene Art Preview</span><span class="text-stone-400">Not saved yet</span></div>
    <div class="rounded-lg overflow-hidden border border-stone-700 bg-canvas">${d.isSvg ? `<div class="w-full max-h-60 overflow-hidden flex items-center justify-center">${d.svgText}</div>` : `<img src="${d.dataUrl}" alt="Scene preview" class="w-full max-h-60 object-cover mx-auto" />`}</div>
    <input type="text" value="${escapeHtml(cd.targetPath || '')}" class="card-art-path-input w-full px-2.5 py-1 rounded-lg bg-canvas border border-stone-700 text-[11px] text-stone-100 font-mono" />
    <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
      ${(d.rawBase64 || d.isSvg) ? `<button type="button" data-entry-id="${escapeHtml(entry.id)}" class="card-art-save-btn flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold">Save to GitHub</button>` : `<span class="flex-1 text-[10px] text-amber-200">CORS blocked image bytes — try Fast SVG or Redraw</span>`}
      <button type="button" data-entry-id="${escapeHtml(entry.id)}" class="card-art-redraw-btn px-2.5 py-1.5 rounded-lg bg-surfaceAlt hover:bg-stone-700 border border-stone-600 text-stone-200 font-medium">Redraw</button>
      <button type="button" data-entry-id="${escapeHtml(entry.id)}" class="card-art-discard-btn px-2.5 py-1.5 rounded-lg bg-canvas hover:bg-stone-800 border border-stone-700 text-stone-400">Discard</button>
    </div>
  </div>`;
}

function buildEntryElement(entry, attachSuggested = false) {
  const el = document.createElement('article');
  if (entry.type === 'dm') {
    if (!entry.id) entry.id = `dm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    el.className = 'p-3.5 sm:p-4 rounded-xl bg-surfaceAlt/80 border border-stone-800/90';
    const badgesHtml = Array.isArray(entry.stateBadges) && entry.stateBadges.length > 0 ? entry.stateBadges.map((b) => `<span class="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 text-[11px] font-medium">${escapeHtml(b)}</span>`).join('') : '';
    const rollHeaderHtml = (entry.rollSummary || badgesHtml) ? `<div class="mb-2.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">${entry.rollSummary ? `<span class="font-semibold">${escapeHtml(entry.rollSummary)}</span>` : '<span></span>'}${badgesHtml ? `<div class="flex flex-wrap items-center gap-1">${badgesHtml}</div>` : ''}</div>` : '';
    const sceneArtHtml = entry.sceneImagePath ? `<div class="scene-art-wrap hidden mb-3 rounded-xl overflow-hidden border border-stone-700/80 bg-canvas"><button type="button" data-scene-art="${escapeHtml(entry.sceneImagePath)}" class="scene-art-btn block w-full text-left group"><img alt="${escapeHtml(entry.sceneImagePath)}" class="scene-art-img w-full max-h-52 object-cover group-hover:opacity-95 transition" /><div class="px-2.5 py-1 text-[10px] text-stone-400 flex items-center justify-between"><span>${escapeHtml(entry.sceneImagePath.split('/').pop())}</span><span class="text-amber-300">Tap to zoom</span></div></button></div>` : '';
    const cleanBeat = String(entry.playerBeat || '').replace(/[ \t]+([.,!?;:])(?!:ROLL::)/g, '$1').replace(/([.!?])[ \t]*\.(?=\s|$)/g, '$1');
    const beatHtml = cleanBeat ? `<div class="font-serif text-[16px] leading-relaxed text-stone-200 space-y-2.5 mb-3 pb-3 border-b border-stone-800/80">${formatProseHtml(cleanBeat)}</div>` : '';
    const roundPill = entry.roundNum > 0 ? `<span class="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-200 text-[10px] font-display font-bold uppercase tracking-wider">Round ${entry.roundNum}</span>` : '';
    const timePill = entry.durationStr ? `<span class="px-1.5 py-0.5 rounded bg-black/35 border border-stone-700/80 text-stone-400 font-mono text-[10px]">${escapeHtml(entry.durationStr)}</span>` : '';
    const artBtnHtml = `<button type="button" data-entry-id="${escapeHtml(entry.id)}" title="Illustrate this scene" class="card-art-btn text-[10px] px-2 py-0.5 rounded bg-violet-500/15 hover:bg-violet-500/30 border border-violet-400/40 text-violet-200 font-medium transition">&#127912; ${entry.sceneImagePath ? 'Redraw' : 'Art'}</button>`;
    const rewriteBtnHtml = (attachSuggested && state.lastDmRenderContext) ? `<button type="button" class="rewrite-dm-btn text-[10px] px-2 py-0.5 rounded bg-canvas hover:bg-stone-700 border border-stone-700 text-stone-300 font-medium transition">&#8635; Rewrite</button>` : '';
    el.innerHTML = `<div class="flex items-center justify-between gap-2 mb-2"><div class="flex items-center gap-2 min-w-0"><p class="text-[11px] uppercase tracking-wider text-amber-400 font-semibold truncate">${escapeHtml(entry.label || 'Dungeon Master')}</p>${roundPill}${timePill}</div><div class="flex items-center gap-1.5 shrink-0">${artBtnHtml}${rewriteBtnHtml}</div></div>${rollHeaderHtml}${sceneArtHtml}${beatHtml}<div class="font-serif text-[16.5px] leading-relaxed text-stone-200 space-y-3">${formatProseHtml(entry.narrative)}</div>${renderCardArtDraftBlock(entry)}`;
    if (entry.sceneImagePath) hydrateSceneArtEl(el.querySelector('.scene-art-img'), entry.sceneImagePath);
    const opts = Array.isArray(entry.suggestedOptions) ? entry.suggestedOptions : (Array.isArray(entry.suggestedRolls) ? entry.suggestedRolls : []);
    if (attachSuggested && opts.length > 0) renderSuggestedOptions(el, opts);
  } else if (entry.type === 'ooc_art') {
    const draft = state.oocArtDrafts[entry.draftId];
    el.className = 'p-4 rounded-xl bg-violet-950/25 border border-violet-400/45 space-y-3';
    if (!draft) {
      el.innerHTML = `<div class="flex items-center justify-between gap-2"><p class="text-[11px] uppercase tracking-wider text-violet-300 font-bold">OOC Art Draft</p><span class="text-[10px] text-stone-400">${entry.savedPath ? `Saved: ${escapeHtml(entry.savedPath)}` : 'Session expired'}</span></div><p class="text-xs text-stone-300">${escapeHtml(entry.prompt || '')}</p>`;
    } else {
      const defaultPath = entry.savedPath || getDefaultAssetPathForKind(entry.prompt, draft.kind || 'location', draft.isSvg);
      const charPath = getDefaultAssetPathForKind(entry.prompt, 'character', draft.isSvg);
      el.innerHTML = `<div class="flex items-center justify-between gap-2"><p class="text-[11px] uppercase tracking-wider text-violet-300 font-bold">OOC Art Preview (${draft.isSvg ? 'SVG' : 'AI Art'})</p><span class="text-[10px] px-2 py-0.5 rounded bg-violet-500/20 border border-violet-400/40 text-violet-200">${entry.savedPath ? 'Saved to GitHub ✓' : 'Not Saved Yet'}</span></div><p class="text-xs text-stone-300">${escapeHtml(entry.prompt || '')}</p><div class="rounded-xl overflow-hidden border border-stone-700 bg-canvas">${draft.isSvg ? `<div class="w-full max-h-72 overflow-hidden flex items-center justify-center">${draft.svgText}</div>` : `<img src="${draft.dataUrl}" alt="Art preview" class="w-full max-h-72 object-contain mx-auto" />`}</div>${entry.savedPath ? `<p class="text-[11px] text-emerald-300">Saved at <code>${escapeHtml(entry.savedPath)}</code></p>` : `<div class="space-y-2 pt-1"><div class="flex flex-wrap items-center gap-1.5 text-[10px]"><button type="button" data-fill-path="${escapeHtml(defaultPath)}" class="ooc-art-preset px-2 py-0.5 rounded bg-surfaceAlt border border-stone-700 text-amber-200">Assets/locations/</button><button type="button" data-fill-path="${escapeHtml(charPath)}" class="ooc-art-preset px-2 py-0.5 rounded bg-surfaceAlt border border-stone-700 text-sky-200">Assets/characters/</button></div><input type="text" value="${escapeHtml(defaultPath)}" class="ooc-art-path-input w-full px-2.5 py-1.5 rounded-lg bg-canvas border border-stone-700 text-xs text-stone-100 font-mono" /><div class="flex items-center gap-2 text-xs">${draft.rawBase64 || draft.isSvg ? `<button type="button" data-draft-id="${escapeHtml(entry.draftId)}" class="ooc-art-save-btn flex-1 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold transition">Save to GitHub</button>` : `<span class="flex-1 text-[11px] text-amber-200">Long-press image to save to phone</span>`}<button type="button" data-draft-id="${escapeHtml(entry.draftId)}" class="ooc-art-discard-btn px-3 py-2 rounded-lg bg-surfaceAlt hover:bg-stone-700 border border-stone-600 text-stone-300 font-medium">Discard</button></div></div>`}`;
    }
  } else if (entry.type === 'ooc') {
    el.className = 'p-4 rounded-xl bg-sky-950/25 border border-sky-400/40 space-y-2.5';
    const artBtnsHtml = entry.offerFreeSvg ? `<div class="flex flex-wrap gap-2 mt-1"><button type="button" data-art-mode="free_raster" data-svg-prompt="${escapeHtml(entry.question || '')}" class="ooc-svg-fallback-btn px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-200 text-xs font-semibold transition">&#128444; Free AI Painting (No Key)</button><button type="button" data-art-mode="svg" data-svg-prompt="${escapeHtml(entry.question || '')}" class="ooc-svg-fallback-btn px-3 py-1.5 rounded-lg bg-violet-500/20 hover:bg-violet-500/35 border border-violet-400/60 text-violet-200 text-xs font-semibold transition">&#127912; Fast Free SVG Art</button></div>` : '';
    el.innerHTML = `<div class="flex items-center justify-between gap-2"><p class="text-[11px] uppercase tracking-wider text-sky-300 font-bold">OOC · Dungeon Master</p><span class="text-[10px] px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/30 text-sky-200">${entry.durationStr ? `${escapeHtml(entry.durationStr)} · ` : ''}No State Change</span></div><p class="text-xs text-sky-200/90 bg-black/25 px-3 py-2 rounded-lg border border-sky-500/20 break-words whitespace-pre-wrap"><strong>You asked:</strong> ${escapeHtml(entry.question || '')}</p><div class="font-sans text-xs sm:text-sm leading-relaxed text-stone-200 space-y-2">${formatProseHtml(entry.answer || '')}</div>${artBtnsHtml}`;
  } else if (entry.type === 'system') {
    el.className = 'p-3.5 rounded-xl bg-canvas/80 border border-stone-800 text-xs space-y-2';
    const toneClass = entry.tone === 'error' ? 'text-rose-300' : entry.tone === 'success' ? 'text-emerald-300' : entry.tone === 'warn' ? 'text-amber-300' : 'text-amber-200';
    const retryBtnHtml = (entry.canRetry && state.lastFailedRequest) ? `<button type="button" class="retry-turn-btn px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-200 text-xs font-semibold transition">Retry Last Turn (Keeps Roll)</button>` : '';
    el.innerHTML = `<p class="text-[11px] uppercase tracking-wider text-stone-400 font-semibold">System</p><p class="${toneClass}">${escapeHtml(entry.text)}</p>${retryBtnHtml}`;
  } else if (entry.type === 'world_prologue') {
    const wData = entry.world || {};
    el.className = 'p-4 sm:p-5 rounded-xl bg-gradient-to-b from-[#1d1828] to-surfaceAlt border border-amber-500/45 space-y-3.5';
    el.innerHTML = `
      <div class="border-b border-amber-500/25 pb-2.5">
        <p class="text-[10px] uppercase tracking-[0.2em] text-amber-400 font-bold">Campaign Prologue</p>
        <h3 class="font-display text-lg sm:text-xl text-amber-100 mt-0.5">${escapeHtml(wData.title || 'World Introduction')}</h3>
        ${wData.tagline ? `<p class="text-xs italic text-stone-300 mt-1">${escapeHtml(wData.tagline)}</p>` : ''}
      </div>
      <div class="font-serif text-[16px] leading-relaxed text-stone-200 space-y-3">${formatProseHtml(wData.prologue || '')}</div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1">
        <div class="p-3 rounded-xl bg-black/30 border border-amber-500/30 space-y-1">
          <p class="text-[10px] uppercase tracking-wider font-bold text-amber-300">Who Rules</p>
          <p class="text-stone-200 leading-relaxed">${escapeHtml(wData.whoLeads || '')}</p>
        </div>
        <div class="p-3 rounded-xl bg-black/30 border border-sky-400/30 space-y-1">
          <p class="text-[10px] uppercase tracking-wider font-bold text-sky-300">Who Follows</p>
          <p class="text-stone-200 leading-relaxed">${escapeHtml(wData.whoFollows || '')}</p>
        </div>
      </div>
      ${wData.laws ? `<div class="p-3 rounded-xl bg-rose-950/25 border border-rose-500/30 text-xs space-y-1"><p class="text-[10px] uppercase tracking-wider font-bold text-rose-300">The Unwritten Laws</p><p class="text-stone-200 leading-relaxed">${escapeHtml(wData.laws)}</p></div>` : ''}
      <div class="pt-2 border-t border-stone-800/80 flex flex-wrap gap-2">
        <button type="button" class="btn-prologue-create-char flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs sm:text-sm transition">&#10024; Create Your Character &rarr;</button>
      </div>`;
  } else if (entry.type === 'start_positions') {
    const posList = Array.isArray(entry.positions) ? entry.positions : [];
    el.className = 'p-4 rounded-xl bg-surfaceAlt/90 border border-violet-400/45 space-y-3';
    el.innerHTML = `
      <div>
        <p class="text-[10px] uppercase tracking-widest text-violet-300 font-bold">Dungeon Master &middot; Choose Your Beginning</p>
        <p class="text-xs text-stone-300 mt-1"><strong>${escapeHtml(entry.charName || 'Your hero')}</strong> is ready on your Character Sheet. Pick one starting position in <strong>${escapeHtml(entry.worldTitle || 'the campaign')}</strong>:</p>
      </div>
      <div class="space-y-2.5">
        ${posList.map((p, idx) => `
          <div class="p-3 rounded-xl bg-canvas/90 border border-stone-700/90 hover:border-amber-400/60 space-y-2 transition">
            <div class="flex items-center justify-between gap-2">
              <span class="font-display text-sm text-amber-200">${idx + 1}. ${escapeHtml(p.title || 'Starting Hook')}</span>
              <span class="text-[10px] px-2 py-0.5 rounded bg-surfaceAlt border border-stone-700 text-sky-300 shrink-0">${escapeHtml(p.tone || 'Opening')}</span>
            </div>
            <p class="text-[11px] text-stone-400"><strong>Location:</strong> ${escapeHtml(p.location || 'Unknown')} &middot; <strong>Contact:</strong> ${escapeHtml(p.npc || 'None')}</p>
            <p class="font-serif text-[15px] text-stone-200 leading-relaxed">${escapeHtml(p.hook || '')}</p>
            <button type="button" data-pos-idx="${idx}" class="btn-pick-start-pos w-full py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-amber-200 text-xs font-bold transition">Start Here &rarr;</button>
          </div>
        `).join('')}
      </div>`;
  } else {
    el.className = 'p-3.5 rounded-xl bg-canvas/80 border border-stone-800 text-sm text-stone-200';
    const rollBadge = entry.rollBadge ? `<span class="inline-block mb-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 text-xs font-medium">${escapeHtml(entry.rollBadge)}</span><br/>` : '';
    el.innerHTML = `<p class="text-[11px] uppercase tracking-wider text-stone-400 mb-1.5 font-semibold">${escapeHtml(entry.label || 'Player')}</p>${rollBadge}${formatProseHtml(entry.text || 'Act on the roll.')}`;
  }
  return el;
}

function renderSuggestedOptions(containerEl, list) {
  const box = document.createElement('div'); box.className = 'suggested-rolls-box mt-3 pt-3 border-t border-stone-800/80 space-y-2';
  if (state.parsedChar?.hp !== null && Number(state.parsedChar.hp) <= 0) {
    const heading = document.createElement('p'); heading.className = 'text-[10px] uppercase tracking-wider text-rose-300 font-semibold'; heading.textContent = 'Unconscious (0 HP)'; box.appendChild(heading);
    const dsBtn = document.createElement('button'); dsBtn.type = 'button'; dsBtn.className = 'w-full text-left px-3 py-2.5 rounded-xl bg-rose-950/35 hover:bg-rose-900/40 border border-rose-500/45 transition flex items-center justify-between gap-2 text-xs';
    dsBtn.innerHTML = `<span class="font-medium text-rose-100">Roll a Death Saving Throw (1d20 vs DC 10)</span><span class="px-2.5 py-1 rounded-lg bg-rose-500/25 border border-rose-400/50 text-rose-100 font-semibold shrink-0 text-[11px]">Roll Save</span>`;
    dsBtn.addEventListener('click', () => { if (state.turnPhase !== 'IDLE' || state.isBusy) return; executePlayerActionTurn('Roll a Death Saving Throw (Unconscious at 0 HP)', { label: 'Death Saving Throw', mod: 0, dc: 10, sides: 20, diceCount: 1, mode: 'normal', isAttack: false, actionText: 'Roll a Death Saving Throw' }); });
    box.appendChild(dsBtn); containerEl.appendChild(box); syncTurnPhaseUI(); return;
  }
  const items = (Array.isArray(list) ? list : []).filter((it) => it && (it.action || it.label)).slice(0, 4);
  if (items.length === 0) return;
  const heading = document.createElement('p'); heading.className = 'text-[10px] uppercase tracking-wider text-amber-400/90 font-semibold'; heading.textContent = 'Story Suggestions (Do, Mix, or Type Your Own)'; box.appendChild(heading);
  items.forEach((item) => {
    const actionText = String(item.action || item.label || '').trim(), rawTag = String(item.label || '').trim(), tag = (rawTag && rawTag.toLowerCase() !== actionText.toLowerCase() && rawTag.length <= 32) ? rawTag : '';
    const row = document.createElement('div'); row.className = 'px-3 py-2.5 rounded-xl bg-canvas/85 border border-stone-700/80 hover:border-amber-500/40 transition flex items-center justify-between gap-2.5 text-xs';
    const left = document.createElement('div'); left.className = 'min-w-0 flex-1 space-y-0.5';
    if (tag) { const tagEl = document.createElement('span'); tagEl.className = 'inline-block text-[10px] uppercase tracking-wider font-semibold text-amber-300/90'; tagEl.textContent = tag; left.appendChild(tagEl); }
    const actionLine = document.createElement('p'); actionLine.className = 'font-medium text-stone-100 leading-snug'; actionLine.textContent = actionText; left.appendChild(actionLine);
    const actionsWrap = document.createElement('div'); actionsWrap.className = 'flex items-center gap-1.5 shrink-0';
    const mixBtn = document.createElement('button'); mixBtn.type = 'button'; mixBtn.className = 'px-2.5 py-1.5 rounded-lg bg-surfaceAlt hover:bg-stone-700 border border-stone-600 text-stone-200 font-medium text-[11px] transition'; mixBtn.textContent = 'Mix';
    mixBtn.addEventListener('click', () => { if (state.turnPhase !== 'IDLE' || state.isBusy) return; const inp = document.getElementById('action-input'); if (!inp) return; const cur = inp.value.trim(); inp.value = cur ? `${cur}, and ${actionText.charAt(0).toLowerCase() + actionText.slice(1)}` : actionText; inp.focus(); });
    const doBtn = document.createElement('button'); doBtn.type = 'button'; doBtn.className = 'px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/45 text-amber-200 font-semibold text-[11px] transition'; doBtn.textContent = 'Do';
    doBtn.addEventListener('click', () => { if (state.turnPhase !== 'IDLE' || state.isBusy) return; executePlayerActionTurn(actionText, null); });
    actionsWrap.appendChild(mixBtn); actionsWrap.appendChild(doBtn); row.appendChild(left); row.appendChild(actionsWrap); box.appendChild(row);
  });
  containerEl.appendChild(box); syncTurnPhaseUI();
}

function scrollToLatestDmCard(smooth = false) {
  const log = document.getElementById('story-log'); if (!log) return;
  const cards = log.querySelectorAll('article.dm-card'), target = cards.length > 0 ? cards[cards.length - 1] : null;
  if (target) target.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  else log.scrollTop = log.scrollHeight;
}

function renderStoryLogFromState() {
  const log = document.getElementById('story-log'); log.innerHTML = '';
  const hasEntries = Array.isArray(state.storyEntries) && state.storyEntries.length > 0;
  if (!hasEntries) {
    const world = typeof getCampaignWorldPrologue === 'function'
      ? getCampaignWorldPrologue()
      : {
          title: getConfig().campaignName || 'Campaign Intro',
          tagline: 'A new campaign awaits.',
          prologue: 'Campaign-specific intro goes here. Click below to create your hero.',
          whoLeads: 'Campaign factions & rulers.',
          whoFollows: 'Scouts, sellswords, and outcasts.',
          laws: 'Choices carry weight.'
        };
    const prologueEntry = { id: `wp_${Date.now().toString(36)}`, type: 'world_prologue', world };
    state.storyEntries = [prologueEntry];
    log.appendChild(buildEntryElement(prologueEntry, false));
    return;
  }

  let lastDmIdx = -1; for (let i = state.storyEntries.length - 1; i >= 0; i--) { if (state.storyEntries[i].type === 'dm') { lastDmIdx = i; break; } }
  const hidePlayerCards = Boolean(getConfig().geminiKey || getConfig().openrouterKey);
  state.storyEntries.forEach((entry, idx) => {
    if (!(hidePlayerCards && entry.type === 'player')) {
      const cardEl = buildEntryElement(entry, idx === lastDmIdx);
      if (entry.type === 'dm') cardEl.classList.add('dm-card');
      log.appendChild(cardEl);
    }
  });
  syncTurnPhaseUI(); requestAnimationFrame(() => scrollToLatestDmCard(false));
}

function pushStoryEntry(entry, scrollToTopOfCard = false) {
  if (entry.type !== 'system' && entry.type !== 'ooc_art' && !state.storyEntries.some((e) => e.type === 'dm')) document.getElementById('story-log').innerHTML = '';
  if (entry.type === 'dm' && !entry.id) entry.id = `dm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const prevEntry = state.storyEntries[state.storyEntries.length - 1];
  state.storyEntries.push(entry); if (state.storyEntries.length > MAX_LOG_ENTRIES) state.storyEntries = state.storyEntries.slice(-MAX_LOG_ENTRIES);
  if (entry.type === 'player' || entry.type === 'dm') state.logUpdatedAt = Date.now();
  saveCampaignMemory();
  if (entry.type === 'player' && (getConfig().geminiKey || getConfig().openrouterKey)) return;
  const log = document.getElementById('story-log'), cardEl = buildEntryElement(entry, true);
  if (entry.type === 'dm') cardEl.classList.add('dm-card');
  log.appendChild(cardEl); syncTurnPhaseUI();
  if (scrollToTopOfCard) {
    requestAnimationFrame(() => cardEl.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  } else if (entry.type === 'system' && prevEntry?.type === 'dm' && entry.tone !== 'error') {
    requestAnimationFrame(() => scrollToLatestDmCard(true));
  } else {
    log.scrollTop = log.scrollHeight;
  }
}

function appendSystemMessage(text, tone = 'info', canRetry = false) { pushStoryEntry({ type: 'system', text, tone, canRetry }); }

function formatRollBadge(rollObj) {
  if (!rollObj) return '';
  const parts = [];
  if (Array.isArray(rollObj.rolls) && rollObj.rolls.length > 0) parts.push(`${rollObj.label}: [${rollObj.rolls.join(', ')}]`); else parts.push(`${rollObj.label}: ${rollObj.total}`);
  if (rollObj.mod) parts.push(`${rollObj.mod > 0 ? `+${rollObj.mod}` : rollObj.mod}`);
  if (Array.isArray(rollObj.riders) && rollObj.riders.length > 0) rollObj.riders.forEach((rd) => parts.push(`+${rd.total} (${rd.name})`));
  if (rollObj.bonus && rollObj.bonus.total) parts.push(`+${rollObj.bonus.total} (${rollObj.bonus.label})`);
  parts.push(`= ${rollObj.total}`);
  const isDmg = isDamageRollLabel(rollObj.label, '', rollObj.isAttack);
  if (!isDmg && rollObj.dc > 0) parts.push(rollObj.isAttack ? `(vs AC ${rollObj.dc} · ${rollObj.total >= rollObj.dc ? 'HIT' : 'MISS'})` : `(DC ${rollObj.dc} · ${rollObj.total >= rollObj.dc ? 'Success' : 'Failure'})`);
  return parts.join(' ');
}

function buildTurnRollSummary(rollObj, allQueueResults = []) {
  if (Array.isArray(allQueueResults) && allQueueResults.length > 1) {
    return 'Multi-Roll Sequence: ' + allQueueResults.map((qr, i) => {
      const r = qr.roll || {};
      if (r.chainedAttack) { const ca = r.chainedAttack, caAc = ca.targetAc || ca.dc || getPrimaryEnemyAC(); return `#${i + 1} ${ca.label}: ${ca.total} vs AC ${caAc} (${ca.isCrit ? 'CRIT' : 'HIT'}) -> ${r.total} dmg`; }
      if (isDamageRollLabel(r.label, qr.purpose, r.isAttack)) return `#${i + 1} ${r.label || 'Damage'}: ${r.total} dmg`;
      const passStr = qr.passed === true ? 'Pass' : (qr.passed === false ? (qr.purpose === 'attack' ? 'Miss' : 'Fail') : '');
      return `#${i + 1} ${r.label || 'Check'} = ${r.total}${passStr ? ` (${passStr})` : ''}`;
    }).join(' → ');
  }
  if (rollObj?.chainedAttack) { const ca = rollObj.chainedAttack, caAc = ca.targetAc || ca.dc || getPrimaryEnemyAC(); return `${ca.label}: ${ca.total} vs AC ${caAc} (${ca.isCrit ? 'CRIT HIT' : 'HIT'}) -> ${rollObj.label}: ${rollObj.total}`; }
  return rollObj ? formatRollBadge(rollObj) : '';
}

async function restoreFromSnapshot(snap, sourceLabel = 'Snapshot') {
  if (!snap) return;
  applyEngineState(snap, { applyFiles: true });
  state.lastFailedRequest = null; state.lastDmRenderContext = null; state.turnPhase = 'IDLE'; state.rollQueueState = null; state.logUpdatedAt = Date.now();
  renderCharacterUI(parseCharacterMarkdown(getCombinedCharacterMarkdown()));
  renderCampaignTrackerUI(parseCampaignTracker(state.files.campaign.content, state.files.story.content, state.files.clocks.content, state.files.threads.content), true);
  renderCompanionsUI(); renderCombatTrackerUI(); renderConcentrationUI(); renderDeathSavesUI(); renderStatusStripUI(); syncTurnPhaseUI();
  saveCampaignMemory(); renderStoryLogFromState();
  const cfg = getConfig();
  if (cfg.ghToken && cfg.ghOwner && cfg.ghRepo) {
    const dirty = new Set();
    ['campaign', 'character', 'charState', 'charInventory', 'clocks', 'threads', 'npcs', 'recaps'].forEach((k) => { if (state.files[k]?.path && state.files[k]?.content) dirty.add(k); });
    if (state.files.sessionLog.path) { state.files.sessionLog.content = buildSessionLogMarkdown(cfg); dirty.add('sessionLog'); }
    if (dirty.size > 0) {
      await beginBusyState('Restoring to GitHub...', snap.label || sourceLabel, 'story');
      try { await persistMarkdownToGitHub(cfg, dirty, null); } catch (err) { appendSystemMessage(`Local restore ok, GitHub sync warning: ${err.message}`, 'warn'); } finally { await endBusyState(); }
    }
  }
  appendSystemMessage(`Restored: ${snap.label || sourceLabel}.`, 'success');
}

async function retryLastFailedTurn() {
  if (state.turnPhase !== 'IDLE' || state.isBusy) return false;
  if (state.lastFailedRequest) {
    const req = state.lastFailedRequest; state.lastFailedRequest = null;
    if (req.isEvalOnly) { await executePlayerActionTurn(req.actionText, null); return true; }
    state.rollQueueState = { actionText: req.actionText, setupNarration: '', requests: [], currentIndex: 0, results: Array.isArray(req.allQueueResults) ? req.allQueueResults : [] };
    await resolveQueuedRollsOutcome(state.rollQueueState, req.rollObj || null, req.cachedEngine || null); return true;
  }
  if (state.lastDmRenderContext) { await rewriteLastDmTurn(); return true; }
  return false;
}

async function handleOocQuestion(questionText) {
  const cfg = getConfig(), q = String(questionText || '').trim(), low = q.toLowerCase();
  if (state.oocArtMode) {
    const kind = document.getElementById('ooc-art-kind')?.value || 'location';
    await handleOocArtPrompt(q, (!cfg.geminiKey && !cfg.openrouterKey) ? 'free_raster' : 'raster', kind);
    return;
  }
  if (/^(?:undo|undo\s+last(?:\s+turn)?|revert\s+last(?:\s+turn)?)$/i.test(low)) { if (state.undoStack?.length > 0) { await performUndoTurn(); setOocMode(false); } else appendSystemMessage('No recent turn snapshot left to undo.', 'warn'); return; }
  if (/^(?:retry|retry\s+last(?:\s+turn)?|rewrite)$/i.test(low)) { setOocMode(false); if (!(await retryLastFailedTurn())) appendSystemMessage('Nothing to retry or rewrite yet.', 'warn'); return; }
  const saveM = q.match(/^(?:save\s+checkpoint|bookmark(?:\s+section)?)\s*(.*)$/i);
  if (saveM) { const cp = saveSectionCheckpoint(saveM[1].trim()); appendSystemMessage(`Saved checkpoint: ${cp.label}`, 'success'); return; }
  const revM = q.match(/^(?:rewind\s+to|revert\s+to|redo|load\s+checkpoint)\s+(.+)$/i);
  if (revM) {
    const query = revM[1].trim().toLowerCase(), cp = [...(state.checkpoints || [])].reverse().find((x) => String(x.label || '').toLowerCase().includes(query));
    if (cp) { await restoreFromSnapshot(cp, cp.label); setOocMode(false); } else appendSystemMessage(`No checkpoint matching "${revM[1].trim()}". Check the OOC dropdown.`, 'warn');
    return;
  }
  if (!cfg.geminiKey && !cfg.openrouterKey) { appendSystemMessage('Add a Google AI Studio or OpenRouter key in Settings.', 'error'); return; }
  const notesActive = getNotesForAI().length > 0;
  await beginBusyState('Asking DM (OOC)...', notesActive ? 'Checking rules & scene state · Notes active' : 'Checking rules & scene state', 'story');
  try { const answer = await callGeminiOOC(cfg, questionText); state.oocHistory = [...(state.oocHistory || []).slice(-5), { q: questionText, a: answer }]; await endBusyState(); pushStoryEntry({ type: 'ooc', question: questionText, answer, durationStr: state.lastTurnDurationStr }, true); }
  catch (err) { await endBusyState(); appendSystemMessage(err.message, 'error'); }
}

function getCampaignWorldPrologue() {
  const cfg = getConfig();
  const title = cfg.campaignName || 'The Hollow Vow';
  const brief = String(state.files?.trilogyBrief?.content || '').trim();
  if (/hollow\s*vow/i.test(title) || /menzoberranzan/i.test(brief + ' ' + (state.files?.campaign?.content || ''))) {
    return {
      title: 'The Hollow Vow — Menzoberranzan',
      tagline: 'Beneath the subterranean spires of Menzoberranzan, survival belongs to those who wear the sharpest mask.',
      prologue: 'Two miles beneath the sunlit surface, inside a cavernous vault lit only by the erratic violet pulse of Faerzress and Narbondel’s ghostly heat-clock, stands Menzoberranzan—the City of Spiders. Every shadow hides a blade, every smile conceals a ledger of debts, and mercy is treated as a fatal flaw.\n\nNoble Houses wage silent wars through poisoned wine, hired cutthroats in the Braeryn, and sudden midnight strikes where no witness is left breathing.',
      whoLeads: 'Matron Mothers & High Priestesses of Lolth rule from obsidian spires, backed by House Weapon Masters and scheming Archmages of Sorcere.',
      whoFollows: 'Lesser male sons, disgraced scions, merchants, mercenaries, and slaves in the Braeryn—expendable unless they earn leverage or a hidden patron.',
      laws: '1) Never get caught—House war goes unpunished only if no witness survives. 2) Trust is currency; never show your true hand. 3) Lolth rewards ambition and devours hesitation.'
    };
  }
  if (brief) {
    return {
      title,
      tagline: state.campaignMeta?.tagline || 'A dark-fantasy solo campaign.',
      prologue: brief.slice(0, 700),
      whoLeads: 'Ruling factions, lords, or temples holding power in this region.',
      whoFollows: 'Scouts, sellswords, apprentices, and outcasts scraping for leverage.',
      laws: 'Stay sharp, guard your alliances, and survive the opening contract.'
    };
  }
  return {
    title,
    tagline: state.campaignMeta?.tagline || 'A new beginning awaits.',
    prologue: state.campaignMeta?.openingIntro || `Welcome to ${title}. Step into a perilous world where every choice leaves a mark.`,
    whoLeads: 'Local lords, guildmasters, and entrenched powers.',
    whoFollows: 'Wanderers, mercenaries, and seekers carving out their own fate.',
    laws: 'Actions have consequences; watch your back and choose your allies carefully.'
  };
}

function clearActiveCharacterSheetForFreshStart() {
  state.files.character = { path: '', content: '', sha: null, _dirty: false };
  state.files.charState = { path: '', content: '', sha: null, _dirty: false };
  state.files.charInventory = { path: '', content: '', sha: null, _dirty: false };
  state.charFolderExtras = { dir: '', historyFile: null, historyContent: '', images: [] };
  state.activePortraitKey = ''; state.activePortraitAsset = null;
  document.getElementById('char-portrait-btn')?.classList.add('hidden');
  document.getElementById('char-switcher-wrap')?.classList.add('hidden');
  renderCharacterUI(parseCharacterMarkdown(''));
  document.getElementById('char-name').textContent = 'No Active Hero';
  document.getElementById('char-class').textContent = 'Click "Create Your Character" in Story';
  document.getElementById('char-file-label').textContent = 'Awaiting new character';
}

async function startFreshCampaignFlow() {
  const cfg = getConfig();
  clearActiveCharacterSheetForFreshStart();
  applyEngineState({ storyEntries: [], turnHistory: [], combatState: null, initiativeBoard: [], concentrationSpell: '', activeConditions: [], heroicInspiration: false, shieldEquipped: false, companions: [], deathSaves: { successes: 0, failures: 0 }, oocMode: false, oocHistory: [], lastSceneImagePath: '', pacingGear: 'NOVEL', updatedAt: 0, clearedAt: Date.now() });
  syncOocModeUI(); state.oocArtMode = false; state.lastFailedRequest = null; state.lastDmRenderContext = null; state.turnPhase = 'IDLE'; state.rollQueueState = null; state.vexAdvantage = false;
  renderCombatTrackerUI(); renderCompanionsUI(); renderConcentrationUI(); renderDeathSavesUI(); renderStatusStripUI(); syncTurnPhaseUI();

  const world = getCampaignWorldPrologue();
  syncSceneHeaderUI(world.title, world.tagline);
  state.storyEntries = [{ id: `wp_${Date.now().toString(36)}`, type: 'world_prologue', world }];
  saveCampaignMemory(cfg.profileId);
  renderStoryLogFromState();
}

async function generateThreeStartPositionsInChat(charSheetMd = '', charHistoryMd = '', charName = '') {
  const sheetText = charSheetMd || getCombinedCharacterMarkdown();
  const histText = charHistoryMd || state.charFolderExtras?.historyContent || '';
  const heroName = charName || state.characterName || 'Your Hero';
  const cfg = getConfig(), world = getCampaignWorldPrologue();
  if (!cfg.geminiKey && !cfg.openrouterKey) { appendSystemMessage('Add a Gemini or OpenRouter key in Settings to generate starting positions.', 'warn'); return; }
  await beginBusyState('Preparing 3 Starting Positions...', 'Attuning openings to your race, class & world rules', 'story');
  try {
    const schema = {
      type: 'OBJECT',
      properties: {
        positions: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: { title: { type: 'STRING' }, tone: { type: 'STRING' }, location: { type: 'STRING' }, npc: { type: 'STRING' }, hook: { type: 'STRING' } },
            required: ['title', 'tone', 'location', 'npc', 'hook']
          }
        }
      },
      required: ['positions']
    };
    const worldContext = [
      `World: ${world.title}`, `Prologue: ${world.prologue}`, `Who Rules: ${world.whoLeads}`, `Who Follows: ${world.whoFollows}`, `Laws: ${world.laws}`,
      state.files.story?.content ? `Story Engine Guardrails:\n${state.files.story.content.slice(0, 1200)}` : '',
      state.files.trilogyBrief?.content ? `Campaign Brief:\n${state.files.trilogyBrief.content.slice(0, 1200)}` : ''
    ].filter(Boolean).join('\n\n');
    const res = await callLLMWithFallback(cfg, {
      systemPrompt: 'You are the Dungeon Master. Pitch 3 distinct starting positions tailored to this character\'s Race, Class, Background, and the boundaries of this world (e.g., captive/auctioned, acolyte/apprentice test, dangerous courier/errand, etc.). CRITICAL: Keep each `hook` strictly 3 crisp sentences long—no longer!',
      contents: [{ role: 'user', parts: [{ text: `${worldContext}\n\nNew Character:\n${charSheetMd}\n${charHistoryMd}` }] }],
      schema, jsonMode: true,
      jsonHint: '\nReturn ONLY valid JSON: { "positions": [{ "title", "tone", "location", "npc", "hook" }] } (each hook strictly 3 sentences).',
      temperature: 0.85, timeoutMs: 40000
    });
    const parsed = JSON.parse(res.text || '{}'), positions = Array.isArray(parsed.positions) ? parsed.positions.slice(0, 3) : [];
    await endBusyState();
    pushStoryEntry({ id: `sp_${Date.now().toString(36)}`, type: 'start_positions', charName, worldTitle: world.title, positions }, true);
  } catch (err) {
    await endBusyState();
    appendSystemMessage(`Failed to generate 3 starting positions: ${err.message}`, 'error');
  }
}

async function beginFromChosenStartPosition(pos) {
  if (!pos) return;
  const cfg = getConfig();
  if (state.files.campaign?.content) {
    let md = cleanFallbackMarkdownReset(state.files.campaign.content, 'campaign');
    md = replaceStatInMarkdown(md, 'Current\\s*Location|Location|Current\\s*Scene', pos.location || 'Opening Scene');
    md = replaceStatInMarkdown(md, 'Active\\s*Objective|Current\\s*Objective|Main\\s*Objective', pos.hook || pos.title);
    state.files.campaign.content = md;
  }
  if (state.files.clocks?.content) state.files.clocks.content = cleanFallbackMarkdownReset(state.files.clocks.content, 'campaign');
  state.storyEntries = state.storyEntries.filter((e) => e.type !== 'start_positions' && e.type !== 'world_prologue');
  state.turnHistory = [];
  syncSceneHeaderUI(pos.location || undefined, pos.title || undefined);
  renderCampaignTrackerUI(parseCampaignTracker(state.files.campaign.content, state.files.story.content, state.files.clocks.content, state.files.threads.content), true);
  if (cfg.ghToken && cfg.ghOwner && cfg.ghRepo) {
    const dirty = new Set();
    if (state.files.campaign?.path) dirty.add('campaign');
    if (state.files.clocks?.path) dirty.add('clocks');
    if (state.files.sessionLog?.path) { state.files.sessionLog.content = `# Session Log — ${cfg.campaignName}\n`; dirty.add('sessionLog'); }
    if (dirty.size > 0) persistMarkdownToGitHub(cfg, dirty, null).catch(() => {});
  }
  saveBaselineSnapshot(cfg.profileId, state.files);
  renderStoryLogFromState();
  await generateOpeningSceneFromDM(`Location: ${pos.location}\nKey Contact: ${pos.npc}\nChosen Start (${pos.title}): ${pos.hook}`);
}

async function generateOpeningSceneFromDM(openingSeedText = '') {
  const cfg = getConfig(); if (!cfg.geminiKey && !cfg.openrouterKey) return;
  const prevLoc = String(document.getElementById('scene-location')?.textContent || '').trim();
  await beginBusyState('Setting the Opening Scene...', `Consulting ${cfg.geminiModel} · Browse Sheet, Quest & Notes`, 'story');
  try {
    const promptAction = openingSeedText
      ? `Begin the adventure from this chosen starting position and expand it into a rich, novel-style opening scene with live spoken dialogue and 3-4 initial story options:\n${openingSeedText}`
      : 'Begin the adventure. Establish the opening scene vividly with spoken dialogue if NPCs are present, and offer 3-4 diverse initial story options.';
    const res = await callGeminiDM(cfg, promptAction, null, [], []);
    const dm = res.parsed || {}; syncSceneHeaderUI(dm.location || undefined, dm.scene_summary || undefined); applyGeminiCombatEvents(dm, null, 'Begin the adventure');
    const cleanedProse = buildStructuredDmProse({ ...dm, narrative: dm.narrative || 'The adventure begins.' }), options = Array.isArray(dm.suggested_options) ? dm.suggested_options : [], sceneImagePath = resolveSceneImagePath(dm);
    state.turnHistory = [...state.turnHistory.slice(-(MAX_GEMINI_TURNS - 1)), { user: promptAction, model: res.compactModelTurn }];
    state.lastDmRenderContext = { actionText: promptAction, primaryRoll: null, allResults: [], engineLogs: [], setupBeat: '', displayRound: 0, combinedRollLines: [] };
    await endBusyState();
    const newEntry = { id: `dm_${Date.now().toString(36)}`, type: 'dm', label: `Dungeon Master · ${res.modelUsed}`, durationStr: state.lastTurnDurationStr, roundNum: 0, sceneImagePath, sceneArtPrompt: String(dm.scene_art_prompt || '').trim(), rollSummary: '', narrative: cleanedProse, suggestedOptions: options };
    pushStoryEntry(newEntry, true);
    if (res.modelUsed && res.modelUsed !== (cfg.geminiModel || 'gemini-2.5-flash')) appendSystemMessage(`Heads up: ${cfg.geminiModel || 'Primary model'} was busy, so ${res.modelUsed} handled this turn.`, 'warn');
    if (cfg.ghToken && cfg.ghOwner && cfg.ghRepo) {
      const dirty = new Set(); if (updateCampaignLocationAndDescInMarkdown(dm.location, dm.scene_summary)) dirty.add('campaign');
      if (state.files.campaign.path && dm.campaign_note) { state.files.campaign.content = `${state.files.campaign.content.trim()}\n- Turn Update: ${dm.campaign_note.trim()}\n`; dirty.add('campaign'); }
      if (state.files.campaign.path && dm.story_note) { state.files.campaign.content = `${state.files.campaign.content.trim()}\n- Arc Note: ${dm.story_note.trim()}\n`; dirty.add('campaign'); }
      if (state.files.sessionLog.path) { state.files.sessionLog.content = buildSessionLogMarkdown(cfg); dirty.add('sessionLog'); }
      if (dirty.size > 0) persistMarkdownToGitHub(cfg, dirty, null).catch((ghErr) => appendSystemMessage(`GitHub background sync warning: ${ghErr.message}`, 'warn'));
    }
    renderCampaignTrackerUI(parseCampaignTracker(state.files.campaign.content, state.files.story.content, state.files.clocks.content, state.files.threads.content), true);
    saveSectionCheckpoint('Opening Scene');
    maybeAutoIllustrateEntry(newEntry, prevLoc);
  } catch (err) { await endBusyState(); appendSystemMessage(err.message, 'error'); }
}

async function resolveQueuedRollsOutcome(queueState, finalRollObj = null, cachedState = null) {
  if (!queueState) return;
  const cfg = getConfig(), actionText = queueState.actionText || 'Act on the roll.', setupBeat = String(queueState.setupNarration || '').trim(), allResults = Array.isArray(queueState.results) ? [...queueState.results] : [];
  const primaryRoll = finalRollObj || (allResults[allResults.length - 1]?.roll) || null, badge = buildTurnRollSummary(primaryRoll, allResults);
  const isRetry = Boolean(cachedState), evalPrefix = queueState._evalSec ? `Eval ${queueState._evalSec} · ` : '';
  const prevLoc = String(document.getElementById('scene-location')?.textContent || '').trim();
  if (!isRetry) {
    pushUndoSnapshot(actionText.slice(0, 42));
    allResults.forEach((qr) => {
      const lbl = String(qr?.roll?.label || '');
      if (/\bstealth\b/i.test(lbl) && qr.passed !== false) addActiveCondition('Hidden');
      else if ((qr.purpose === 'attack' || qr?.roll?.isAttack || qr?.roll?.chainedAttack) && hasHiddenCondition()) removeActiveCondition('Hidden');
    });
    state.rollQueueState = null; state.isAttackRoll = false; state.turnPhase = 'RESOLVING_OUTCOME'; syncTurnPhaseUI();
    pushStoryEntry({ type: 'player', label: state.characterName || 'Player', text: actionText, rollBadge: badge });
    recordTextActionEconomy(actionText);
    if (allResults.length > 0) allResults.forEach((qr) => { if (qr?.roll) recordPlayerRollOutcome(qr.roll); });
    else if (primaryRoll) recordPlayerRollOutcome(primaryRoll);
  } else { state.rollQueueState = null; state.turnPhase = 'RESOLVING_OUTCOME'; syncTurnPhaseUI(); }

  const prevHpBeforeTurn = isRetry ? cachedState.prevHpBeforeTurn : (state.parsedChar?.hp ?? null);
  let engineMeta = isRetry ? cachedState.engineMeta : { engineLog: [], engineRollLines: [], enginePlayerHpDelta: 0, engineKillXp: 0, potionAutoDeducted: false, usedSpellSlot: false, displayRound: 0, combatEndedNow: false, wasInCombat: Boolean(state.combatState?.active) };
  if (!cfg.geminiKey && !cfg.openrouterKey) {
    if (!isRetry) {
      const slotLogs = applyPlayerSpellSlotsAndReaction(actionText);
      if (primaryRoll || state.combatState?.active) engineMeta = await prepareEngineCombatTurn(actionText, primaryRoll, allResults);
      if (slotLogs.length > 0) engineMeta.usedSpellSlot = true;
    }
    state.turnPhase = 'IDLE'; syncTurnPhaseUI(); renderStatusStripUI();
    appendSystemMessage('Roll recorded locally. Add a Gemini or OpenRouter key in Settings for DM replies.', 'info'); return;
  }

  const alreadyInActiveCombat = isRetry ? cachedState.alreadyInActiveCombat : Boolean(state.combatState?.active);
  let preDmRollLines = isRetry ? cachedState.preDmRollLines : [];
  const busyMode = alreadyInActiveCombat ? 'combat' : 'story';
  if (state.isBusy) updateBusyState(isRetry ? 'Retrying DM Turn...' : 'Resolving Outcome...', `${evalPrefix}Consulting ${cfg.geminiModel}`, busyMode);
  else await beginBusyState(isRetry ? 'Retrying DM Turn...' : 'Resolving Outcome...', `${evalPrefix}Consulting ${cfg.geminiModel}`, busyMode);

  try {
    await ensureEnemyCardsLoaded(cfg);
    const buildUnifiedRollLines = (resList = [], engLines = [], autoLines = []) => {
      const out = [...(Array.isArray(engLines) ? engLines : [])], hasEngineCombatOrHeal = Boolean(state.combatState?.active) || out.some((l) => /\b(Damage ->|Damage:|vs AC|Initiative:|healed \+)\b/i.test(l));
      (Array.isArray(resList) ? resList : []).forEach((qr) => {
        const r = qr?.roll; if (!r) return;
        const isCombatOrHealStep = Boolean(r.chainedAttack) || qr.purpose === 'attack' || isDamageRollLabel(r.label, qr.purpose, r.isAttack) || qr.purpose === 'initiative' || /\b(healing|second\s*wind|potion)\b/i.test(r.label || '');
        if (hasEngineCombatOrHeal && isCombatOrHealStep) return;
        const line = r.chainedAttack ? `${r.chainedAttack.label}: ${r.chainedAttack.total} vs AC ${r.chainedAttack.targetAc || r.chainedAttack.dc || getPrimaryEnemyAC()} (${r.chainedAttack.isCrit ? 'CRITICAL HIT' : 'HIT'}) -> ${r.label}: ${r.total}` : formatRollBadge(r);
        if (line && !out.includes(line)) out.push(line);
      });
      (Array.isArray(autoLines) ? autoLines : []).forEach((l) => { const clean = String(l || '').trim(); if (clean && !out.includes(clean)) out.push(clean); });
      return out;
    };
    if (!isRetry) {
      const slotLogs = applyPlayerSpellSlotsAndReaction(actionText), isInitTurnNow = Boolean(primaryRoll && /\binitiative\b/i.test(String(primaryRoll.label || '')));
      if ((alreadyInActiveCombat && (!state.combatState?.awaitingInitiative || isInitTurnNow || allResults.some((q) => q.purpose === 'initiative'))) || (!alreadyInActiveCombat && primaryRoll)) engineMeta = await prepareEngineCombatTurn(actionText, primaryRoll, allResults);
      if (slotLogs.length > 0) { engineMeta.usedSpellSlot = true; engineMeta.engineLog = [...slotLogs, ...(engineMeta.engineLog || [])]; engineMeta.engineRollLines = [...slotLogs, ...(engineMeta.engineRollLines || [])]; }
      preDmRollLines = buildUnifiedRollLines(allResults, engineMeta.engineRollLines || [], []);
    }
    const dmResponse = await callGeminiDM(cfg, actionText, primaryRoll, allResults, engineMeta.engineLog, setupBeat, preDmRollLines), dm = dmResponse.parsed || {};
    applyGeminiCombatEvents(dm, primaryRoll, actionText);
    if (!alreadyInActiveCombat && state.combatState?.active && !state.combatState?.awaitingInitiative) {
      const postInitMeta = await prepareEngineCombatTurn(actionText, primaryRoll, allResults);
      engineMeta.engineLog = [...(engineMeta.engineLog || []), ...(postInitMeta.engineLog || [])]; engineMeta.engineRollLines = [...(engineMeta.engineRollLines || []), ...(postInitMeta.engineRollLines || [])];
      engineMeta.displayRound = postInitMeta.displayRound || engineMeta.displayRound; engineMeta.combatEndedNow = postInitMeta.combatEndedNow || engineMeta.combatEndedNow;
    }
    const effectiveAction = primaryRoll?.chainedAttack ? `${actionText} (${primaryRoll.chainedAttack.label}: ${primaryRoll.chainedAttack.total})` : actionText;
    const dirty = applyTurnUpdatesToState(dm, primaryRoll, effectiveAction, engineMeta, allResults);
    applyConcentrationAndDeathSaveRules(effectiveAction, dm, primaryRoll, prevHpBeforeTurn);
    const aiAutoLines = Array.isArray(dm.auto_rolls) ? dm.auto_rolls.filter((x) => String(x || '').trim()) : [];
    const combinedRollLines = buildUnifiedRollLines(allResults, engineMeta.engineRollLines || [], aiAutoLines);
    const cleanedProse = buildStructuredDmProse({ ...dm, narrative: dm.narrative || 'The situation shifts.', _engineRollLines: combinedRollLines });
    const displayRound = engineMeta.displayRound || (state.combatState?.active && !state.combatState?.awaitingInitiative ? Math.max(1, Number(state.combatState.round) || 1) : 0);
    const options = Array.isArray(dm.suggested_options) ? dm.suggested_options : [], sceneImagePath = resolveSceneImagePath(dm);
    state.turnHistory = [...state.turnHistory.slice(-(MAX_GEMINI_TURNS - 1)), { user: dmResponse.compactUserTurn, model: dmResponse.compactModelTurn }];
    state.lastFailedRequest = null; state.turnPhase = 'IDLE'; syncTurnPhaseUI();
    state.lastDmRenderContext = { actionText: effectiveAction, primaryRoll, allResults, engineLogs: engineMeta.engineLog || [], setupBeat, displayRound, combinedRollLines };
    await endBusyState();
    const newEntry = { id: `dm_${Date.now().toString(36)}`, type: 'dm', label: `Dungeon Master · ${dmResponse.modelUsed}`, durationStr: state.lastTurnDurationStr, roundNum: displayRound, sceneImagePath, sceneArtPrompt: String(dm.scene_art_prompt || '').trim(), rollSummary: '', stateBadges: engineMeta._stateBadges || [], narrative: cleanedProse, suggestedOptions: options };
    pushStoryEntry(newEntry, true);
    if (dmResponse.modelUsed && dmResponse.modelUsed !== (cfg.geminiModel || 'gemini-2.5-flash')) appendSystemMessage(`Heads up: ${cfg.geminiModel || 'Primary model'} was busy, so ${dmResponse.modelUsed} handled this turn.`, 'warn');
    if (cfg.ghToken && cfg.ghOwner && cfg.ghRepo) {
      if (state.files.sessionLog.path) { state.files.sessionLog.content = buildSessionLogMarkdown(cfg); dirty.add('sessionLog'); }
      if (dirty.size > 0) persistMarkdownToGitHub(cfg, dirty, primaryRoll).catch((ghErr) => appendSystemMessage(`GitHub background sync warning: ${ghErr.message}`, 'warn'));
    }
    maybeAutoIllustrateEntry(newEntry, prevLoc);
  } catch (err) {
    state.turnPhase = 'IDLE'; syncTurnPhaseUI();
    state.lastFailedRequest = { isEvalOnly: false, actionText, rollObj: primaryRoll, allQueueResults: allResults, cachedEngine: { engineMeta, preDmRollLines, prevHpBeforeTurn, alreadyInActiveCombat } };
    await endBusyState();
    appendSystemMessage(`${err.message} — Your roll is safe; tap Retry Last Turn below.`, 'error', true);
  }
}

async function rewriteLastDmTurn() {
  const ctx = state.lastDmRenderContext, cfg = getConfig(); if (!ctx || (!cfg.geminiKey && !cfg.openrouterKey) || state.turnPhase !== 'IDLE') return;
  let lastDmIdx = -1; for (let i = state.storyEntries.length - 1; i >= 0; i--) { if (state.storyEntries[i].type === 'dm') { lastDmIdx = i; break; } }
  if (lastDmIdx < 0) return;
  state.turnPhase = 'RESOLVING_OUTCOME'; syncTurnPhaseUI(); await beginBusyState('Rewriting Scene...', `Using ${cfg.geminiModel}`, state.combatState?.active ? 'combat' : 'story');
  const savedHist = [...state.turnHistory]; if (state.turnHistory.length > 0) state.turnHistory = state.turnHistory.slice(0, -1);
  try {
    const rewriteNote = `${ctx.setupBeat ? ctx.setupBeat + '\n' : ''}[REWRITE REQUEST: Keep exact dice results, write richer novel prose & spoken character dialogue.]`;
    const dmResponse = await callGeminiDM(cfg, ctx.actionText, ctx.primaryRoll, ctx.allResults, ctx.engineLogs, rewriteNote, ctx.combinedRollLines || []), dm = dmResponse.parsed || {};
    const cleanedProse = buildStructuredDmProse({ ...dm, narrative: dm.narrative || 'The situation shifts.', _engineRollLines: ctx.combinedRollLines });
    state.turnHistory = [...state.turnHistory.slice(-(MAX_GEMINI_TURNS - 1)), { user: dmResponse.compactUserTurn, model: dmResponse.compactModelTurn }];
    await endBusyState();
    const targetEntry = state.storyEntries[lastDmIdx];
    targetEntry.label = `Dungeon Master · ${dmResponse.modelUsed}`; targetEntry.durationStr = state.lastTurnDurationStr; targetEntry.roundNum = ctx.displayRound; targetEntry.playerBeat = ''; targetEntry.narrative = cleanedProse;
    if (dm.scene_art_prompt) targetEntry.sceneArtPrompt = String(dm.scene_art_prompt).trim();
    targetEntry.suggestedOptions = Array.isArray(dm.suggested_options) ? dm.suggested_options : targetEntry.suggestedOptions;
    saveCampaignMemory(); renderStoryLogFromState();
    if (cfg.ghToken && cfg.ghOwner && cfg.ghRepo && state.files.sessionLog.path) { state.files.sessionLog.content = buildSessionLogMarkdown(cfg); persistMarkdownToGitHub(cfg, new Set(['sessionLog']), ctx.primaryRoll).catch(() => {}); }
  } catch (err) { state.turnHistory = savedHist; await endBusyState(); appendSystemMessage(`Rewrite failed: ${err.message}`, 'error'); }
  finally { state.turnPhase = 'IDLE'; syncTurnPhaseUI(); }
}

async function executePlayerActionTurn(actionText, directRollSpec = null) {
  if (state.turnPhase !== 'IDLE' || state.isBusy) return;
  const cfg = getConfig(), cleanAction = String(actionText || '').trim();
  if (state.oocMode) { if (!cleanAction) return; document.getElementById('action-input').value = ''; await handleOocQuestion(cleanAction); return; }
  if (!directRollSpec && state.pendingRoll) {
    const pr = state.pendingRoll; clearPendingRoll(); const textToUse = cleanAction || `Act using ${pr.label}`; document.getElementById('action-input').value = '';
    const isDmg = isDamageRollLabel(pr.label, '', pr.isAttack);
    state.rollQueueState = { actionText: textToUse, setupNarration: '', requests: [{ id: 'r1', label: pr.label, skillOrStat: pr.label, formula: `${pr.diceCount || 1}d${pr.sides}${pr.mod >= 0 ? `+${pr.mod}` : pr.mod}`, dcOrAc: isDmg ? 0 : (pr.dc || 0), purpose: pr.isAttack ? 'attack' : (isDmg ? 'damage' : 'skill'), stakesIfFail: '' }], currentIndex: 0, results: [{ purpose: pr.isAttack ? 'attack' : (isDmg ? 'damage' : 'skill'), dcOrAc: isDmg ? 0 : (pr.dc || 0), passed: (!isDmg && pr.dc > 0) ? pr.total >= pr.dc : null, roll: pr }] };
    await resolveQueuedRollsOutcome(state.rollQueueState, pr); return;
  }
  if (directRollSpec) {
    document.getElementById('action-input').value = '';
    const isAtk = Boolean(directRollSpec.isAttack), isDmgOnly = Boolean(directRollSpec.isDamageOnly), dcNum = (isDmgOnly || /\binitiative\b/i.test(directRollSpec.label)) ? 0 : (Number(directRollSpec.dc) || 0), dmgSpec = isAtk ? extractWeaponDamageForAction(getCombinedCharacterMarkdown(), directRollSpec.label, cleanAction) : null;
    state.rollQueueState = { actionText: cleanAction, setupNarration: '', requests: [{ id: 'r1', label: directRollSpec.label, skillOrStat: directRollSpec.label, formula: `${directRollSpec.diceCount || 1}d${directRollSpec.sides || 20}${(Number(directRollSpec.mod) || 0) >= 0 ? `+${Number(directRollSpec.mod) || 0}` : Number(directRollSpec.mod) || 0}`, dcOrAc: dcNum, purpose: isAtk ? 'attack' : (isDmgOnly ? 'damage' : (/\binitiative\b/i.test(directRollSpec.label) ? 'initiative' : 'skill')), stakesIfFail: '' }], currentIndex: 0, results: [] };
    state.turnPhase = 'AWAITING_ROLLS';
    openRollModal({ label: directRollSpec.label, subtitle: directRollSpec.subtitle || (isAtk ? `Attack Roll${dcNum > 0 ? ` · Target AC ${dcNum}` : ''}` : (dcNum > 0 ? `DC ${dcNum} Check` : 'Roll')), mod: Number(directRollSpec.mod) || 0, dc: dcNum, sides: Number(directRollSpec.sides) || 20, diceCount: Number(directRollSpec.diceCount) || 1, mode: directRollSpec.mode || 'normal', isAttack: isAtk, actionText: cleanAction, dmgSpec });
    return;
  }
  if (!cleanAction) return;
  document.getElementById('action-input').value = '';
  if (!cfg.geminiKey && !cfg.openrouterKey) { pushStoryEntry({ type: 'player', label: state.characterName || 'Player', text: cleanAction, rollBadge: '' }); appendSystemMessage('Local mode: add a Gemini or OpenRouter API key in Settings for DM turns.', 'info'); return; }
  if (state.combatState?.active && /\bbooming\s*blade\b/i.test(cleanAction) && /\bnick\b/i.test(cleanAction)) appendSystemMessage('2024 Rules Note: Booming Blade uses Magic action, so Nick cannot combine with it.', 'warn');
  if (/^(?:cast\s+shield|shield\s+reaction|use\s+shield|dodge|disengage|dash|end\s+turn|take\s+a\s+short\s+rest|take\s+a\s+long\s+rest|short\s+rest|long\s+rest)$/i.test(cleanAction)) { state.rollQueueState = { actionText: cleanAction, setupNarration: '', requests: [], currentIndex: 0, results: [] }; await resolveQueuedRollsOutcome(state.rollQueueState, null); return; }
  const isCombatLike = Boolean(state.combatState?.active) || /\b(attack|strike|slash|shoot|throw|javelin|stab|smite|booming\s*blade|fire\s*bolt|scorching\s*ray|burning\s*hands|toll\s*the\s*dead|eldritch)\b/i.test(cleanAction);
  const notesActive = getNotesForAI().length > 0;
  state.turnPhase = 'EVALUATING_OPTION'; syncTurnPhaseUI(); await beginBusyState('Evaluating Action...', notesActive ? 'Checking whether dice are needed · Notes active' : 'Checking whether dice are needed', isCombatLike ? 'combat' : 'story');
  try {
    await ensureEnemyCardsLoaded(cfg);
    const evalRes = await evaluateOptionWithGemini(cfg, cleanAction);
    const evalSec = state.busyStartMs ? `${((performance.now() - state.busyStartMs) / 1000).toFixed(1)}s` : '';
    let rolls = Array.isArray(evalRes.rolls) ? evalRes.rolls.filter((r) => r && r.label) : [], requiresRolls = Boolean(evalRes.requiresRolls) && rolls.length > 0;
    if (!requiresRolls && actionLikelyNeedsRollFallback(cleanAction)) {
      const isAtkAct = /\b(attack|strike|slash|shoot|throw|javelin|stab|smite|booming\s*blade|fire\s*bolt|scorching\s*ray|eldritch)\b/i.test(cleanAction), weap = getActiveWeaponProfile(), isSpellAtk = /\b(fire\s*bolt|scorching\s*ray|eldritch)\b/i.test(cleanAction), atkMod = isSpellAtk ? getSpellAttackMod(getCombinedCharacterMarkdown()) : weap.atkMod;
      const pickedSkill = pickFallbackSkillForAction(cleanAction, state.parsedChar?.skills || []), modVal = isAtkAct ? atkMod : (Number(pickedSkill.mod) || 0);
      rolls = [{ id: 'fallback_1', label: isAtkAct ? (isSpellAtk ? 'Spell Attack' : `${weap.name} Attack`) : pickedSkill.name, skillOrStat: isAtkAct ? (isSpellAtk ? 'Fire Bolt' : weap.name) : pickedSkill.name, formula: `1d20${modVal >= 0 ? `+${modVal}` : modVal}`, dcOrAc: isAtkAct ? getPrimaryEnemyAC() : 12, purpose: isAtkAct ? 'attack' : 'skill', stakesIfFail: 'The attempt meets resistance.' }];
      requiresRolls = true;
    }
    if (requiresRolls) { await endBusyState(); state.rollQueueState = { actionText: cleanAction, setupNarration: String(evalRes.setupNarration || '').trim(), requests: rolls, currentIndex: 0, results: [], _evalSec: evalSec }; state.turnPhase = 'AWAITING_ROLLS'; openNextQueuedRoll(); return; }
    applyImmediateStateDelta(evalRes.immediateStateDelta, cleanAction);
    state.rollQueueState = { actionText: cleanAction, setupNarration: String(evalRes.setupNarration || '').trim(), requests: [], currentIndex: 0, results: [], _evalSec: evalSec };
    await resolveQueuedRollsOutcome(state.rollQueueState, null);
  } catch (err) {
    state.turnPhase = 'IDLE'; syncTurnPhaseUI(); await endBusyState();
    state.lastFailedRequest = { isEvalOnly: true, actionText: cleanAction };
    appendSystemMessage(`${err.message} — Tap Retry below.`, 'error', true);
  }
}

/* ================= HEADER, SETTINGS & BADGE ================= */
function updateModelButton() { const cfg = getConfig(), btn = document.getElementById('btn-cycle-model'); if (!btn) return; const isSm = window.matchMedia && window.matchMedia('(min-width: 640px)').matches; btn.textContent = isSm ? `Model: ${cfg.geminiModel}` : cfg.geminiModel; btn.title = `Active model: ${cfg.geminiModel} (click to cycle)`; }
function cycleGeminiModel() { const store = loadStore(), list = MODEL_PRESETS.includes(store.geminiModel) ? MODEL_PRESETS : [store.geminiModel, ...MODEL_PRESETS], nextModel = list[(list.indexOf(store.geminiModel) + 1) % list.length]; store.geminiModel = nextModel; saveStore(store); updateModelButton(); appendSystemMessage(`Switched DM model to ${nextModel}.`, 'info'); }

function renderHeaderCampaignSelect(store = loadStore()) {
  const sel = document.getElementById('header-campaign-select'); if (!sel) return;
  const profiles = Array.isArray(store.profiles) && store.profiles.length > 0 ? store.profiles : [getActiveProfile(store)];
  sel.innerHTML = profiles.map((p) => `<option value="${escapeHtml(p.id)}" class="bg-surface text-stone-100" ${p.id === store.activeProfileId ? 'selected' : ''}>${escapeHtml((p.name || p.ghRepo || 'Solo Campaign').toUpperCase())}</option>`).join('');
  sel.value = store.activeProfileId;
}

function updateBadge() {
  const store = loadStore(), cfg = getConfig(), badge = document.getElementById('connection-badge'), dot = document.getElementById('connection-dot'), titleText = cfg.campaignName || 'Solo Campaign';
  const titleEl = document.getElementById('app-title'); if (titleEl) titleEl.textContent = titleText.toUpperCase();
  document.title = `${titleText} — Solo Campaign Engine`; renderHeaderCampaignSelect(store);
  document.getElementById('char-file-label').textContent = cfg.charPath || 'Not set';
  document.getElementById('sync-status-text').textContent = (cfg.ghOwner && cfg.ghRepo) ? `Repo: ${cfg.ghOwner}/${cfg.ghRepo} (${cfg.ghBranch})` : 'No repository linked';
  updateModelButton(); renderNotesUI();
  const hasRepo = Boolean(cfg.ghOwner && cfg.ghRepo && cfg.ghToken);
  if (cfg.geminiKey && hasRepo) { if (badge) badge.textContent = 'Ready to Sync'; if (dot) dot.className = 'h-2.5 w-2.5 rounded-full bg-emerald-400 shrink-0'; }
  else if (cfg.geminiKey) { if (badge) badge.textContent = 'Gemini Only'; if (dot) dot.className = 'h-2.5 w-2.5 rounded-full bg-amber-400 shrink-0'; }
  else { if (badge) badge.textContent = 'Local Mode'; if (dot) dot.className = 'h-2.5 w-2.5 rounded-full bg-stone-500 shrink-0'; }
}

function resetLoadedFilesState() {
  state.files = {
    rules: { path: '', content: '', sha: null }, campaign: { path: '', content: '', sha: null }, story: { path: '', content: '', sha: null },
    character: { path: '', content: '', sha: null, _dirty: false }, charState: { path: '', content: '', sha: null, _dirty: false }, charInventory: { path: '', content: '', sha: null, _dirty: false },
    clocks: { path: '', content: '', sha: null }, npcs: { path: '', content: '', sha: null }, threads: { path: '', content: '', sha: null }, trilogyBrief: { path: '', content: '', sha: null },
    recaps: { path: '', content: '', sha: null }, sessionLog: { path: '', content: '', sha: null }, notes: { path: '', content: '', sha: null },
    assetIndex: { path: '', content: '', sha: null, data: null }, styleGuide: { path: '', content: '', sha: null }
  };
  state.pacingGear = 'NOVEL'; state.pendingWorldPatches = []; state.cardArtDrafts = {}; state.companionProfiles = [];
  state.repoTree = []; state.repoCharacters = []; state.repoAssets = []; state.repoImageFiles = []; state.assetCache = {}; state.activePortraitKey = ''; state.activePortraitAsset = null; state.charFolderExtras = { dir: '', historyFile: null, historyContent: '', images: [] };
  state.enemyCardsLoadedFor = ''; state.enemyCardsMarkdown = ''; state.combatState = null; state.initiativeBoard = []; state.concentrationSpell = ''; state.activeConditions = []; state.heroicInspiration = false; state.shieldEquipped = false; state.equippedWeapon = { name: '', atkMod: 3, count: 1, sides: 8, dmgMod: 0 }; state.equippedWeaponNames = []; state._handsTouched = false; state.companions = []; state.deathSaves = { successes: 0, failures: 0 };
  state.notes = []; state.includeNotesInAI = true; if (state.notesSyncTimer) { clearTimeout(state.notesSyncTimer); state.notesSyncTimer = null; } setNotesSyncBadge('Local', 'muted');
  state.lastFailedRequest = null; state.lastDmRenderContext = null; state.turnPhase = 'IDLE'; state.rollQueueState = null; state.vexAdvantage = false; state.preparedMoves = []; state.lastSceneImagePath = '';
  state.campaignMeta = { location: '', tagline: '', sceneDesc: '', openingIntro: '', timeWeather: '' };
  document.getElementById('app-subtitle')?.classList.add('hidden'); document.getElementById('scene-description')?.classList.add('hidden'); document.getElementById('scene-location').textContent = 'Opening Scene';
  renderCharacterExtrasUI(); renderCompanionsUI(); renderCombatTrackerUI(); renderConcentrationUI(); renderDeathSavesUI(); renderStatusStripUI(); renderNotesUI(); syncTurnPhaseUI(); renderCharacterUI(parseCharacterMarkdown('')); renderCharacterSwitcher();
  renderCampaignTrackerUI({ location: null, clocks: [], milestones: [] }, false); renderAssetsUI();
}

/* ================= EVENT LISTENERS ================= */
document.querySelectorAll('.drawer-tab-btn').forEach((btn) => btn.addEventListener('click', () => setOpenDrawer(btn.dataset.drawer)));
document.querySelectorAll('.close-drawer-btn').forEach((btn) => btn.addEventListener('click', () => setOpenDrawer(null)));
document.getElementById('drawer-backdrop')?.addEventListener('click', () => setOpenDrawer(null));
document.getElementById('btn-desktop-tab-adventures')?.addEventListener('click', () => setDesktopRightTab('adventures'));
document.getElementById('btn-desktop-tab-notes')?.addEventListener('click', () => setDesktopRightTab('notes'));
document.getElementById('story-status-strip')?.addEventListener('click', (e) => { const btn = e.target.closest('[data-open-drawer]'); if (btn) setOpenDrawer(btn.dataset.openDrawer); });
window.addEventListener('resize', () => { if (window.matchMedia('(min-width: 1024px)').matches) setOpenDrawer(null); });
document.getElementById('btn-toggle-initiative')?.addEventListener('click', () => { state.initiativeCollapsed = !state.initiativeCollapsed; syncInitiativeCollapseUI(); });

document.getElementById('btn-toggle-auto-art')?.addEventListener('click', () => {
  state.autoArt = !state.autoArt;
  localStorage.setItem(AUTO_ART_KEY, state.autoArt ? '1' : '0');
  syncAutoArtUI();
});

// Notes events
document.getElementById('btn-toggle-notes-ai')?.addEventListener('click', () => {
  state.includeNotesInAI = state.includeNotesInAI === false ? true : false;
  syncNotesAiToggleUI();
  saveCampaignMemory();
});
document.getElementById('note-composer-input')?.addEventListener('input', (e) => { autoScaleTextarea(e.target, 64); saveNoteDraftLocal(e.target.value); });
document.getElementById('btn-add-note')?.addEventListener('click', () => {
  const inp = document.getElementById('note-composer-input'), txt = (inp?.value || '').trim(); if (!txt) return;
  const now = Date.now();
  state.notes = [{ id: `n_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`, text: txt, createdAt: now, updatedAt: now }, ...(state.notes || [])];
  inp.value = ''; saveNoteDraftLocal(''); autoScaleTextarea(inp, 64); saveCampaignNotesLocal(); renderNotesUI(); scheduleNotesCommit();
});
document.getElementById('btn-clear-all-notes')?.addEventListener('click', (e) => {
  const btn = e.currentTarget; if (!Array.isArray(state.notes) || state.notes.length === 0) return;
  if (btn.dataset.confirmClear !== '1') { btn.dataset.confirmClear = '1'; btn.textContent = 'Confirm Clear?'; setTimeout(() => { if (btn.dataset.confirmClear === '1') { delete btn.dataset.confirmClear; btn.textContent = 'Clear All'; } }, 3500); return; }
  delete btn.dataset.confirmClear; btn.textContent = 'Clear All'; recordDeletedNoteIds(state.notes.map((n) => n.id));
  state.notes = []; saveCampaignNotesLocal(); renderNotesUI(); scheduleNotesCommit();
});
document.getElementById('notes-list')?.addEventListener('input', (e) => { const editBox = e.target.closest('.note-edit-input'); if (editBox) autoScaleTextarea(editBox, 64); });
document.getElementById('notes-list')?.addEventListener('click', (e) => {
  const delBtn = e.target.closest('[data-note-del]');
  if (delBtn) { const delId = delBtn.dataset.noteDel; recordDeletedNoteIds([delId]); state.notes = (state.notes || []).filter((n) => n.id !== delId); saveCampaignNotesLocal(); renderNotesUI(); scheduleNotesCommit(); return; }
  const editBtn = e.target.closest('[data-note-edit]');
  if (editBtn) {
    const id = editBtn.dataset.noteEdit, note = (state.notes || []).find((n) => n.id === id), card = editBtn.closest('[data-note-card]'), bodyP = card?.querySelector('.note-body-text');
    if (!note || !bodyP) return;
    bodyP.outerHTML = `<div class="space-y-1.5 note-edit-box"><textarea class="note-edit-input w-full p-2 rounded-lg bg-canvas border border-sky-400/60 text-xs text-stone-100 overflow-hidden resize-none" rows="2">${escapeHtml(note.text)}</textarea><div class="flex items-center gap-1.5"><button type="button" data-note-save="${escapeHtml(id)}" class="flex-1 py-1 rounded bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-[11px]">Save</button><button type="button" data-note-cancel="1" class="px-2.5 py-1 rounded bg-canvas border border-stone-700 text-stone-300 text-[11px]">Cancel</button></div></div>`;
    const editEl = card.querySelector('.note-edit-input'); autoScaleTextarea(editEl, 64); editEl?.focus(); return;
  }
  const saveBtn = e.target.closest('[data-note-save]');
  if (saveBtn) {
    const id = saveBtn.dataset.noteSave, card = saveBtn.closest('[data-note-card]'), nextText = (card?.querySelector('.note-edit-input')?.value || '').trim();
    if (!nextText) { recordDeletedNoteIds([id]); state.notes = (state.notes || []).filter((n) => n.id !== id); }
    else { const note = (state.notes || []).find((n) => n.id === id); if (note) { note.text = nextText; note.updatedAt = Date.now(); } }
    saveCampaignNotesLocal(); renderNotesUI(); scheduleNotesCommit(); return;
  }
  if (e.target.closest('[data-note-cancel]')) renderNotesUI();
});

// Character sheet events
document.getElementById('char-sheet-tabs')?.addEventListener('click', (e) => {
  const btn = e.target.closest('.char-tab-btn'); if (!btn) return;
  const tab = btn.dataset.charTab || 'combat';
  ['combat', 'skills', 'gear'].forEach((t) => document.getElementById(`char-panel-${t}`)?.classList.toggle('hidden', t !== tab));
  document.querySelectorAll('.char-tab-btn').forEach((b) => {
    const active = b.dataset.charTab === tab;
    b.className = active ? 'char-tab-btn py-1 rounded-lg bg-amber-500/20 border border-amber-500/50 text-amber-200 text-[11px] font-display font-bold uppercase tracking-wider transition' : 'char-tab-btn py-1 rounded-lg bg-transparent border border-transparent text-stone-400 hover:text-stone-200 text-[11px] font-display font-bold uppercase tracking-wider transition';
  });
});

document.getElementById('weapons-box')?.addEventListener('click', (e) => {
  const btn = e.target.closest('.weapon-atk-btn'); if (!btn || state.turnPhase !== 'IDLE' || state.isBusy) return;
  const list = (Array.isArray(state.parsedChar?.weapons) && state.parsedChar.weapons.length > 0) ? state.parsedChar.weapons : [getActiveWeaponProfile()];
  const w = list[Number(btn.dataset.weaponIdx)]; if (!w) return;
  state.equippedWeapon = { name: w.name, atkMod: w.atkMod, count: w.count, sides: w.sides, dmgMod: w.dmgMod };
  setOpenDrawer(null); executePlayerActionTurn(`Attack with ${w.name}`, null);
});
document.getElementById('weapons-box')?.addEventListener('change', (e) => {
  const chk = e.target.closest('.weapon-equip-chk'); if (!chk) return;
  const list = (Array.isArray(state.parsedChar?.weapons) && state.parsedChar.weapons.length > 0) ? state.parsedChar.weapons : [getActiveWeaponProfile()];
  const w = list[Number(chk.dataset.weaponIdx)]; if (!w) return;
  const curSet = new Set((state.equippedWeaponNames || []).map((n) => n.toLowerCase()));
  if (chk.checked) { if (!curSet.has(w.name.toLowerCase())) state.equippedWeaponNames = [...(state.equippedWeaponNames || []), w.name]; state.equippedWeapon = { name: w.name, atkMod: w.atkMod, count: w.count, sides: w.sides, dmgMod: w.dmgMod }; }
  else state.equippedWeaponNames = (state.equippedWeaponNames || []).filter((n) => n.toLowerCase() !== w.name.toLowerCase());
  renderCharacterUI(state.parsedChar); saveCampaignMemory();
});
document.getElementById('btn-toggle-weapons-min')?.addEventListener('click', () => { state.weaponsMinimized = !state.weaponsMinimized; renderCharacterUI(state.parsedChar); });
document.getElementById('btn-toggle-spells-min')?.addEventListener('click', () => { state.spellsCollapsed = !state.spellsCollapsed; renderCharacterUI(state.parsedChar); });
document.getElementById('btn-toggle-inventory-collapse')?.addEventListener('click', () => { state.inventoryCollapsed = !state.inventoryCollapsed; renderCharacterUI(state.parsedChar); });

document.getElementById('spells-box')?.addEventListener('click', (e) => {
  const castBtn = e.target.closest('.spell-cast-btn'), mixBtn = e.target.closest('.spell-mix-btn');
  if (state.turnPhase !== 'IDLE' || state.isBusy) return;
  const idx = Number((castBtn || mixBtn)?.dataset.spellIdx ?? mixBtn?.dataset.spellMixIdx);
  const sp = state.parsedChar?.spells?.[idx]; if (!sp) return;
  const actText = `Cast ${sp.name}${sp.isBonus ? ' (Bonus Action)' : ''}`;
  if (mixBtn) { const inp = document.getElementById('action-input'); if (inp) { const cur = inp.value.trim(); inp.value = cur ? `${cur}, and ${actText.charAt(0).toLowerCase() + actText.slice(1)}` : actText; } setOpenDrawer(null); inp?.focus(); }
  else if (castBtn) { setOpenDrawer(null); executePlayerActionTurn(actText, null); }
});

document.getElementById('btn-toggle-add-move')?.addEventListener('click', () => { document.getElementById('char-add-move-form')?.classList.toggle('hidden'); document.getElementById('new-move-label')?.focus(); });
document.getElementById('btn-cancel-new-move')?.addEventListener('click', () => document.getElementById('char-add-move-form')?.classList.add('hidden'));
document.getElementById('btn-save-new-move')?.addEventListener('click', () => {
  const lbl = (document.getElementById('new-move-label')?.value || '').trim(), act = (document.getElementById('new-move-action')?.value || '').trim() || lbl;
  if (!lbl || !state.files.character.content) return;
  const nextList = [...(state.preparedMoves || []).filter((m) => m.label.toLowerCase() !== lbl.toLowerCase()), { label: lbl, action: act, tone: 'default' }];
  mutateCharFile('character', (md) => materializePreparedMovesIntoMarkdown(md, nextList));
  state.preparedMoves = nextList;
  document.getElementById('new-move-label').value = ''; document.getElementById('new-move-action').value = ''; document.getElementById('char-add-move-form')?.classList.add('hidden');
  renderCharacterPreparedMovesUI(); scheduleCharacterStatCommit();
});
document.getElementById('char-prepared-moves-box')?.addEventListener('click', (e) => {
  const runBtn = e.target.closest('.cmove-run-btn'), mixBtn = e.target.closest('.cmove-mix-btn'), delBtn = e.target.closest('.cmove-del-btn');
  if (delBtn) {
    const idx = Number(delBtn.dataset.cmoveIdx), nextList = (state.preparedMoves || []).filter((_, i) => i !== idx);
    mutateCharFile('character', (md) => materializePreparedMovesIntoMarkdown(md, nextList));
    state.preparedMoves = nextList; renderCharacterPreparedMovesUI(); scheduleCharacterStatCommit(); return;
  }
  if (state.turnPhase !== 'IDLE' || state.isBusy) return;
  const idx = Number((runBtn || mixBtn)?.dataset.cmoveIdx), mv = state.preparedMoves?.[idx]; if (!mv) return;
  if (mixBtn) { const inp = document.getElementById('action-input'); if (inp) { const cur = inp.value.trim(); inp.value = cur ? `${cur}, and ${mv.action.charAt(0).toLowerCase() + mv.action.slice(1)}` : mv.action; } setOpenDrawer(null); inp?.focus(); }
  else if (runBtn) { setOpenDrawer(null); executePlayerActionTurn(mv.action, null); }
});

document.getElementById('btn-view-char-history')?.addEventListener('click', () => {
  const hf = state.charFolderExtras?.historyFile; if (!hf) return;
  if (state.charFolderExtras.historyContent) {
    document.getElementById('asset-modal-title').textContent = hf.path;
    document.getElementById('asset-modal-body').innerHTML = `<div class="font-serif text-[16px] leading-relaxed text-stone-200 space-y-3">${formatProseHtml(state.charFolderExtras.historyContent)}</div>`;
    document.getElementById('asset-modal').classList.remove('hidden');
  } else openAssetModal(hf);
});
document.getElementById('char-gallery-strip')?.addEventListener('click', (e) => { const btn = e.target.closest('.char-gal-btn'); if (btn && state.charFolderExtras?.images?.[Number(btn.dataset.charImgIdx)]) openAssetModal(state.charFolderExtras.images[Number(btn.dataset.charImgIdx)]); });
document.getElementById('char-portrait-btn')?.addEventListener('click', () => {
  if (!state.activePortraitAsset) return;
  if (state.activePortraitAsset.sha) { openAssetModal(state.activePortraitAsset); return; }
  document.getElementById('asset-modal-title').textContent = state.characterName || 'Character Portrait';
  document.getElementById('asset-modal-body').innerHTML = `<img src="${escapeHtml(state.activePortraitAsset.url)}" alt="Character portrait" class="max-w-full max-h-[68vh] mx-auto rounded-xl border border-stone-800 object-contain" />`;
  document.getElementById('asset-modal').classList.remove('hidden');
});

document.getElementById('char-switcher')?.addEventListener('change', async (e) => {
  const nextPath = e.target.value; if (!nextPath || state.isBusy) return;
  const store = loadStore(); getActiveProfile(store).charPath = nextPath; saveStore(store); updateBadge();
  await beginBusyState('Switching Character...', `Loading ${nextPath}`, 'story');
  try {
    const cfg = getConfig(), sib = resolveSiblingCharPaths(state.repoTree, nextPath);
    const [fileData, stData, invData] = await Promise.all([ghGetFile(cfg, nextPath), sib.statePath ? ghGetFile(cfg, sib.statePath) : Promise.resolve({ content: '', sha: null }), sib.invPath ? ghGetFile(cfg, sib.invPath) : Promise.resolve({ content: '', sha: null })]);
    state.files.character = { path: nextPath, content: fileData.content, sha: fileData.sha, _dirty: false };
    state.files.charState = { path: sib.statePath, content: stData.content, sha: stData.sha, _dirty: false };
    state.files.charInventory = { path: sib.invPath, content: invData.content, sha: invData.sha, _dirty: false };
    ensureCharacterBaseline(cfg.profileId, nextPath, fileData.content); await loadCharacterFolderExtras(cfg, state.repoTree, nextPath);
    const combinedMd = getCombinedCharacterMarkdown();
    state.equippedWeapon = extractPrimaryWeaponProfile(combinedMd);
    renderCharacterUI(parseCharacterMarkdown(combinedMd)); renderCharacterSwitcher();
    appendSystemMessage(`Switched active character to ${state.characterName}.`, 'success');
    if (!state.storyEntries.some((x) => x.type === 'dm')) renderStoryLogFromState();
  } catch (err) { appendSystemMessage(err.message, 'error'); } finally { await endBusyState(); }
});

document.getElementById('btn-toggle-shield-equip')?.addEventListener('click', () => setPhysicalShieldEquipped(!state.shieldEquipped, true));
document.getElementById('btn-edit-weapon')?.addEventListener('click', () => {
  const form = document.getElementById('equipped-weapon-form'), weap = getActiveWeaponProfile(); if (!form) return;
  document.getElementById('inp-weapon-name').value = weap.name || ''; document.getElementById('inp-weapon-atk').value = weap.atkMod ?? 3;
  document.getElementById('inp-weapon-die').value = `${weap.count || 1}d${weap.sides || 8}`; document.getElementById('inp-weapon-dmg-mod').value = weap.dmgMod ?? 0;
  form.classList.toggle('hidden');
});
document.getElementById('btn-cancel-weapon')?.addEventListener('click', () => document.getElementById('equipped-weapon-form')?.classList.add('hidden'));
document.getElementById('btn-save-weapon')?.addEventListener('click', () => {
  const name = (document.getElementById('inp-weapon-name')?.value || '').trim(); if (!name) return;
  const atkMod = Number(document.getElementById('inp-weapon-atk')?.value) || 0, dieStr = document.getElementById('inp-weapon-die')?.value || '1d8', dmgMod = Number(document.getElementById('inp-weapon-dmg-mod')?.value) || 0, dm = dieStr.match(/(\d+)d(\d+)/);
  setEquippedWeaponProfile({ name, atkMod, count: dm ? Number(dm[1]) : 1, sides: dm ? Number(dm[2]) : 8, dmgMod }, true);
  document.getElementById('equipped-weapon-form')?.classList.add('hidden');
});
document.getElementById('btn-toggle-hidden')?.addEventListener('click', () => { if (hasHiddenCondition()) removeActiveCondition('Hidden'); else addActiveCondition('Hidden'); renderStatusStripUI(); saveCampaignMemory(); });
document.getElementById('btn-toggle-inspiration')?.addEventListener('click', () => { state.heroicInspiration = !state.heroicInspiration; renderStatusStripUI(); saveCampaignMemory(); });
document.getElementById('conditions-pills')?.addEventListener('click', (e) => { const btn = e.target.closest('[data-cond-rm]'); if (!btn) return; state.activeConditions.splice(Number(btn.dataset.condRm), 1); renderStatusStripUI(); saveCampaignMemory(); });
document.getElementById('btn-toggle-add-item')?.addEventListener('click', () => { document.getElementById('char-add-item-form')?.classList.toggle('hidden'); document.getElementById('new-item-name')?.focus(); });
document.getElementById('btn-cancel-new-item')?.addEventListener('click', () => document.getElementById('char-add-item-form')?.classList.add('hidden'));
document.getElementById('btn-save-new-item')?.addEventListener('click', () => {
  const name = (document.getElementById('new-item-name')?.value || '').trim(), cnt = Math.max(1, Number(document.getElementById('new-item-count')?.value) || 1); if (!name) return;
  adjustInventoryItemCount(name, cnt);
  document.getElementById('new-item-name').value = ''; document.getElementById('new-item-count').value = '1'; document.getElementById('char-add-item-form')?.classList.add('hidden');
  renderCharacterUI(state.parsedChar); scheduleCharacterStatCommit();
});
document.getElementById('btn-xp-minus')?.addEventListener('click', () => adjustCharacterXp(-25));
document.getElementById('btn-xp-plus')?.addEventListener('click', () => adjustCharacterXp(25));
document.getElementById('resources-box')?.addEventListener('click', (e) => { const btn = e.target.closest('.res-adj-btn'); if (!btn) return; const res = state.parsedChar.resources?.[Number(btn.dataset.resIdx)]; if (!res) return; const nextCur = Math.max(0, Math.min(res.max, res.cur + Number(btn.dataset.resDelta))); if (nextCur === res.cur) return; res.cur = nextCur; mutateCharFile('state', (md) => replaceResourceInMarkdown(md, res.name, nextCur, res.max)); renderCharacterUI(state.parsedChar); scheduleCharacterStatCommit(); });
document.getElementById('inventory-box')?.addEventListener('click', (e) => {
  const actBtn = e.target.closest('[data-inv-act]');
  if (actBtn) {
    const it = state.parsedChar.inventory?.[Number(actBtn.dataset.invIdx)], act = actBtn.dataset.invAct; if (!it) return;
    if (act === 'shield') { setPhysicalShieldEquipped(!state.shieldEquipped, true); return; }
    if (act === 'armor') { equipArmorFromInventory(it.name); return; }
    if (act === 'weapon') {
      const low = it.name.toLowerCase(), norm = low.replace(/s$/, '');
      const match = (state.parsedChar.weapons || []).find((w) => w.name.toLowerCase() === low || w.name.toLowerCase() === norm || w.name.toLowerCase().includes(norm));
      if (match) setEquippedWeaponProfile({ name: match.name, atkMod: match.atkMod, count: match.count, sides: match.sides, dmgMod: match.dmgMod }, true);
      else setEquippedWeaponProfile({ ...getActiveWeaponProfile(), name: it.name }, true);
      return;
    }
    if (act === 'use' && state.turnPhase === 'IDLE' && !state.isBusy && it.count > 0) { setOpenDrawer(null); executePlayerActionTurn(`Use ${it.name}`, null); }
    return;
  }
  const useBtn = e.target.closest('.inv-use-btn');
  if (useBtn) { const itemName = useBtn.dataset.invUse || '', inp = document.getElementById('action-input'); if (inp && itemName) { const cur = inp.value.trim(); inp.value = cur ? `${cur}, using ${itemName}` : `Use ${itemName}`; } setOpenDrawer(null); inp?.focus(); return; }
  const btn = e.target.closest('.inv-adj-btn'); if (!btn) return;
  const it = state.parsedChar.inventory?.[Number(btn.dataset.invIdx)]; if (!it) return;
  const nextCnt = Math.max(0, Math.min(99, it.count + Number(btn.dataset.invDelta))); if (nextCnt === it.count) return;
  it.count = nextCnt; mutateCharFile('inventory', (md) => upsertInventoryItemInMarkdown(md, it.name, nextCnt)); renderCharacterUI(state.parsedChar); scheduleCharacterStatCommit();
});
document.getElementById('btn-drop-concentration')?.addEventListener('click', () => dropConcentration(`Dropped concentration on ${state.concentrationSpell}.`));
document.getElementById('btn-reset-death-saves')?.addEventListener('click', () => { state.deathSaves = { successes: 0, failures: 0 }; renderDeathSavesUI(); saveCampaignMemory(); });
document.getElementById('death-saves-wrap')?.addEventListener('click', (e) => { const btn = e.target.closest('.ds-adj-btn'); if (!btn) return; const kind = btn.dataset.dsType, delta = Number(btn.dataset.dsDelta) || 0; if (kind !== 'successes' && kind !== 'failures') return; state.deathSaves = state.deathSaves || { successes: 0, failures: 0 }; state.deathSaves[kind] = Math.max(0, Math.min(3, (Number(state.deathSaves[kind]) || 0) + delta)); renderDeathSavesUI(); saveCampaignMemory(); });
document.getElementById('btn-hp-minus')?.addEventListener('click', () => adjustCharacterStat('hp', -1));
document.getElementById('btn-hp-plus')?.addEventListener('click', () => adjustCharacterStat('hp', 1));
document.getElementById('btn-gold-minus')?.addEventListener('click', () => adjustCharacterStat('gold', -1));
document.getElementById('btn-gold-plus')?.addEventListener('click', () => adjustCharacterStat('gold', 1));

// Quest panel: companions, world patches, assets
document.getElementById('btn-toggle-add-ally')?.addEventListener('click', () => document.getElementById('add-ally-form')?.classList.toggle('hidden'));
document.getElementById('btn-cancel-new-ally')?.addEventListener('click', () => document.getElementById('add-ally-form')?.classList.add('hidden'));
document.getElementById('btn-save-new-ally')?.addEventListener('click', () => {
  const name = (document.getElementById('new-ally-name')?.value || '').trim(); if (!name) return;
  const maxHp = Math.max(1, Number(document.getElementById('new-ally-hp')?.value) || 6), ac = Math.max(5, Number(document.getElementById('new-ally-ac')?.value) || 11);
  const status = (document.getElementById('new-ally-status')?.value || '').trim() || 'Active', itemsRaw = (document.getElementById('new-ally-items')?.value || '').split(',').map((s) => s.trim()).filter(Boolean);
  state.companions = [...(state.companions || []).filter((c) => c.name.toLowerCase() !== name.toLowerCase()), { name, hp: maxHp, maxHp, ac, status, items: itemsRaw }];
  document.getElementById('new-ally-name').value = ''; document.getElementById('new-ally-status').value = ''; document.getElementById('new-ally-items').value = '';
  document.getElementById('add-ally-form')?.classList.add('hidden'); renderCompanionsUI(); saveCampaignMemory();
});
document.getElementById('companions-box')?.addEventListener('click', (e) => {
  const portBtn = e.target.closest('[data-ally-portrait-path]');
  if (portBtn) {
    const p = portBtn.dataset.allyPortraitPath;
    const item = [...(state.repoImageFiles || []), ...(state.repoTree || [])].find((i) => i.type === 'blob' && i.path === p);
    if (item) openAssetModal(item);
    return;
  }
  const genBtn = e.target.closest('[data-ally-gen-art]');
  if (genBtn) {
    const c = state.companions?.[Number(genBtn.dataset.allyGenArt)];
    if (!c) return;
    setOpenDrawer(null); setOocMode(true); state.oocArtMode = true; syncOocModeUI();
    const kindSel = document.getElementById('ooc-art-kind'); if (kindSel) kindSel.value = 'portrait';
    const inp = document.getElementById('action-input');
    if (inp) { inp.value = `${c.name}${c.status ? `, ${c.status}` : ''}`; inp.focus(); }
    return;
  }
  const sheetBtn = e.target.closest('[data-ally-sheet]');
  if (sheetBtn) {
    const p = sheetBtn.dataset.allySheet;
    const item = (state.repoTree || []).find((i) => i.type === 'blob' && i.path === p);
    if (item) openAssetModal(item);
    return;
  }
  const hpBtn = e.target.closest('.ally-hp-btn'), rmAlly = e.target.closest('[data-ally-rm]'), rmItem = e.target.closest('[data-item-rm]');
  if (hpBtn) { const c = state.companions[Number(hpBtn.dataset.allyIdx)]; if (!c) return; c.hp = Math.max(0, Math.min(c.maxHp, (Number(c.hp) || 0) + Number(hpBtn.dataset.hpD))); renderCompanionsUI(); saveCampaignMemory(); return; }
  if (rmAlly) { state.companions.splice(Number(rmAlly.dataset.allyRm), 1); renderCompanionsUI(); saveCampaignMemory(); return; }
  if (rmItem) { const c = state.companions[Number(rmItem.dataset.allyIdx)]; if (c && Array.isArray(c.items)) { c.items.splice(Number(rmItem.dataset.itemRm), 1); renderCompanionsUI(); saveCampaignMemory(); } }
});

document.getElementById('world-patch-review-box')?.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-wp-act]'); if (!btn) return;
  const idx = Number(btn.dataset.wpIdx), item = state.pendingWorldPatches?.[idx]; if (!item) return;
  state.pendingWorldPatches.splice(idx, 1); renderWorldPatchReviewUI();
  if (btn.dataset.wpAct === 'dismiss') return;
  if (item.kind === 'asset') { setOocMode(true); state.oocArtMode = true; syncOocModeUI(); await handleOocArtPrompt(item.data.prompt || item.data.id || 'Dungeon scene', 'raster', item.data.kind || 'location'); return; }
  const dirty = new Set();
  if (item.kind === 'npc') {
    const k = state.files.npcs?.path ? 'npcs' : 'campaign';
    if (k === 'npcs') state.files.npcs.content = upsertNpcRowInMarkdown(state.files.npcs.content, item.data);
    else state.files.campaign.content = `${state.files.campaign.content.trim()}\n- NPC (${item.data.name}): Trust ${item.data.trust || '?'}, Friction ${item.data.friction || '?'}\n`;
    dirty.add(k);
  } else if (item.kind === 'subplot') {
    const k = state.files.threads?.path ? 'threads' : 'campaign';
    state.files[k].content = `${(state.files[k].content || '# Active Threads').trim()}\n- [ACTIVE] ${item.data}\n`; dirty.add(k);
  } else if (item.kind === 'retcon' && state.files.campaign?.path) {
    state.files.campaign.content = `${state.files.campaign.content.trim()}\n- Canon Update: ${item.data}\n`; dirty.add('campaign');
  }
  renderCampaignTrackerUI(parseCampaignTracker(state.files.campaign.content, state.files.story.content, state.files.clocks.content, state.files.threads.content), true);
  const cfg = getConfig();
  if (cfg.ghToken && cfg.ghOwner && cfg.ghRepo && dirty.size > 0) {
    try { await persistMarkdownToGitHub(cfg, dirty, null); appendSystemMessage('Approved world patch & synced to GitHub.', 'success'); }
    catch (err) { appendSystemMessage(`Approved locally; GitHub sync warning: ${err.message}`, 'warn'); }
  }
});

document.getElementById('assets-box')?.addEventListener('click', (e) => { const btn = e.target.closest('.asset-item'); if (btn && state.repoAssets[Number(btn.dataset.assetIdx)]) openAssetModal(state.repoAssets[Number(btn.dataset.assetIdx)]); });
document.getElementById('btn-close-asset')?.addEventListener('click', () => document.getElementById('asset-modal').classList.add('hidden'));

// Story log delegated events (inline card art, OOC art, rewrite, retry, opening scene)
document.getElementById('story-log').addEventListener('click', async (e) => {
  const cardArtBtn = e.target.closest('.card-art-btn');
  if (cardArtBtn) { generateArtForStoryEntry(cardArtBtn.dataset.entryId, null, { mode: 'auto' }); return; }

  const cardFreeBtn = e.target.closest('.card-art-free-btn');
  if (cardFreeBtn) { generateArtForStoryEntry(cardFreeBtn.dataset.entryId, state.cardArtDrafts[cardFreeBtn.dataset.entryId]?.prompt || null, { mode: cardFreeBtn.dataset.artMode || 'free_raster' }); return; }

  const cardRedrawBtn = e.target.closest('.card-art-redraw-btn');
  if (cardRedrawBtn) { const eid = cardRedrawBtn.dataset.entryId; generateArtForStoryEntry(eid, state.cardArtDrafts[eid]?.prompt || null, { mode: state.cardArtDrafts[eid]?.draft?.isSvg ? 'svg' : 'auto' }); return; }

  const cardDiscardBtn = e.target.closest('.card-art-discard-btn');
  if (cardDiscardBtn) { delete state.cardArtDrafts[cardDiscardBtn.dataset.entryId]; renderStoryLogFromState(); return; }

  const cardSaveBtn = e.target.closest('.card-art-save-btn');
  if (cardSaveBtn) {
    const eid = cardSaveBtn.dataset.entryId, cd = state.cardArtDrafts[eid], card = cardSaveBtn.closest('article');
    const targetPath = (card?.querySelector('.card-art-path-input')?.value || cd?.targetPath || '').trim().replace(/^\/+/, ''), cfg = getConfig();
    if (!cd?.draft || !targetPath) return;
    if (!cfg.ghToken || !cfg.ghOwner || !cfg.ghRepo) { appendSystemMessage('Connect GitHub in Settings before saving art.', 'error'); return; }
    await beginBusyState('Saving Scene Art...', targetPath, 'story');
    try {
      const savedPath = await saveArtDraftToGitHub(cfg, targetPath, cd.draft, { kind: 'location', prompt: cd.prompt });
      const entry = state.storyEntries.find((x) => x.id === eid);
      if (entry) { entry.sceneImagePath = savedPath; state.lastSceneImagePath = savedPath; }
      delete state.cardArtDrafts[eid];
      saveCampaignMemory(); renderStoryLogFromState();
      if (state.files.sessionLog.path) { state.files.sessionLog.content = buildSessionLogMarkdown(cfg); persistMarkdownToGitHub(cfg, new Set(['sessionLog']), null).catch(() => {}); }
      await endBusyState(); appendSystemMessage(`Saved scene art to ${savedPath} and updated INDEX.json!`, 'success');
    } catch (err) { await endBusyState(); appendSystemMessage(err.message, 'error'); }
    return;
  }

  if (e.target.closest('.rewrite-dm-btn')) { rewriteLastDmTurn(); return; }
  const sceneArtBtn = e.target.closest('.scene-art-btn'); if (sceneArtBtn) { const imgItem = (state.repoImageFiles || []).find((f) => f.path.toLowerCase() === String(sceneArtBtn.dataset.sceneArt || '').toLowerCase()); if (imgItem) openAssetModal(imgItem); return; }
  const presetBtn = e.target.closest('.ooc-art-preset'); if (presetBtn) { const inp = presetBtn.closest('article')?.querySelector('.ooc-art-path-input'); if (inp) inp.value = presetBtn.dataset.fillPath || ''; return; }
  const svgBtn = e.target.closest('.ooc-svg-fallback-btn'); if (svgBtn && state.turnPhase === 'IDLE' && !state.isBusy) { handleOocArtPrompt(svgBtn.dataset.svgPrompt || 'Dungeon scene', svgBtn.dataset.artMode || 'svg', document.getElementById('ooc-art-kind')?.value || 'location'); return; }
  const discardBtn = e.target.closest('.ooc-art-discard-btn'); if (discardBtn) { const did = discardBtn.dataset.draftId; delete state.oocArtDrafts[did]; state.storyEntries = state.storyEntries.filter((x) => !(x.type === 'ooc_art' && x.draftId === did)); saveCampaignMemory(); renderStoryLogFromState(); return; }
  const saveArtBtn = e.target.closest('.ooc-art-save-btn');
  if (saveArtBtn) {
    const did = saveArtBtn.dataset.draftId, draft = state.oocArtDrafts[did], card = saveArtBtn.closest('article'), targetPath = (card?.querySelector('.ooc-art-path-input')?.value || '').trim().replace(/^\/+/, ''), cfg = getConfig();
    if (!draft || !targetPath) return;
    if (!cfg.ghToken || !cfg.ghOwner || !cfg.ghRepo) { appendSystemMessage('Connect GitHub in Settings before saving art.', 'error'); return; }
    await beginBusyState('Saving Art to GitHub...', targetPath, 'story');
    try {
      const artKind = draft.kind || (/characters?\//i.test(targetPath) ? 'character' : 'location');
      const savedPath = await saveArtDraftToGitHub(cfg, targetPath, draft, { kind: artKind, prompt: draft.promptUsed });
      const entry = state.storyEntries.find((x) => x.type === 'ooc_art' && x.draftId === did);
      if (entry) entry.savedPath = savedPath;
      if ((artKind === 'portrait' || artKind === 'character') && typeof upsertStyleGuideAnchor === 'function') {
        const anchorName = entry?.prompt?.split(/[,.\-–:]/)[0]?.trim() || state.characterName;
        if (anchorName) upsertStyleGuideAnchor(cfg, anchorName, draft.promptUsed || entry?.prompt || '');
      }
      saveCampaignMemory(); renderStoryLogFromState(); await endBusyState(); appendSystemMessage(`Saved art to ${savedPath} and updated INDEX.json!`, 'success');
    } catch (err) { await endBusyState(); appendSystemMessage(err.message, 'error'); }
    return;
  }
  if (e.target.closest('.retry-turn-btn')) { await retryLastFailedTurn(); return; }
  if (e.target.closest('.begin-scene-btn') && state.turnPhase === 'IDLE' && !state.isBusy) generateOpeningSceneFromDM();
  if (e.target.closest('.btn-prologue-create-char')) { launchCampaignWizard({ mode: 'create_for_campaign' }); return; }
  const pickPosBtn = e.target.closest('.btn-pick-start-pos');
  if (pickPosBtn && !state.isBusy) {
    const spEntry = [...(state.storyEntries || [])].reverse().find((x) => x.type === 'start_positions');
    const chosen = spEntry?.positions?.[Number(pickPosBtn.dataset.posIdx)];
    if (chosen) beginFromChosenStartPosition(chosen);
    return;
  }
  if (e.target.closest('.open-start-wizard-btn')) { launchCampaignWizard({ mode: 'campaign' }); return; }
});

// Dice overlay events
document.getElementById('btn-toggle-dice-sfx')?.addEventListener('click', () => { state.diceSfxEnabled = !state.diceSfxEnabled; localStorage.setItem(DICE_SFX_KEY, state.diceSfxEnabled ? '1' : '0'); syncDiceSfxUI(); });
document.getElementById('die-btn')?.addEventListener('click', triggerDieRoll);
document.getElementById('btn-roll-all')?.addEventListener('click', triggerRollAllDice);
document.getElementById('btn-use-roll')?.addEventListener('click', commitRollResult);
document.getElementById('btn-use-heroic-inspiration')?.addEventListener('click', () => {
  if (!state.heroicInspiration || isRollingAnim) return;
  cancelRollTransitionTimer(); state.heroicInspiration = false; renderStatusStripUI(); saveCampaignMemory();
  if (state.fastRollTimer) { clearTimeout(state.fastRollTimer); state.fastRollTimer = null; }
  state.rollPool = null; state.lastRoll = null; state.lastCompletedStep = null; updateRollReadout(); triggerDieRoll();
});
document.getElementById('btn-close-roll')?.addEventListener('click', () => { if (!isRollingAnim) { closeRollModal(); if (state.turnPhase === 'AWAITING_ROLLS') syncTurnPhaseUI(); } });
document.querySelectorAll('.die-select').forEach((btn) => btn.addEventListener('click', () => { if (!isRollingAnim) { cancelRollTransitionTimer(); state.dieSides = Number(btn.dataset.die) || 20; state.lastRoll = null; state.rollPool = null; state.lastCompletedStep = null; updateRollReadout(); } }));
document.querySelectorAll('.mode-select').forEach((btn) => btn.addEventListener('click', () => { if (!isRollingAnim) { cancelRollTransitionTimer(); state.rollMode = btn.dataset.rollMode || 'normal'; state.rollModeReason = ''; state.lastRoll = null; state.rollPool = null; state.lastCompletedStep = null; updateRollReadout(); } }));
document.getElementById('btn-count-minus')?.addEventListener('click', () => { if (!isRollingAnim) { cancelRollTransitionTimer(); state.diceCount = Math.max(1, (Number(state.diceCount) || 1) - 1); state.lastRoll = null; state.rollPool = null; state.lastCompletedStep = null; updateRollReadout(); } });
document.getElementById('btn-count-plus')?.addEventListener('click', () => { if (!isRollingAnim) { cancelRollTransitionTimer(); state.diceCount = Math.min(8, (Number(state.diceCount) || 1) + 1); state.lastRoll = null; state.rollPool = null; state.lastCompletedStep = null; updateRollReadout(); } });
document.getElementById('btn-mod-minus')?.addEventListener('click', () => { state.modifier = (Number(state.modifier) || 0) - 1; updateRollReadout(); });
document.getElementById('btn-mod-plus')?.addEventListener('click', () => { state.modifier = (Number(state.modifier) || 0) + 1; updateRollReadout(); });
document.getElementById('bonus-die-select')?.addEventListener('change', (e) => { if (isRollingAnim) return; cancelRollTransitionTimer(); state.armedManeuver = null; state.bonusDieSides = Number(e.target.value) || 0; state.bonusRoll = null; syncBonusDieUI(); updateRollReadout(); });
document.getElementById('btn-roll-bonus-die')?.addEventListener('click', () => { const sides = state.armedManeuver ? Number(state.armedManeuver.dieSides || 8) : Number(state.bonusDieSides || 0); if (sides <= 0 || isRollingAnim) return; cancelRollTransitionTimer(); state.bonusRoll = null; updateRollReadout(); triggerDieRoll(); });
document.getElementById('chk-fast-roll')?.addEventListener('change', (e) => { state.fastRoll = Boolean(e.target.checked); localStorage.setItem(FAST_ROLL_KEY, state.fastRoll ? '1' : '0'); if (state.fastRoll) scheduleFastRollIfReady(); else if (state.fastRollTimer) { clearTimeout(state.fastRollTimer); state.fastRollTimer = null; } });
document.getElementById('btn-clear-roll')?.addEventListener('click', clearPendingRoll);
document.getElementById('btn-open-roll')?.addEventListener('click', () => { if (state.turnPhase !== 'EVALUATING_OPTION' && state.turnPhase !== 'RESOLVING_OUTCOME') openRollModal({ label: 'Free Roll', displayName: 'Free Dice Roll', subtitle: 'Ad-Hoc Roll', mod: 0, dc: 0, sides: 20, diceCount: 1, mode: 'normal' }); });

// Skills & Saves quick rolls
document.getElementById('skills-grid')?.addEventListener('click', (e) => {
  const btn = e.target.closest('.skill-btn'); if (!btn || state.turnPhase !== 'IDLE' || state.isBusy) return;
  const skillName = btn.dataset.skill || 'Skill Check', mod = Number(btn.dataset.mod) || 0, isInit = /\binitiative\b/i.test(skillName);
  setOpenDrawer(null);
  executePlayerActionTurn(isInit ? `Roll ${skillName}` : `Make a ${skillName} check`, { label: skillName, subtitle: isInit ? 'Combat Initiative' : `${skillName} Check`, mod, dc: 0, sides: 20, diceCount: 1, mode: 'normal' });
});
document.getElementById('saves-grid')?.addEventListener('click', (e) => {
  const btn = e.target.closest('.save-btn'); if (!btn || state.turnPhase !== 'IDLE' || state.isBusy) return;
  const ab = btn.dataset.save || 'CON', mod = Number(btn.dataset.mod) || 0;
  setOpenDrawer(null);
  executePlayerActionTurn(`Make a ${ab} Saving Throw`, { label: `${ab} Saving Throw`, subtitle: `${ab} Save`, mod, dc: 0, sides: 20, diceCount: 1, mode: 'normal' });
});

// Action bar & combat turn controls
const actionInputEl = document.getElementById('action-input');
function syncActionInputHeight() { if (!actionInputEl) return; actionInputEl.style.height = 'auto'; actionInputEl.style.height = `${Math.min(144, Math.max(44, actionInputEl.scrollHeight || 44))}px`; }
actionInputEl?.addEventListener('input', syncActionInputHeight);
actionInputEl?.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); document.getElementById('action-form')?.requestSubmit(); } });
document.getElementById('action-form')?.addEventListener('submit', (e) => { e.preventDefault(); const inp = document.getElementById('action-input'); if (inp) { executePlayerActionTurn(inp.value, null); requestAnimationFrame(syncActionInputHeight); } });
document.getElementById('btn-toggle-ooc')?.addEventListener('click', () => setOocMode(!state.oocMode));
document.getElementById('btn-exit-ooc')?.addEventListener('click', () => setOocMode(false));
document.getElementById('btn-ooc-art-toggle')?.addEventListener('click', () => { if (!state.oocMode) setOocMode(true); state.oocArtMode = !state.oocArtMode; syncOocModeUI(); });
document.getElementById('btn-resume-roll-queue')?.addEventListener('click', () => { if (state.turnPhase === 'AWAITING_ROLLS' && state.rollQueueState) openNextQueuedRoll(); });
document.getElementById('btn-cancel-roll-queue')?.addEventListener('click', () => cancelRollQueue(true));

function syncManualTurnBtnUI() {
  const btn = document.getElementById('btn-toggle-manual-turn'); if (!btn) return;
  btn.textContent = state.manualEndTurn ? 'Hold Turn' : 'Auto-End';
  btn.className = state.manualEndTurn ? 'px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/60 text-sky-200 font-semibold transition' : 'px-1.5 py-0.5 rounded bg-canvas hover:bg-stone-700 border border-stone-700 text-stone-300 font-medium transition';
}
document.getElementById('btn-toggle-manual-turn')?.addEventListener('click', () => { state.manualEndTurn = !state.manualEndTurn; localStorage.setItem(MANUAL_END_KEY, state.manualEndTurn ? '1' : '0'); syncManualTurnBtnUI(); });
document.getElementById('btn-end-combat-turn')?.addEventListener('click', () => { if (state.turnPhase === 'IDLE' && !state.isBusy && state.combatState?.active) executePlayerActionTurn('End Turn', null); });
document.getElementById('btn-move-engage')?.addEventListener('click', () => movePlayerZone('engage'));
document.getElementById('btn-move-retreat')?.addEventListener('click', () => movePlayerZone('retreat'));
document.getElementById('btn-action-surge')?.addEventListener('click', () => {
  if (state.turnPhase !== 'IDLE' || state.isBusy || !state.combatState?.active) return;
  const surgeRes = (state.parsedChar?.resources || []).find((r) => /action\s*surge/i.test(r.name));
  if (surgeRes && Number(surgeRes.cur) > 0) { surgeRes.cur = Math.max(0, Number(surgeRes.cur) - 1); mutateCharFile('state', (md) => replaceResourceInMarkdown(md, surgeRes.name, surgeRes.cur, surgeRes.max)); }
  const econ = ensureCombatEconomy(); econ.actionSurgeUsed = true; econ.actionsRemaining = Math.max(1, (Number(econ.actionsRemaining) || 0) + 1); econ.actionUsed = false; econ.phase = 'player_turn';
  renderCharacterUI(state.parsedChar); renderCombatTrackerUI(); scheduleCharacterStatCommit(); appendSystemMessage('Action Surge activated! +1 Action available this turn.', 'success');
});
document.getElementById('btn-short-rest')?.addEventListener('click', () => { if (state.turnPhase === 'IDLE' && !state.isBusy && !state.combatState?.active) { setOpenDrawer(null); executePlayerActionTurn('Take a Short Rest', null); } });
document.getElementById('btn-long-rest')?.addEventListener('click', () => { if (state.turnPhase === 'IDLE' && !state.isBusy && !state.combatState?.active) { setOpenDrawer(null); executePlayerActionTurn('Take a Long Rest', null); } });
document.getElementById('btn-cycle-model')?.addEventListener('click', cycleGeminiModel);
document.getElementById('btn-pull-repo')?.addEventListener('click', async () => {
  const cfg = getConfig(); if (!cfg.ghToken || !cfg.ghOwner || !cfg.ghRepo) { appendSystemMessage('Connect GitHub in Settings first.', 'warn'); return; }
  await beginBusyState('Pulling from GitHub...', `Syncing ${cfg.ghOwner}/${cfg.ghRepo}`, 'story');
  try { await loadCampaignFromGitHub(true); await endBusyState(); appendSystemMessage('Pulled latest campaign, character & notes files from GitHub.', 'success'); }
  catch (err) { await endBusyState(); appendSystemMessage(err.message, 'error'); }
});
document.getElementById('header-campaign-select')?.addEventListener('change', async (e) => {
  const nextId = e.target.value; if (!nextId) return; const store = loadStore(); if (store.activeProfileId === nextId) return;
  store.activeProfileId = nextId; saveStore(store); updateBadge(); resetLoadedFilesState(); loadCampaignMemory(nextId); await loadCampaignFromGitHub();
});

// Rewind / Checkpoints / Clear modal
const clearModal = document.getElementById('clear-modal');
const performUndoTurn = async () => {
  if (!Array.isArray(state.undoStack) || state.undoStack.length === 0 || state.isBusy) return;
  const snap = state.undoStack.pop(); saveUndoAndCheckpointsStorage(); clearModal?.classList.add('hidden');
  await restoreFromSnapshot(snap, 'Undo Last Turn'); renderCheckpointsUI();
};
document.getElementById('btn-quick-undo')?.addEventListener('click', performUndoTurn);
document.getElementById('btn-undo-last-turn')?.addEventListener('click', performUndoTurn);
document.getElementById('btn-ooc-undo')?.addEventListener('click', async () => { await performUndoTurn(); setOocMode(false); });
document.getElementById('btn-ooc-save-cp')?.addEventListener('click', () => { const cp = saveSectionCheckpoint(); appendSystemMessage(`Saved section checkpoint: ${cp.label}`, 'success'); });
document.getElementById('btn-ooc-load-cp')?.addEventListener('click', async () => { const id = document.getElementById('ooc-cp-select')?.value, cp = (state.checkpoints || []).find((x) => x.id === id); if (cp) { await restoreFromSnapshot(cp, cp.label); setOocMode(false); } });
document.getElementById('btn-ooc-retry')?.addEventListener('click', async () => { setOocMode(false); await retryLastFailedTurn(); });
document.getElementById('btn-clear-log')?.addEventListener('click', () => { if (!state.isBusy) { renderCheckpointsUI(); clearModal?.classList.remove('hidden'); } });
document.getElementById('btn-cancel-clear')?.addEventListener('click', () => clearModal?.classList.add('hidden'));
document.getElementById('btn-modal-bookmark-section')?.addEventListener('click', () => { const cp = saveSectionCheckpoint(); appendSystemMessage(`Saved section checkpoint: ${cp.label}`, 'success'); });
document.getElementById('btn-bookmark-section')?.addEventListener('click', () => { const cp = saveSectionCheckpoint(); appendSystemMessage(`Saved section checkpoint: ${cp.label}`, 'success'); });
const handleCheckpointListClick = async (e) => {
  const loadBtn = e.target.closest('.cp-load-btn'), delBtn = e.target.closest('.cp-del-btn');
  if (loadBtn) { const cp = (state.checkpoints || []).find((x) => x.id === loadBtn.dataset.cpId); if (cp) { clearModal?.classList.add('hidden'); setOpenDrawer(null); await restoreFromSnapshot(cp, cp.label); } return; }
  if (delBtn) { state.checkpoints = (state.checkpoints || []).filter((x) => x.id !== delBtn.dataset.cpId); saveUndoAndCheckpointsStorage(); renderCheckpointsUI(); }
};
document.getElementById('modal-checkpoints-list')?.addEventListener('click', handleCheckpointListClick);
document.getElementById('tracker-checkpoints-list')?.addEventListener('click', handleCheckpointListClick);
document.getElementById('btn-clear-chat-only')?.addEventListener('click', () => {
  clearModal?.classList.add('hidden'); state.storyEntries = []; state.turnHistory = []; state.oocHistory = []; state.lastFailedRequest = null; state.lastDmRenderContext = null; state.turnPhase = 'IDLE'; state.rollQueueState = null; state.lastSceneImagePath = ''; state.logClearedAt = Date.now(); state.logUpdatedAt = 0;
  saveCampaignMemory(); renderStoryLogFromState();
});
document.getElementById('btn-fresh-start-campaign')?.addEventListener('click', async () => {
  const shouldArchive = Boolean(document.getElementById('chk-archive-before-reset')?.checked);
  clearModal?.classList.add('hidden');
  if (shouldArchive) { const archived = await archiveCurrentRunToGitHub(); if (archived) appendSystemMessage(`Archived previous run to ${archived}!`, 'success'); }
  await startFreshCampaignFlow();
});
document.getElementById('btn-restart-campaign')?.addEventListener('click', async () => {
  const shouldArchive = Boolean(document.getElementById('chk-archive-before-reset')?.checked);
  clearModal?.classList.add('hidden');
  if (shouldArchive) { const archived = await archiveCurrentRunToGitHub(); if (archived) appendSystemMessage(`Archived previous run to ${archived}!`, 'success'); }
  await restartCampaignFromCheckpoint();
});

// Settings modal & lazy Pass-2 wizard loader
const settingsModal = document.getElementById('settings-modal'); let draftProfileId = '';
function populateFolderSelect(selectedDir = '__custom__') {
  const folderSel = document.getElementById('cfg-folder-select'); if (!folderSel) return;
  const list = Array.isArray(state.discoveredCampaigns) ? state.discoveredCampaigns : [];
  folderSel.innerHTML = ['<option value="__custom__">Auto / Custom Paths</option>', ...list.map((dc) => `<option value="${escapeHtml(dc.dir)}" ${dc.dir === selectedDir ? 'selected' : ''}>${escapeHtml(dc.displayName)} (${escapeHtml(dc.dir || 'root')})</option>`)].join('');
  folderSel.value = list.some((dc) => dc.dir === selectedDir) ? selectedDir : '__custom__';
}
function populateMarkdownDatalist() { const dl = document.getElementById('repo-md-list'); if (dl) dl.innerHTML = (state.repoTree || []).filter((i) => i.type === 'blob' && /\.md$/i.test(i.path)).map((i) => `<option value="${escapeHtml(i.path)}"></option>`).join(''); }
function fillSettingsFromStore(store, targetProfId = null) {
  const prof = (targetProfId && store.profiles.find((p) => p.id === targetProfId)) || getActiveProfile(store); draftProfileId = prof.id;
  document.getElementById('cfg-gemini-key').value = store.geminiKey || ''; document.getElementById('cfg-gemini-model').value = store.geminiModel || 'gemini-2.5-flash';
  document.getElementById('cfg-openrouter-key').value = store.openrouterKey || ''; document.getElementById('cfg-openrouter-model').value = store.openrouterModel || 'google/gemma-4-31b-it:free';
  document.getElementById('cfg-thinking-level').value = store.thinkingLevel || 'auto';
  document.getElementById('cfg-gh-owner').value = prof.ghOwner || store.ghOwner || ''; document.getElementById('cfg-gh-repo').value = prof.ghRepo || store.ghRepo || '';
  document.getElementById('cfg-gh-branch').value = prof.ghBranch || store.ghBranch || 'main'; document.getElementById('cfg-gh-token').value = prof.ghToken || store.ghToken || '';
  document.getElementById('cfg-profile-select').innerHTML = store.profiles.map((p) => `<option value="${escapeHtml(p.id)}" ${p.id === prof.id ? 'selected' : ''}>${escapeHtml(p.name || p.id)}</option>`).join('');
  document.getElementById('cfg-profile-name').value = prof.name || ''; document.getElementById('cfg-rules-path').value = prof.rulesPath || '';
  document.getElementById('cfg-campaign-path').value = prof.campaignPath || ''; document.getElementById('cfg-story-path').value = prof.storyPath || '';
  document.getElementById('cfg-char-path').value = prof.charPath || ''; document.getElementById('cfg-session-path').value = prof.sessionLogPath || ''; document.getElementById('cfg-assets-dir').value = prof.assetsDir || '';
  populateFolderSelect(inferCampaignDirFromPaths(prof)); populateMarkdownDatalist();
}
document.getElementById('btn-open-settings')?.addEventListener('click', () => { const store = loadStore(); fillSettingsFromStore(store, store.activeProfileId); const st = document.getElementById('scan-status'); if (st) { st.classList.add('hidden'); st.textContent = ''; } settingsModal.classList.remove('hidden'); });
document.getElementById('btn-close-settings')?.addEventListener('click', () => settingsModal.classList.add('hidden'));
document.getElementById('cfg-profile-select')?.addEventListener('change', (e) => fillSettingsFromStore(loadStore(), e.target.value));
document.getElementById('cfg-folder-select')?.addEventListener('change', (e) => {
  const chosenDir = e.target.value; if (chosenDir === '__custom__') return; const dc = (state.discoveredCampaigns || []).find((x) => x.dir === chosenDir); if (!dc) return;
  document.getElementById('cfg-rules-path').value = dc.paths.rulesPath; document.getElementById('cfg-campaign-path').value = dc.paths.campaignPath;
  document.getElementById('cfg-story-path').value = dc.paths.storyPath; document.getElementById('cfg-char-path').value = dc.paths.charPath;
  document.getElementById('cfg-session-path').value = dc.paths.sessionLogPath; document.getElementById('cfg-assets-dir').value = dc.paths.assetsDir;
  if (!document.getElementById('cfg-profile-name').value.trim()) document.getElementById('cfg-profile-name').value = dc.displayName;
});
document.getElementById('btn-scan-repo')?.addEventListener('click', async () => {
  const owner = document.getElementById('cfg-gh-owner').value.trim(), repo = document.getElementById('cfg-gh-repo').value.trim(), branch = document.getElementById('cfg-gh-branch').value.trim() || 'main', token = document.getElementById('cfg-gh-token').value.trim(), st = document.getElementById('scan-status');
  if (!owner || !repo || !token) { if (st) { st.textContent = 'Enter GitHub Owner, Repo, and Token first.'; st.className = 'text-[11px] text-rose-300'; st.classList.remove('hidden'); } return; }
  if (st) { st.textContent = 'Scanning repository...'; st.className = 'text-[11px] text-amber-300'; st.classList.remove('hidden'); }
  try {
    const tree = await ghListRepoTree(owner, repo, branch, token); state.repoTree = tree;
    const found = syncDiscoveredCampaignsToStore(tree, { ghOwner: owner, ghRepo: repo, ghBranch: branch, ghToken: token }); populateMarkdownDatalist();
    populateFolderSelect(inferCampaignDirFromPaths(getActiveProfile(loadStore())));
    if (st) { st.textContent = found.length > 0 ? `Found ${found.length} campaign(s): ${found.map((f) => f.displayName).join(', ')}.` : 'Repo scanned; check paths manually.'; st.className = 'text-[11px] text-emerald-300'; st.classList.remove('hidden'); }
  } catch (err) { if (st) { st.textContent = err.message; st.className = 'text-[11px] text-rose-300'; st.classList.remove('hidden'); } }
});

function launchCampaignWizard(opts = { mode: 'campaign' }) {
  if (typeof window.openCampaignWizard === 'function') { settingsModal?.classList.add('hidden'); window.openCampaignWizard(opts); return; }
  const s = document.createElement('script');
  s.src = 'js/campaign-wizard.js';
  s.onload = () => { if (typeof window.openCampaignWizard === 'function') { settingsModal?.classList.add('hidden'); window.openCampaignWizard(opts); } };
  s.onerror = () => appendSystemMessage('Could not load js/campaign-wizard.js.', 'error');
  document.body.appendChild(s);
}
document.getElementById('btn-open-wizard')?.addEventListener('click', () => launchCampaignWizard({ mode: 'campaign' }));
document.getElementById('btn-build-ally')?.addEventListener('click', () => launchCampaignWizard({ mode: 'companion' }));

document.getElementById('btn-new-profile')?.addEventListener('click', () => {
  const store = loadStore(), created = makeDefaultProfile({ name: `Campaign ${store.profiles.length + 1}`, ghOwner: document.getElementById('cfg-gh-owner').value.trim(), ghRepo: document.getElementById('cfg-gh-repo').value.trim(), ghBranch: document.getElementById('cfg-gh-branch').value.trim() || 'main', ghToken: document.getElementById('cfg-gh-token').value.trim() });
  store.profiles.push(created); store.activeProfileId = created.id; saveStore(store); fillSettingsFromStore(store, created.id);
});
document.getElementById('btn-save-checkpoint')?.addEventListener('click', () => {
  const pid = draftProfileId || loadStore().activeProfileId; if (!state.files.campaign.content && !state.files.story.content && !state.files.character.content) { appendSystemMessage('Load a campaign first.', 'warn'); return; }
  saveBaselineSnapshot(pid, state.files); appendSystemMessage('Saved Start Checkpoint for this campaign.', 'success');
});
document.getElementById('btn-delete-profile')?.addEventListener('click', () => {
  const store = loadStore(); if (store.profiles.length <= 1) { appendSystemMessage('Cannot delete the last campaign profile.', 'warn'); return; }
  store.profiles = store.profiles.filter((p) => p.id !== (draftProfileId || store.activeProfileId)); store.activeProfileId = store.profiles[0].id; saveStore(store); fillSettingsFromStore(store, store.activeProfileId);
});
document.getElementById('btn-export-setup')?.addEventListener('click', async () => {
  const box = document.getElementById('cfg-backup-box'), st = document.getElementById('backup-status'); if (!box) return;
  const payload = JSON.stringify(loadStore(), null, 2); box.value = payload;
  try { await navigator.clipboard?.writeText(payload); if (st) { st.textContent = 'Backup copied to clipboard.'; st.className = 'text-[11px] text-emerald-300'; st.classList.remove('hidden'); } }
  catch (_) { if (st) { st.textContent = 'Backup ready below — select and copy.'; st.className = 'text-[11px] text-amber-300'; st.classList.remove('hidden'); } }
});
document.getElementById('btn-import-setup')?.addEventListener('click', () => {
  const box = document.getElementById('cfg-backup-box'), st = document.getElementById('backup-status');
  try {
    const parsed = JSON.parse((box?.value || '').trim()); if (!Array.isArray(parsed.profiles) || parsed.profiles.length === 0) throw new Error('Invalid backup JSON.');
    const normalized = { activeProfileId: parsed.activeProfileId || parsed.profiles[0].id, geminiKey: String(parsed.geminiKey || '').trim(), geminiModel: String(parsed.geminiModel || 'gemini-2.5-flash').trim(), openrouterKey: String(parsed.openrouterKey || '').trim(), openrouterModel: String(parsed.openrouterModel || 'google/gemma-4-31b-it:free').trim(), thinkingLevel: parsed.thinkingLevel || 'auto', ghOwner: String(parsed.ghOwner || '').trim(), ghRepo: String(parsed.ghRepo || '').trim(), ghBranch: String(parsed.ghBranch || 'main').trim() || 'main', ghToken: String(parsed.ghToken || '').trim(), profiles: parsed.profiles.map((p) => makeDefaultProfile(p)) };
    saveStore(normalized); fillSettingsFromStore(normalized, normalized.activeProfileId); updateBadge();
    if (st) { st.textContent = 'Backup restored! Click "Save & Load Campaign".'; st.className = 'text-[11px] text-emerald-300'; st.classList.remove('hidden'); }
  } catch (err) { if (st) { st.textContent = err.message; st.className = 'text-[11px] text-rose-300'; st.classList.remove('hidden'); } }
});
document.getElementById('btn-save-settings')?.addEventListener('click', async () => {
  const store = loadStore(), prevActiveId = store.activeProfileId, targetId = draftProfileId || prevActiveId, prof = store.profiles.find((p) => p.id === targetId) || getActiveProfile(store);
  store.geminiKey = document.getElementById('cfg-gemini-key').value.trim(); store.geminiModel = (document.getElementById('cfg-gemini-model').value || 'gemini-2.5-flash').trim();
  store.openrouterKey = document.getElementById('cfg-openrouter-key').value.trim(); store.openrouterModel = (document.getElementById('cfg-openrouter-model').value || 'google/gemma-4-31b-it:free').trim();
  store.thinkingLevel = document.getElementById('cfg-thinking-level').value || 'auto';
  store.ghOwner = document.getElementById('cfg-gh-owner').value.trim(); store.ghRepo = document.getElementById('cfg-gh-repo').value.trim();
  store.ghBranch = document.getElementById('cfg-gh-branch').value.trim() || 'main'; store.ghToken = document.getElementById('cfg-gh-token').value.trim();
  prof.name = (document.getElementById('cfg-profile-name').value || prof.ghRepo || 'Solo Campaign').trim();
  prof.ghOwner = store.ghOwner; prof.ghRepo = store.ghRepo; prof.ghBranch = store.ghBranch; prof.ghToken = store.ghToken;
  prof.rulesPath = document.getElementById('cfg-rules-path').value.trim(); prof.campaignPath = document.getElementById('cfg-campaign-path').value.trim();
  prof.storyPath = document.getElementById('cfg-story-path').value.trim(); prof.charPath = document.getElementById('cfg-char-path').value.trim();
  prof.sessionLogPath = document.getElementById('cfg-session-path').value.trim(); prof.assetsDir = document.getElementById('cfg-assets-dir').value.trim();
  const folderSelVal = document.getElementById('cfg-folder-select')?.value; if (folderSelVal && folderSelVal !== '__custom__') prof.campaignDir = folderSelVal;
  store.activeProfileId = prof.id; saveStore(store); settingsModal.classList.add('hidden'); updateBadge();
  if (prevActiveId !== prof.id) { resetLoadedFilesState(); loadCampaignMemory(prof.id); }
  const cfg = getConfig();
  if (cfg.ghToken && cfg.ghOwner && cfg.ghRepo) {
    await beginBusyState('Loading Campaign...', `Syncing ${cfg.ghOwner}/${cfg.ghRepo}`, 'story');
    try { await loadCampaignFromGitHub(); await endBusyState(); appendSystemMessage(`Loaded ${cfg.campaignName} from GitHub.`, 'success'); }
    catch (err) { await endBusyState(); appendSystemMessage(err.message, 'error'); }
  } else renderStoryLogFromState();
});

(async function initApp() {
  const store = loadStore(); updateBadge(); loadCampaignMemory(store.activeProfileId);
  renderCharacterUI(state.parsedChar); renderCampaignTrackerUI(parseCampaignTracker('', ''), false); renderAssetsUI(); renderNotesUI();
  setDesktopRightTab('adventures'); syncDiceSfxUI(); syncManualTurnBtnUI(); syncAutoArtUI();
  const cfg = getConfig();
  if (cfg.ghToken && cfg.ghOwner && cfg.ghRepo) { try { await loadCampaignFromGitHub(); } catch (err) { appendSystemMessage(err.message, 'error'); } }
})();
