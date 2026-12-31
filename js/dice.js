/* ================= 3D POLYHEDRAL DICE, EQUATION TRAY & WEB AUDIO SFX ================= */
let diceAudioCtx = null;
let isRollingAnim = false;
let dieIdleFrame = null;
let dieIdleAngle = 0.45;

function syncDiceSfxUI() {
  const btn = document.getElementById('btn-toggle-dice-sfx');
  if (!btn) return;
  btn.innerHTML = state.diceSfxEnabled ? '&#128266;' : '&#128263;';
  btn.title = state.diceSfxEnabled ? 'Dice sound ON (tap to mute)' : 'Dice sound muted (tap to unmute)';
  btn.className = state.diceSfxEnabled
    ? 'absolute top-2.5 right-3 px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-200 text-[11px] transition'
    : 'absolute top-2.5 right-3 px-2 py-1 rounded-lg bg-black/35 border border-stone-700/80 text-stone-500 text-[11px] transition';
}

function playDiceSound(kind = 'roll') {
  if (!state.diceSfxEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!diceAudioCtx) diceAudioCtx = new AudioCtx();
    if (diceAudioCtx.state === 'suspended') diceAudioCtx.resume().catch(() => {});
    const now = diceAudioCtx.currentTime;
    if (kind === 'roll') {
      [0, 0.07, 0.15, 0.25].forEach((offset, idx) => {
        const len = Math.floor(diceAudioCtx.sampleRate * 0.035), buf = diceAudioCtx.createBuffer(1, len, diceAudioCtx.sampleRate), data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
        const noise = diceAudioCtx.createBufferSource(); noise.buffer = buf;
        const filter = diceAudioCtx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 950 + idx * 180 + Math.random() * 250; filter.Q.value = 2.2;
        const nGain = diceAudioCtx.createGain(); nGain.gain.setValueAtTime(0.32, now + offset);
        noise.connect(filter); filter.connect(nGain); nGain.connect(diceAudioCtx.destination); noise.start(now + offset);
        const osc = diceAudioCtx.createOscillator(), oGain = diceAudioCtx.createGain();
        osc.type = 'triangle'; osc.frequency.setValueAtTime(190 + idx * 25, now + offset); osc.frequency.exponentialRampToValueAtTime(75, now + offset + 0.055);
        oGain.gain.setValueAtTime(0.18, now + offset); oGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.06);
        osc.connect(oGain); oGain.connect(diceAudioCtx.destination); osc.start(now + offset); osc.stop(now + offset + 0.065);
      });
    } else if (kind === 'crit' || kind === 'hit') {
      const freqs = kind === 'crit' ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37];
      freqs.forEach((f, idx) => {
        const osc = diceAudioCtx.createOscillator(), gain = diceAudioCtx.createGain();
        osc.type = 'sine'; osc.frequency.setValueAtTime(f, now + idx * 0.065);
        gain.gain.setValueAtTime(0.16, now + idx * 0.065); gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.32);
        osc.connect(gain); gain.connect(diceAudioCtx.destination); osc.start(now + idx * 0.065); osc.stop(now + idx * 0.065 + 0.34);
      });
    } else if (kind === 'fumble') {
      [196, 146.83].forEach((f, idx) => {
        const osc = diceAudioCtx.createOscillator(), gain = diceAudioCtx.createGain();
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(f, now + idx * 0.13);
        gain.gain.setValueAtTime(0.10, now + idx * 0.13); gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.13 + 0.24);
        osc.connect(gain); gain.connect(diceAudioCtx.destination); osc.start(now + idx * 0.13); osc.stop(now + idx * 0.13 + 0.26);
      });
    }
  } catch (_) {}
}

function cancelRollTransitionTimer() {
  if (state.rollTransitionTimer) { clearTimeout(state.rollTransitionTimer); state.rollTransitionTimer = null; }
  state.rollStepReveal = null;
}

function clearPendingRoll() {
  if (state.fastRollTimer) { clearTimeout(state.fastRollTimer); state.fastRollTimer = null; }
  cancelRollTransitionTimer();
  state.lastCompletedStep = null; state.justFilledStepKey = ''; state.pendingRoll = null;
  state.chainedAttack = null; state.isCritDamageOverlay = false; state.armedManeuver = null; state.activeRiders = [];
  const pill = document.getElementById('pending-roll-pill'), textEl = document.getElementById('pending-roll-text');
  if (pill) { pill.classList.add('hidden'); pill.classList.remove('flex'); }
  if (textEl) textEl.textContent = '';
}

function setPendingRoll(rollObj) {
  clearPendingRoll();
  state.pendingRoll = rollObj;
  const pill = document.getElementById('pending-roll-pill'), textEl = document.getElementById('pending-roll-text');
  if (pill && textEl) { textEl.textContent = `Ready to send: ${formatRollBadge(rollObj)}`; pill.classList.remove('hidden'); pill.classList.add('flex'); }
}

const D20_VERTS = [[0, 1.05, 0], [0.94, 0.42, 0.31], [0.29, 0.42, 0.95], [-0.76, 0.42, 0.59], [-0.76, 0.42, -0.59], [0.29, 0.42, -0.95], [0.76, -0.42, 0.59], [-0.29, -0.42, 0.95], [-0.94, -0.42, 0.31], [-0.29, -0.42, -0.95], [0.76, -0.42, -0.59], [0, -1.05, 0]];
const D20_FACES = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5], [0, 5, 1], [1, 6, 2], [2, 7, 3], [3, 8, 4], [4, 9, 5], [5, 10, 1], [6, 7, 2], [7, 8, 3], [8, 9, 4], [9, 10, 5], [10, 6, 1], [11, 7, 6], [11, 8, 7], [11, 9, 8], [11, 10, 9], [11, 6, 10]];

const D12_MESH = (() => {
  const phi = (1 + Math.sqrt(5)) / 2, inv = 1 / phi, s = 0.56, verts = [], normals = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) verts.push([sx * s, sy * s, sz * s]);
  for (const sy of [-1, 1]) for (const sz of [-1, 1]) { verts.push([0, sy * inv * s, sz * phi * s]); normals.push([0, sy, sz * phi]); }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { verts.push([sx * inv * s, sy * phi * s, 0]); normals.push([sx, sy * phi, 0]); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { verts.push([sx * phi * s, 0, sz * inv * s]); normals.push([sx * phi, 0, sz]); }
  const faces = normals.map((nRaw) => {
    const nLen = Math.hypot(nRaw[0], nRaw[1], nRaw[2]), n = [nRaw[0] / nLen, nRaw[1] / nLen, nRaw[2] / nLen];
    const scored = verts.map((v, idx) => ({ idx, v, d: v[0] * n[0] + v[1] * n[1] + v[2] * n[2] })).sort((a, b) => b.d - a.d).slice(0, 5);
    const ref = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = [n[1] * ref[2] - n[2] * ref[1], n[2] * ref[0] - n[0] * ref[2], n[0] * ref[1] - n[1] * ref[0]];
    const uLen = Math.hypot(u[0], u[1], u[2]); u[0] /= uLen; u[1] /= uLen; u[2] /= uLen;
    const w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    scored.sort((a, b) => Math.atan2(a.v[0] * w[0] + a.v[1] * w[1] + a.v[2] * w[2], a.v[0] * u[0] + a.v[1] * u[1] + a.v[2] * u[2]) - Math.atan2(b.v[0] * w[0] + b.v[1] * w[1] + b.v[2] * w[2], b.v[0] * u[0] + b.v[1] * u[1] + b.v[2] * u[2]));
    return scored.map((x) => x.idx);
  });
  return { verts, faces };
})();

