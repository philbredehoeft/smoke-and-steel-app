/* ================= SCENE & CHARACTER ART PIPELINE (STYLE_GUIDE + INDEX.JSON) ================= */
function syncAutoArtUI() {
  const btn = document.getElementById('btn-toggle-auto-art');
  if (!btn) return;
  btn.innerHTML = state.autoArt ? '&#127912; Auto: ON' : '&#127912; Auto: OFF';
  btn.className = state.autoArt
    ? 'text-[10px] px-2 py-0.5 rounded-full bg-violet-500/25 hover:bg-violet-500/35 text-violet-100 border border-violet-400/60 font-semibold transition'
    : 'text-[10px] px-2 py-0.5 rounded-full bg-surfaceAlt hover:bg-stone-700 text-stone-300 border border-stone-700 transition';
}

function getSceneArtCandidates() {
  return (state.repoAssets || []).filter((a) => /\.(png|jpe?g|webp|gif|svg)$/i.test(a.path) && !/(?:title|cover)/i.test(a.path.split('/').pop())).map((a) => a.path);
}

function resolveSceneImagePath(dmResult) {
  const imgs = state.repoImageFiles || [], hint = String(dmResult?.scene_image || '').trim().toLowerCase();
  let chosen = '';
  if (hint && !/(?:title|cover)/i.test(hint)) {
    const hit = imgs.find((f) => f.path.toLowerCase() === hint || f.path.split('/').pop().toLowerCase() === hint || f.path.toLowerCase().endsWith('/' + hint));
    if (hit) chosen = hit.path;
  }
  if (!chosen) {
    const locNorm = String(dmResult?.location || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (locNorm) {
      const nonCharImgs = imgs.filter((f) => !/_(?:prt|chr)\./i.test(f.path) && !/\/characters?\//i.test(f.path) && !/(?:title|cover)/i.test(f.path.split('/').pop()));
      const matched = nonCharImgs.find((f) => { const stem = f.path.split('/').pop().replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); return stem.length >= 4 && (locNorm.includes(stem) || stem.includes(locNorm)); });
      if (matched) chosen = matched.path;
    }
  }
  if (chosen && chosen === state.lastSceneImagePath) return '';
  if (chosen) state.lastSceneImagePath = chosen;
  return chosen;
}

async function hydrateSceneArtEl(el, imgPath) {
  if (!el || !imgPath) return;
  const item = (state.repoImageFiles || []).find((f) => f.path.toLowerCase() === String(imgPath).toLowerCase());
  if (!item) return;
  try {
    const cfg = getConfig();
    let b64 = state.assetCache[item.sha];
    if (!b64) { b64 = await ghGetBlobBase64(cfg, item.sha); state.assetCache[item.sha] = b64; }
    el.src = `data:${getMimeTypeFromPath(item.path)};base64,${b64}`;
    el.closest('.scene-art-wrap')?.classList.remove('hidden');
  } catch (_) {}
}

const DEFAULT_ART_PRESETS = {
  location: 'Atmospheric wide environmental shot, clear spatial depth and focal landmarks, balanced cinematic lighting with visible details',
  map: "Elevated 3/4 isometric or painted bird's-eye fantasy cartography illustration showing room layout, exits, elevation, hazards, and environmental landmarks, hand-painted ink-and-wash style, NO grid lines, NO text labels, NO numbers",
  portrait: 'Single solo character alone in frame, one chest-up fantasy portrait, full head, ears, horns, and shoulders centered with margin around head, expressive face, clear key lighting on face, painterly fantasy oil detail',
  character: 'Single solo character alone in frame, one standing figure head-to-toe centered on a rough textured canvas vignette background dissolving into loose unfinished paint streaks, clear key lighting on face and clothing'
};

function expandFantasyRaceVisuals(text) {
  let out = String(text || '');
  if (/\bdrow\b/i.test(out) && !/\b(?:obsidian|ebony|charcoal|ash-grey|blue-grey)\s+skin\b/i.test(out)) {
    out += ', Drow dark elf with deep charcoal-obsidian skin, sharp pointed elf ears, silver-white hair, and glowing eyes';
  }
  if (/\bminotaur\b/i.test(out) && !/\bbovine\b|\bbull-headed\b/i.test(out)) {
    out += ', massive anthropomorphic bull-headed Minotaur with broad horned skull, bovine snout, furred muscular frame';
  }
  return out;
}

function buildStyledArtPrompt(rawScenePrompt, kind = 'location') {
  const sg = parseStyleGuideMarkdown(state.files?.styleGuide?.content || '');
  const parts = [expandFantasyRaceVisuals(String(rawScenePrompt || '').trim())];
  const presetText = sg.presets?.[kind] || DEFAULT_ART_PRESETS[kind] || '';
  if (presetText) parts.push(presetText);

  const fullName = String(state.characterName || '').toLowerCase(), firstName = fullName.split(/\s+/)[0];
  const promptLower = String(rawScenePrompt || '').toLowerCase();
  const activeCompNames = (state.companions || []).map((c) => String(c.name || '').toLowerCase()).filter(Boolean);
  const mentionsComp = activeCompNames.some((cn) => promptLower.includes(cn.split(/\s+/)[0]));

  const isActiveHeroPrompt = Boolean(firstName && promptLower.includes(firstName)) && !mentionsComp;

  // Pull active character's Race/Appearance ONLY when prompt is actually for the active hero
  if (isActiveHeroPrompt) {
    const charMd = typeof getCombinedCharacterMarkdown === 'function' ? getCombinedCharacterMarkdown() : '';
    const appM = charMd.match(/^\s*[-*]\s*\*\*Appearance:\*\*\s*(.+)$/im);
    const sub = String(state.parsedChar?.subtitle || '').trim();
    const sheetVisual = [sub, appM ? appM[1].trim() : ''].filter(Boolean).join(', ');
    if (sheetVisual) parts.push(expandFantasyRaceVisuals(`Subject appearance: ${sheetVisual.slice(0, 260)}`));
  }

  let addedAnchors = 0;
  const isSoloArt = kind === 'portrait' || kind === 'character';
  const subjectHead = promptLower.slice(0, 90);
  sg.anchors.forEach((a) => {
    if (isSoloArt && addedAnchors >= 1) return;
    const targetTxt = isSoloArt ? subjectHead : promptLower;
    const matchesPrompt = a.keys.some((k) => k.length >= 3 && new RegExp(`\\b${escapeRegex(k)}\\b`, 'i').test(targetTxt));
    const matchesActive = isActiveHeroPrompt && a.keys.some((k) => fullName.includes(k) || (firstName && k.includes(firstName)));
    const matchesComp = a.keys.some((k) => activeCompNames.some((cn) => targetTxt.includes(cn.split(/\s+/)[0]) && (cn.includes(k) || k.includes(cn.split(/\s+/)[0]))));
    if (matchesPrompt || matchesComp || matchesActive) {
      addedAnchors++;
      parts.push(expandFantasyRaceVisuals(`Subject visual anchor: ${a.text}`));
    }
  });
  
  if (sg.globalStyle) parts.push(`Visual style: ${sg.globalStyle}`);
  else parts.push('Dark fantasy tabletop RPG digital oil painting, crisp readable facial features and armor, balanced rim and key lighting (never pitch-black silhouettes), no text, no watermarks.');
  return parts.filter(Boolean).join('. ');
}

async function compressDraftToWebp(draft, kind = 'location') {
  if (!draft || draft.isSvg || !draft.dataUrl || !draft.rawBase64) return draft;
  const maxDim = kind === 'portrait' ? 768 : 1280;
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = draft.dataUrl;
    });
    const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
    const w = Math.max(1, Math.round((img.width || maxDim) * scale));
    const h = Math.max(1, Math.round((img.height || maxDim) * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return draft;
    ctx.drawImage(img, 0, 0, w, h);
    const webpUrl = canvas.toDataURL('image/webp', 0.84);
    if (!webpUrl.startsWith('data:image/webp')) return draft;
    return { ...draft, mimeType: 'image/webp', dataUrl: webpUrl, rawBase64: webpUrl.split(',')[1] || draft.rawBase64 };
  } catch (_) {
    return draft;
  }
}

