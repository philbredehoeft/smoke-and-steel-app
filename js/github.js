/* ================= GITHUB API, REPO DISCOVERY & FILE SYNC ================= */
function decodeBase64Utf8(b64) {
  const bin = atob(b64.replace(/\n/g, '')), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
function encodeBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function encodeRepoPath(path) { return path.split('/').filter(Boolean).map(encodeURIComponent).join('/'); }
function getMimeTypeFromPath(path) {
  return { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', md: 'text/markdown', txt: 'text/plain', json: 'application/json' }[(path.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';
}

function isCharDocPath(p) {
  const f = String(p || '').split('/').pop();
  return Boolean(f && !/^\./.test(f) && !/_(?:hist|history|base)\b|^(?:readme|history|state|inventory|notes)\.md$/i.test(f) && (/\.md$/i.test(f) || !/\.[a-z0-9]{1,8}$/i.test(f)));
}
function getCharStem(p) {
  const parts = String(p || '').split('/'), file = parts.pop() || '';
  if (/^(?:sheet|state|inventory|history|character)\.md$/i.test(file) && parts.length > 0) return parts[parts.length - 1].toLowerCase();
  return file.replace(/(?:_chr)?(?:\.md)?$/i, '').toLowerCase();
}
function formatCharSwitcherLabel(path) {
  const parts = String(path || '').split('/'), file = parts.pop() || '';
  if (/^(?:sheet|state|inventory|history|character)\.md$/i.test(file) && parts.length > 0) return titleCaseName(parts[parts.length - 1]);
  return file.replace(/(?:_chr)?(?:\.md)?$/i, '').replace(/[_-]+/g, ' ').trim() || titleCaseName(parts.pop() || 'Character');
}
function stripCampaignSubdir(dir) {
  return String(dir || '').replace(/^\/+|\/+$/g, '').replace(/(?:^|\/)(?:engine|ledger|chronicle)$/i, '');
}
function inferCampaignDirFromPaths(obj) {
  if (obj && typeof obj.campaignDir === 'string') return stripCampaignSubdir(obj.campaignDir);
  const probe = String(obj?.campaignPath || obj?.rulesPath || obj?.storyPath || obj?.sessionLogPath || '').trim(), idx = probe.lastIndexOf('/');
  return idx >= 0 ? stripCampaignSubdir(probe.slice(0, idx)) : '';
}

function getCombinedCharacterMarkdown() {
  return [state.files?.character?.content, state.files?.charState?.content, state.files?.charInventory?.content].filter(Boolean).join('\n\n');
}

function mutateCharFile(kind, mutatorFn) {
  const target = kind === 'inventory' && state.files.charInventory?.path
    ? state.files.charInventory
    : (kind === 'state' && state.files.charState?.path ? state.files.charState : state.files.character);
  if (!target || typeof mutatorFn !== 'function') return false;
  const before = target.content || '', after = mutatorFn(before);
  if (typeof after === 'string' && after !== before) { target.content = after; target._dirty = true; return true; }
  return false;
}

function resolveSiblingCharPaths(tree, charPath) {
  if (!charPath || !Array.isArray(tree)) return { statePath: '', invPath: '' };
  const pDir = charPath.split('/').slice(0, -1).join('/'), prefix = pDir ? `${pDir}/` : '';
  const blobs = tree.filter((i) => i.type === 'blob' && i.path.startsWith(prefix) && !i.path.slice(prefix.length).includes('/'));
  const stateHit = blobs.find((b) => /(?:^|\/)state\.md$/i.test(b.path));
  const invHit = blobs.find((b) => /(?:^|\/)inventory\.md$/i.test(b.path));
  return { statePath: stateHit && stateHit.path !== charPath ? stateHit.path : '', invPath: invHit && invHit.path !== charPath ? invHit.path : '' };
}

function findCharactersInTree(tree, prefix = '') {
  const blobs = (Array.isArray(tree) ? tree : []).filter((i) => i.type === 'blob');
  const flatRx = new RegExp(`^${escapeRegex(prefix)}characters?\\/([^/]+)$`, 'i');
  const subRx = new RegExp(`^${escapeRegex(prefix)}characters?\\/([^/]+)\\/([^/]+)$`, 'i');
  const flatChars = blobs.filter((b) => flatRx.test(b.path) && isCharDocPath(b.path)).map((b) => b.path);
  const bySubfolder = new Map();
  blobs.forEach((b) => {
    const m = b.path.match(subRx);
    if (!m || /^(?:iterations?|companions?)$/i.test(m[1]) || !isCharDocPath(b.path)) return;
    const k = m[1].toLowerCase();
    if (!bySubfolder.has(k)) bySubfolder.set(k, []);
    bySubfolder.get(k).push(b.path);
  });
  const subChars = [];
  bySubfolder.forEach((files) => subChars.push(files.find((f) => /_chr(?:\.md)?$/i.test(f)) || files.find((f) => /(?:^|\/)sheet\.md$/i.test(f)) || files[0]));
  const combined = [...subChars, ...flatChars];
  if (combined.length > 0) return combined.sort((a, b) => formatCharSwitcherLabel(a).localeCompare(formatCharSwitcherLabel(b)));
  return blobs.filter((b) => /\.md$/i.test(b.path) && (prefix ? b.path.startsWith(prefix) && !b.path.slice(prefix.length).includes('/') : !b.path.includes('/')) && !/^(?:campaign_state|dm_instructions|story_engine|session_log|notes|readme|clocks|npcs|threads|trilogy_brief|recaps)\.md$/i.test(b.path.split('/').pop())).map((b) => b.path);
}

async function ghGetFile(cfg, path) {
  if (!path) return { content: '', sha: null };
  const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(cfg.ghOwner)}/${encodeURIComponent(cfg.ghRepo)}/contents/${encodeRepoPath(path)}${cfg.ghBranch ? `?ref=${encodeURIComponent(cfg.ghBranch)}` : ''}`, {
    headers: { Authorization: `Bearer ${cfg.ghToken}`, Accept: 'application/vnd.github+json' }
  });
  if (!res.ok) { if (res.status === 404) return { content: '', sha: null }; const err = new Error(`GitHub read failed (${res.status}) for ${path}`); err.status = res.status; throw err; }
  const data = await res.json();
  return { content: decodeBase64Utf8(data.content || ''), sha: data.sha };
}
async function ghGetFileSha(cfg, path) {
  if (!path) return null;
  const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(cfg.ghOwner)}/${encodeURIComponent(cfg.ghRepo)}/contents/${encodeRepoPath(path)}${cfg.ghBranch ? `?ref=${encodeURIComponent(cfg.ghBranch)}` : ''}`, {
    headers: { Authorization: `Bearer ${cfg.ghToken}`, Accept: 'application/vnd.github+json' }
  });
  if (!res.ok) return null;
  return (await res.json()).sha || null;
}
async function ghGetBlobBase64(cfg, sha) {
  const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(cfg.ghOwner)}/${encodeURIComponent(cfg.ghRepo)}/git/blobs/${encodeURIComponent(sha)}`, {
    headers: { Authorization: `Bearer ${cfg.ghToken}`, Accept: 'application/vnd.github+json' }
  });
  if (!res.ok) throw new Error(`Failed to fetch asset blob (${res.status}).`);
  return ((await res.json()).content || '').replace(/\n/g, '');
}
async function ghPutFile(cfg, path, content, sha, message) {
  const body = { message, content: encodeBase64Utf8(content), branch: cfg.ghBranch || 'main' };
  if (sha) body.sha = sha;
  const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(cfg.ghOwner)}/${encodeURIComponent(cfg.ghRepo)}/contents/${encodeRepoPath(path)}`, {
    method: 'PUT', headers: { Authorization: `Bearer ${cfg.ghToken}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  if (!res.ok) { const err = new Error(`GitHub save failed (${res.status}) for ${path}`); err.status = res.status; throw err; }
  return (await res.json()).content?.sha || sha;
}
async function ghPutFileBase64(cfg, path, rawBase64, sha, message) {
  const body = { message, content: String(rawBase64 || '').replace(/\s+/g, ''), branch: cfg.ghBranch || 'main' };
  if (sha) body.sha = sha;
  const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(cfg.ghOwner)}/${encodeURIComponent(cfg.ghRepo)}/contents/${encodeRepoPath(path)}`, {
    method: 'PUT', headers: { Authorization: `Bearer ${cfg.ghToken}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  if (!res.ok) { const err = new Error(`GitHub image save failed (${res.status}) for ${path}`); err.status = res.status; throw err; }
  return (await res.json()).content?.sha || sha;
}
async function ghListRepoTree(owner, repo, branch, token) {
  const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch || 'main')}?recursive=1`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }
  });
  if (!res.ok) throw new Error(`Repo scan failed (${res.status}).`);
  const data = await res.json();
  return Array.isArray(data.tree) ? data.tree : [];
}