function buildPolyhedronMesh(sides) {
  if (sides === 20) return { verts: D20_VERTS, faces: D20_FACES };
  if (sides === 12) return D12_MESH;
  if (sides === 4) return { verts: [[0, 1.02, 0], [0.96, -0.55, 0], [-0.48, -0.55, 0.83], [-0.48, -0.55, -0.83]], faces: [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]] };
  if (sides === 6) { const r = 0.76; return { verts: [[-r, -r, -r], [r, -r, -r], [r, r, -r], [-r, r, -r], [-r, -r, r], [r, -r, r], [r, r, r], [-r, r, r]], faces: [[4, 5, 6, 7], [1, 0, 3, 2], [5, 1, 2, 6], [0, 4, 7, 3], [7, 6, 2, 3], [0, 1, 5, 4]] }; }
  if (sides === 8) return { verts: [[0, 1.05, 0], [0.98, 0, 0], [0, 0, 0.98], [-0.98, 0, 0], [0, 0, -0.98], [0, -1.05, 0]], faces: [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [5, 2, 1], [5, 3, 2], [5, 4, 3], [5, 1, 4]] };
  if (sides === 10) {
    const verts = [[0, 1.02, 0]], ringA = [], ringB = [];
    for (let i = 0; i < 5; i++) {
      const a1 = (i * 2 * Math.PI) / 5, a2 = ((i + 0.5) * 2 * Math.PI) / 5;
      ringA.push(verts.length); verts.push([Math.cos(a1) * 0.92, 0.11, Math.sin(a1) * 0.92]);
      ringB.push(verts.length); verts.push([Math.cos(a2) * 0.92, -0.11, Math.sin(a2) * 0.92]);
    }
    const botIdx = verts.length; verts.push([0, -1.02, 0]);
    const faces = [];
    for (let i = 0; i < 5; i++) { const ni = (i + 1) % 5; faces.push([0, ringA[i], ringB[i], ringA[ni]], [botIdx, ringB[ni], ringA[ni], ringB[i]]); }
    return { verts, faces };
  }
  return { verts: D20_VERTS, faces: D20_FACES };
}

function rot3(p, rx, ry, rz) {
  const [x, y, z] = p, cy = Math.cos(ry), sy = Math.sin(ry), x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
  const cx = Math.cos(rx), sx = Math.sin(rx), y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
  const cz = Math.cos(rz), sz = Math.sin(rz);
  return [x1 * cz - y2 * sz, x1 * sz + y2 * cz, z2];
}

function drawPolyhedronOnCanvas(canvas, sides, valueText, rx, ry, rz = 0, settled = false, scaleFactor = 1, tone = 'normal') {
  if (!canvas) return;
  const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height, cx = w / 2;
  const baseScale = h < 90 ? 52 : Math.min(52, Math.floor(h * 0.36)), cy = h / 2 + (scaleFactor < 0.6 ? 0 : 1), scale = baseScale * scaleFactor;
  const { verts, faces } = buildPolyhedronMesh(sides);
  ctx.clearRect(0, 0, w, h);
  if (scaleFactor >= 0.7) {
    const glowColor = tone === 'crit' ? 'rgba(16, 185, 129, 0.34)' : (tone === 'fumble' ? 'rgba(244, 63, 94, 0.32)' : (settled ? 'rgba(251, 191, 36, 0.28)' : 'rgba(139, 92, 246, 0.24)'));
    const glowR = Math.round(scale * 1.48), glow = ctx.createRadialGradient(cx, cy + 2, 6, cx, cy + 2, glowR);
    glow.addColorStop(0, glowColor); glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy + 2, glowR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)'; ctx.beginPath(); ctx.ellipse(cx, cy + Math.round(scale * 1.05), Math.round(scale * 0.8), 7.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  const proj = verts.map((v) => { const r = rot3(v, rx, ry, rz), persp = 3.4 / (3.4 - r[2]); return { sx: cx + r[0] * scale * persp, sy: cy - r[1] * scale * persp, z: r[2], raw: r }; });
  const ordered = faces.map((idxArr) => {
    const pts = idxArr.map((i) => proj[i]), avgZ = pts.reduce((s, p) => s + p.z, 0) / pts.length;
    const u = [pts[1].raw[0] - pts[0].raw[0], pts[1].raw[1] - pts[0].raw[1], pts[1].raw[2] - pts[0].raw[2]];
    const v = [pts[2].raw[0] - pts[0].raw[0], pts[2].raw[1] - pts[0].raw[1], pts[2].raw[2] - pts[0].raw[2]];
    const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0], nLen = Math.hypot(nx, ny, nz) || 1;
    return { pts, avgZ, facing: Math.abs(nz / nLen) };
  }).sort((a, b) => a.avgZ - b.avgZ);

  ordered.forEach((f) => {
    const depthBoost = Math.max(0, Math.min(1, (f.avgZ + 1) * 0.5)), light = Math.max(0.18, Math.min(1, 0.35 + f.facing * 0.45 + depthBoost * 0.25));
    const grad = ctx.createLinearGradient(cx, cy - 45 * scaleFactor, cx, cy + 45 * scaleFactor);
    grad.addColorStop(0, settled ? `rgba(82, 65, 134, ${0.38 + light * 0.38})` : `rgba(92, 74, 145, ${0.34 + light * 0.34})`);
    grad.addColorStop(1, settled ? `rgba(24, 20, 42, ${0.52 + light * 0.30})` : `rgba(28, 23, 46, ${0.48 + light * 0.30})`);
    ctx.beginPath(); f.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy))); ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = tone === 'crit' ? 'rgba(52, 211, 153, 0.85)' : (tone === 'fumble' ? 'rgba(251, 113, 133, 0.85)' : (settled ? 'rgba(251, 191, 36, 0.78)' : 'rgba(214, 196, 255, 0.44)'));
    ctx.lineWidth = Math.max(0.8, (settled ? 1.45 : 1.1) * scaleFactor); ctx.stroke();
  });

  const badgeR = Math.max(10, Math.round(baseScale * 0.46 * scaleFactor)), badgeGrad = ctx.createRadialGradient(cx, cy - 3 * scaleFactor, 2, cx, cy, badgeR);
  badgeGrad.addColorStop(0, 'rgba(24, 20, 38, 0.94)'); badgeGrad.addColorStop(1, 'rgba(13, 11, 22, 0.88)');
  ctx.beginPath(); ctx.arc(cx, cy, badgeR, 0, Math.PI * 2); ctx.fillStyle = badgeGrad; ctx.fill();
  ctx.strokeStyle = tone === 'crit' ? 'rgba(52, 211, 153, 0.95)' : (tone === 'fumble' ? 'rgba(251, 113, 133, 0.95)' : (settled ? 'rgba(251, 191, 36, 0.95)' : 'rgba(245, 158, 11, 0.55)'));
  ctx.lineWidth = Math.max(1, 1.6 * scaleFactor); ctx.stroke();
  const labelStr = String(valueText ?? `d${sides}`), basePx = Math.round((labelStr.length >= 3 ? 17 : 22) * (scaleFactor < 0.6 ? 0.52 : scaleFactor));
  ctx.font = `700 ${Math.max(10, basePx)}px Cinzel, Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.85)'; ctx.fillText(labelStr, cx + 1, cy + 1);
  ctx.fillStyle = tone === 'crit' ? '#a7f3d0' : (tone === 'fumble' ? '#fecdd3' : (settled ? '#fef3c7' : '#fde68a'));
  ctx.fillText(labelStr, cx, cy);
}

function drawPolyhedronDie(sides, valueText, rx, ry, rz = 0, settled = false, tone = 'normal') {
  drawPolyhedronOnCanvas(document.getElementById('die-canvas'), sides, valueText, rx, ry, rz, settled, 1, tone);
}

function getRiderDieCount(rd) { return (!rd || rd.flat > 0) ? 0 : Math.max(1, (Number(rd.count) || 1) * (state.isCritDamageOverlay ? 2 : 1)); }
function syncRiderTotal(rd) {
  if (!rd) return;
  if (rd.flat > 0) { rd.total = rd.armed ? Number(rd.flat) : null; return; }
  const need = getRiderDieCount(rd);
  if (!Array.isArray(rd.rolls) || rd.rolls.length !== need) rd.rolls = Array(need).fill(null);
  rd.total = (rd.armed && rd.rolls.every((v) => v !== null)) ? rd.rolls.reduce((a, b) => a + Number(b), 0) : null;
}

function syncMainPoolAggregate() {
  const isAdv = state.dieSides === 20 && state.rollMode !== 'normal' && state.diceCount === 1;
  const need = isAdv ? (state.rollMode === 'super_advantage' ? 3 : 2) : Math.max(1, Number(state.diceCount) || 1);
  if (!Array.isArray(state.rollPool) || state.rollPool.length !== need || state.rollPool.some((v) => v === null || v === undefined)) { state.lastRoll = null; return false; }
  state.lastRoll = isAdv ? (state.rollMode === 'disadvantage' ? Math.min(...state.rollPool) : Math.max(...state.rollPool)) : state.rollPool.reduce((s, n) => s + Number(n), 0);
  return true;
}

function getRollDieSteps() {
  const steps = [], isAdv = state.dieSides === 20 && state.rollMode !== 'normal' && state.diceCount === 1;
  const mainNeed = isAdv ? (state.rollMode === 'super_advantage' ? 3 : 2) : Math.max(1, Number(state.diceCount) || 1);
  if (!Array.isArray(state.rollPool) || state.rollPool.length !== mainNeed) state.rollPool = Array(mainNeed).fill(null);
  const shortSkillTag = (state.skillLabel || 'Die').replace(/^\[Roll\s*\d+\/\d+\]\s*/i, '').replace(/\s*(?:Check|Saving\s*Throw|Damage|Attack)$/i, '').trim().slice(0, 12) || `d${state.dieSides}`;
  for (let i = 0; i < mainNeed; i++) {
    const stepLbl = mainNeed > 1 ? `${shortSkillTag} d${state.dieSides} (${i + 1}/${mainNeed})` : (state.skillLabel || `d${state.dieSides}`);
    steps.push({ key: `main_${i}`, kind: 'main', index: i, sides: state.dieSides, label: stepLbl, shortTag: mainNeed > 1 ? `d${state.dieSides} #${i + 1}` : shortSkillTag, value: state.rollPool[i] ?? null });
  }
  (state.activeRiders || []).forEach((rd, rIdx) => {
    syncRiderTotal(rd);
    if (!rd.armed || rd.flat > 0) return;
    const need = getRiderDieCount(rd);
    for (let dIdx = 0; dIdx < need; dIdx++) {
      steps.push({ key: `rd_${rIdx}_${dIdx}`, kind: 'rider', rIdx, dIdx, sides: Math.max(2, Number(rd.sides) || 6), label: need > 1 ? `${rd.name} d${rd.sides} (${dIdx + 1}/${need})` : `${rd.name} (d${rd.sides})`, shortTag: need > 1 ? `${rd.name} #${dIdx + 1}` : rd.name, value: rd.rolls[dIdx] ?? null });
    }
  });
  const activeBonusSides = state.armedManeuver ? Number(state.armedManeuver.dieSides || 8) : Number(state.bonusDieSides || 0);
  if (activeBonusSides > 0) {
    const bName = state.armedManeuver ? state.armedManeuver.name.replace(/\s+(?:Attack|Strike)$/i, '') : 'Bonus';
    steps.push({ key: 'bonus_0', kind: 'bonus', sides: activeBonusSides, label: `${bName} (d${activeBonusSides})`, shortTag: bName, value: state.bonusRoll ?? null });
  }
  return steps;
}

