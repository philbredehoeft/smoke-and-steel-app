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
  else el.style.height = `${Math.max(minHeightPx, Math.max(2, String(el.value \vert{}\vert{} '').split('\n').length) * 18 + 20)}px`; }  function setNotesSyncBadge(label, tone = 'muted') { state.notesSyncStatus = label; const el = document.getElementById('notes-sync-badge'); if (!el) return; el.textContent = label; el.className = tone === 'ok' ? 'text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300' : tone === 'busy' ? 'text-[10px] px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-200' : tone === 'err' ? 'text-[10px] px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/40 text-rose-300' : 'text-[10px] px-2 py-0.5 rounded bg-surfaceAlt border border-stone-700 text-stone-400'; }  function renderNotesUI() { const cfg = getConfig(), titleEl = document.getElementById('notes-campaign-title'), fileEl = document.getElementById('notes-file-label'), listEl = document.getElementById('notes-list'), clearBtn = document.getElementById('btn-clear-all-notes'); if (titleEl) titleEl.textContent = `${cfg.campaignName || 'Campaign'} Notes`;
  if (fileEl) fileEl.textContent = state.files.notes.path || getCampaignNotesPath(cfg);
  autoScaleTextarea(document.getElementById('note-composer-input'), 64);
  if (!listEl) return;
  const list = Array.isArray(state.notes) ? state.notes : [];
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
  roundEl.textContent = currentTurnRaw ? `Round ${roundNum} ·${currentTurnRaw}` : `Round ${roundNum}`; const econ = state.combatState?.economy \vert{}\vert{} {}, remActions = Number.isFinite(Number(econ.actionsRemaining)) ? Math.max(0, Number(econ.actionsRemaining)) : (econ.actionUsed ? 0 : 1); const actPill = document.getElementById('econ-action-pill'), bonPill = document.getElementById('econ-bonus-pill'), reactPill = document.getElementById('econ-reaction-pill'), acPill = document.getElementById('econ-ac-pill'), surgeBtn = document.getElementById('btn-action-surge'); if (actPill) { actPill.textContent = `A${remActions}`; actPill.className = remActions > 1 ? 'px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/60 text-sky-200 font-bold' : (remActions === 1 ? 'px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 font-semibold' : 'px-1.5 py-0.5 rounded bg-stone-800/80 border border-stone-700 text-stone-400 line-through'); }
  if (bonPill) { bonPill.textContent = econ.bonusActionUsed ? 'B0' : 'B1'; bonPill.className = econ.bonusActionUsed ? 'px-1.5 py-0.5 rounded bg-stone-800/80 border border-stone-700 text-stone-400 line-through' : 'px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 font-semibold'; }
  if (reactPill) { reactPill.textContent = econ.reactionUsed ? 'R0' : 'R1'; reactPill.className = econ.reactionUsed ? 'px-1.5 py-0.5 rounded bg-stone-800/80 border border-stone-700 text-stone-400 line-through' : 'px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 font-semibold'; }
  if (acPill) { const tempAc = Number(econ.tempAcBonus) || 0; if (tempAc > 0) { acPill.textContent = `AC ${getEffectiveAc()} (+${tempAc})`; acPill.classList.remove('hidden'); } else acPill.classList.add('hidden'); }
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
      if (meta) statusHtml = `<span class="text-[10px] ${tempAc > 0 ? 'text-sky-300' : 'text-emerald-300'} font-semibold">${escapeHtml(meta)}</span>`; } else { hasActed = actedSet.has(item.name.toLowerCase()) \vert{}\vert{} actedSet.has(item.name.split(/\s+/)[0].toLowerCase()); const matchedEnemy = enemies.find((e) => e && e.name && (e.name.toLowerCase() === item.name.toLowerCase() \vert{}\vert{} e.name.toLowerCase().includes(item.name.toLowerCase()) \vert{}\vert{} item.name.toLowerCase().includes(e.name.toLowerCase()))); if (matchedEnemy) { const hp = Number(matchedEnemy.hp) \vert{}\vert{} 0, maxHp = Math.max(hp, Number(matchedEnemy.max_hp) \vert{}\vert{} 0), st = String(matchedEnemy.status \vert{}\vert{} '').trim(); isDefeated = isEnemyOutOfFight(matchedEnemy); if (isDefeated && collapseDead) { defeatedNames.push(`${item.name} (${st \vert{}\vert{} 'Out'})`); return; } const attNote = matchedEnemy.attitude === 'fighting_enemies' ? ' · Brawl' : (matchedEnemy.attitude === 'unaware' ? ' · Unaware' : ''); const stTag = st && !/^active\vert{}healthy\vert{}alive\vert{}defeated\vert{}dead\vert{}slain\vert{}fled$/i.test(st) ? ` (${st})` : '';
        statusHtml = isDefeated ? `<span class="text-[10px] text-stone-500 font-semibold">${hp}/${maxHp} ·${escapeHtml(st || 'Dead')}</span>` : `<span class="text-[10px] text-rose-200">AC ${Number(matchedEnemy.ac) || '?'} · <strong class="text-emerald-300">${hp}/${maxHp}</strong>${escapeHtml(stTag + attNote)}${hasActed ? ' · Acted' : ''}</span>`;
      }
    }
    const badgeClass = isDefeated ? 'bg-stone-900/60 border-stone-800 text-stone-500' : (item.isPlayer ? 'bg-amber-500/20 border-amber-400/60 text-amber-200' : 'bg-rose-500/15 border-rose-500/40 text-rose-200');
    const activeRing = isCurrent && !isDefeated ? 'ring-1 ring-amber-300/80 bg-amber-500/15' : (isDefeated ? 'bg-black/15 opacity-55' : 'bg-black/25');
    const nameClass = isDefeated ? 'line-through text-stone-500' : (hasActed ? 'text-stone-300' : 'text-stone-100');
    activeRows.push(`<li class="flex items-center justify-between gap-1.5 px-2 py-0.5 rounded-md border border-stone-800/90 text-[11px] leading-tight ${activeRing}"><div class="flex items-center gap-1.5 min-w-0"><span class="text-[9px] font-bold text-stone-500 w-3">${idx + 1}.</span><span class="font-medium truncate ${nameClass}">${isCurrent && !isDefeated ? '► ' : (hasActed && !isDefeated ? '✓ ' : '')}${escapeHtml(item.name)}</span></div><div class="flex items-center gap-1.5 shrink-0">${statusHtml}<span class="px-1.5 py-0.5 rounded border text-[10px] font-bold ${badgeClass}">${item.initiative}</span></div></li>`);
  });
  listEl.innerHTML = activeRows.join('');
  if (defRow) { if (defeatedNames.length > 0) { defRow.textContent = `Out of combat: ${defeatedNames.join(', ')}`; defRow.classList.remove('hidden'); } else { defRow.textContent = ''; defRow.classList.add('hidden'); } }
  if (intentsEl) { const activeIntents = enemies.filter((en) => !isEnemyOutOfFight(en) && String(en.intent || '').trim()).map((en) => `<span class="px-1.5 py-0.5 rounded bg-black/35 border border-stone-800 text-stone-300"><strong class="text-rose-200">${escapeHtml(en.name)}:</strong> ${escapeHtml(en.intent.trim())}</span>`); intentsEl.innerHTML = activeIntents.join(''); intentsEl.classList.toggle('hidden', activeIntents.length === 0); } syncInitiativeCollapseUI(); win.classList.remove('hidden'); } function renderCombatTrackerUI() { renderInitiativeWindowUI(); }  function renderStatusStripUI() { const stripEl = document.getElementById('story-status-strip'), hpEl = document.getElementById('strip-hp'), acEl = document.getElementById('strip-ac'), concEl = document.getElementById('strip-conc'), condEl = document.getElementById('strip-conditions'); if (hpEl) { const hp = state.parsedChar?.hp, maxHp = state.parsedChar?.maxHp; if (hp !== null && maxHp !== null) { hpEl.textContent = `${hp}/${maxHp}`; const r = maxHp > 0 ? hp / maxHp : 1; hpEl.className = r <= 0.25 ? 'text-rose-400' : r <= 0.5 ? 'text-amber-300' : 'text-emerald-400'; } else { hpEl.textContent = '--/--'; hpEl.className = 'text-stone-400'; } } if (acEl) { const baseAc = state.parsedChar?.ac, effAc = getEffectiveAc(), tempAc = state.combatState?.active ? (Number(state.combatState?.economy?.tempAcBonus) \vert{}\vert{} 0) : 0; acEl.textContent = baseAc !== null ? `${effAc}${tempAc > 0 ? ' (Shield)' : state.shieldEquipped ? ' (Shd)' : ''}` : '--'; acEl.className = tempAc > 0 ? 'text-sky-300' : 'text-stone-100'; } if (concEl) { const sp = String(state.concentrationSpell \vert{}\vert{} '').trim(); concEl.textContent = sp ? `Conc: ${sp}` : ''; concEl.classList.toggle('hidden', !sp); }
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

function renderCompanionsUI() {
  const box = document.getElementById('companions-box'); if (!box) return;
  const list = Array.isArray(state.companions) ? state.companions : [];
  if (list.length === 0) { box.innerHTML = '<p class="text-stone-400">No active companions tracked.</p>'; return; }
  box.innerHTML = list.map((c, idx) => {
    const itemsHtml = Array.isArray(c.items) && c.items.length > 0 ? c.items.map((it, iIdx) => `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-canvas border border-stone-700 text-[10px] text-stone-200">${escapeHtml(it)}<button type="button" data-ally-idx="${idx}" data-item-rm="${iIdx}" class="text-stone-400 hover:text-rose-300">&times;</button></span>`).join('') : '<span class="text-[10px] text-stone-500">No items</span>';
    return `<div class="p-2.5 rounded-xl bg-surfaceAlt border border-stone-800 space-y-1.5"><div class="flex items-center justify-between gap-2"><span class="font-semibold text-sky-200 truncate">${escapeHtml(c.name)}</span><div class="flex items-center gap-1.5 shrink-0"><span class="text-[11px] text-stone-300">AC ${Number(c.ac) || 10}</span><button type="button" data-ally-idx="${idx}" data-hp-d="-1" class="ally-hp-btn w-4 h-4 rounded bg-canvas border border-stone-700 text-[10px] leading-none">-</button><span class="text-[11px] font-bold text-emerald-300">${c.hp}/${c.maxHp}</span><button type="button" data-ally-idx="${idx}" data-hp-d="1" class="ally-hp-btn w-4 h-4 rounded bg-canvas border border-stone-700 text-[10px] leading-none">+</button><button type="button" data-ally-rm="${idx}" class="text-stone-400 hover:text-rose-300 ml-1">&times;</button></div></div>${c.status ? `<p class="text-[11px] text-amber-200/90">${escapeHtml(c.status)}</p>` : ''}<div class="flex flex-wrap items-center gap-1">${itemsHtml}</div></div>`;
  }).join('');
}

function renderWorldPatchReviewUI() {
  const box = document.getElementById('world-patch-review-box'); if (!box) return;
  const list = Array.isArray(state.pendingWorldPatches) ? state.pendingWorldPatches : [];
  if (list.length === 0) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  box.classList.remove('hidden');
  box.innerHTML = `<p class="font-semibold text-amber-300">Pending World Patches (${list.length})</p>` + list.map((p, idx) => { const desc = p.kind === 'npc' ? `NPC ${p.data.name}: Trust=${p.data.trust \vert{}\vert{} '?'}, Fam=${p.data.familiarity || '?'}, Lev=${p.data.leverage \vert{}\vert{} '?'}, Fric=${p.data.friction || '?'}` : p.kind === 'asset' ? `Art Request (${p.data.kind \vert{}\vert{} 'scene'}):${p.data.prompt}` : `${p.kind.toUpperCase()}:${p.data}`;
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
  document.getElementById('clocks-box').innerHTML = parsed.clocks.length > 0 ? parsed.clocks.map((c) => `<div class="p-3 rounded-xl bg-surfaceAlt border border-stone-800"><div class="flex justify-between gap-2 mb-1.5"><span class="font-medium text-stone-200 truncate">${escapeHtml(c.label)}</span><span class="text-amber-400 font-semibold shrink-0">${c.cur} /${c.max}</span></div><div class="h-2 rounded-full bg-canvas overflow-hidden"><div class="h-full bg-amber-500 rounded-full transition-all" style="width: ${Math.max(0, Math.min(100, Math.round((c.cur / c.max) * 100)))}%"></div></div></div>`).join('') : '<p class="text-stone-400">No clocks found in campaign files.</p>';
  document.getElementById('milestones-box').innerHTML = parsed.milestones.length > 0 ? `<p class="font-semibold text-stone-300">Milestones &amp; Quests</p>` + parsed.milestones.map((m, idx) => `<p class="${(m.status === 'COMPLETED' \vert{}\vert{} m.status === 'DONE') ? 'text-emerald-400/80 line-through' : (m.status === 'ACTIVE' \vert{}\vert{} m.status === 'IN PROGRESS') ? 'text-amber-300' : 'text-stone-400'}">${idx + 1}. [${escapeHtml(m.status)}]${escapeHtml(m.text)}</p>`).join('') : '<p class="font-semibold text-stone-300">Milestones &amp; Quests</p><p class="text-stone-400">No milestones found.</p>';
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
  if (oocSel) oocSel.innerHTML = list.length > 0 ? list.map((cp) => `<option value="${escapeHtml(cp.id)}" class="bg-surface text-stone-100">${escapeHtml(cp.label \vert{}\vert{} 'Checkpoint')}</option>`).join('') : '<option value="">No checkpoints yet</option>'; if (oocLoad) oocLoad.disabled = list.length === 0; syncOocModeUI(); }  function renderXpTrackerUI() { const statusEl = document.getElementById('char-xp-status'), barEl = document.getElementById('char-xp-bar'), nextEl = document.getElementById('char-xp-next'); if (!statusEl \vert{}\vert{} !barEl \vert{}\vert{} !nextEl) return; const parsedXp = parseXpFromMarkdown(getCombinedCharacterMarkdown()), xp = typeof parsedXp === 'number' ? parsedXp : Math.max(0, Number(state.parsedChar?.xp) \vert{}\vert{} 0); if (state.parsedChar) state.parsedChar.xp = xp; const declaredLvl = getCharacterLevel(), declaredFloor = DND_5E_XP_THRESHOLDS[declaredLvl - 1] \vert{}\vert{} 0, nextTarget = declaredLvl < 20 ? DND_5E_XP_THRESHOLDS[declaredLvl] : declaredFloor; statusEl.textContent = `${xp} XP · Lvl ${declaredLvl}`; if (declaredLvl >= 20) { barEl.style.width = '100\%'; nextEl.textContent = 'Max 5e Level (20) reached'; } else if (xp < declaredFloor) { const tierSpan = Math.max(1, nextTarget - declaredFloor); barEl.style.width = `${Math.max(0, Math.min(100, Math.round((xp / tierSpan) * 100)))}%`; nextEl.textContent = xp >= tierSpan ? `Level Up Ready! (${xp}/${tierSpan} XP)` : `${tierSpan - xp} XP to Level ${declaredLvl + 1}`; } else { const span = Math.max(1, nextTarget - declaredFloor); barEl.style.width = `${Math.max(0, Math.min(100, Math.round(((xp - declaredFloor) / span) * 100)))}%`; nextEl.textContent = xp >= nextTarget ? `Level Up Ready! (${xp}/${nextTarget} XP)` : `${nextTarget - xp} XP to Level${declaredLvl + 1}`; }
}

function renderCharacterSwitcher() {
  const wrap = document.getElementById('char-switcher-wrap'), select = document.getElementById('char-switcher'), activePath = state.files.character.path || getConfig().charPath;
  if (!Array.isArray(state.repoCharacters) || state.repoCharacters.length <= 1) { wrap.classList.add('hidden'); select.innerHTML = ''; return; }
  select.innerHTML = state.repoCharacters.map((path) => `<option value="${escapeHtml(path)}" ${path === activePath ? 'selected' : ''}>Switch Character: ${escapeHtml(formatCharSwitcherLabel(path))}</option>`).join('');
  wrap.classList.remove('hidden');
}

function renderCharacterExtrasUI() {
  const bar = document.getElementById('char-extras-bar'), traitsBtn = document.getElementById('btn-view-char-traits'), histBtn = document.getElementById('btn-view-char-history'), strip = document.getElementById('char-gallery-strip');
  if (!bar || !histBtn || !strip) return;
  const hasTraits = Boolean(state.files?.character?.content && state.files.character.content.trim());
  const hasHist = Boolean(state.charFolderExtras?.historyFile), imgs = Array.isArray(state.charFolderExtras?.images) ? state.charFolderExtras.images : [];
  if (traitsBtn) traitsBtn.classList.toggle('hidden', !hasTraits);
  histBtn.classList.toggle('hidden', !hasHist);
  strip.innerHTML = imgs.slice(0, 6).map((img, idx) => {
    const fName = img.path.split('/').pop(), tag = /_prt\./i.test(fName) ? 'Portrait' : /_chr\./i.test(fName) ? 'Full Art' : fName.replace(/\.[^.]+$/, '').slice(0, 14);
    return `<button type="button" data-char-img-idx="${idx}" class="char-gal-btn px-2 py-0.5 rounded-lg bg-surfaceAlt hover:bg-stone-700 border border-stone-700 text-stone-200 text-[11px] transition">&#128444; ${escapeHtml(tag)}</button>`;
  }).join('');
  bar.classList.toggle('hidden', !hasTraits && !hasHist && imgs.length === 0);
}

function buildCharacterTraitsHtml(md) {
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
  const renderKey = `${cfg.ghOwner}/${cfg.ghRepo}|${charPath}\vert{}${rawHint}|${state.repoImageFiles.length}\vert{}${folderImgs.length}`;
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
  box.innerHTML = moves.map((mv, idx) => `<div class="px-2.5 py-1.5 rounded-xl bg-surfaceAlt border border-stone-800 flex items-center justify-between gap-1.5 text-xs"><button type="button" data-cmove-idx="${idx}" title="${escapeHtml(mv.action)}" class="cmove-run-btn text-left font-medium text-amber-200 hover:text-amber-100 truncate flex-1">${escapeHtml(mv.label)}</button