function discoverCampaignsInTree(tree, repoName = '') {
  const blobs = (Array.isArray(tree) ? tree : []).filter((i) => i.type === 'blob');
  const mdBlobs = blobs.filter((i) => /\.md$/i.test(i.path));
  const trees = (Array.isArray(tree) ? tree : []).filter((i) => i.type === 'tree');
  const markerRx = /^(?:campaign_state|dm_instructions|story_engine)\.md$/i;
  const dirSet = new Set();
  mdBlobs.forEach((b) => {
    const parts = b.path.split('/'), file = parts[parts.length - 1];
    if (!markerRx.test(file)) return;
    const parentParts = parts.slice(0, -1);
    if (parentParts.length > 0 && /^(?:engine|ledger|chronicle)$/i.test(parentParts[parentParts.length - 1])) parentParts.pop();
    dirSet.add(parentParts.join('/'));
  });
  return Array.from(dirSet).sort((a, b) => (a === '' ? -1 : b === '' ? 1 : a.localeCompare(b))).map((dir) => {
    const prefix = dir ? `${dir}/` : '';
    const directFiles = mdBlobs.filter((b) => (dir ? b.path.startsWith(prefix) && !b.path.slice(prefix.length).includes('/') : !b.path.includes('/'))).map((b) => b.path);
    const subFiles = mdBlobs.filter((b) => {
      const rel = dir ? (b.path.startsWith(prefix) ? b.path.slice(prefix.length) : null) : b.path;
      return rel !== null && /^(?:engine|ledger|chronicle)\/[^/]+$/i.test(rel);
    }).map((b) => b.path);
    const pickScoped = (rxList, fb) => {
      for (const rx of rxList) { const sHit = subFiles.find((p) => rx.test(p.split('/').pop())); if (sHit) return sHit; }
      for (const rx of rxList) { const dHit = directFiles.find((p) => rx.test(p.split('/').pop())); if (dHit) return dHit; }
      return fb ? `${prefix}${fb}` : '';
    };
    const characters = findCharactersInTree(tree, prefix);
    const matchedAssetTree = trees.find((t) => new RegExp(`^${escapeRegex(prefix)}(assets?|images?|art|portraits?|media)$`, 'i').test(t.path));
    return {
      dir,
      displayName: dir ? titleCaseName(dir.split('/').pop()) : (repoName ? `${titleCaseName(repoName)} (Root)` : 'Main Campaign (Root)'),
      characters,
      paths: {
        rulesPath: pickScoped([/^dm_instructions\.md$/i, /rules/i, /instruction/i], 'DM_INSTRUCTIONS.md'),
        campaignPath: pickScoped([/^campaign_state\.md$/i, /campaign/i, /world/i], 'CAMPAIGN_STATE.md'),
        storyPath: pickScoped([/^story_engine\.md$/i, /story/i, /arc/i], 'STORY_ENGINE.md'),
        sessionLogPath: pickScoped([/^session_log\.md$/i, /session/i, /log/i], 'SESSION_LOG.md'),
        charPath: characters[0] || '',
        assetsDir: matchedAssetTree ? matchedAssetTree.path : `${prefix}Assets`
      }
    };
  });
}