function getNextPendingDieStep() { return getRollDieSteps().find((s) => s.value === null || s.value === undefined) || null; }
function areAllDiceRolled() { const s = getRollDieSteps(); return s.length > 0 && s.every((x) => x.value !== null && x.value !== undefined); }
function getRawDieTone(sides = state.dieSides, val = state.lastRoll) {
  if (val === null || val === undefined || Number(sides) !== 20) return 'normal';
  return Number(val) === 20 ? 'crit' : (Number(val) === 1 ? 'fumble' : 'normal');
}

function getCenterCanvasDisplayState() {
  if (state.rollStepReveal) return { sides: state.rollStepReveal.sides, text: String(state.rollStepReveal.value), settled: true, tone: state.rollStepReveal.tone || 'normal' };
  const nextStep = getNextPendingDieStep();
  if (nextStep) return { sides: nextStep.sides, text: `d${nextStep.sides}`, settled: false, tone: 'normal' };
  const effTotal = computeEffectiveTotal();
  if (effTotal !== null) return { sides: state.dieSides, text: String(effTotal), settled: true, tone: getRawDieTone() };
  if (state.lastCompletedStep) return { sides: state.lastCompletedStep.sides, text: String(state.lastCompletedStep.value), settled: true, tone: state.lastCompletedStep.tone || 'normal' };
  return { sides: state.dieSides, text: state.lastRoll !== null ? String(state.lastRoll) : `d${state.dieSides}`, settled: state.lastRoll !== null, tone: getRawDieTone() };
}

function startDieIdleLoop() {
  if (dieIdleFrame || isRollingAnim) return;
  const tick = () => {
    if (isRollingAnim || state.rollStepReveal || !getNextPendingDieStep() || document.getElementById('roll-overlay').classList.contains('hidden')) { dieIdleFrame = null; return; }
    dieIdleAngle += 0.012;
    const disp = getCenterCanvasDisplayState();
    drawPolyhedronDie(disp.sides, disp.text, 0.36 + Math.sin(dieIdleAngle * 0.7) * 0.14, dieIdleAngle, Math.cos(dieIdleAngle * 0.5) * 0.08, false, 'normal');
    dieIdleFrame = requestAnimationFrame(tick);
  };
  dieIdleFrame = requestAnimationFrame(tick);
}
function stopDieIdleLoop() { if (dieIdleFrame) { cancelAnimationFrame(dieIdleFrame); dieIdleFrame = null; } }

function extractBonusDieSidesFromText(text) { const m = String(text || '').match(/\b1?d(4|6|8|10|12)\b/i); return m ? Number(m[1]) : 0; }
function parseManeuverOptionsFromCharMd(md) {
  if (!md) return [];
  const out = [], seen = new Set();
  const add = (name, dieSides, effect, saveStat, saveDc) => { const k = name.toLowerCase(); if (!name || seen.has(k)) return; seen.add(k); out.push({ name, dieSides, effect: effect || '', saveStat: saveStat || '', saveDc: Number(saveDc) || 0 }); };
  const sec = md.match(/#{2,3}\s*[^\n]*Maneuvers?[^\n]*\n([\s\S]*?)(?=\n#{1,3}\s|$)/i), lineVal = extractStatValue(md, 'Maneuvers'), blob = [sec ? sec[1] : '', lineVal || ''].filter(Boolean).join('\n');
  const rx = /\b(Trip\s+Attack|Menacing\s+Attack|Goading\s+Attack|Disarming\s+Attack|Pushing\s+Attack|Precision\s+Attack|Riposte|Sweeping\s+Attack|Distracting\s+Strike)\b(?:\s*\(([^)]*)\))?/gi;
  let m;
  while ((m = rx.exec(blob)) !== null) {
    const name = m[1].replace(/\s+/g, ' ').trim(), dieSides = extractBonusDieSidesFromText(m[2] || '') || 8;
    let effect = '', saveStat = '', saveDc = 0;
    if (/trip/i.test(name)) { effect = 'Prone'; saveStat = 'STR'; saveDc = 13; }
    else if (/menacing/i.test(name)) { effect = 'Frightened'; saveStat = 'WIS'; saveDc = 13; }
    else if (/goading/i.test(name)) { effect = 'Goaded'; saveStat = 'WIS'; saveDc = 13; }
    else if (/pushing/i.test(name)) { effect = 'Pushed 15 ft'; saveStat = 'STR'; saveDc = 13; }
    else if (/disarming/i.test(name)) { effect = 'Disarmed'; saveStat = 'STR'; saveDc = 13; }
    add(name, dieSides, effect, saveStat, saveDc);
  }
  return out.slice(0, 4);
}
function getSuperiorityResource() { return (state.parsedChar?.resources || []).find((r) => /superiority|maneuver/i.test(r.name)) || null; }

