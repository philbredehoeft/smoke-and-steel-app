/* ================= CONSTANTS, CONFIG STORE & UNIFIED STATE ================= */
const STORE_KEY = 'solo_rpg_store_v1';
const LEGACY_STORAGE_KEY = 'smoke_and_steel_cfg_v1';
const LOG_STORAGE_PREFIX = 'solo_rpg_log_v1_';
const HISTORY_STORAGE_PREFIX = 'solo_rpg_history_v1_';
const META_STORAGE_PREFIX = 'solo_rpg_meta_v1_';
const BASELINE_STORAGE_PREFIX = 'solo_rpg_baseline_v1_';
const CHECKPOINTS_STORAGE_PREFIX = 'solo_rpg_checkpoints_v1_';
const UNDO_STORAGE_PREFIX = 'solo_rpg_undo_v1_';
const NOTES_STORAGE_PREFIX = 'solo_rpg_notes_v1_';
const NOTES_DRAFT_STORAGE_PREFIX = 'solo_rpg_note_draft_v1_';
const NOTES_DELETED_STORAGE_PREFIX = 'solo_rpg_notes_deleted_v1_';
const FAST_ROLL_KEY = 'solo_rpg_fast_roll_v1';
const DICE_SFX_KEY = 'solo_rpg_dice_sfx_v1';
const MANUAL_END_KEY = 'solo_rpg_manual_end_v1';
const AUTO_ART_KEY = 'solo_rpg_auto_art_v1';

const MAX_LOG_ENTRIES = 40;
const MAX_REPO_LOG_ENTRIES = 12;
const MAX_GEMINI_TURNS = 6;
const MAX_UNDO_SNAPSHOTS = 6;
const MAX_CHECKPOINTS = 10;

const MODEL_PRESETS = ['gemini-2.5-flash', 'gemini-3-flash-preview', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemma-4-31b-it'];
const OPENROUTER_PRESETS = ['google/gemma-4-31b-it:free', 'nvidia/nemotron-3.5-super-vl:free', 'openrouter/free'];
const DEFAULT_SKILLS = [{ name: 'Persuasion', mod: 0 }, { name: 'Stealth', mod: 0 }, { name: 'Perception', mod: 0 }, { name: 'Arcana', mod: 0 }];
const ABILITY_SAVES = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
const DND_5E_XP_THRESHOLDS = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];