function syncDiscoveredCampaignsToStore(tree, conn) {
  const discovered = discoverCampaignsInTree(tree, conn.ghRepo);
  state.discoveredCampaigns = discovered;
  if (discovered.length === 0) return discovered;
  const store = loadStore();
  store.ghOwner = conn.ghOwner; store.ghRepo = conn.ghRepo; store.ghBranch = conn.ghBranch || 'main'; store.ghToken = conn.ghToken;
  const blobSet = new Set((Array.isArray(tree) ? tree : []).filter((i) => i.type === 'blob').map((i) => i.path));
  const sameRepo = (p) => (!p.ghOwner || p.ghOwner === conn.ghOwner) && (!p.ghRepo || p.ghRepo === conn.ghRepo);
  const staleSubRx = /(?:^|\/)(?:engine|ledger|chronicle)$/i, staleRemovedIds = new Set();
  store.profiles = store.profiles.filter((p) => {
    if (!sameRepo(p)) return true;
    const rawDir = String(p.campaignDir || '').replace(/^\/+|\/+$/g, '');
    if (staleSubRx.test(rawDir) || /^(?:engine|ledger|chronicle)$/i.test(String(p.name || '').trim())) { staleRemovedIds.add(p.id); return false; }
    return true;
  });
  const preferModularPath = (curPath, discoveredPath) => {
    if (!curPath || !blobSet.has(curPath)) return discoveredPath;
    if (discoveredPath && /\/(?:engine|ledger|chronicle)\//i.test(discoveredPath) && !/\/(?:engine|ledger|chronicle)\//i.test(curPath)) return discoveredPath;
    return curPath;
  };
  discovered.forEach((dc, idx) => {
    let match = store.profiles.find((p) => sameRepo(p) && inferCampaignDirFromPaths(p).toLowerCase() === dc.dir.toLowerCase());
    if (!match && idx === 0 && store.profiles.length === 1 && store.profiles[0].id === 'default' && !store.profiles[0].ghRepo) { match = store.profiles[0]; match.name = dc.displayName; }
    if (match) {
      match.ghOwner = conn.ghOwner; match.ghRepo = conn.ghRepo; match.ghBranch = conn.ghBranch || 'main'; match.ghToken = conn.ghToken; match.campaignDir = dc.dir;
      match.rulesPath = preferModularPath(match.rulesPath, dc.paths.rulesPath);
      match.campaignPath = preferModularPath(match.campaignPath, dc.paths.campaignPath);
      match.storyPath = preferModularPath(match.storyPath, dc.paths.storyPath);
      match.sessionLogPath = preferModularPath(match.sessionLogPath, dc.paths.sessionLogPath);
      if (!match.assetsDir) match.assetsDir = dc.paths.assetsDir;
      const curStem = getCharStem(match.charPath), stemHit = curStem ? dc.characters.find((c) => getCharStem(c) === curStem) : null;
      if (stemHit) match.charPath = stemHit; else if (!match.charPath || (dc.characters.length > 0 && !dc.characters.includes(match.charPath))) match.charPath = dc.paths.charPath;
    } else {
      match = makeDefaultProfile({ name: dc.displayName, ghOwner: conn.ghOwner, ghRepo: conn.ghRepo, ghBranch: conn.ghBranch || 'main', ghToken: conn.ghToken, campaignDir: dc.dir, ...dc.paths });
      store.profiles.push(match);
    }
    if (staleRemovedIds.has(store.activeProfileId) && dc.dir) store.activeProfileId = match.id;
  });
  if (!store.profiles.some((p) => p.id === store.activeProfileId) && store.profiles[0]) store.activeProfileId = store.profiles[0].id;
  saveStore(store); updateBadge();
  return discovered;
}

async function loadCharacterFolderExtras(cfg, tree, charPath) {
  state.charFolderExtras = { dir: '', historyFile: null, historyContent: '', images: [] };
  if (!charPath || !Array.isArray(tree) || tree.length === 0) { renderCharacterExtrasUI(); return; }
  const parts = charPath.split('/'), parentDir = parts.slice(0, -1).join('/'), isSubfolder = parts.length >= 2 && !/^characters?$/i.test(parts[parts.length - 2]);
  const blobs = tree.filter((i) => i.type === 'blob'), stem = getCharStem(charPath), cDir = cfg.campaignDir || inferCampaignDirFromPaths(cfg), prefix = cDir ? `${cDir}/` : '';
  let folderImages = [], histFile = null;
  if (isSubfolder && parentDir) {
    state.charFolderExtras.dir = parentDir;
    folderImages = blobs.filter((b) => b.path.startsWith(`${parentDir}/`) && /\.(png|jpe?g|webp|gif|svg)$/i.test(b.path));
    histFile = blobs.find((b) => b.path.startsWith(`${parentDir}/`) && /^(?:.*_)?hist(?:ory)?\.md$/i.test(b.path.split('/').pop())) || null;
  } else {
    folderImages = blobs.filter((b) => b.path.startsWith(`${parentDir}/`) && /\.(png|jpe?g|webp|gif|svg)$/i.test(b.path) && getCharStem(b.path).includes(stem));
    histFile = blobs.find((b) => b.path.startsWith(`${parentDir}/`) && /_(?:hist|history)\.md$/i.test(b.path) && getCharStem(b.path).includes(stem)) || null;
  }
  const assetCharRx = new RegExp(`^${escapeRegex(prefix)}assets\\/characters?\\/${escapeRegex(stem)}\\/`, 'i');
  blobs.forEach((b) => {
    if (assetCharRx.test(b.path) && /\.(png|jpe?g|webp|gif|svg)$/i.test(b.path) && !folderImages.some((x) => x.path === b.path)) folderImages.push(b);
  });
  state.charFolderExtras.images = folderImages;
  state.charFolderExtras.historyFile = histFile;
  if (histFile && cfg.ghToken) { try { state.charFolderExtras.historyContent = (await ghGetFile(cfg, histFile.path)).content || ''; } catch (_) {} }
  renderCharacterExtrasUI();
}

function getCampaignNotesPath(cfg = getConfig()) {
  const cDir = cfg.campaignDir || inferCampaignDirFromPaths(cfg), prefix = cDir ? `${cDir}/` : '';
  if (Array.isArray(state.repoTree) && state.repoTree.length > 0) {
    const hit = state.repoTree.find((i) => i.type === 'blob' && new RegExp(`^${escapeRegex(prefix)}(?:chronicle\\/)?notes\\.md$`, 'i').test(i.path));
    if (hit) return hit.path;
  }
  return `${prefix}NOTES.md`;
}

function scheduleNotesCommit() {
  if (state.notesSyncTimer) clearTimeout(state.notesSyncTimer);
  const cfg = getConfig(), targetPath = state.files.notes.path || getCampaignNotesPath(cfg);
  state.files.notes.path = targetPath; state.files.notes.content = buildNotesMarkdown(cfg);
  if (!cfg.ghToken || !cfg.ghOwner || !cfg.ghRepo) { setNotesSyncBadge('Local Only', 'muted'); return; }
  setNotesSyncBadge('Syncing...', 'busy');
  state.notesSyncTimer = setTimeout(async () => {
    state.notesSyncTimer = null;
    const latestCfg = getConfig(), path = state.files.notes.path || getCampaignNotesPath(latestCfg), content = buildNotesMarkdown(latestCfg);
    state.files.notes.path = path; state.files.notes.content = content;
    try {
      let sha = state.files.notes.sha; if (!sha) sha = await ghGetFileSha(latestCfg, path);
      state.files.notes.sha = await ghPutFile(latestCfg, path, content, sha, `Update personal notes (${latestCfg.campaignName})`);
      setNotesSyncBadge('Synced ✓', 'ok');
    } catch (err) {
      if (err.status === 409) {
        try { const latestSha = await ghGetFileSha(latestCfg, path); state.files.notes.sha = await ghPutFile(latestCfg, path, content, latestSha, `Update personal notes (${latestCfg.campaignName})`); setNotesSyncBadge('Synced ✓', 'ok'); }
        catch (_) { setNotesSyncBadge('Sync Error', 'err'); }
      } else setNotesSyncBadge('Sync Error', 'err');
    }
  }, 900);
}

function scheduleCharacterStatCommit() {
  if (state.charSyncTimer) clearTimeout(state.charSyncTimer);
  const cfg = getConfig();
  if (!cfg.ghToken || !cfg.ghOwner || !cfg.ghRepo || !state.files.character.path) return;
  state.charSyncTimer = setTimeout(async () => {
    state.charSyncTimer = null;
    const latestCfg = getConfig(), isSplit = Boolean(state.files.charState?.path || state.files.charInventory?.path);
    const targets = isSplit
      ? ['charState', 'charInventory', 'character'].filter((k) => state.files[k]?.path && state.files[k]?.content && state.files[k]._dirty)
      : (state.files.character.content ? ['character'] : []);
    if (targets.length === 0 && isSplit && state.files.charState?.path) targets.push('charState');
    const sHp = state.parsedChar.hp, sMaxHp = state.parsedChar.maxHp, sAc = state.parsedChar.ac, sGold = state.parsedChar.gold, sXp = Number(state.parsedChar.xp) || 0, sUnit = state.parsedChar.currencyUnit || 'gp';
    const sRes = (state.parsedChar.resources || []).map((r) => ({ ...r })), sInv = (state.parsedChar.inventory || []).map((i) => ({ ...i })), sMoves = hasPreparedMovesSection(state.files.character.content) ? [...(state.preparedMoves || [])] : null;
    for (const key of targets) {
      const fileObj = state.files[key];
      try { fileObj.sha = await ghPutFile(latestCfg, fileObj.path, fileObj.content, fileObj.sha, `Adjust character ${key} in ${fileObj.path}`); fileObj._dirty = false; }
      catch (err) {
        if (err.status === 409) {
          try {
            const latest = await ghGetFile(latestCfg, fileObj.path); let merged = latest.content;
            if (key === 'charState' || key === 'character') {
              if (sHp !== null && sMaxHp !== null) merged = replaceStatInMarkdown(merged, '(?:Current\\s+)?HP|Hit\\s*Points', `${sHp} / ${sMaxHp}`);
              if (sAc !== null) merged = replaceStatInMarkdown(merged, 'AC|Armor\\s*Class|Defense', String(sAc));
              merged = replaceStatInMarkdown(merged, 'Gold|Currency|Wealth|Coins?|Purse|Credits|Money', `${sGold} ${sUnit}`);
              merged = upsertXpInMarkdown(merged, sXp);
              sRes.forEach((r) => { merged = replaceResourceInMarkdown(merged, r.name, r.cur, r.max); });
            }
            if (key === 'charInventory' || key === 'character') sInv.forEach((it) => { merged = upsertInventoryItemInMarkdown(merged, it.name, it.count); });
            if (key === 'character' && sMoves) merged = materializePreparedMovesIntoMarkdown(merged, sMoves);
            fileObj.content = merged; fileObj.sha = await ghPutFile(latestCfg, fileObj.path, fileObj.content, latest.sha, `Adjust character ${key} in ${fileObj.path} (merged)`); fileObj._dirty = false;
          } catch (err2) { appendSystemMessage(err2.message, 'error'); }
        } else appendSystemMessage(err.message, 'error');
      }
    }
  }, 900);
}

async function persistMarkdownToGitHub(cfg, dirtySet, rollObj) {
  const committed = [];
  for (const key of dirtySet) {
    const fileObj = state.files[key];
    if (!fileObj || !fileObj.path || !fileObj.content) continue;
    const msg = key === 'sessionLog' ? `Update session log (${cfg.campaignName})` : `Update ${fileObj.path}${rollObj ? ` (${rollObj.label}: ${rollObj.total})` : ''}`;
    try { fileObj.sha = await ghPutFile(cfg, fileObj.path, fileObj.content, fileObj.sha, msg); fileObj._dirty = false; committed.push(fileObj.path); }
    catch (err) {
      if (err.status === 409) {
        const latest = await ghGetFile(cfg, fileObj.path);
        if (key === 'sessionLog') fileObj.content = buildSessionLogMarkdown(cfg);
        else if (fileObj.content && latest.content && !latest.content.includes(fileObj.content.trim().split('\n').pop())) fileObj.content = `${latest.content.trim()}\n${fileObj.content.trim().split('\n').slice(-2).join('\n')}\n`;
        fileObj.sha = await ghPutFile(cfg, fileObj.path, fileObj.content, latest.sha, `${msg} (merged)`); fileObj._dirty = false; committed.push(fileObj.path);
      } else throw err;
    }
  }
  return committed;
}

async function loadCampaignFromGitHub(forcePullNotes = false) {
  let cfg = getConfig();
  if (!cfg.ghToken || !cfg.ghOwner || !cfg.ghRepo) return;
  const hasPending = Boolean(state.charSyncTimer);
  const snap = hasPending ? { hp: state.parsedChar.hp, maxHp: state.parsedChar.maxHp, ac: state.parsedChar.ac, gold: state.parsedChar.gold, xp: Number(state.parsedChar.xp) || 0, currencyUnit: state.parsedChar.currencyUnit || 'gp', resources: (state.parsedChar.resources || []).map((r) => ({ ...r })), inventory: (state.parsedChar.inventory || []).map((i) => ({ ...i })) } : null;
  let tree = [];
  try { tree = await ghListRepoTree(cfg.ghOwner, cfg.ghRepo, cfg.ghBranch, cfg.ghToken); state.repoTree = tree; syncDiscoveredCampaignsToStore(tree, cfg); cfg = getConfig(); } catch (_) {}
  const cDir = cfg.campaignDir || inferCampaignDirFromPaths(cfg), prefix = cDir ? `${cDir}/` : '';
  const extraPaths = { clocksPath: '', npcsPath: '', threadsPath: '', trilogyPath: '', recapsPath: '', assetIndexPath: '', styleGuidePath: '', charStatePath: '', charInvPath: '' };
  if (tree.length > 0) {
    const chars = findCharactersInTree(tree, prefix); state.repoCharacters = chars;
    if (chars.length > 0 && (!cfg.charPath || !chars.includes(cfg.charPath))) {
      const curStem = getCharStem(cfg.charPath), stemHit = curStem ? chars.find((c) => getCharStem(c) === curStem) : null;
      const store = loadStore(); getActiveProfile(store).charPath = stemHit || chars[0]; saveStore(store); cfg = getConfig(); updateBadge();
    }
    const findInCampaign = (rx) => (tree.find((i) => i.type === 'blob' && (!cDir || i.path.startsWith(prefix)) && rx.test(cDir ? i.path.slice(prefix.length) : i.path))?.path) || '';
    extraPaths.clocksPath = findInCampaign(/^(?:ledger\/)?clocks\.md$/i);
    extraPaths.npcsPath = findInCampaign(/^(?:ledger\/)?npcs\.md$/i);
    extraPaths.threadsPath = findInCampaign(/^(?:ledger\/)?threads\.md$/i);
    extraPaths.trilogyPath = findInCampaign(/^(?:ledger\/)?trilogy_brief\.md$/i);
    extraPaths.recapsPath = findInCampaign(/^(?:chronicle\/)?recaps\.md$/i);
    extraPaths.assetIndexPath = findInCampaign(/^(?:assets\/)?index\.json$/i);
    extraPaths.styleGuidePath = findInCampaign(/^(?:assets\/)?style_guide\.md$/i);
    const sib = resolveSiblingCharPaths(tree, cfg.charPath);
    extraPaths.charStatePath = sib.statePath; extraPaths.charInvPath = sib.invPath;
    const assetPrefix = (cfg.assetsDir || `${prefix}Assets`).replace(/^\/+|\/+$/g, '') + '/';
    state.repoAssets = tree.filter((i) => i.type === 'blob' && i.path.startsWith(assetPrefix) && !/^\./.test(i.path.split('/').pop()));
    state.repoImageFiles = tree.filter((i) => i.type === 'blob' && /\.(png|jpe?g|webp|gif|svg)$/i.test(i.path) && (!cDir || i.path.startsWith(prefix)));
    if (state.repoImageFiles.length === 0) state.repoImageFiles = tree.filter((i) => i.type === 'blob' && /\.(png|jpe?g|webp|gif|svg)$/i.test(i.path));
  } else { state.repoCharacters = []; state.repoAssets = []; state.repoImageFiles = []; }

  const notesPath = getCampaignNotesPath(cfg), treePathSet = new Set((tree || []).filter((i) => i.type === 'blob').map((i) => i.path.toLowerCase()));
  await Promise.all([
    ['rules', cfg.rulesPath], ['campaign', cfg.campaignPath], ['story', cfg.storyPath],
    ['character', cfg.charPath], ['charState', extraPaths.charStatePath], ['charInventory', extraPaths.charInvPath],
    ['clocks', extraPaths.clocksPath], ['npcs', extraPaths.npcsPath], ['threads', extraPaths.threadsPath], ['trilogyBrief', extraPaths.trilogyPath],
    ['recaps', extraPaths.recapsPath], ['sessionLog', cfg.sessionLogPath], ['notes', notesPath], ['assetIndex', extraPaths.assetIndexPath], ['styleGuide', extraPaths.styleGuidePath]
  ].map(async ([key, path]) => {
    if (!path || (key === 'notes' && treePathSet.size > 0 && !treePathSet.has(path.toLowerCase()))) { state.files[key] = { path: path || '', content: '', sha: null, _dirty: false }; return; }
    const d = await ghGetFile(cfg, path); state.files[key] = { path, content: d.content, sha: d.sha, _dirty: false };
  }));

  if (state.files.assetIndex.content) { try { state.files.assetIndex.data = JSON.parse(state.files.assetIndex.content); } catch (_) { state.files.assetIndex.data = null; } }
  if (state.files.notes.content) {
    const remoteNotes = parseNotesMarkdown(state.files.notes.content), deletedIds = getDeletedNoteIds(cfg.profileId);
    const existing = Array.isArray(state.notes) ? [...state.notes] : [], existingIds = new Set(existing.map((n) => n.id)), existingTexts = new Set(existing.map((n) => String(n.text || '').trim()));
    let addedRemote = false;
    remoteNotes.forEach((rn) => {
      if (deletedIds.has(rn.id) || existingIds.has(rn.id)) return;
      if (/^note_(?:b|gh)_/.test(rn.id) && existingTexts.has(String(rn.text || '').trim())) return;
      existing.push(rn); existingIds.add(rn.id); addedRemote = true;
    });
    if (addedRemote) { state.notes = existing; saveCampaignNotesLocal(cfg.profileId); }
    const remoteIds = new Set(remoteNotes.map((r) => r.id));
    if ((existing.some((n) => !remoteIds.has(n.id)) || remoteNotes.some((r) => deletedIds.has(r.id))) && cfg.ghToken && cfg.ghOwner && cfg.ghRepo) scheduleNotesCommit();
  }
  setNotesSyncBadge(state.files.notes.sha ? 'Synced ✓' : (cfg.ghToken ? 'Ready' : 'Local'), state.files.notes.sha ? 'ok' : 'muted');
  renderNotesUI();

  await loadCharacterFolderExtras(cfg, tree, cfg.charPath);
  if (hasPending && snap && getCombinedCharacterMarkdown()) {
    if (snap.hp !== null && snap.maxHp !== null) mutateCharFile('state', (md) => replaceStatInMarkdown(md, '(?:Current\\s+)?HP|Hit\\s*Points', `${snap.hp} / ${snap.maxHp}`));
    if (snap.ac !== null) mutateCharFile('state', (md) => replaceStatInMarkdown(md, 'AC|Armor\\s*Class|Defense', String(snap.ac)));
    mutateCharFile('state', (md) => replaceStatInMarkdown(md, 'Gold|Currency|Wealth|Coins?|Purse|Credits|Money', `${snap.gold} ${snap.currencyUnit}`));
    mutateCharFile('state', (md) => upsertXpInMarkdown(md, snap.xp));
    (snap.resources || []).forEach((lr) => mutateCharFile('state', (md) => replaceResourceInMarkdown(md, lr.name, lr.cur, lr.max)));
    (snap.inventory || []).forEach((li) => mutateCharFile('inventory', (md) => upsertInventoryItemInMarkdown(md, li.name, li.count)));
  }

  await loadCompanionProfilesFromRepo(cfg, tree, prefix);
  const combinedCharMd = getCombinedCharacterMarkdown(), parsedChar = parseCharacterMarkdown(combinedCharMd);
  if (!state.equippedWeapon?.name) state.equippedWeapon = extractPrimaryWeaponProfile(combinedCharMd);
  ensureCharacterBaseline(cfg.profileId, state.files.character.path, state.files.character.content);
  renderCharacterUI(parsedChar); renderCharacterSwitcher();
  const hydrated = hydrateFromSessionLogMarkdown(state.files.sessionLog.content);
  renderCampaignTrackerUI(parseCampaignTracker(state.files.campaign.content, state.files.story.content, state.files.clocks.content, state.files.threads.content), hydrated || Boolean(state.campaignMeta.location));
  renderAssetsUI();
  if (!hydrated && state.storyEntries.length === 0 && !state.logClearedAt) buildRecapFromMarkdownFiles();
}

function cleanFallbackMarkdownReset(md, type) {
  if (!md) return md;
  let out = md.replace(/\n*-\s*(?:Turn Update|Arc Note|Session Note):[^\n]*/gi, '').trim();
  if (type === 'character') {
    const parsed = parseCharacterMarkdown(out);
    if (parsed.maxHp !== null) out = replaceStatInMarkdown(out, '(?:Current\\s+)?HP|Hit\\s*Points', `${parsed.maxHp} / ${parsed.maxHp}`);
    (parsed.resources || []).forEach((r) => { out = replaceResourceInMarkdown(out, r.name, r.max, r.max); });
  } else if (type === 'campaign' || type === 'story') {
    out = out.replace(/^(\s*(?:[-*]\s*)?[^:\n]+:\s*)(\d+)(\s*\/\s*\d+)/gm, '$10$3');
    out = out.replace(/^(\s*1\.\s*)\[(?:COMPLETED|DONE|FAILED|UPCOMING|IN PROGRESS)\]/gim, '$1[ACTIVE]');
    out = out.replace(/^(\s*[2-9]\.\s*)\[(?:ACTIVE|COMPLETED|DONE|FAILED|IN PROGRESS)\]/gim, '$1[UPCOMING]');
  }
  return out + '\n';
}

async function archiveCurrentRunToGitHub() {
  const cfg = getConfig();
  if (!cfg.ghToken || !cfg.ghOwner || !cfg.ghRepo) { appendSystemMessage('Connect GitHub in Settings to archive runs.', 'warn'); return ''; }
  const cDir = cfg.campaignDir || inferCampaignDirFromPaths(cfg), prefix = cDir ? `${cDir}/` : '', d = new Date(), pad = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}`;
  const archivePath = `${prefix}Saves/Run_${stamp}.md`;
  const logEntries = (state.storyEntries || []).filter((e) => e.type === 'player' || e.type === 'dm').map((e) => e.type === 'player' ? `### ${e.label || 'Player'}${e.rollBadge ? ` [${e.rollBadge}]` : ''}\n${e.text || ''}\n` : `### ${e.label || 'Dungeon Master'}${e.roundNum ? ` (Round ${e.roundNum})` : ''}\n${e.narrative || ''}\n`).join('\n');
  const archiveMd = [`# Archived Run — ${cfg.campaignName}`, `- **Archived:** ${d.toISOString()}`, `- **Character:** ${state.characterName || 'Player'} (HP ${state.parsedChar?.hp ?? '?'}/${state.parsedChar?.maxHp ?? '?'}, Gold ${state.parsedChar?.gold ?? 0} ${state.parsedChar?.currencyUnit || 'gp'}, XP ${state.parsedChar?.xp ?? 0})`, `- **Final Location:** ${document.getElementById('scene-location')?.textContent?.trim() || 'Unknown'}`, '', '## Campaign State Snapshot', state.files.campaign.content || '_None_', '', '## Story Log', logEntries || '_No turns recorded._', ''].join('\n');
  await beginBusyState('Archiving Run to GitHub...', archivePath, 'story');
  try {
    const existingSha = await ghGetFileSha(cfg, archivePath);
    await ghPutFile(cfg, archivePath, archiveMd, existingSha, `Archive campaign run (${archivePath})`);
    await endBusyState();
    return archivePath;
  } catch (err) { await endBusyState(); appendSystemMessage(`Archive failed: ${err.message}`, 'error'); return ''; }
}