async function upsertStyleGuideAnchor(cfg, name, visualText) {
  if (!cfg?.ghToken || !cfg?.ghOwner || !cfg?.ghRepo || !name || !visualText) return;
  const prefix = cfg.campaignDir ? `${cfg.campaignDir}/` : '';
  const sgPath = state.files?.styleGuide?.path || `${(cfg.assetsDir || `${prefix}Assets`).replace(/\/+$/, '')}/STYLE_GUIDE.md`;
  let content = state.files?.styleGuide?.content || '';
  let sha = state.files?.styleGuide?.sha || null;
  if (!content) {
    try { const f = await ghGetFile(cfg, sgPath); content = f.content || ''; sha = f.sha; } catch (_) {}
  }
  if (!content.trim()) {
    content = `# Art Style Guide\n\n## Global Visual Style\nGritty dark-fantasy illustration, Smoke & Steel ink-and-wash oil aesthetic, dramatic chiaroscuro lighting, weathered practical gear, no text, no watermarks.\n\n## Character Visual Anchors\n`;
  }
  const cleanName = String(name).trim();
  const cleanText = String(visualText).replace(/\n+/g, ' ').trim();
  const entryLine = `- **${cleanName}:** ${cleanText}`;
  const lineRx = new RegExp(`^\\s*[-*]\\s*(?:\\*\\*|__)?${escapeRegex(cleanName)}(?:\\*\\*|__)?\\s*:.*$`, 'im');
  if (lineRx.test(content)) {
    content = content.replace(lineRx, entryLine);
  } else if (/##\s*Character\s*Visual\s*Anchors/i.test(content)) {
    content = content.replace(/(##\s*Character\s*Visual\s*Anchors[^\n]*\n)/i, `$1${entryLine}\n`);
  } else {
    content = `${content.trim()}\n\n## Character Visual Anchors\n${entryLine}\n`;
  }
  try {
    const newSha = await ghPutFile(cfg, sgPath, content, sha, `Update STYLE_GUIDE anchor (${cleanName})`);
    state.files.styleGuide = { path: sgPath, content, sha: newSha };
  } catch (_) {}
}

function getRecentSceneSnippetForArt() {
  const lastDm = [...(state.storyEntries || [])].reverse().find((e) => e.type === 'dm');
  const nar = lastDm ? String(lastDm.narrative || '').replace(/::ROLL::[^\n]*/g, '').replace(/\s+/g, ' ').trim().slice(0, 650) : '';
  const comps = (state.companions || []).map((c) => `${c.name}${c.status ? ` (${c.status})` : ''}`).join(', ');
  return [nar, comps ? `Companions: ${comps}` : ''].filter(Boolean).join(' | ');
}

async function generateFreeSvgArt(cfg, promptText, kind = 'location') {
  const styled = buildStyledArtPrompt(promptText, kind);
  const loc = document.getElementById('scene-location')?.textContent || '';
  const sysTxt = 'Create a dramatic, stylized dark-fantasy illustration as a standalone valid <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">...</svg>. Use 16-30 crisp layered vector shapes, silhouettes, atmospheric radial/linear gradients, and moody chiaroscuro lighting (no text labels). Output ONLY raw <svg>...</svg> markup.';
  const userTxt = `Scene: ${styled}\nLocation: ${loc}`;
  const raw = (await callFastTextHelper(cfg, sysTxt, userTxt, 3500)).replace(/^```[a-z]*\n?/i, '').replace(/```$/i, '').trim();
  const svgM = raw.match(/<svg[\s\S]*<\/svg>/i);
  if (!svgM) throw new Error('Model did not return valid SVG.');
  return svgM[0];
}

const CLOUDFLARE_ART_WORKER_URL = 'https://smoke-and-steel-art.philbredehoeft.workers.dev';

async function generateFreeRasterArt(cfg, promptText, kind = 'location') {
  const rawStyled = buildStyledArtPrompt(promptText, kind);
  const fluxPrompt = rawStyled
    .replace(/\b(?:no|never)\s+(?:heavy\s+armor|plate\s+armor|pitch-black\s+silhouettes|clean\s+comic\s+lineart|smooth\s+storybook\s+watercolor|text|ui\s+borders|watermarks)\b[,.]?/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1400);

  if (CLOUDFLARE_ART_WORKER_URL && !CLOUDFLARE_ART_WORKER_URL.includes('YOUR-WORKER-URL')) {
    const cfW = kind === 'portrait' ? 768 : kind === 'character' ? 768 : 1024;
    const cfH = kind === 'portrait' ? 768 : kind === 'character' ? 1024 : 576;
    try {
      const cfRes = await fetchWithTimeout(CLOUDFLARE_ART_WORKER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: fluxPrompt, width: cfW, height: cfH })
      }, 60000);
      if (cfRes.ok) {
        const cfData = await cfRes.json();
        if (cfData?.image) {
          const mime = cfData.mimeType || 'image/png';
          return await compressDraftToWebp({
            isSvg: false,
            rawBase64: cfData.image,
            mimeType: mime,
            dataUrl: `data:${mime};base64,${cfData.image}`,
            promptUsed: fluxPrompt
          }, kind);
        }
      } else {
        const errTxt = await cfRes.text().catch(() => '');
        console.warn(`Cloudflare Art (${cfRes.status}):`, errTxt);
        if (typeof appendSystemMessage === 'function') appendSystemMessage(`Cloudflare Art (${cfRes.status}): ${errTxt.slice(0, 160)} — fell back to Pollinations.`, 'warn');
      }
    } catch (cfErr) {
      console.warn('Cloudflare Art error:', cfErr);
      if (typeof appendSystemMessage === 'function') appendSystemMessage(`Cloudflare Art error: ${cfErr.message} — fell back to Pollinations.`, 'warn');
    }
  }

  const visualPrompt = fluxPrompt.slice(0, 650);
  const dims = kind === 'portrait' ? 'width=512&height=512' : kind === 'character' ? 'width=576&height=768' : 'width=768&height=432';
  const imgUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(visualPrompt)}?${dims}&nologo=true&seed=${Math.floor(Math.random() * 99999)}`;
  try {
    const res = await fetchWithTimeout(imgUrl, { mode: 'cors' }, 60000);
    if (res.ok) {
      const blob = await res.blob();
      const dataUrl = await new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(blob); });
      const rawBase64 = String(dataUrl).split(',')[1] || '';
      if (rawBase64) return await compressDraftToWebp({ isSvg: false, rawBase64, mimeType: blob.type || 'image/jpeg', dataUrl, promptUsed: visualPrompt }, kind);
    }
  } catch (_) {}
  return { isSvg: false, rawBase64: '', mimeType: 'image/jpeg', dataUrl: imgUrl, externalUrl: imgUrl, promptUsed: visualPrompt };
}

async function generateGeminiRasterArt(cfg, promptText, kind = 'location') {
  if (!cfg.geminiKey) return { ok: false, reason: 'No Gemini API key.' };
  const styledPrompt = buildStyledArtPrompt(promptText, kind);
  const parts = [{ text: styledPrompt }];
  const firstName = String(state.characterName || '').split(/\s+/)[0].toLowerCase();
if (firstName && promptText.toLowerCase().includes(firstName) && state.activePortraitAsset?.sha) {
    try {
      let refB64 = state.assetCache[state.activePortraitAsset.sha];
      if (!refB64 && cfg.ghToken) { refB64 = await ghGetBlobBase64(cfg, state.activePortraitAsset.sha); state.assetCache[state.activePortraitAsset.sha] = refB64; }
      if (refB64) parts.push({ inlineData: { mimeType: getMimeTypeFromPath(state.activePortraitAsset.path), data: refB64 } });
    } catch (_) {}
  }
  const aspectRatio = kind === 'portrait' ? '1:1' : kind === 'character' ? '3:4' : '16:9';
  const res = await fetchWithTimeout(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-image:generateContent?key=${encodeURIComponent(cfg.geminiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio, imageSize: '512' } } })
  }, 50000);
  if (!res.ok) return { ok: false, reason: parseGeminiError(res.status, await res.text(), 'gemini-3.1-flash-image') };
  const data = await res.json();
  const imgPart = (data.candidates?.[0]?.content?.parts || []).find((p) => p.inlineData?.data);
  if (!imgPart) return { ok: false, reason: 'No image bytes returned.' };
  const mimeType = imgPart.inlineData.mimeType || 'image/png', rawBase64 = imgPart.inlineData.data;
  const webpDraft = await compressDraftToWebp({ isSvg: false, rawBase64, mimeType, dataUrl: `data:${mimeType};base64,${rawBase64}`, promptUsed: styledPrompt }, kind);
  return { ok: true, draft: webpDraft };
}

function getDefaultAssetPathForKind(promptText, kind = 'location', isSvg = false) {
  const cfg = getConfig(), prefix = cfg.campaignDir ? `${cfg.campaignDir}/` : '';
  const baseAssets = (cfg.assetsDir || `${prefix}Assets`).replace(/\/+$/, '');
  const slug = String(promptText || 'scene_art').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32) || 'scene_art';
  const ext = isSvg ? 'svg' : 'webp';
  if (kind === 'portrait' || kind === 'character') {
    const charSlug = getCharStem(state.files.character.path || state.characterName || 'hero') || 'hero';
    return `${baseAssets}/characters/${charSlug}/${slug}.${ext}`;
  }
  if (kind === 'map') return `${baseAssets}/maps/${slug}.${ext}`;
  return `${baseAssets}/locations/${slug}.${ext}`;
}

async function saveArtDraftToGitHub(cfg, targetPath, draft, { kind = 'location', prompt = '', tags = [] } = {}) {
  const cleanPath = String(targetPath || '').trim().replace(/^\/+/, '');
  if (!cleanPath) throw new Error('Target asset path is empty.');
  const existingSha = await ghGetFileSha(cfg, cleanPath);
  const newSha = draft.isSvg
    ? await ghPutFile(cfg, cleanPath, draft.svgText, existingSha, `Add art ${cleanPath}`)
    : await ghPutFileBase64(cfg, cleanPath, draft.rawBase64, existingSha, `Add art ${cleanPath}`);

  const artItem = { path: cleanPath, sha: newSha, type: 'blob' };
  if (!state.repoImageFiles.some((f) => f.path === cleanPath)) state.repoImageFiles.push(artItem);
  if (!state.repoAssets.some((f) => f.path === cleanPath)) state.repoAssets.push(artItem);
  if (!draft.isSvg && draft.rawBase64) state.assetCache[newSha] = draft.rawBase64;

  // Register in Assets/INDEX.json
  const prefix = cfg.campaignDir ? `${cfg.campaignDir}/` : '';
  const indexPath = state.files.assetIndex.path || `${(cfg.assetsDir || `${prefix}Assets`).replace(/\/+$/, '')}/INDEX.json`;
  const manifest = (state.files.assetIndex.data && Array.isArray(state.files.assetIndex.data.assets))
    ? JSON.parse(JSON.stringify(state.files.assetIndex.data))
    : { campaign: cfg.campaignName || cfg.campaignDir || 'Campaign', assets: [] };
  const id = cleanPath.split('/').pop().replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9_]+/g, '_');
  const today = new Date().toISOString().slice(0, 10);
  const entryObj = {
    id,
    kind,
    tags: tags.length > 0 ? tags : [kind, ...(document.getElementById('scene-location')?.textContent || '').toLowerCase().split(/\W+/).filter((w) => w.length > 3).slice(0, 3)],
    path: cleanPath,
    prompt: String(draft.promptUsed || prompt || '').slice(0, 280),
    updated_at: today
  };
  const exIdx = manifest.assets.findIndex((a) => a.id === id || String(a.path || '').toLowerCase() === cleanPath.toLowerCase());
  if (exIdx >= 0) manifest.assets[exIdx] = entryObj;
  else manifest.assets.push(entryObj);

  const indexStr = JSON.stringify(manifest, null, 2) + '\n';
  try {
    const idxSha = state.files.assetIndex.sha || await ghGetFileSha(cfg, indexPath);
    state.files.assetIndex.sha = await ghPutFile(cfg, indexPath, indexStr, idxSha, `Update asset manifest (${id})`);
    state.files.assetIndex.path = indexPath;
    state.files.assetIndex.content = indexStr;
    state.files.assetIndex.data = manifest;
  } catch (_) {}

  renderAssetsUI();
  return cleanPath;
}

async function generateArtForStoryEntry(entryId, customPrompt = null, { mode = 'auto', isAuto = false } = {}) {
  const entry = (state.storyEntries || []).find((e) => e.type === 'dm' && e.id === entryId);
  if (!entry) return;
  const cfg = getConfig();
  const rawPrompt = String(customPrompt || entry.sceneArtPrompt || `${document.getElementById('scene-location')?.textContent || 'Fantasy scene'}: ${String(entry.narrative || '').replace(/::ROLL::[^\n]*/g, '').replace(/\s+/g, ' ').trim().slice(0, 220)}`).trim();
  state.cardArtDrafts[entryId] = { loading: true, prompt: rawPrompt, error: '', offerFree: false };
  renderStoryLogFromState();

  try {
    let draft = null;
    if (mode === 'svg') {
      const svgText = await generateFreeSvgArt(cfg, rawPrompt, 'location');
      draft = { isSvg: true, svgText, mimeType: 'image/svg+xml', promptUsed: rawPrompt };
    } else if (mode === 'free_raster' || !cfg.geminiKey) {
      draft = await generateFreeRasterArt(cfg, rawPrompt, 'location');
    } else {
      const gem = await generateGeminiRasterArt(cfg, rawPrompt, 'location');
      if (gem.ok) draft = gem.draft;
      else if (isAuto) draft = await generateFreeRasterArt(cfg, rawPrompt, 'location');
      else {
        state.cardArtDrafts[entryId] = { loading: false, prompt: rawPrompt, error: `Google image requires billing (${gem.reason}). Choose a free option:`, offerFree: true };
        renderStoryLogFromState();
        return;
      }
    }
    state.cardArtDrafts[entryId] = { loading: false, prompt: rawPrompt, draft, targetPath: getDefaultAssetPathForKind(document.getElementById('scene-location')?.textContent || rawPrompt, 'location', draft.isSvg), error: '', offerFree: false };
    renderStoryLogFromState();
  } catch (err) {
    state.cardArtDrafts[entryId] = { loading: false, prompt: rawPrompt, error: err.message, offerFree: true };
    renderStoryLogFromState();
  }
}

function maybeAutoIllustrateEntry(entry, prevLocation = '') {
  if (!state.autoArt || !entry || entry.type !== 'dm' || entry.sceneImagePath) return;
  const curLoc = String(document.getElementById('scene-location')?.textContent || '').trim();
  const locChanged = Boolean(curLoc && curLoc !== prevLocation);
  if (locChanged || String(entry.sceneArtPrompt || '').trim()) {
    generateArtForStoryEntry(entry.id, entry.sceneArtPrompt || '', { mode: 'auto', isAuto: true });
  }
}

async function handleOocArtPrompt(promptText, mode = 'raster', kind = 'location') {
  const cfg = getConfig(), artMode = mode === true ? 'svg' : (mode === false ? 'raster' : (mode || 'raster'));
  await beginBusyState(artMode === 'svg' ? 'Drawing Fast SVG Art...' : artMode === 'free_raster' ? 'Painting Free AI Scene...' : 'Generating 512px Art...', artMode === 'raster' ? 'gemini-3.1-flash-image + STYLE_GUIDE' : 'Using recent scene & style guide', 'story');
  try {
    if (artMode === 'svg') {
      const svgText = await generateFreeSvgArt(cfg, promptText, kind), draftId = `art_${Date.now().toString(36)}`;
      state.oocArtDrafts[draftId] = { isSvg: true, svgText, mimeType: 'image/svg+xml', promptUsed: promptText, kind };
      await endBusyState(); pushStoryEntry({ type: 'ooc_art', draftId, prompt: promptText, savedPath: '' }, true);
      return;
    }
    if (artMode === 'free_raster' || !cfg.geminiKey) {
      const draft = await generateFreeRasterArt(cfg, promptText, kind), draftId = `art_${Date.now().toString(36)}`;
      state.oocArtDrafts[draftId] = { ...draft, kind };
      await endBusyState(); pushStoryEntry({ type: 'ooc_art', draftId, prompt: promptText, savedPath: '' }, true);
      return;
    }
    const gem = await generateGeminiRasterArt(cfg, promptText, kind);
    if (!gem.ok) {
      if (CLOUDFLARE_ART_WORKER_URL && !CLOUDFLARE_ART_WORKER_URL.includes('YOUR-WORKER-URL')) {
        const draft = await generateFreeRasterArt(cfg, promptText, kind), draftId = `art_${Date.now().toString(36)}`;
        state.oocArtDrafts[draftId] = { ...draft, kind };
        await endBusyState(); pushStoryEntry({ type: 'ooc_art', draftId, prompt: promptText, savedPath: '' }, true);
        return;
      }
      await endBusyState(); pushStoryEntry({ type: 'ooc', question: promptText, answer: `Google raster image requires billing (${gem.reason}). Tap either free option below!`, offerFreeSvg: true }, true); return;
    }
    const draftId = `art_${Date.now().toString(36)}`;
    state.oocArtDrafts[draftId] = { ...gem.draft, kind };
    await endBusyState(); pushStoryEntry({ type: 'ooc_art', draftId, prompt: promptText, savedPath: '' }, true);
  } catch (err) {
    await endBusyState(); appendSystemMessage(`Art generation failed: ${err.message}`, 'error');
  }
}

function renderAssetsUI() {
  const assetsBox = document.getElementById('assets-box');
  if (!assetsBox) return;
  if (!Array.isArray(state.repoAssets) || state.repoAssets.length === 0) {
    assetsBox.innerHTML = '<p class="font-semibold text-stone-300">Campaign Assets</p><p class="text-stone-400">No assets found in configured folder.</p>';
    return;
  }
  assetsBox.innerHTML = `<p class="font-semibold text-stone-300">Campaign Assets (${state.repoAssets.length})</p><div class="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">${state.repoAssets.slice(0, 20).map((item, idx) => { const n = item.path.split('/').pop(); return `<button type="button" data-asset-idx="${idx}" class="asset-item w-full text-left px-3 py-2 rounded-xl bg-surfaceAlt hover:bg-stone-700/70 border border-stone-800 flex items-center justify-between gap-2 transition"><span class="truncate text-stone-200">${escapeHtml(n)}</span><span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 font-semibold shrink-0">${/\.(png|jpe?g|webp|gif|svg)$/i.test(n) ? 'IMG' : 'DOC'}</span></button>`; }).join('')}</div>`;
}

async function openAssetModal(assetItem) {
  const modal = document.getElementById('asset-modal'), bodyEl = document.getElementById('asset-modal-body');
  document.getElementById('asset-modal-title').textContent = assetItem.path;
  bodyEl.innerHTML = '<p class="text-xs text-amber-300">Loading asset from repository...</p>';
  modal.classList.remove('hidden');
  try {
    const cfg = getConfig();
    let b64 = state.assetCache[assetItem.sha];
    if (!b64) { b64 = await ghGetBlobBase64(cfg, assetItem.sha); state.assetCache[assetItem.sha] = b64; }
    const mime = getMimeTypeFromPath(assetItem.path);
    if (mime.startsWith('image/')) bodyEl.innerHTML = `<img src="data:${mime};base64,${b64}" alt="${escapeHtml(assetItem.path)}" class="max-w-full max-h-[68vh] mx-auto rounded-xl border border-stone-800 object-contain" />`;
    else if (/\.(md|txt|json)$/i.test(assetItem.path)) {
      const text = decodeBase64Utf8(b64);
      bodyEl.innerHTML = /\.json$/i.test(assetItem.path) ? `<pre class="p-3 rounded-xl bg-canvas border border-stone-800 text-xs overflow-x-auto">${escapeHtml(text)}</pre>` : `<div class="font-serif text-[16px] leading-relaxed text-stone-200 space-y-3">${formatProseHtml(text)}</div>`;
    } else bodyEl.innerHTML = `<p class="text-xs text-stone-400">Preview not supported (${escapeHtml(mime)}).</p>`;
  } catch (err) { bodyEl.innerHTML = `<p class="text-xs text-rose-300">${escapeHtml(err.message)}</p>`; }
}