function initRidersForRoll(purpose = 'other', actionText = '') {
  const md = getCombinedCharacterMarkdown(), list = [], activeTxt = `${state.concentrationSpell || ''} ${(state.activeConditions || []).join(' ')} ${actionText}`;
  if (/\bhealing\b|\bpotion\b|\bsecond\s*wind\b/i.test(`${state.skillLabel} ${actionText}`)) { state.activeRiders = []; return; }
  const econ = ensureCombatEconomy();
  if (purpose === 'damage') {
    const sneakDice = parseSneakAttackDice(md), prof = getProficiencyBonus(), lvl = getCharacterLevel();
    const isSpellSaveDmg = !state.chainedAttack && /\b(toll\s*the\s*dead|burning\s*hands|fireball|scorching\s*ray)\b/i.test(`${state.skillLabel} ${actionText}`);
    if (!isSpellSaveDmg) {
      const hexCastThisTurn = /\bhex\b/i.test(actionText || ''), hexConc = /\bhex\b/i.test(state.concentrationSpell || '');
      if (/\bhex\b/i.test(md.replace(/\bhexblade/gi, '')) || hexConc || hexCastThisTurn) list.push({ id: 'hex', name: 'Hex', count: 1, sides: 6, flat: 0, label: '+1d6', armed: hexConc || hexCastThisTurn, total: null, rolls: null });
      if (sneakDice > 0 && !econ.sneakAttackUsedThisTurn) {
        const hadAdv = Boolean(state.chainedAttack && (state.chainedAttack.mode === 'advantage' || state.chainedAttack.mode === 'super_advantage')) || targetHasAdvantageCondition() || hasHiddenCondition();
        list.push({ id: 'sneak', name: 'Sneak Attack', count: sneakDice, sides: 6, flat: 0, label: `+${sneakDice}d6`, armed: hadAdv, total: null, rolls: null });
      }
      if (/\bhexblade'?s?\s*curse\b/i.test(md) || /\bhexblade'?s?\s*curse\b/i.test(actionText || '')) {
        const en = getPrimaryEnemyObj(), isCursed = Boolean((en && /\bcursed\b/i.test(en.status || '')) || /\bhexblade'?s?\s*curse\b/i.test(actionText || ''));
        list.push({ id: 'curse', name: 'Curse', count: 0, sides: 0, flat: prof, label: `+${prof}`, armed: isCursed, total: isCursed ? prof : null, rolls: null });
      }
      if (/\bwrathful\s*smite\b/i.test(md)) list.push({ id: 'smite', name: 'Wrathful Smite', count: 1, sides: 6, flat: 0, label: '+1d6', armed: /\bwrathful\s*smite\b/i.test(`${state.chainedAttack?.label || ''} ${actionText}`), total: null, rolls: null });
      const boomingActive = /\bbooming\s*blade\b/i.test(state.chainedAttack?.label || '') || (!econ.boomingBladeUsedThisTurn && /\bbooming\s*blade\b/i.test(actionText || ''));
      if (lvl >= 5 && boomingActive) { const bbDice = lvl >= 17 ? 3 : lvl >= 11 ? 2 : 1; list.push({ id: 'booming', name: 'Booming Blade', count: bbDice, sides: 8, flat: 0, label: `+${bbDice}d8`, armed: true, total: null, rolls: null }); }
    }
  } else {
    if ((purpose === 'skill' || purpose === 'initiative' || purpose === 'other') && /\bguidance\b/i.test(`${md} ${activeTxt}`)) list.push({ id: 'guidance', name: 'Guidance', count: 1, sides: 4, flat: 0, label: '+1d4', armed: /\bguidance\b/i.test(activeTxt), total: null, rolls: null });
    if ((purpose === 'attack' || purpose === 'save') && /\bbless\b/i.test(`${md} ${activeTxt}`)) list.push({ id: 'bless', name: 'Bless', count: 1, sides: 4, flat: 0, label: '+1d4', armed: /\bbless\b/i.test(activeTxt), total: null, rolls: null });
    if (purpose === 'save' && /\bresistance\b/i.test(`${md} ${activeTxt}`)) list.push({ id: 'resistance', name: 'Resistance', count: 1, sides: 4, flat: 0, label: '+1d4', armed: /\bresistance\b/i.test(activeTxt), total: null, rolls: null });
  }
  list.forEach(syncRiderTotal);
  state.activeRiders = list;
}

function scheduleFastRollIfReady() {
  if (!state.fastRoll || !areAllDiceRolled() || state.rollStepReveal) return;
  document.getElementById('die-sub').textContent = `${document.getElementById('die-sub').textContent} · Auto-submitting...`;
  if (state.fastRollTimer) clearTimeout(state.fastRollTimer);
  state.fastRollTimer = setTimeout(() => { state.fastRollTimer = null; if (!document.getElementById('roll-overlay').classList.contains('hidden') && areAllDiceRolled() && !isRollingAnim) commitRollResult(); }, 2500);
}

function renderEquationTray() {
  const tray = document.getElementById('roll-equation-tray'); if (!tray) return;
  const steps = getRollDieSteps(), nextStep = getNextPendingDieStep(), activeKey = state.rollStepReveal ? '' : (nextStep?.key || ''), popKey = state.justFilledStepKey || '';
  const isAdvDis = state.dieSides === 20 && state.rollMode !== 'normal' && state.diceCount === 1;
  const mainSteps = steps.filter((s) => s.kind === 'main'), riderSteps = steps.filter((s) => s.kind === 'rider'), bonusSteps = steps.filter((s) => s.kind === 'bonus');
  const allMainDone = mainSteps.every((s) => s.value !== null), chunks = [], miniQueue = [], addOp = (sym) => chunks.push(`<span class="text-xs font-bold text-amber-400/80 px-0.5">${sym}</span>`);
  const shortSkillTag = (state.skillLabel || 'Die').replace(/^\[Roll\s*\d+\/\d+\]\s*/i, '').replace(/\s*(?:Check|Saving\s*Throw|Damage|Attack)$/i, '').trim().slice(0, 11) || 'Die';

  const makeMiniDieCard = (step, labelText, keptState = 'normal') => {
    const isActive = step.key === activeKey, isPop = step.key === popKey, cid = `eq_${step.key}`;
    miniQueue.push({ id: cid, sides: step.sides, text: step.value !== null ? String(step.value) : `d${step.sides}`, settled: step.value !== null });
    const boxCls = isActive ? 'bg-amber-500/20 border-amber-300 ring-1 ring-amber-300 animate-pulse cursor-pointer'
      : keptState === 'kept' ? 'bg-emerald-950/30 border-emerald-400/80'
      : keptState === 'drop' ? 'bg-black/35 border-stone-700 opacity-45 line-through'
      : step.value !== null ? 'bg-black/35 border-amber-400/70' : 'bg-black/35 border-stone-700 opacity-75';
    const subCls = isActive ? 'text-amber-200' : keptState === 'kept' ? 'text-emerald-300' : keptState === 'drop' ? 'text-stone-400' : 'text-amber-200';
    return `<div ${isActive ? 'data-eq-active="1"' : ''} class="flex flex-col items-center px-1.5 py-1 rounded-xl border transition ${boxCls} ${isPop ? 'animate-bonus-pop' : ''}"><canvas id="${cid}" width="40" height="40" class="block"></canvas><span class="text-[9px] font-semibold ${subCls}">${escapeHtml(labelText)}</span></div>`;
  };

  if (isAdvDis) {
    let keptUsed = false;
    chunks.push(`<div class="flex items-center gap-1">${mainSteps.map((st, idx) => { const isKept = allMainDone && !keptUsed && st.value === state.lastRoll; if (isKept) keptUsed = true; return makeMiniDieCard(st, st.value !== null ? (allMainDone ? (isKept ? 'Kept' : 'Drop') : `#${idx + 1}`) : `d20 #${idx + 1}`, allMainDone ? (isKept ? 'kept' : 'drop') : 'normal'); }).join('')}</div>`);
  } else if (mainSteps.length > 1) {
    chunks.push(`<div class="flex flex-wrap items-center justify-center gap-1">${mainSteps.map((st, idx) => makeMiniDieCard(st, `d${st.sides} #${idx + 1}`)).join('<span class="text-[11px] font-bold text-amber-400/70 self-center">+</span>')}</div>`);
  } else if (mainSteps[0]) chunks.push(makeMiniDieCard(mainSteps[0], shortSkillTag));

  if (state.modifier !== 0 || state.dc > 0 || state.isAttackRoll || state.dieSides === 20) {
    addOp(state.modifier < 0 ? '-' : '+');
    const modTag = state.isAttackRoll ? 'Atk Mod' : (state.dieSides === 20 ? `${shortSkillTag} Mod` : 'Mod');
    chunks.push(`<div class="px-2 py-1 rounded-xl bg-black/35 border border-stone-700 text-center"><div class="font-display text-xs font-bold text-amber-300">${state.modifier >= 0 ? `+${state.modifier}` : state.modifier}</div><div class="text-[9px] text-stone-400">${escapeHtml(modTag)}</div></div>`);
  }
  (state.activeRiders || []).filter((r) => r.armed && r.flat > 0).forEach((rd) => {
    addOp('+');
    chunks.push(`<div class="px-2 py-1 rounded-xl bg-violet-950/35 border border-violet-400/50 text-center"><div class="font-display text-xs font-bold text-violet-200">+${rd.flat}</div><div class="text-[9px] text-violet-300">${escapeHtml(rd.name)}</div></div>`);
  });
  riderSteps.forEach((st) => { addOp('+'); chunks.push(makeMiniDieCard(st, st.shortTag)); });
  bonusSteps.forEach((st) => { addOp('+'); chunks.push(makeMiniDieCard(st, st.shortTag)); });
  addOp('=');
  const allDone = areAllDiceRolled(), totalDisplay = allDone ? String(computeEffectiveTotal()) : '?';
  chunks.push(`<div class="px-2.5 py-1 rounded-xl ${allDone ? 'bg-amber-500/20 border-amber-400 animate-bonus-pop' : 'bg-black/35 border-stone-700'} border text-center"><div class="font-display text-sm font-bold ${allDone ? 'text-amber-200' : 'text-stone-400'}">${totalDisplay}</div><div class="text-[9px] ${allDone ? 'text-amber-300' : 'text-stone-500'} font-semibold">Final</div></div>`);

  tray.innerHTML = chunks.join(''); tray.classList.remove('hidden');
  miniQueue.forEach((m) => drawPolyhedronOnCanvas(document.getElementById(m.id), m.sides, m.text, 0.34, 0.48, 0, m.settled, 0.38));
  tray.querySelectorAll('[data-eq-active="1"]').forEach((el) => el.addEventListener('click', triggerDieRoll));
  state.justFilledStepKey = '';
}

function renderCombatRidersTray() {
  const tray = document.getElementById('combat-riders-tray'); if (!tray) return;
  if (!Array.isArray(state.activeRiders) || state.activeRiders.length === 0) { tray.innerHTML = ''; return; }
  tray.innerHTML = state.activeRiders.map((rd, idx) => {
    syncRiderTotal(rd);
    const effDice = getRiderDieCount(rd), lblText = rd.flat > 0 ? rd.label : `+${effDice}d${rd.sides}`, valNote = rd.armed && rd.total !== null ? ` (${rd.total})` : '';
    return `<button type="button" data-rider-idx="${idx}" class="rider-card-btn flex items-center gap-1.5 px-2 py-1.5 rounded-xl border shadow-md transition cursor-pointer ${rd.armed ? 'bg-gradient-to-b from-violet-500/30 to-violet-950/60 border-violet-300 text-violet-100 ring-1 ring-violet-300/70' : 'bg-gradient-to-b from-[#231e31] to-[#161320] border-stone-600/80 hover:border-violet-400 text-stone-300'}"><span class="font-display text-xs font-bold ${rd.armed ? 'text-violet-200' : 'text-amber-300'}">${escapeHtml(lblText)}</span><span class="text-[10px] font-medium">${escapeHtml(rd.name)}${escapeHtml(valNote)}</span></button>`;
  }).join('');
  tray.querySelectorAll('.rider-card-btn').forEach((btn) => btn.addEventListener('click', () => {
    if (isRollingAnim) return;
    const rd = state.activeRiders[Number(btn.dataset.riderIdx)]; if (!rd) return;
    cancelRollTransitionTimer(); rd.armed = !rd.armed; rd.rolls = rd.flat > 0 ? null : Array(getRiderDieCount(rd)).fill(null);
    syncRiderTotal(rd); updateRollReadout();
  }));
}

function renderManeuverCardsTray() {
  const tray = document.getElementById('maneuver-cards-tray'); if (!tray) return;
  const isAttackLike = Boolean(state.isAttackRoll) || /\b(attack|strike|slash|javelin|longsword|shortsword|greatsword|dagger|rapier|axe|mace|bow|crossbow)\b/i.test(`${state.skillLabel} ${state.rollDisplayName}`);
  const supRes = getSuperiorityResource(), maneuvers = parseManeuverOptionsFromCharMd(getCombinedCharacterMarkdown());
  if (!isAttackLike || !supRes || Number(supRes.cur) <= 0 || maneuvers.length === 0) { tray.innerHTML = ''; return; }
  const defaultSides = maneuvers[0].dieSides || 8;
  tray.innerHTML = maneuvers.map((man, idx) => {
    const sides = man.dieSides || defaultSides, active = state.armedManeuver && state.armedManeuver.name === man.name, shortName = man.name.replace(/\s+(?:Attack|Strike)$/i, '');
    return `<button type="button" data-man-idx="${idx}" class="maneuver-card-btn flex items-center gap-1.5 px-2 py-1.5 rounded-xl border shadow-md transition cursor-pointer ${active ? 'bg-gradient-to-b from-amber-500/30 to-amber-950/50 border-amber-300 text-amber-100 ring-1 ring-amber-300/70' : 'bg-gradient-to-b from-[#231e31] to-[#161320] border-amber-500/40 hover:border-amber-400 text-amber-200'}"><span class="font-display text-xs font-bold text-amber-300">+1d${sides}</span><span class="h-3 w-px bg-amber-500/30"></span><span class="text-[10px] font-medium">${escapeHtml(shortName)}</span></button>`;
  }).join('');
  tray.querySelectorAll('.maneuver-card-btn').forEach((btn) => btn.addEventListener('click', () => {
    if (isRollingAnim) return;
    const man = maneuvers[Number(btn.dataset.manIdx)]; if (!man) return;
    cancelRollTransitionTimer();
    if (state.armedManeuver && state.armedManeuver.name === man.name) { state.armedManeuver = null; state.bonusDieSides = 0; state.bonusRoll = null; }
    else { state.armedManeuver = { ...man, resName: supRes.name }; state.bonusDieSides = man.dieSides || defaultSides; state.bonusRoll = null; }
    syncBonusDieUI(); updateRollReadout();
  }));
}

function updateDcHeaderUI() {
  const kickerEl = document.getElementById('dc-kicker'), valEl = document.getElementById('dc-value');
  if (!kickerEl || !valEl) return;
  if (state.dc > 0) { kickerEl.textContent = state.isAttackRoll ? 'Target Armor Class' : 'Difficulty Class'; valEl.textContent = String(state.dc); valEl.classList.remove('hidden'); }
  else { kickerEl.textContent = state.rollSubtitle || 'Roll Target'; valEl.textContent = ''; valEl.classList.add('hidden'); }
}

function updateFloatingTotalUI(total, stepStatusText = '') {
  const floatEl = document.getElementById('roll-floating-total'); if (!floatEl) return;
  if (total === null || total === undefined) {
    floatEl.className = 'mb-0.5 min-h-[26px] flex items-center justify-center px-3 py-0.5 rounded-full border border-stone-700/80 bg-black/30 font-display text-xs font-bold tracking-wide text-stone-300';
    floatEl.textContent = stepStatusText || 'Ready to Roll'; return;
  }
  const tone = getRawDieTone();
  let cls = 'mb-0.5 min-h-[26px] flex items-center justify-center px-3.5 py-0.5 rounded-full border shadow-lg font-display text-xs font-bold tracking-wide bg-amber-500/20 border-amber-400/75 text-amber-100', tag = '';
  if (tone === 'crit') { cls = 'mb-0.5 min-h-[26px] flex items-center justify-center px-3.5 py-0.5 rounded-full border shadow-lg font-display text-xs font-bold tracking-wide bg-emerald-500/25 border-emerald-300 text-emerald-100'; tag = ' · NAT 20!'; }
  else if (tone === 'fumble') { cls = 'mb-0.5 min-h-[26px] flex items-center justify-center px-3.5 py-0.5 rounded-full border shadow-lg font-display text-xs font-bold tracking-wide bg-rose-500/25 border-rose-400 text-rose-100'; tag = ' · NAT 1!'; }
  else if (state.dc > 0) {
    if (state.isAttackRoll) {
      const hit = Number(total) >= Number(state.dc);
      cls = hit ? 'mb-0.5 min-h-[26px] flex items-center justify-center px-3.5 py-0.5 rounded-full border shadow-lg font-display text-xs font-bold tracking-wide bg-emerald-500/20 border-emerald-400/75 text-emerald-100' : 'mb-0.5 min-h-[26px] flex items-center justify-center px-3.5 py-0.5 rounded-full border shadow-lg font-display text-xs font-bold tracking-wide bg-rose-500/20 border-rose-400/75 text-rose-100';
      tag = hit ? ' · HIT' : ' · MISS';
    } else {
      const tier = resolveSkillRollTierSafe(total, state.dc, state.lastRoll, state.dieSides);
      cls = (tier.key === 'crit' || tier.key === 'clean') ? 'mb-0.5 min-h-[26px] flex items-center justify-center px-3.5 py-0.5 rounded-full border shadow-lg font-display text-xs font-bold tracking-wide bg-emerald-500/20 border-emerald-400/75 text-emerald-100'
        : tier.key === 'costly' ? 'mb-0.5 min-h-[26px] flex items-center justify-center px-3.5 py-0.5 rounded-full border shadow-lg font-display text-xs font-bold tracking-wide bg-amber-500/25 border-amber-400 text-amber-100'
        : 'mb-0.5 min-h-[26px] flex items-center justify-center px-3.5 py-0.5 rounded-full border shadow-lg font-display text-xs font-bold tracking-wide bg-rose-500/20 border-rose-400/75 text-rose-100';
      tag = ` · ${tier.short}`;
    }
  }
  floatEl.className = cls; floatEl.textContent = `Final Total: ${total}${tag}`;
}

function resolveSkillRollTierSafe(total, dc, rawDie, sides) {
  if (typeof getSkillRollTier === 'function') return getSkillRollTier(total, dc, rawDie, sides);
  const t = Number(total) || 0, target = Number(dc) || 0;
  if (Number(sides) === 20 && Number(rawDie) === 20) return { key: 'crit', short: 'NAT 20!', banner: 'CRITICAL SUCCESS!' };
  if (Number(sides) === 20 && Number(rawDie) === 1) return { key: 'fail', short: 'NAT 1!', banner: 'CRITICAL FAILURE' };
  if (t >= target) return { key: 'clean', short: 'PASS', banner: 'SUCCESS!' };
  if (target > 0 && t >= target - 2) return { key: 'costly', short: 'CLOSE', banner: 'COSTLY / NARROW MISS' };
  return { key: 'fail', short: 'FAIL', banner: 'FAILURE' };
}

function updateRollOutcomeBanner(total) {
  const banner = document.getElementById('roll-outcome-banner'); if (!banner) return;
  if (total === null || total === undefined || state.dc <= 0) { banner.classList.add('hidden'); banner.textContent = ''; return; }
  if (state.isAttackRoll) {
    const hit = Number(total) >= Number(state.dc);
    banner.textContent = hit ? `HIT! (${total} vs AC ${state.dc})` : `MISS (${total} vs AC ${state.dc})`;
    banner.className = hit ? 'mt-2 px-3 py-1 rounded-lg border text-xs font-semibold tracking-wide bg-emerald-500/20 border-emerald-400/60 text-emerald-200' : 'mt-2 px-3 py-1 rounded-lg border text-xs font-semibold tracking-wide bg-rose-500/20 border-rose-400/60 text-rose-200';
  } else {
    const tier = resolveSkillRollTierSafe(total, state.dc, state.lastRoll, state.dieSides);
    banner.textContent = `${tier.banner} (${total} vs DC ${state.dc})`;
    banner.className = (tier.key === 'crit' || tier.key === 'clean') ? 'mt-2 px-3 py-1 rounded-lg border text-xs font-semibold tracking-wide bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
      : tier.key === 'costly' ? 'mt-2 px-3 py-1 rounded-lg border text-xs font-semibold tracking-wide bg-amber-500/20 border-amber-400/70 text-amber-200'
      : 'mt-2 px-3 py-1 rounded-lg border text-xs font-semibold tracking-wide bg-rose-500/20 border-rose-400/60 text-rose-200';
  }
  banner.classList.remove('hidden');
}

function computeEffectiveTotal() {
  if (!areAllDiceRolled() || state.lastRoll === null) return null;
  const ridersSum = (state.activeRiders || []).reduce((s, rd) => s + (rd.armed && rd.total !== null ? Number(rd.total) : 0), 0);
  return Number(state.lastRoll) + (Number(state.modifier) || 0) + (state.bonusDieSides > 0 && state.bonusRoll !== null ? Number(state.bonusRoll) : 0) + ridersSum;
}

function syncBonusDieUI() {
  const sel = document.getElementById('bonus-die-select'), rollBtn = document.getElementById('btn-roll-bonus-die'), resEl = document.getElementById('bonus-die-result');
  if (!sel || !rollBtn || !resEl) return;
  const activeSides = state.armedManeuver ? Number(state.armedManeuver.dieSides || 8) : Number(state.bonusDieSides || 0);
  sel.value = state.armedManeuver ? '0' : String(activeSides); sel.classList.toggle('text-amber-300', activeSides > 0); sel.classList.toggle('text-stone-300', activeSides <= 0);
  if (activeSides > 0) { rollBtn.classList.remove('hidden'); rollBtn.textContent = state.bonusRoll !== null ? 'Reroll' : 'Roll'; } else { rollBtn.classList.add('hidden'); state.bonusRoll = null; }
  if (activeSides > 0 && state.bonusRoll !== null) { resEl.textContent = state.armedManeuver ? `${state.armedManeuver.name.replace(/\s+(?:Attack|Strike)$/i, '')}: +${state.bonusRoll}` : `+${state.bonusRoll}`; resEl.classList.remove('hidden'); }
  else { resEl.classList.add('hidden'); resEl.textContent = ''; }
}
function syncFastRollUI() { const chk = document.getElementById('chk-fast-roll'); if (chk) chk.checked = Boolean(state.fastRoll); }

function updateRollReadout() {
  document.getElementById('overlay-label').textContent = state.rollDisplayName || state.skillLabel;
  document.getElementById('overlay-subtitle').textContent = state.rollSubtitle || 'Skill Check';
  syncDiceSfxUI();
  const modeBanner = document.getElementById('roll-mode-banner'), toolPill = document.getElementById('roll-tool-pill');
  if (modeBanner) {
    if (state.dieSides === 20 && state.rollMode !== 'normal') {
      const isDis = state.rollMode === 'disadvantage', rsn = state.rollModeReason ? ` · ${state.rollModeReason}` : '';
      modeBanner.textContent = isDis ? `▼ DISADVANTAGE${rsn}` : (state.rollMode === 'super_advantage' ? `▲ 3d20 ADV${rsn}` : `▲ ADVANTAGE${rsn}`);
      modeBanner.className = isDis ? 'px-2 py-0.5 rounded-full border text-[10px] font-bold tracking-wider uppercase bg-rose-500/20 border-rose-400/60 text-rose-200' : 'px-2 py-0.5 rounded-full border text-[10px] font-bold tracking-wider uppercase bg-emerald-500/20 border-emerald-400/60 text-emerald-200';
      modeBanner.classList.remove('hidden');
    } else modeBanner.classList.add('hidden');
  }
  if (toolPill) { if (state.rollToolName) { toolPill.textContent = `🔧 ${state.rollToolName}`; toolPill.classList.remove('hidden'); } else toolPill.classList.add('hidden'); }
  const setupEl = document.getElementById('overlay-setup-narration'), qSetup = String(state.rollQueueState?.setupNarration || '').trim();
  if (setupEl) { setupEl.textContent = qSetup; setupEl.classList.toggle('hidden', !qSetup); }
  const stakesEl = document.getElementById('overlay-stakes'), qStakes = state.rollQueueState?.requests?.[state.rollQueueState.currentIndex]?.stakesIfFail || '';
  if (stakesEl) { stakesEl.textContent = qStakes ? `If low/failed: ${qStakes}` : ''; stakesEl.classList.toggle('hidden', !qStakes); }
  document.getElementById('overlay-context-scroll')?.classList.toggle('hidden', !qSetup && !qStakes);

  const chainBanner = document.getElementById('roll-chain-banner');
  if (chainBanner) {
    if (state.chainedAttack) { const caAc = state.chainedAttack.targetAc || state.chainedAttack.dc || getPrimaryEnemyAC(); chainBanner.textContent = `${state.chainedAttack.label}: ${state.chainedAttack.total} vs AC ${caAc} (${state.chainedAttack.isCrit ? 'CRIT!' : 'HIT'})`; chainBanner.classList.remove('hidden'); }
    else if (state.rollQueueState && state.rollQueueState.requests.length > 1) { chainBanner.textContent = `Sequence ${state.rollQueueState.currentIndex + 1}/${state.rollQueueState.requests.length}`; chainBanner.classList.remove('hidden'); }
    else { chainBanner.textContent = ''; chainBanner.classList.add('hidden'); }
  }
  document.querySelectorAll('.die-select').forEach((b) => { const a = Number(b.dataset.die) === state.dieSides; b.className = a ? 'die-select py-1 rounded-md bg-amber-500/20 border border-amber-500/50 text-amber-200 text-[10px] font-semibold' : 'die-select py-1 rounded-md bg-black/35 border border-stone-700/80 text-stone-300 text-[10px] font-medium'; });
  document.querySelectorAll('.mode-select').forEach((b) => { const a = b.dataset.rollMode === state.rollMode; b.className = a ? 'mode-select px-1.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/50 text-amber-200 text-[10px] font-medium' : 'mode-select px-1.5 py-0.5 rounded-md bg-black/35 border border-stone-700/80 text-stone-300 text-[10px]'; });
  document.getElementById('roll-count-value').textContent = `${state.diceCount}d`;
  const modStr = state.modifier >= 0 ? `+${state.modifier}` : String(state.modifier);
  document.getElementById('roll-mod-value').textContent = modStr;
  const bonusCardVal = document.getElementById('bonus-card-val'), bonusCardLabel = document.getElementById('bonus-card-label');
  if (bonusCardVal) bonusCardVal.textContent = modStr;
  if (bonusCardLabel) bonusCardLabel.textContent = state.isAttackRoll ? 'Attack Bonus' : (state.dc > 0 ? `${state.skillLabel} Mod` : 'Roll Modifier');

  renderCombatRidersTray(); renderManeuverCardsTray(); syncBonusDieUI(); syncFastRollUI(); updateDcHeaderUI(); renderEquationTray();

  const steps = getRollDieSteps(), nextStep = getNextPendingDieStep(), allDone = areAllDiceRolled(), remainingCount = steps.filter((s) => s.value === null).length;
  const inspBtn = document.getElementById('btn-use-heroic-inspiration');
  if (inspBtn) inspBtn.classList.toggle('hidden', !(state.heroicInspiration && state.lastRoll !== null && !state.rollStepReveal));
  const rollAllBtn = document.getElementById('btn-roll-all');
  if (rollAllBtn) { rollAllBtn.classList.toggle('hidden', remainingCount <= 1); rollAllBtn.textContent = remainingCount === steps.length ? 'Roll All' : 'Roll Rest'; }

  const sub = document.getElementById('die-sub'), useBtn = document.getElementById('btn-use-roll');
  if (state.rollStepReveal) {
    stopDieIdleLoop(); useBtn.disabled = true;
    updateFloatingTotalUI(null, `Rolled ${state.rollStepReveal.value}!`); updateRollOutcomeBanner(null);
    sub.textContent = `Submitted to equation · Next: ${state.rollStepReveal.nextLabel}`;
    drawPolyhedronDie(state.rollStepReveal.sides, String(state.rollStepReveal.value), 0.28, 0.42, 0, true, state.rollStepReveal.tone || 'normal');
    return;
  }
  if (nextStep) {
    useBtn.disabled = true;
    const stepNum = steps.findIndex((s) => s.key === nextStep.key) + 1;
    updateFloatingTotalUI(null, steps.length > 1 ? `Die ${stepNum}/${steps.length} · ${nextStep.label}` : `Tap die to roll d${nextStep.sides}`);
    updateRollOutcomeBanner(null);
    sub.textContent = `Tap die to roll ${nextStep.label}`;
    drawPolyhedronDie(nextStep.sides, `d${nextStep.sides}`, 0.36, dieIdleAngle, 0, false, 'normal');
    startDieIdleLoop();
    return;
  }
  stopDieIdleLoop(); useBtn.disabled = !allDone;
  const effTotal = computeEffectiveTotal(), disp = getCenterCanvasDisplayState();
  updateFloatingTotalUI(effTotal); updateRollOutcomeBanner(effTotal);
  sub.textContent = steps.length > 1 ? `All ${steps.length} dice rolled · Final Total: ${effTotal}` : `Raw Die: ${state.lastRoll} · Final Total: ${effTotal}`;
  drawPolyhedronDie(disp.sides, disp.text, 0.28, 0.42, 0, true, disp.tone);
}

function openRollModal({ label = 'd20 Check', displayName = '', subtitle = 'Skill Check', mod = 0, dc = 0, sides = 20, diceCount = 1, mode = 'normal', modeReason = '', toolName = '', purpose = 'other', isAttack = false, actionText = '', dmgSpec = null, chainedAttack = null, isCritDamage = false } = {}) {
  isRollingAnim = false; stopDieIdleLoop(); cancelRollTransitionTimer();
  state.lastCompletedStep = null; state.justFilledStepKey = '';
  const isDmgLabel = !isAttack && (isDamageRollLabel(label, purpose, isAttack) || Boolean(chainedAttack));
  state.dieSides = sides; state.diceCount = Math.max(1, Math.min(8, Number(diceCount) || 1)); state.modifier = mod; state.dc = isDmgLabel ? 0 : dc;
  state.isAttackRoll = Boolean(isAttack) && !isDmgLabel; state.isCritDamageOverlay = Boolean(isCritDamage);
  state.skillLabel = label; state.rollDisplayName = displayName || label; state.rollSubtitle = subtitle || (state.isAttackRoll ? 'Attack Roll' : (state.dc > 0 ? 'Skill Check' : 'Ability Roll'));
  state.rollMode = mode; state.rollModeReason = modeReason || ''; state.rollToolName = toolName || '';
  state.lastRoll = null; state.rollPool = null; state.bonusDieSides = 0; state.bonusRoll = null; state.chainedAttack = chainedAttack;
  state.dmgSpec = dmgSpec || (state.isAttackRoll ? extractWeaponDamageForAction(getCombinedCharacterMarkdown(), label, actionText) : null);
  state.armedManeuver = null; state.activeRiders = [];
  initRidersForRoll(isDmgLabel ? 'damage' : (state.isAttackRoll ? 'attack' : purpose), actionText);
  state.rollQueueState = state.rollQueueState ? { ...state.rollQueueState, actionText: actionText || state.rollQueueState.actionText || '' } : { actionText, setupNarration: '', requests: [], currentIndex: 0, results: [] };
  updateRollReadout(); document.getElementById('roll-overlay').classList.remove('hidden'); startDieIdleLoop();
}

function closeRollModal() {
  isRollingAnim = false; stopDieIdleLoop(); cancelRollTransitionTimer();
  if (state.fastRollTimer) { clearTimeout(state.fastRollTimer); state.fastRollTimer = null; }
  document.getElementById('roll-overlay').classList.add('hidden');
  if (state.turnPhase === 'AWAITING_ROLLS') syncTurnPhaseUI();
}

function evaluateAttackOutcome(rollObj) {
  const isSingleD20 = Number(rollObj.sides) === 20 && (Number(rollObj.diceCount) || 1) === 1;
  const targetName = String(state.combatState?.pendingTargetName || '').toLowerCase();
  const targetObj = (state.combatState?.enemies || []).find((e) => targetName && e.name.toLowerCase().includes(targetName)) || getPrimaryEnemyObj();
  const isCursed = Boolean(targetObj && /\bcursed\b/i.test(targetObj.status || ''));
  const isNatCrit = isSingleD20 && (Number(rollObj.raw) === 20 || (isCursed && Number(rollObj.raw) === 19));
  const isNat1 = isSingleD20 && Number(rollObj.raw) === 1, targetAc = Number(rollObj.dc) > 0 ? Number(rollObj.dc) : getPrimaryEnemyAC();
  return { hit: isNatCrit || (!isNat1 && Number(rollObj.total) >= targetAc), isCrit: Boolean(isNatCrit || state.isCritDamageOverlay), targetAc };
}

function commitRollResult() {
  if (!areAllDiceRolled() || state.lastRoll === null || isRollingAnim) return;
  stopDieIdleLoop(); cancelRollTransitionTimer();
  const effTotal = computeEffectiveTotal(), bonusVal = state.bonusDieSides > 0 && state.bonusRoll !== null ? Number(state.bonusRoll) : 0, armedMan = state.armedManeuver ? { ...state.armedManeuver } : null;
  if (armedMan && armedMan.resName) {
    const res = (state.parsedChar.resources || []).find((r) => r.name.toLowerCase() === armedMan.resName.toLowerCase());
    if (res && res.cur > 0) { res.cur = Math.max(0, res.cur - 1); mutateCharFile('state', (md) => replaceResourceInMarkdown(md, res.name, res.cur, res.max)); renderCharacterUI(state.parsedChar); scheduleCharacterStatCommit(); }
  }
  const armedRiders = (state.activeRiders || []).filter((rd) => rd.armed && rd.total !== null).map((rd) => ({ id: rd.id, name: rd.name, total: Number(rd.total) }));
  const rollObj = {
    label: state.skillLabel, raw: state.lastRoll, rolls: state.rollPool ? [...state.rollPool] : [state.lastRoll], mod: state.modifier, total: effTotal, dc: state.dc, sides: state.dieSides, diceCount: state.diceCount, mode: state.rollMode, isAttack: Boolean(state.isAttackRoll), chainedAttack: state.chainedAttack || null, riders: armedRiders,
    bonus: bonusVal > 0 ? { sides: state.bonusDieSides, total: bonusVal, label: armedMan ? armedMan.name : `1d${state.bonusDieSides}`, effect: armedMan?.effect || '', saveStat: armedMan?.saveStat || '', saveDc: armedMan?.saveDc || 0 } : null
  };
  const q = state.rollQueueState, actionText = q?.actionText || '', dmgSpec = state.dmgSpec;
  if (rollObj.isAttack && !rollObj.chainedAttack) {
    state.vexAdvantage = false;
    const outcome = evaluateAttackOutcome(rollObj); rollObj.hit = outcome.hit; rollObj.isCrit = outcome.isCrit; rollObj.dc = outcome.targetAc; rollObj.targetAc = outcome.targetAc;
    if (outcome.hit) {
      const spec = dmgSpec || extractWeaponDamageForAction(getCombinedCharacterMarkdown(), rollObj.label, actionText), dmgDiceCount = outcome.isCrit ? spec.count * 2 : spec.count;
      if (q && Array.isArray(q.requests) && q.requests[q.currentIndex]) {
        q.requests[q.currentIndex] = { ...q.requests[q.currentIndex], id: `${q.requests[q.currentIndex].id || 'dmg'}_chained`, label: `${spec.name} Damage`, skillOrStat: spec.name, formula: `${dmgDiceCount}d${spec.sides}${spec.mod >= 0 ? `+${spec.mod}` : spec.mod}`, dcOrAc: 0, purpose: 'damage', chainedAttack: rollObj, isCritDamage: outcome.isCrit };
      }
      closeRollModal();
      openRollModal({ label: `${spec.name} Damage`, displayName: `${spec.name} Damage`, subtitle: outcome.isCrit ? `CRITICAL HIT! (${dmgDiceCount}d${spec.sides} Doubled)` : `Attack Hit (${outcome.targetAc} AC) — Roll Damage`, mod: spec.mod, dc: 0, sides: spec.sides, diceCount: dmgDiceCount, mode: 'normal', purpose: 'damage', isAttack: false, isCritDamage: outcome.isCrit, actionText, chainedAttack: rollObj });
      return;
    }
  }
  closeRollModal();
  if (q && Array.isArray(q.requests) && q.requests.length > 0 && q.currentIndex < q.requests.length) {
    const curReq = q.requests[q.currentIndex], isDmgStep = Boolean(rollObj.chainedAttack) || isDamageRollLabel(rollObj.label, curReq.purpose, rollObj.isAttack), dcVal = isDmgStep ? 0 : (Number(curReq.dcOrAc) || 0);
    q.results.push({ id: curReq.id || `r_${q.currentIndex + 1}`, purpose: isDmgStep ? 'damage' : (curReq.purpose || 'skill'), dcOrAc: dcVal, passed: isDmgStep ? (rollObj.chainedAttack ? true : null) : (dcVal > 0 ? Number(rollObj.total) >= dcVal : null), roll: rollObj });
    q.currentIndex += 1;
    if (q.currentIndex < q.requests.length) { openNextQueuedRoll(); return; }
    resolveQueuedRollsOutcome(q, rollObj); return;
  }
  if (q) { resolveQueuedRollsOutcome(q, rollObj); return; }
  setPendingRoll(rollObj);
}

function applyRolledStepValue(step, val) {
  if (!step) return;
  if (step.kind === 'main') { state.rollPool[step.index] = val; syncMainPoolAggregate(); }
  else if (step.kind === 'rider') { const rd = state.activeRiders?.[step.rIdx]; if (rd) { rd.rolls[step.dIdx] = val; syncRiderTotal(rd); } }
  else if (step.kind === 'bonus') state.bonusRoll = val;
  state.justFilledStepKey = step.key; state.lastCompletedStep = { sides: step.sides, value: val, tone: getRawDieTone(step.sides, val) };
}

function playOutcomeSoundIfDone() {
  if (!areAllDiceRolled()) return;
  const tone = getRawDieTone();
  if (tone === 'crit') playDiceSound('crit');
  else if (tone === 'fumble') playDiceSound('fumble');
  else if (state.dc > 0 && computeEffectiveTotal() >= state.dc) playDiceSound('hit');
}

function runDiceSpinAnimation({ sides, statusText, duration, turnsY, onComplete }) {
  stopDieIdleLoop(); isRollingAnim = true; playDiceSound('roll'); document.getElementById('btn-use-roll').disabled = true; updateRollOutcomeBanner(null);
  const targetRx = 0.28, targetRy = 0.42, startRx = -1.15 + Math.random() * 2.3, startRy = Math.random() * Math.PI * 2, spinTurnsY = turnsY * Math.PI * 2, spinTurnsX = 2 * Math.PI, start = performance.now();
  const frame = (now) => {
    const p = Math.min(1, (now - start) / duration), ease = 1 - Math.pow(1 - p, 3);
    if (p < 1) {
      drawPolyhedronDie(sides, String(Math.floor(Math.random() * sides) + 1), startRx + (targetRx + spinTurnsX - startRx) * ease, startRy + (targetRy + spinTurnsY - startRy) * ease, Math.sin(p * Math.PI * 2) * 0.22 * (1 - p), false, 'normal');
      document.getElementById('die-sub').textContent = statusText;
      requestAnimationFrame(frame); return;
    }
    isRollingAnim = false;
    try { onComplete(); } catch (err) { console.error('Dice roll completion error:', err); }
    const dieBtn = document.getElementById('die-btn');
    if (dieBtn) { dieBtn.classList.remove('animate-bonus-pop'); void dieBtn.offsetWidth; dieBtn.classList.add('animate-bonus-pop'); }
  };
  requestAnimationFrame(frame);
}

function triggerDieRoll() {
  if (isRollingAnim) return;
  if (state.rollStepReveal) cancelRollTransitionTimer();
  let step = getNextPendingDieStep();
  if (!step) {
    if (state.rollSubtitle === 'Ad-Hoc Roll') {
      state.rollPool = null; state.lastRoll = null; state.bonusRoll = null; state.lastCompletedStep = null;
      (state.activeRiders || []).forEach((rd) => { rd.rolls = rd.flat > 0 ? null : Array(getRiderDieCount(rd)).fill(null); syncRiderTotal(rd); });
      step = getNextPendingDieStep();
    }
    if (!step) return;
  }
  runDiceSpinAnimation({
    sides: step.sides, statusText: `Rolling ${step.label}...`, duration: 500, turnsY: 3 + Math.floor(Math.random() * 2),
    onComplete: () => {
      const rolledVal = Math.floor(Math.random() * step.sides) + 1;
      applyRolledStepValue(step, rolledVal);
      const nextStep = getNextPendingDieStep();
      if (nextStep) {
        state.rollStepReveal = { sides: step.sides, value: rolledVal, nextLabel: nextStep.label, tone: getRawDieTone(step.sides, rolledVal) };
        updateRollReadout();
        state.rollTransitionTimer = setTimeout(() => { state.rollTransitionTimer = null; state.rollStepReveal = null; updateRollReadout(); }, 550);
      } else {
        state.rollStepReveal = null; updateRollReadout(); playOutcomeSoundIfDone(); scheduleFastRollIfReady();
      }
    }
  });
}

function triggerRollAllDice() {
  if (isRollingAnim) return;
  cancelRollTransitionTimer();
  const pending = getRollDieSteps().filter((s) => s.value === null);
  if (pending.length === 0) return;
  runDiceSpinAnimation({
    sides: pending[0].sides, statusText: 'Rolling remaining dice...', duration: 480, turnsY: 3,
    onComplete: () => {
      pending.forEach((st) => applyRolledStepValue(st, Math.floor(Math.random() * st.sides) + 1));
      updateRollReadout(); playOutcomeSoundIfDone(); scheduleFastRollIfReady();
    }
  });
}