function escapeHtml(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function escapeRegex(s) {
  return String(s ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function titleCaseName(raw) {
  return String(raw || '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b\w/g, (c) => c.toUpperCase());
}
function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }
async function fetchWithTimeout(url, options, timeoutMs = 45000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), timeoutMs);
  try { return await fetch(url, { ...options, signal: c.signal }); } finally { clearTimeout(t); }
}

function makeDefaultProfile(overrides = {}) {
  const prof = {
    id: overrides.id || `prof_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: overrides.name || 'Default Campaign',
    ghOwner: overrides.ghOwner || '',
    ghRepo: overrides.ghRepo || '',
    ghBranch: overrides.ghBranch || 'main',
    ghToken: overrides.ghToken || '',
    rulesPath: overrides.rulesPath ?? 'DM_INSTRUCTIONS.md',
    campaignPath: overrides.campaignPath ?? 'CAMPAIGN_STATE.md',
    storyPath: overrides.storyPath ?? 'STORY_ENGINE.md',
    charPath: overrides.charPath ?? '',
    sessionLogPath: overrides.sessionLogPath ?? 'SESSION_LOG.md',
    assetsDir: overrides.assetsDir ?? 'Assets'
  };
  if (typeof overrides.campaignDir === 'string') prof.campaignDir = overrides.campaignDir.replace(/^\/+|\/+$/g, '');
  return prof;
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p.profiles) && p.profiles.length > 0) {
        const profiles = p.profiles.map((x) => makeDefaultProfile(x));
        const active = profiles.find((x) => x.id === p.activeProfileId) || profiles[0];
        return {
          activeProfileId: active.id,
          geminiKey: (p.geminiKey || '').trim(),
          geminiModel: (p.geminiModel || 'gemini-2.5-flash').trim(),
          openrouterKey: (p.openrouterKey || '').trim(),
          openrouterModel: (p.openrouterModel || 'google/gemma-4-31b-it:free').trim(),
          thinkingLevel: p.thinkingLevel || 'auto',
          ghOwner: (p.ghOwner ?? active.ghOwner ?? '').trim(),
          ghRepo: (p.ghRepo ?? active.ghRepo ?? '').trim(),
          ghBranch: (p.ghBranch ?? active.ghBranch ?? 'main').trim() || 'main',
          ghToken: (p.ghToken ?? active.ghToken ?? '').trim(),
          profiles
        };
      }
    }
    const legRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legRaw) {
      const leg = JSON.parse(legRaw);
      const m = makeDefaultProfile({
        id: 'migrated_default', name: leg.ghRepo || 'Migrated Campaign',
        ghOwner: (leg.ghOwner || '').trim(), ghRepo: (leg.ghRepo || '').trim(),
        ghBranch: 'main', ghToken: (leg.ghToken || '').trim(), charPath: (leg.charPath || '').trim()
      });
      const s = { activeProfileId: m.id, geminiKey: (leg.geminiKey || '').trim(), geminiModel: (leg.geminiModel || 'gemini-2.5-flash').trim(), thinkingLevel: 'auto', ghOwner: m.ghOwner, ghRepo: m.ghRepo, ghBranch: 'main', ghToken: m.ghToken, profiles: [m] };
      localStorage.setItem(STORE_KEY, JSON.stringify(s));
      return s;
    }
  } catch (_) {}
  const init = makeDefaultProfile({ id: 'default' });
  return { activeProfileId: init.id, geminiKey: '', geminiModel: 'gemini-2.5-flash', openrouterKey: '', openrouterModel: 'google/gemma-4-31b-it:free', thinkingLevel: 'auto', ghOwner: '', ghRepo: '', ghBranch: 'main', ghToken: '', profiles: [init] };
}

function saveStore(store) { localStorage.setItem(STORE_KEY, JSON.stringify(store)); }
function getActiveProfile(store = loadStore()) { return store.profiles.find((p) => p.id === store.activeProfileId) || store.profiles[0]; }

function getConfig() {
  const store = loadStore(), prof = getActiveProfile(store);
  return {
    profileId: prof.id,
    campaignName: (prof.name || 'Solo Campaign').trim(),
    campaignDir: inferCampaignDirFromPaths(prof),
    geminiKey: (store.geminiKey || '').trim(),
    geminiModel: (store.geminiModel || 'gemini-2.5-flash').trim(),
    openrouterKey: (store.openrouterKey || '').trim(),
    openrouterModel: (store.openrouterModel || 'google/gemma-4-31b-it:free').trim(),
    thinkingLevel: store.thinkingLevel || 'auto',
    ghOwner: (prof.ghOwner || store.ghOwner || '').trim(),
    ghRepo: (prof.ghRepo || store.ghRepo || '').trim(),
    ghBranch: (prof.ghBranch || store.ghBranch || 'main').trim() || 'main',
    ghToken: (prof.ghToken || store.ghToken || '').trim(),
    rulesPath: (prof.rulesPath || '').trim(),
    campaignPath: (prof.campaignPath || '').trim(),
    storyPath: (prof.storyPath || '').trim(),
    charPath: (prof.charPath || '').trim(),
    sessionLogPath: (prof.sessionLogPath || '').trim(),
    assetsDir: (prof.assetsDir || '').trim()
  };
}

const state = {
  activeDrawer: null, desktopRightTab: 'adventures', isBusy: false,
  busyMode: 'story', busyStartMs: 0, busyStepStartMs: 0, busyTimerInterval: null, lastTurnDurationStr: '',
  dieSides: 20, diceCount: 1, modifier: 0, dc: 0, isAttackRoll: false, isCritDamageOverlay: false,
  skillLabel: 'd20 Check', rollDisplayName: 'd20 Roll', rollSubtitle: 'Ability Check', rollMode: 'normal',
  rollModeReason: '', rollToolName: '',
  lastRoll: null, rollPool: null, bonusDieSides: 0, bonusRoll: null, pendingRoll: null, fastRollTimer: null,
  rollStepReveal: null, rollTransitionTimer: null, justFilledStepKey: '', lastCompletedStep: null,
  diceSfxEnabled: localStorage.getItem(DICE_SFX_KEY) !== '0',
  autoArt: localStorage.getItem(AUTO_ART_KEY) === '1',
  chainedAttack: null, dmgSpec: null, armedManeuver: null, activeRiders: [], vexAdvantage: false,
  preparedMoves: [],
  turnPhase: 'IDLE', rollQueueState: null,
  fastRoll: localStorage.getItem(FAST_ROLL_KEY) === '1',
  manualEndTurn: localStorage.getItem(MANUAL_END_KEY) === '1',
  lastFailedRequest: null, lastDmRenderContext: null, wakeLock: null,
  oocMode: false, oocArtMode: false, oocHistory: [], oocArtDrafts: {}, cardArtDrafts: {}, lastSceneImagePath: '',
  characterName: 'Player', concentrationSpell: '', activeConditions: [], heroicInspiration: false, shieldEquipped: false,
  equippedWeapon: { name: '', atkMod: 3, count: 1, sides: 8, dmgMod: 0 }, equippedWeaponNames: [], _handsTouched: false,
  weaponsMinimized: false, spellsCollapsed: false, inventoryCollapsed: false,
  companions: [], undoStack: [], checkpoints: [], deathSaves: { successes: 0, failures: 0 },
  notes: [], notesSyncTimer: null, notesSyncStatus: 'Local',
  storyEntries: [], turnHistory: [], combatState: null, initiativeBoard: [], initiativeCollapsed: false,
  logUpdatedAt: 0, logClearedAt: 0, charSyncTimer: null, enemyCardsLoadedFor: '', enemyCardsMarkdown: '',
  parsedChar: { name: 'Active Character', subtitle: 'Load repo to sync character', hp: null, maxHp: null, ac: null, gold: 0, xp: 0, currencyUnit: 'gp', resources: [], inventory: [], weapons: [], spells: [], skills: [...DEFAULT_SKILLS], saves: [], details: [] },
  charFolderExtras: { dir: '', historyFile: null, historyContent: '', images: [] },
  discoveredCampaigns: [], repoTree: [], repoCharacters: [], repoAssets: [], repoImageFiles: [], assetCache: {}, activePortraitKey: '', activePortraitAsset: null,
  pacingGear: 'NOVEL', pendingWorldPatches: [],
  campaignMeta: { location: '', tagline: '', sceneDesc: '', openingIntro: '', timeWeather: '' },
  files: {
    rules: { path: '', content: '', sha: null }, campaign: { path: '', content: '', sha: null }, story: { path: '', content: '', sha: null },
    character: { path: '', content: '', sha: null, _dirty: false }, charState: { path: '', content: '', sha: null, _dirty: false }, charInventory: { path: '', content: '', sha: null, _dirty: false },
    clocks: { path: '', content: '', sha: null }, npcs: { path: '', content: '', sha: null }, threads: { path: '', content: '', sha: null }, trilogyBrief: { path: '', content: '', sha: null },
    recaps: { path: '', content: '', sha: null }, sessionLog: { path: '', content: '', sha: null }, notes: { path: '', content: '', sha: null },
    assetIndex: { path: '', content: '', sha: null, data: null }, styleGuide: { path: '', content: '', sha: null }
  }
};

/* ================= UNIFIED SNAPSHOT / MEMORY SERIALIZATION ================= */
function exportEngineState({ includeFiles = false, maxLog = MAX_LOG_ENTRIES } = {}) {
  const loc = state.campaignMeta?.location || document.getElementById('scene-location')?.textContent?.trim() || '';
  const snap = {
    updatedAt: state.logUpdatedAt || 0,
    clearedAt: state.logClearedAt || 0,
    location: loc,
    sceneDesc: state.campaignMeta?.sceneDesc || '',
    pacingGear: state.pacingGear || 'NOVEL',
    lastSceneImagePath: state.lastSceneImagePath || '',
    combatState: state.combatState ? JSON.parse(JSON.stringify(state.combatState)) : null,
    initiativeBoard: JSON.parse(JSON.stringify(state.initiativeBoard || [])),
    concentrationSpell: state.concentrationSpell || '',
    activeConditions: [...(state.activeConditions || [])],
    heroicInspiration: Boolean(state.heroicInspiration),
    shieldEquipped: Boolean(state.shieldEquipped),
    equippedWeapon: { ...(state.equippedWeapon || {}) },
    companions: JSON.parse(JSON.stringify(state.companions || [])),
    deathSaves: { ...(state.deathSaves || { successes: 0, failures: 0 }) },
    oocMode: Boolean(state.oocMode),
    oocHistory: (state.oocHistory || []).slice(-6),
    storyEntries: JSON.parse(JSON.stringify((state.storyEntries || []).slice(-maxLog))),
    turnHistory: JSON.parse(JSON.stringify((state.turnHistory || []).slice(-MAX_GEMINI_TURNS)))
  };
  if (includeFiles) {
    snap.files = {};
    ['campaign', 'story', 'character', 'charState', 'charInventory', 'clocks', 'threads', 'npcs', 'recaps'].forEach((k) => {
      snap.files[k] = state.files[k]?.content || '';
    });
  }
  return snap;
}

function applyEngineState(snap = {}, { applyFiles = false } = {}) {
  state.storyEntries = JSON.parse(JSON.stringify(snap.storyEntries || snap.entries || []));
  state.turnHistory = JSON.parse(JSON.stringify(snap.turnHistory || []));
  state.combatState = snap.combatState ? JSON.parse(JSON.stringify(snap.combatState)) : null;
  state.initiativeBoard = JSON.parse(JSON.stringify(snap.initiativeBoard || []));
  state.concentrationSpell = String(snap.concentrationSpell || '');
  state.activeConditions = Array.isArray(snap.activeConditions) ? snap.activeConditions.map((c) => String(c).trim()).filter(Boolean) : [];
  state.heroicInspiration = Boolean(snap.heroicInspiration);
  state.shieldEquipped = Boolean(snap.shieldEquipped);
  if (snap.equippedWeapon?.name) state.equippedWeapon = { ...snap.equippedWeapon };
  state.companions = JSON.parse(JSON.stringify(snap.companions || []));
  const ds = snap.deathSaves && typeof snap.deathSaves === 'object' ? snap.deathSaves : {};
  state.deathSaves = { successes: Math.max(0, Math.min(3, Number(ds.successes) || 0)), failures: Math.max(0, Math.min(3, Number(ds.failures) || 0)) };
  state.lastSceneImagePath = String(snap.lastSceneImagePath || '');
  state.oocMode = Boolean(snap.oocMode);
  state.oocHistory = Array.isArray(snap.oocHistory) ? snap.oocHistory : [];
  if (snap.pacingGear) state.pacingGear = snap.pacingGear;
  if (snap.updatedAt !== undefined) state.logUpdatedAt = Number(snap.updatedAt) || 0;
  if (snap.clearedAt !== undefined) state.logClearedAt = Number(snap.clearedAt) || 0;
  if (snap.location || snap.sceneDesc !== undefined) syncSceneHeaderUI(snap.location || undefined, snap.sceneDesc);
  if (applyFiles && snap.files) {
    ['campaign', 'character', 'charState', 'charInventory', 'clocks', 'threads', 'npcs', 'recaps'].forEach((k) => {
      if (state.files[k]?.path && typeof snap.files[k] === 'string' && snap.files[k]) state.files[k].content = snap.files[k];
    });
  }
}

function loadBaselineSnapshot(profileId) {
  if (!profileId) return null;
  try { const r = localStorage.getItem(BASELINE_STORAGE_PREFIX + profileId); return r ? JSON.parse(r) : null; } catch (_) { return null; }
}
function saveBaselineSnapshot(profileId, filesObj) {
  if (!profileId || !filesObj) return;
  try {
    const prev = loadBaselineSnapshot(profileId) || {}, chars = { ...(prev.characters || {}) };
    if (filesObj.character?.path && filesObj.character?.content) chars[filesObj.character.path] = filesObj.character.content;
    localStorage.setItem(BASELINE_STORAGE_PREFIX + profileId, JSON.stringify({
      savedAt: Date.now(), campaign: filesObj.campaign?.content || '', story: filesObj.story?.content || '',
      charState: filesObj.charState?.content || '', charInventory: filesObj.charInventory?.content || '',
      clocks: filesObj.clocks?.content || '', threads: filesObj.threads?.content || '', npcs: filesObj.npcs?.content || '',
      recaps: filesObj.recaps?.content || '', characterPath: filesObj.character?.path || '', characters: chars
    }));
  } catch (_) {}
}
function ensureCharacterBaseline(profileId, charPath, charContent) {
  if (!profileId || !charPath || !charContent) return;
  try {
    const prev = loadBaselineSnapshot(profileId); if (!prev) return;
    const chars = { ...(prev.characters || {}) };
    if (!chars[charPath]) { chars[charPath] = charContent; prev.characters = chars; localStorage.setItem(BASELINE_STORAGE_PREFIX + profileId, JSON.stringify(prev)); }
  } catch (_) {}
}

function saveUndoAndCheckpointsStorage(pid = getConfig().profileId) {
  if (!pid) return;
  try {
    localStorage.setItem(UNDO_STORAGE_PREFIX + pid, JSON.stringify((state.undoStack || []).slice(-MAX_UNDO_SNAPSHOTS)));
    localStorage.setItem(CHECKPOINTS_STORAGE_PREFIX + pid, JSON.stringify((state.checkpoints || []).slice(-MAX_CHECKPOINTS)));
  } catch (_) {}
}
function loadUndoAndCheckpointsStorage(pid = getConfig().profileId) {
  if (!pid) return;
  try { const u = JSON.parse(localStorage.getItem(UNDO_STORAGE_PREFIX + pid) || '[]'); state.undoStack = Array.isArray(u) ? u : []; } catch (_) { state.undoStack = []; }
  try { const c = JSON.parse(localStorage.getItem(CHECKPOINTS_STORAGE_PREFIX + pid) || '[]'); state.checkpoints = Array.isArray(c) ? c : []; } catch (_) { state.checkpoints = []; }
}

function captureGameSnapshot(label = '') {
  return {
    id: `snap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    savedAt: Date.now(),
    label: label || document.getElementById('scene-location')?.textContent?.trim() || 'Checkpoint',
    ...exportEngineState({ includeFiles: true })
  };
}
function pushUndoSnapshot(actionLabel = '') {
  const snap = captureGameSnapshot(actionLabel || `Before: ${document.getElementById('scene-location')?.textContent?.trim() || 'Turn'}`);
  state.undoStack = [...(state.undoStack || []).slice(-(MAX_UNDO_SNAPSHOTS - 1)), snap];
  saveUndoAndCheckpointsStorage(); syncTurnPhaseUI();
}
function saveSectionCheckpoint(label = '') {
  const loc = document.getElementById('scene-location')?.textContent?.trim() || 'Section';
  const hpStr = (state.parsedChar?.hp !== null && state.parsedChar?.maxHp !== null) ? `HP ${state.parsedChar.hp}/${state.parsedChar.maxHp}` : '';
  const snap = captureGameSnapshot(label || `${loc}${hpStr ? ` (${hpStr})` : ''}`);
  state.checkpoints = [...(state.checkpoints || []).slice(-(MAX_CHECKPOINTS - 1)), snap];
  saveUndoAndCheckpointsStorage(); renderCheckpointsUI();
  return snap;
}

function loadCampaignMemory(profileId) {
  const pid = profileId || getConfig().profileId;
  loadUndoAndCheckpointsStorage(pid);
  loadCampaignNotesLocal(pid);
  let storyEntries = [], turnHistory = [], meta = {};
  try { const raw = JSON.parse(localStorage.getItem(LOG_STORAGE_PREFIX + pid) || '[]'); if (Array.isArray(raw)) storyEntries = raw; } catch (_) {}
  try { const raw = JSON.parse(localStorage.getItem(HISTORY_STORAGE_PREFIX + pid) || '[]'); if (Array.isArray(raw)) turnHistory = raw; } catch (_) {}
  try { meta = JSON.parse(localStorage.getItem(META_STORAGE_PREFIX + pid) || '{}') || {}; } catch (_) { meta = {}; }
  applyEngineState({ ...meta, storyEntries, turnHistory });
  state.oocArtMode = false; state.lastFailedRequest = null; state.lastDmRenderContext = null;
  state.turnPhase = 'IDLE'; state.rollQueueState = null; state.vexAdvantage = false;
  renderCombatTrackerUI(); renderCompanionsUI(); renderCheckpointsUI();
  renderConcentrationUI(); renderDeathSavesUI(); renderStatusStripUI();
  syncOocModeUI(); syncTurnPhaseUI(); renderStoryLogFromState();
}

function saveCampaignMemory(profileId) {
  const pid = profileId || getConfig().profileId;
  const snap = exportEngineState({ includeFiles: false });
  const { storyEntries, turnHistory, ...meta } = snap;
  try {
    localStorage.setItem(LOG_STORAGE_PREFIX + pid, JSON.stringify(storyEntries));
    localStorage.setItem(HISTORY_STORAGE_PREFIX + pid, JSON.stringify(turnHistory));
    localStorage.setItem(META_STORAGE_PREFIX + pid, JSON.stringify(meta));
  } catch (_) {}
}

/* ================= PERSONAL NOTES LOCAL STORAGE ================= */
function getDeletedNoteIds(profileId = getConfig().profileId) {
  if (!profileId) return new Set();
  try { const arr = JSON.parse(localStorage.getItem(NOTES_DELETED_STORAGE_PREFIX + profileId) || '[]'); return new Set(Array.isArray(arr) ? arr : []); } catch (_) { return new Set(); }
}
function recordDeletedNoteIds(ids, profileId = getConfig().profileId) {
  if (!profileId || !Array.isArray(ids) || ids.length === 0) return;
  try {
    const cur = Array.from(getDeletedNoteIds(profileId));
    ids.forEach((id) => { if (id && !cur.includes(id)) cur.push(id); });
    localStorage.setItem(NOTES_DELETED_STORAGE_PREFIX + profileId, JSON.stringify(cur.slice(-150)));
  } catch (_) {}
}
function saveNoteDraftLocal(text, profileId = getConfig().profileId) {
  if (!profileId) return;
  try { if (text) localStorage.setItem(NOTES_DRAFT_STORAGE_PREFIX + profileId, String(text)); else localStorage.removeItem(NOTES_DRAFT_STORAGE_PREFIX + profileId); } catch (_) {}
}
function loadNoteDraftLocal(profileId = getConfig().profileId) {
  if (!profileId) return '';
  try { return localStorage.getItem(NOTES_DRAFT_STORAGE_PREFIX + profileId) || ''; } catch (_) { return ''; }
}
function loadCampaignNotesLocal(profileId = getConfig().profileId) {
  if (!profileId) { state.notes = []; return; }
  try { const raw = JSON.parse(localStorage.getItem(NOTES_STORAGE_PREFIX + profileId) || '[]'); state.notes = Array.isArray(raw) ? raw.filter((n) => n && typeof n.text === 'string') : []; }
  catch (_) { state.notes = []; }
  const inp = document.getElementById('note-composer-input');
  if (inp) { inp.value = loadNoteDraftLocal(profileId); autoScaleTextarea(inp, 64); }
  renderNotesUI();
}
function saveCampaignNotesLocal(profileId = getConfig().profileId) {
  if (!profileId) return;
  try { localStorage.setItem(NOTES_STORAGE_PREFIX + profileId, JSON.stringify(state.notes || [])); } catch (_) {}
}

/* ================= BUSY / THINKING OVERLAY & PHASE LOCK ================= */
const QUILL_ICON_SVG = `<svg viewBox="0 0 24 24" class="w-6 h-6 text-sky-300" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/><line x1="17.5" y1="15" x2="9" y2="15"/></svg>`;
const SWORDS_ICON_HTML = `<span class="font-display text-2xl text-amber-300 leading-none">&#9876;</span>`;

function renderThinkingModeVisual(mode) {
  const resolved = mode === 'combat' ? 'combat' : 'story';
  state.busyMode = resolved;
  const iconEl = document.getElementById('thinking-icon'), wrapEl = document.getElementById('thinking-icon-wrap'), titleEl = document.getElementById('thinking-title');
  if (iconEl) iconEl.innerHTML = resolved === 'combat' ? SWORDS_ICON_HTML : QUILL_ICON_SVG;
  if (wrapEl) wrapEl.className = resolved === 'combat' ? 'h-12 w-12 shrink-0 rounded-xl bg-amber-500/15 border border-amber-500/55 flex items-center justify-center animate-ember' : 'h-12 w-12 shrink-0 rounded-xl bg-sky-500/15 border border-sky-400/55 flex items-center justify-center animate-ember';
  if (titleEl) titleEl.className = resolved === 'combat' ? 'font-display text-sm text-amber-200 truncate' : 'font-display text-sm text-sky-200 truncate';
}
function updateThinkingTimerDisplay() {
  const timerEl = document.getElementById('thinking-timer');
  if (!timerEl || !state.busyStartMs) return;
  timerEl.textContent = `${Math.max(0, (performance.now() - state.busyStartMs) / 1000).toFixed(1)}s`;
}
async function acquireWakeLock() { if ('wakeLock' in navigator) try { state.wakeLock = await navigator.wakeLock.request('screen'); } catch (_) {} }
async function releaseWakeLock() { if (state.wakeLock) { try { await state.wakeLock.release(); } catch (_) {} state.wakeLock = null; } }

async function beginBusyState(title, sub = 'Story paused · Browse Sheet, Quest & Notes', mode = null) {
  const inferredMode = mode || (state.combatState?.active ? 'combat' : 'story');
  state.isBusy = true;
  state.busyStartMs = performance.now();
  state.busyStepStartMs = state.busyStartMs;
  state.lastTurnDurationStr = '';
  renderThinkingModeVisual(inferredMode);

  const titleEl = document.getElementById('thinking-title');
  const subEl = document.getElementById('thinking-sub') || document.getElementById('thinking-status');
  const overlayEl = document.getElementById('thinking-overlay');

  if (titleEl) titleEl.textContent = title;
  if (subEl) subEl.textContent = sub;

  updateThinkingTimerDisplay();
  if (state.busyTimerInterval) clearInterval(state.busyTimerInterval);
  state.busyTimerInterval = setInterval(updateThinkingTimerDisplay, 100);
  document.getElementById('story-thinking-dim')?.classList.remove('hidden');
  if (overlayEl) overlayEl.style.display = 'flex';
  syncTurnPhaseUI();
  await acquireWakeLock();
}

function updateBusyState(title, sub, mode = null) {
  if (mode) renderThinkingModeVisual(mode);
  const titleEl = document.getElementById('thinking-title');
  const subEl = document.getElementById('thinking-sub') || document.getElementById('thinking-status');
  if (title && titleEl) titleEl.textContent = title;
  if (sub && subEl) subEl.textContent = sub;
  state.busyStepStartMs = performance.now();
}

async function endBusyState() {
  if (state.busyTimerInterval) { clearInterval(state.busyTimerInterval); state.busyTimerInterval = null; }
  if (state.busyStartMs) state.lastTurnDurationStr = `${((performance.now() - state.busyStartMs) / 1000).toFixed(1)}s`;
  state.isBusy = false;
  document.getElementById('story-thinking-dim')?.classList.add('hidden');
  document.getElementById('thinking-overlay').style.display = 'none';
  syncTurnPhaseUI();
  await releaseWakeLock();
}

function syncTurnPhaseUI() {
  const isAwaiting = state.turnPhase === 'AWAITING_ROLLS' && state.rollQueueState && Array.isArray(state.rollQueueState.requests);
  const isBusy = Boolean(state.isBusy) || state.turnPhase === 'EVALUATING_OPTION' || state.turnPhase === 'RESOLVING_OUTCOME';
  const locked = isAwaiting || isBusy;
  const input = document.getElementById('action-input'), sendBtn = document.getElementById('btn-send-turn'), endTurnBtn = document.getElementById('btn-end-combat-turn');
  const banner = document.getElementById('awaiting-rolls-banner'), titleEl = document.getElementById('awaiting-rolls-title'), stakesEl = document.getElementById('awaiting-rolls-stakes');
  if (input) input.disabled = locked;
  if (sendBtn) sendBtn.disabled = locked;
  if (endTurnBtn) endTurnBtn.disabled = locked;
  const clearBtn = document.getElementById('btn-clear-log'), charSel = document.getElementById('char-switcher');
  if (clearBtn) clearBtn.disabled = isBusy;
  if (charSel) charSel.disabled = isBusy;
  document.querySelectorAll('.suggested-rolls-box button, #char-prepared-moves-box button, #weapons-box button, #spells-box button, #inventory-box .inv-quick-use-btn, #skills-grid button, #saves-grid button').forEach((btn) => {
    btn.disabled = locked;
    btn.classList.toggle('opacity-45', locked);
    btn.classList.toggle('pointer-events-none', locked);
  });
  if (banner) {
    if (isAwaiting) {
      const idx = state.rollQueueState.currentIndex || 0, total = state.rollQueueState.requests.length;
      const curReq = state.rollQueueState.requests[idx] || state.rollQueueState.requests[0];
      if (titleEl) titleEl.textContent = `Awaiting Roll ${idx + 1}/${total}: ${curReq?.label || 'Check'} (${curReq?.formula || '1d20'})`;
      if (stakesEl) stakesEl.textContent = curReq?.stakesIfFail ? `Stakes if low: ${curReq.stakesIfFail}` : '';
      banner.classList.remove('hidden'); banner.classList.add('flex');
    } else {
      banner.classList.add('hidden'); banner.classList.remove('flex');
    }
  }
  const undoBtn = document.getElementById('btn-quick-undo');
  if (undoBtn) undoBtn.classList.toggle('hidden', !(Array.isArray(state.undoStack) && state.undoStack.length > 0 && state.turnPhase === 'IDLE' && !state.isBusy));
}