async function restartCampaignFromCheckpoint() {
  const cfg = getConfig(), baseline = loadBaselineSnapshot(cfg.profileId), charPath = state.files.character.path;
  if (baseline && baseline.campaign) { if (state.files.campaign.path) state.files.campaign.content = baseline.campaign; }
  else if (state.files.campaign.content) state.files.campaign.content = cleanFallbackMarkdownReset(state.files.campaign.content, 'campaign');
  let baseCharMd = '';
  if (charPath && cfg.ghToken && cfg.ghOwner && cfg.ghRepo) {
    const parentDir = charPath.split('/').slice(0, -1).join('/'), stem = getCharStem(charPath), dirPrefix = parentDir ? `${parentDir}/` : '';
    const baseCandidates = (state.repoTree || []).filter((i) => i.type === 'blob' && i.path.startsWith(dirPrefix) && !i.path.slice(dirPrefix.length).includes('/') && /_base\.md$/i.test(i.path));
    const matchedBase = baseCandidates.find((b) => stem && getCharStem(b.path.replace(/_base(?=\.md$)/i, '')) === stem) || baseCandidates[0];
    if (matchedBase) { try { const baseFile = await ghGetFile(cfg, matchedBase.path); if (baseFile.content) baseCharMd = baseFile.content; } catch (_) {} }
  }
  const savedCharMd = baseCharMd || (charPath ? (baseline?.characters?.[charPath] || (baseline?.characterPath === charPath ? baseline.character : '')) : '');
  if (charPath && savedCharMd) state.files.character.content = savedCharMd;
  else if (state.files.character.content) state.files.character.content = cleanFallbackMarkdownReset(state.files.character.content, 'character');
  if (state.files.charState?.path) state.files.charState.content = baseline?.charState || cleanFallbackMarkdownReset(state.files.charState.content, 'character');
  if (state.files.charInventory?.path && baseline?.charInventory) state.files.charInventory.content = baseline.charInventory;
  if (state.files.clocks?.path) state.files.clocks.content = baseline?.clocks || cleanFallbackMarkdownReset(state.files.clocks.content, 'campaign');
  if (state.files.threads?.path && typeof baseline?.threads === 'string') state.files.threads.content = baseline.threads;
  if (state.files.npcs?.path && baseline?.npcs) state.files.npcs.content = baseline.npcs;
  if (state.files.recaps?.path && typeof baseline?.recaps === 'string') state.files.recaps.content = baseline.recaps;
  state.pendingWorldPatches = [];
  const resetCharMd = getCombinedCharacterMarkdown();
  applyEngineState({ storyEntries: [], turnHistory: [], combatState: null, initiativeBoard: [], concentrationSpell: '', activeConditions: [], heroicInspiration: false, shieldEquipped: false, equippedWeapon: extractPrimaryWeaponProfile(resetCharMd), companions: [], deathSaves: { successes: 0, failures: 0 }, oocMode: false, oocHistory: [], lastSceneImagePath: '', pacingGear: 'NOVEL', updatedAt: 0, clearedAt: Date.now() });
  syncOocModeUI(); state.oocArtMode = false; state.lastFailedRequest = null; state.lastDmRenderContext = null; state.turnPhase = 'IDLE'; state.rollQueueState = null; state.vexAdvantage = false;
  state.campaignMeta = { location: '', tagline: '', sceneDesc: '', openingIntro: '', timeWeather: '' };
  renderCombatTrackerUI(); renderCompanionsUI(); renderConcentrationUI(); renderDeathSavesUI(); renderStatusStripUI(); syncTurnPhaseUI();
  renderCharacterUI(parseCharacterMarkdown(resetCharMd));
  renderCampaignTrackerUI(parseCampaignTracker(state.files.campaign.content, state.files.story.content, state.files.clocks.content, state.files.threads.content), false);
  saveCampaignMemory(cfg.profileId); renderStoryLogFromState();
  if (cfg.ghToken && cfg.ghOwner && cfg.ghRepo) {
    const dirty = new Set();
    ['campaign', 'character', 'charState', 'charInventory', 'clocks', 'threads', 'npcs', 'recaps'].forEach((k) => { if (state.files[k]?.path && state.files[k]?.content) dirty.add(k); });
    if (state.files.sessionLog.path) { state.files.sessionLog.content = `# Session Log — ${cfg.campaignName}\n\n_Campaign restarted from start checkpoint._\n`; dirty.add('sessionLog'); }
    if (dirty.size > 0) {
      await beginBusyState('Restarting Campaign...', 'Resetting save files (STORY_ENGINE stays untouched)', 'story');
      try { await persistMarkdownToGitHub(cfg, dirty, null); appendSystemMessage('Campaign restarted from Start Checkpoint! (Core story file untouched)', 'success'); }
      catch (err) { appendSystemMessage(err.message, 'error'); } finally { await endBusyState(); }
    }
  }
  if (cfg.geminiKey || cfg.openrouterKey) await generateOpeningSceneFromDM();
}
async function loadCompanionProfilesFromRepo(cfg, tree, prefix = '') {
  const blobs = (Array.isArray(tree) ? tree : []).filter((i) => i.type === 'blob');
  const compRx = new RegExp(`^${escapeRegex(prefix)}characters?\\/companions?\\/([^/]+)(?:\\/([^/]+))?$`, 'i');
  const groups = new Map();
  blobs.forEach((b) => {
    const m = b.path.match(compRx);
    if (!m || !/\.md$/i.test(b.path) || /_(?:base|hist|history)\.md$/i.test(b.path)) return;
    const slug = m[1].replace(/\.md$/i, '').toLowerCase();
    if (!groups.has(slug)) groups.set(slug, { sheetPath: '', statePath: '', files: [] });
    const g = groups.get(slug);
    g.files.push(b.path);
    if (!m[2] || /(?:^|\/)sheet\.md$/i.test(b.path)) g.sheetPath = b.path;
    else if (/(?:^|\/)state\.md$/i.test(b.path)) g.statePath = b.path;
  });

  const profiles = [];
  for (const [slug, g] of groups.entries()) {
    const mainPath = g.sheetPath || g.files[0];
    if (!mainPath) continue;
    try {
      const [mainF, stateF] = await Promise.all([
        ghGetFile(cfg, mainPath),
        g.statePath ? ghGetFile(cfg, g.statePath) : Promise.resolve({ content: '' })
      ]);
      const combined = [mainF.content, stateF.content].filter(Boolean).join('\n\n');
      const parsed = parseCharacterMarkdown(combined);
      const persM = combined.match(/#{2,3}\s*[^\n]*(?:AI\s*Personality|Tactics\s*&\s*DM\s*Guidance|Personality|Voice)[^\n]*\n([\s\S]*?)(?=\n#{1,3}\s|$)/i);
      const voiceBlock = persM ? persM[1].replace(/^\s*[-*]\s*/gm, '').replace(/[*_`]/g, '').replace(/\n+/g, ' | ').trim().slice(0, 320) : '';
      const weaponsStr = (parsed.weapons || []).slice(0, 2).map((w) => `${w.name} (${w.atkMod >= 0 ? `+${w.atkMod}` : w.atkMod}, ${w.count}d${w.sides}${w.dmgMod >= 0 ? `+${w.dmgMod}` : w.dmgMod})`).join(', ');
      const spellsStr = (parsed.spells || []).slice(0, 4).map((s) => s.name).join(', ');
      profiles.push({
        slug,
        name: parsed.name || titleCaseName(slug),
        subtitle: parsed.subtitle || '',
        hp: parsed.hp ?? 10,
        maxHp: parsed.maxHp ?? 10,
        ac: parsed.ac ?? 12,
        sheetPath: mainPath,
        weaponsStr,
        spellsStr,
        voiceBlock
      });
    } catch (_) {}
  }

  state.companionProfiles = profiles;
  if (profiles.length > 0) {
    state.companions = Array.isArray(state.companions) ? state.companions : [];
    profiles.forEach((cp) => {
      const ex = state.companions.find((c) => c.name.toLowerCase() === cp.name.toLowerCase());
      if (ex) {
        ex.sheetPath = cp.sheetPath;
      } else {
        state.companions.push({
          name: cp.name,
          hp: cp.hp,
          maxHp: cp.maxHp,
          ac: cp.ac,
          status: cp.subtitle || 'Active',
          items: [],
          sheetPath: cp.sheetPath
        });
      }
    });
    if (typeof renderCompanionsUI === 'function') renderCompanionsUI();
  }
}
