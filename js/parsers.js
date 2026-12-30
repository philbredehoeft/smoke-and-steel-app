/* ================= MARKDOWN PARSERS, MUTATORS & STYLE GUIDE ================= */

function formatInlineMarkdown(text) {
  const escaped = escapeHtml(String(text || ''));
  return escaped
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>');
}

function formatProseHtml(rawText) {
  const normalized = String(rawText || '').replace(/\s*(::ROLL::\s*)/g, '\n$1');
  return normalized
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      if (/^ROUND\s+\d+$/i.test(p)) {
        return `<div class="mt-3 mb-1.5 pt-2 border-t border-amber-500/30"><span class="inline-block font-display text-xs uppercase tracking-[0.2em] text-amber-300 font-bold">${escapeHtml(p.toUpperCase())}</span></div>`;
      }
      if (/^::ROLL::\s*/i.test(p)) {
        const body = p.replace(/^::ROLL::\s*/i, '').trim();
        return `<p class="my-2 px-3 py-1.5 rounded-lg bg-black/30 border-l-2 border-amber-400/75 font-sans text-xs sm:text-[13px] text-amber-200/95 tracking-wide">${formatInlineMarkdown(body)}</p>`;
      }
      if (/^(?:\[R\d+\]\s*)?(?:[A-Za-z0-9_' -]{1,40}\s+)?(?:Attack|Damage|Initiative|Save|Shield|Hexblade's Curse)\s*:/i.test(p)) {
        return `<p class="my-2 px-3 py-1.5 rounded-lg bg-black/30 border-l-2 border-amber-400/75 font-sans text-xs sm:text-[13px] text-amber-200/95 tracking-wide">${formatInlineMarkdown(p)}</p>`;
      }
      return `<p>${formatInlineMarkdown(p)}</p>`;
    })
    .join('');
}

function extractBracketMathLines(text) {
  const lines = [];
  const seen = new Set();
  const rx = /\[([^\]]*(?:Attack|Damage|Slam|Hit|Miss|HP|Initiative|Save|DC|AC)[^\]]*)\]/gi;
  let m;
  while ((m = rx.exec(String(text || ''))) !== null) {
    const clean = m[1].trim();
    const key = clean.toLowerCase();
    if (clean && !seen.has(key)) {
      seen.add(key);
      lines.push(clean);
    }
  }
  return lines;
}

function stripDuplicateRollLines(text) {
  const rollPattern =
    '(?:\\*\\*)?(?:Auto\\s+)?[A-Za-z][A-Za-z0-9 &/\'()-]{1,40}(?:\\*\\*)?:\\s*' +
    '(?:\\*\\*)?(?:\\d+\\s*\\[)?d\\d+\\s*\\(\\d+\\)(?:\\s*\\+\\s*[^\\]=\\n]+)?' +
    '(?:\\s*\\])?(?:\\s*=\\s*-?\\d+)?\\s*vs\\.?\\s*(?:DC|AC)\\s*\\d+' +
    '(?:\\s*[—–-]{1,2}\\s*(?:Success|Failure|Failed|Hit|Miss|Critical[^!\\n.]*)[!.]?)?(?:\\*\\*)?';

  return String(text || '')
    .replace(new RegExp(`(?:^|[\\n\\r]+)[ \\t]*${rollPattern}[ \\t]*(?=$|[\\n\\r])`, 'gim'), '')
    .replace(new RegExp(`[ \\t]+${rollPattern}\\s*$`, 'gim'), '');
}

function buildStructuredDmProse(dmResult = {}) {
  const charFullName = String(state?.characterName || 'Adventurer').trim();
  const nameParts = charFullName.split(/\s+/).filter(Boolean);
  const charFirstName = nameParts[0] || 'Adventurer';
  const charLastName = nameParts[1] || '';

  const rawNarrative = String(dmResult.narrative || '').trim();
  const engineLines = Array.isArray(dmResult._engineRollLines) ? dmResult._engineRollLines : [];

  const playerEchoRx = new RegExp(
    `^${escapeRegex(charFirstName)}(?:\\s+${escapeRegex(charLastName)})?\\s+(?:[A-Za-z]+\\s+)?(?:Attack|Damage)`,
    'i'
  );

  const bracketMath = engineLines.length > 0
    ? []
    : extractBracketMathLines(rawNarrative).filter(
        (line) => !(playerEchoRx.test(line) && !/->|→|\bHP:/i.test(line)) && !/\b(?:STILL ALIVE|CONFIRMED KILL)\b/i.test(line)
      );

  const cleanTextBlock = (txt) =>
    stripDuplicateRollLines(txt)
      .replace(/\[R\d+\][^\n.]*(?:Attack|Damage|Slam|Hit|Miss|HP|Surprised)[^\n.]*[.!]?/gi, '')
      .replace(/\[[^\]]*(?:Attack|Damage|Slam|Hit|Miss|HP|Initiative|Save|DC|AC|STILL ALIVE|CONFIRMED KILL)[^\]]*\]/gi, '')
      .replace(/\b(?:STILL ALIVE|CONFIRMED KILL):\s*[^\n.!?]*[.!]?/gi, '')
      .replace(/\*\*\s*ROUND\s+\d+[^*\n]*\*\*/gi, '')
      .replace(/\bROUND\s+\d+\s*[—–-]\s*Turn\s+\d+\s*\([^)]+\)\s*/gi, '')
      .replace(/\bROUND\s+\d+\s*:?\s*/gi, '')
      .replace(new RegExp(`^.*\\bwhat\\s+does\\s+${escapeRegex(charFirstName)}(?:\\s+[A-Za-z'-]+)?\\s+do\\s+next\\??.*$`, 'gim'), '')
      .replace(/^\*{3,}\s*$/gm, '')
      .replace(/^[ \t]*[.,;:]+[ \t]*/gm, '')
      .replace(/[ \t]+([.,!?;:])/g, '$1')
      .replace(/([.!?])[ \t]*\.(?=\s|$)/g, '$1')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

  const engineSet = new Set(engineLines.map((l) => String(l).trim().toLowerCase()));
  const mergedMath = [
    ...engineLines,
    ...bracketMath.filter((l) => !engineSet.has(String(l).trim().toLowerCase()))
  ];

  const formatRollBlock = (line) =>
    String(line || '')
      .replace(/\s*\u00b7\s*(?=[A-Za-z0-9_' -]+\s+Initiative:)/gi, '\n')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => `::ROLL:: ${s}`)
      .join('\n\n');

  const usedIdx = new Set();
  const cleanedNarrative = cleanTextBlock(rawNarrative)
    .replace(/\[\[ROLL_(\d+)\]\]/gi, (_, numStr) => {
      const idx = Number(numStr) - 1;
      if (idx >= 0 && idx < mergedMath.length && !usedIdx.has(idx)) {
        usedIdx.add(idx);
        return `\n\n${formatRollBlock(mergedMath[idx])}\n\n`;
      }
      return '';
    })
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const unplacedLines = mergedMath.filter((_, idx) => !usedIdx.has(idx));
  const parts = [];
  if (cleanedNarrative) parts.push(cleanedNarrative);
  if (unplacedLines.length > 0) parts.push(unplacedLines.map(formatRollBlock).join('\n\n'));
  parts.push(`What does ${charFirstName} do next?`);
  return parts.join('\n\n').trim();
}

function trimMarkdownNotes(md, maxRecent = 10) {
  if (!md) return '';
  const limit = Math.max(1, Number(maxRecent) || 10);
  const lines = md.split('\n');
  const noteRx = /^\s*[-*]\s*(?:Turn Update|Arc Note|Session Note):/i;
  const noteIndices = [];
  lines.forEach((line, idx) => {
    if (noteRx.test(line)) noteIndices.push(idx);
  });
  if (noteIndices.length <= limit) return md;

  const keepSet = new Set(noteIndices.slice(-limit));
  const omitted = noteIndices.length - limit;
  let inserted = false;
  return lines
    .map((line, idx) => {
      if (noteRx.test(line) && !keepSet.has(idx)) {
        if (!inserted) {
          inserted = true;
          return `... (${omitted} older notes omitted) ...`;
        }
        return null;
      }
      return line;
    })
    .filter((x) => x !== null)
    .join('\n');
}

function isMarkdownDividerRow(line) {
  return /^\s*\|?[\s:-]+(?:\|[\s:-]+)+\|?\s*$/.test(String(line || ''));
}

function extractStatValue(md, labelPattern) {
  if (!md) return null;
  const kv = md.match(
    new RegExp(
      `(?:^|\\n|\\|)\\s*(?:[-*]\\s*)?(?:\\*\\*|__)?(?:${labelPattern})(?:\\s*\\([^)]+\\))?(?:\\*\\*|__)?\\s*:\\s*(?:\\*\\*|__)?\\s*([^\\n|]+)`,
      'i'
    )
  );
  if (kv) return kv[1].replace(/[*_`]/g, '').trim();

  const tb = md.match(
    new RegExp(
      `(?:^|\\n)\\s*\\|\\s*(?:\\*\\*|__)?(?:${labelPattern})(?:\\s*\\([^)]+\\))?(?:\\*\\*|__)?\\s*\\|\\s*([^|\\n]+)`,
      'i'
    )
  );
  if (!tb || isMarkdownDividerRow(tb[0])) return null;
  return tb[1].replace(/[*_`]/g, '').trim();
}

function replaceStatInMarkdown(md, labelPattern, newValueStr) {
  if (!md) return md;
  const kvRx = new RegExp(
    `((?:^|\\n|\\|)\\s*(?:[-*]\\s*)?(?:\\*\\*|__)?(?:${labelPattern})(?:\\s*\\([^)]+\\))?(?:\\*\\*|__)?\\s*:\\s*(?:\\*\\*|__)?\\s*)([^\\n|]+)`,
    'i'
  );
  if (kvRx.test(md)) {
    return md.replace(kvRx, (_, prefix, oldVal) => `${prefix}${newValueStr}${/\s+$/.test(oldVal) ? ' ' : ''}`);
  }
  const tblRx = new RegExp(
    `((?:^|\\n)\\s*\\|\\s*(?:\\*\\*|__)?(?:${labelPattern})(?:\\s*\\([^)]+\\))?(?:\\*\\*|__)?\\s*\\|\\s*)([^|\\n]+)`,
    'i'
  );
  return tblRx.test(md) ? md.replace(tblRx, `$1${newValueStr} `) : md;
}

function normalizeResourceKey(rawName) {
  return String(rawName || '')
    .toLowerCase()
    .replace(/\b\d*d\d+\b/g, '')
    .replace(/\b(?:magic|level|lvl)\b/g, '')
    .replace(/\bslots?\b/g, 'slot')
    .replace(/\bhit\s*di(?:ce|e)\b/g, 'hitdice')
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

function replaceResourceInMarkdown(md, name, nextCur, max) {
  if (!md || !name) return md;
  const safeCur = Math.max(0, Number(nextCur) || 0);
  const safeMax = Math.max(safeCur, Number(max) || safeCur);
  const targetNorm = normalizeResourceKey(name);

  const replaceOne = (doc, rawName) => {
    const esc = escapeRegex(rawName.trim());
    const colonRx = new RegExp(`(${esc}(?:\\*\\*|__)?\\s*:\\s*(?:\\*\\*|__)?)(\\d+\\s*(?:\\/|of)\\s*\\d+)`, 'gi');
    const parenRx = new RegExp(`(${esc}\\s*\\(\\s*)(\\d+\\s*(?:\\/|of)\\s*\\d+)`, 'gi');
    const tblRx = new RegExp(`(\\|\\s*(?:\\*\\*|__)?${esc}(?:\\*\\*|__)?\\s*\\|\\s*)(\\d+\\s*(?:\\/|of)\\s*\\d+)`, 'gi');
    return doc
      .replace(colonRx, `$1${safeCur}/${safeMax}`)
      .replace(parenRx, `$1${safeCur}/${safeMax}`)
      .replace(tblRx, `$1${safeCur}/${safeMax}`);
  };

  let out = replaceOne(md, name);
  if (targetNorm) {
    out.split('\n').forEach((line) => {
      const m = line.match(/^\s*(?:[-*]\s*)?(?:\*\*|__)?([A-Za-z0-9][A-Za-z0-9\s/+'()-]{1,32}?)(?:\*\*|__)?\s*[:(]\s*\d+\s*(?:\/|\bof\b)\s*\d+/i);
      if (m && normalizeResourceKey(m[1]) === targetNorm && m[1].trim().toLowerCase() !== name.trim().toLowerCase()) {
        out = replaceOne(out, m[1].trim());
      }
    });
  }
  return out;
}

function parseCharacterResources(md) {
  if (!md) return [];
  const resources = [];
  const seen = new Set();

  const addRes = (rawName, cur, max) => {
    const cleanName = rawName.replace(/[*_`]/g, '').trim();
    if (!cleanName || max < 1 || max > 20 || cur < 0 || cur > max) return;
    if (/^(?:current\s+|max(?:imum)?\s+)?(?:hp|hit\s*points|resources?|session\s*note|xp|experience)$/i.test(cleanName)) return;
    if (/(?:^|[\s\-–—/:])(?:hp|hit\s*points)$/i.test(cleanName)) return;
    const key = normalizeResourceKey(cleanName) || cleanName.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      resources.push({ name: cleanName, cur, max });
    }
  };

  const cleanMd = md
    .split('\n')
    .filter((line) => !isMarkdownDividerRow(line) && !/^\s*-\s*Session Note:/i.test(line))
    .join('\n');

  const colonRx = /(?:^|\n|\||·|•|[-*]|:)\s*(?:\*\*|__)?([A-Za-z0-9][A-Za-z0-9\s/+'()-]{1,32}?)(?:\*\*|__)?\s*[:|]\s*(?:\*\*|__)?\s*(\d+)\s*(?:\/|\bof\b)\s*(\d+)/gi;
  let m;
  while ((m = colonRx.exec(cleanMd)) !== null) addRes(m[1], Number(m[2]), Number(m[3]));

  const parenRx = /(?:^|\n|\||·|•|[-*]|:)\s*(?:\*\*|__)?([A-Za-z0-9][A-Za-z0-9\s/+'-]{1,28}?)(?:\*\*|__)?\s*\(\s*(\d+)\s*(?:\/|\bof\b)\s*(\d+)(?:[^)]*)\)/gi;
  while ((m = parenRx.exec(cleanMd)) !== null) addRes(m[1], Number(m[2]), Number(m[3]));

  return resources.slice(0, 8);
}

function parseInventoryFromMarkdown(md, resourceNames = []) {
  if (!md) return [];
  const items = [];
  const seen = new Set();
  const resSet = new Set((resourceNames || []).map((n) => String(n).toLowerCase()));
  const skipRx = /^(?:current\s+)?(?:hp|hit\s*points|ac|armor\s*class|gold|gp|sp|cp|ep|pp|coins?|credits?|currency|xp|experience|level|lvl|save\s*dc|initiative|speed|session\s*note|turn\s*update|arc\s*note|weapon|weapons|equipped|tools\s*&\s*kits|adventuring\s*gear|gear|equipment|consumables?)$/i;

  const addItem = (rawName, count) => {
    const clean = rawName.replace(/[*_`]/g, '').replace(/:+$/, '').trim();
    const cnt = Math.max(0, Math.min(999, Number(count) || 0));
    if (!clean || clean.length < 2 || clean.length > 52 || skipRx.test(clean) || resSet.has(clean.toLowerCase())) return;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      items.push({ name: clean, count: cnt });
    }
  };

  const invSec = md.match(/#{2,3}\s*[^\n]*(?:Inventory|Consumables?|Gear|Items|Pack|Equipment|Loot)[^\n]*\n([\s\S]*?)(?=\n#{1,3}\s|$)/i);
  const lines = invSec
    ? invSec[1].split('\n')
    : (extractStatValue(md, 'Equipment|Gear|Inventory|Consumables?') || '').split(',');

  lines.forEach((rawLine) => {
    const line = rawLine.replace(/^\s*[-*•]\s*/, '').replace(/[*_`]/g, '').trim();
    if (!line || isMarkdownDividerRow(line) || /\d+\s*\/\s*\d+/.test(line) || /:\s*$/.test(line) || /^pouch\s+with\b/i.test(line)) return;

    const cleanedLine = line.replace(/\*\([^)]*\)\*/g, '').replace(/\s*\(Goal:[^)]*\)/gi, '').trim();
    if (/:\s*(?:none(?:\s+yet)?|unclaimed\s*\/\s*dormant|empty)$/i.test(cleanedLine)) return;

    const ammoM = cleanedLine.match(/^(.+?)(?:\s*\(\s*(\d+)\s*\))?\s*\+\s*((?:Crossbow\s+)?(?:Bolts|Arrows))\s*\(\s*(\d+)\s*\)$/i);
    if (ammoM) {
      addItem(ammoM[1].trim(), ammoM[2] ? Number(ammoM[2]) : 1);
      addItem(ammoM[3].trim(), Number(ammoM[4]));
      return;
    }

    const endColonM = cleanedLine.match(/^(.+?)\s*:\s*x?\s*(\d+)\s*$/i);
    if (endColonM) {
      addItem(endColonM[1].replace(/\([^)]*\)$/, '').trim(), endColonM[2]);
      return;
    }

    const parenCntM = cleanedLine.match(/^([A-Za-z0-9][A-Za-z0-9\s'+-]{1,46}?)\s*\(\s*x?\s*(\d+)\s*\)$/i);
    if (parenCntM) {
      addItem(parenCntM[1], parenCntM[2]);
      return;
    }

    const leadCntM = cleanedLine.match(/^(\d+)\s*x?\s+([A-Za-z][A-Za-z0-9\s'+()-]{1,44})$/i);
    if (leadCntM) {
      addItem(leadCntM[2], leadCntM[1]);
      return;
    }

    const xCntM = cleanedLine.match(/^([A-Za-z0-9][A-Za-z0-9\s'+-]{1,46}?)\s+x(\d+)$/i);
    if (xCntM) {
      addItem(xCntM[1], xCntM[2]);
      return;
    }

    if (invSec && !/\b(?:to\s*hit|ac\s*\d+|1d\d+|2d\d+)\b/i.test(cleanedLine)) {
      addItem(cleanedLine.replace(/\s*\([^)]*\)/g, '').trim(), 1);
    }
  });

  const knownConsumablesRx = /\b(Potions?\s+of\s+Healing|Healing\s+Potions?|Javelins?|Rations?|Torches?|Alchemist'?s?\s+Fire|Antitoxin)\b(?:\s*(?::|\(|x)\s*x?(\d+)\)?)?/gi;
  let km;
  while ((km = knownConsumablesRx.exec(md)) !== null) {
    if (km[2]) addItem(km[1].replace(/Potions\b/i, 'Potion'), km[2]);
  }
  return items.slice(0, 16);
}

function upsertInventoryItemInMarkdown(md, itemName, nextCount) {
  if (!md || !itemName) return md;
  const count = Math.max(0, Number(nextCount) || 0);
  const escaped = escapeRegex(itemName.trim());

  const colonRx = new RegExp(`((?:^|\\n)\\s*(?:[-*]\\s*)?(?:\\*\\*|__)?${escaped}(?:\\*\\*|__)?\\s*:\\s*)(\\d+)`, 'im');
  if (colonRx.test(md)) return md.replace(colonRx, `$1${count}`);

  const parenRx = new RegExp(`(${escaped}[*_\\s]*\\(\\s*x?)(\\d+)(\\s*\\))`, 'i');
  if (parenRx.test(md)) return md.replace(parenRx, `$1${count}$3`);

  const xRx = new RegExp(`(${escaped}\\s+x)(\\d+)`, 'i');
  if (xRx.test(md)) return md.replace(xRx, `$1${count}`);

  const plainRx = new RegExp(`^(?:[ \\t]*[-*]\\s*(?:\\*\\*|__)?)${escaped}(?:\\*\\*|__)?[ \\t]*$\\n?`, 'im');
  if (plainRx.test(md)) {
    return count <= 0 ? md.replace(plainRx, '') : md.replace(plainRx, `- ${itemName}: ${count}\n`);
  }

  if (count <= 0) return md;
  const secRx = /(##\s*[^\n]*(?:Inventory|Consumables?|Gear|Equipment)[^\n]*\n)/i;
  if (secRx.test(md)) return md.replace(secRx, `$1- ${itemName}: ${count}\n`);
  return `${md.trim()}\n\n## Inventory\n- ${itemName}: ${count}\n`;
}

function get5eLevelFromXp(xpVal) {
  const xp = Math.max(0, Number(xpVal) || 0);
  let lvl = 1;
  for (let i = 1; i < DND_5E_XP_THRESHOLDS.length; i++) {
    if (xp >= DND_5E_XP_THRESHOLDS[i]) lvl = i + 1;
    else break;
  }
  const curFloor = DND_5E_XP_THRESHOLDS[lvl - 1] || 0;
  const nextFloor = lvl < 20 ? DND_5E_XP_THRESHOLDS[lvl] : curFloor;
  const pct = lvl >= 20
    ? 100
    : Math.max(0, Math.min(100, Math.round(((xp - curFloor) / Math.max(1, nextFloor - curFloor)) * 100)));
  return { level: lvl, xp, curFloor, nextFloor, pct };
}

function parseXpFromMarkdown(md) {
  if (!md) return null;
  const raw = extractStatValue(md, 'XP|Experience\\s*Points?|Experience');
  const m = raw ? raw.match(/(-?\d+(?:,\d{3})*)/) : null;
  return m ? Math.max(0, Number(m[1].replace(/,/g, '')) || 0) : null;
}

function upsertXpInMarkdown(md, nextXp) {
  if (!md) return md;
  const xp = Math.max(0, Number(nextXp) || 0);
  if (/(?:^|\n|\|)\s*(?:[-*]\s*)?(?:\*\*|__)?(?:XP|Experience\s*Points?|Experience)(?:\*\*|__)?\s*[:|]/i.test(md)) {
    const existing = extractStatValue(md, 'XP|Experience\\s*Points?|Experience') || '';
    const slashM = existing.match(/\d+\s*\/\s*(\d+)/);
    const u = replaceStatInMarkdown(md, 'XP|Experience\\s*Points?|Experience', slashM ? `${xp} / ${slashM[1]}` : `${xp} XP`);
    if (u !== md) return u;
  }
  return `${md.trim()}\n- XP: ${xp} XP\n`;
}

function parseWeaponsFromMarkdown(md) {
  if (!md) return [];
  const weapons = [];
  const seen = new Set();
  const sec = md.match(/#{2,3}\s*[^\n]*(?:Combat\s*&\s*Weapons|Weapons?|Attacks?)[^\n]*\n([\s\S]*?)(?=\n#{1,3}\s|$)/i);
  const lines = sec
    ? sec[1].split('\n')
    : md.split('\n').filter((l) => /^\s*(?:[-*]\s*)?(?:\*\*|__)?(?:Primary\s*(?:Melee|Weapon)|Off-?Hand[^:]*|Ranged\s*Weapon|Secondary\s*Weapon|Weapons?)(?:\*\*|__)?\s*:/i.test(l));

  const slotPrefixRx = /^(?:Primary\s*(?:Melee|Ranged|Weapon)|Off-?Hand(?:\s*\/\s*Ranged)?|Secondary(?:\s*Weapon)?|Ranged\s*Weapon|Melee\s*Weapon|Weapons?|Attack)$/i;

  lines.forEach((rawLine) => {
    const line = rawLine.replace(/^\s*[-*•]\s*/, '').replace(/[*_`]/g, '').trim();
    if (!line || isMarkdownDividerRow(line) || /^(?:Ranged\s*Spell|Spell\s*(?:Save\s*DC|Attack)|Armor|AC)\b/i.test(line)) return;

    let name = '';
    let body = line;
    let leftTag = '';
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0 && colonIdx < 38) {
      const left = line.slice(0, colonIdx).trim();
      const right = line.slice(colonIdx + 1).trim();
      if (slotPrefixRx.test(left)) {
        body = right;
        name = right.split(/[(:]/)[0].trim();
      } else {
        const parenM = left.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
        name = (parenM ? parenM[1] : left).trim();
        leftTag = parenM ? parenM[2].trim() : '';
        body = right;
      }
    } else {
      name = line.split(/[(:]/)[0].trim();
    }

    const atkM = body.match(/([+-]\d+)\s*(?:to\s*hit|hit|atk|attack)/i) || body.match(/^\(?\s*([+-]\d+)\b/);
    const dmgM = body.match(/\b(\d+)d(4|6|8|10|12)\s*([+-]\s*\d+)?\b/i);
    if (!name || (!atkM && !dmgM)) return;

    const key = name.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);

    const tagParts = [];
    const combinedBody = `${leftTag} ${body}`;
    const masteryM = combinedBody.match(/Mastery:\s*([A-Za-z]+)/i);
    if (masteryM) tagParts.push(masteryM[1]);
    const rangeM = combinedBody.match(/\b(?:Thrown|Range|Ranged)\s+(\d+\/\d+)/i);
    if (rangeM) tagParts.push(rangeM[1]);
    if (/\bLoading\b/i.test(combinedBody)) tagParts.push('Loading');

    weapons.push({
      name,
      atkMod: atkM ? Number(atkM[1]) : 3,
      count: dmgM ? Math.max(1, Number(dmgM[1]) || 1) : 1,
      sides: dmgM ? (Number(dmgM[2]) || 8) : 8,
      dmgMod: dmgM && dmgM[3] ? Number(dmgM[3].replace(/\s+/g, '')) : 0,
      tags: tagParts.join(' · ')
    });
  });

  return weapons.slice(0, 8);
}

function parseSpellsFromMarkdown(md) {
  if (!md) return [];
  const spells = [];
  const seen = new Set();
  const sec = md.match(/#{2,3}\s*[^\n]*(?:Spells?|Spellcasting|Prepared\s*Spells?|Known\s*Spells?|Cantrips?)[^\n]*\n([\s\S]*?)(?=\n#{1,3}\s|$)/i);
  if (!sec) return [];

  let currentGroup = 'Spell';
  sec[1].split('\n').forEach((rawLine) => {
    const clean = rawLine.replace(/^\s*[-*•]\s*/, '').trim();
    if (!clean || isMarkdownDividerRow(clean)) return;
    const noFlavor = clean.replace(/\*?\bFlavor\s*:\*?\s*[\s\S]*$/i, '').replace(/[*_`]/g, '').trim();
    if (/:\s*$/.test(noFlavor) || /\b(?:cantrips?|level\s*\d+|1st|2nd|3rd|\d+th)\b[^.()]*:\s*$/i.test(noFlavor)) {
      if (/cantrip/i.test(noFlavor)) currentGroup = 'Cantrip';
      else {
        const lvlM = noFlavor.match(/(\d+)/);
        currentGroup = lvlM ? `Lvl ${lvlM[1]}` : 'Spell';
      }
      return;
    }
    const m = noFlavor.match(/^([^(:\n]+?)\s*(?:\(([^)]+)\)|:\s*(.+))?\.?$/);
    if (!m) return;
    const name = m[1].replace(/\.$/, '').trim();
    if (!name || name.length < 2 || name.length > 42 || seen.has(name.toLowerCase())) return;
    seen.add(name.toLowerCase());
    const summary = String(m[2] || m[3] || '').replace(/\.$/, '').trim();
    spells.push({
      name,
      levelTag: currentGroup,
      summary,
      isConc: /\bconcentration\b/i.test(summary),
      isBonus: /\bbonus\s*action\b/i.test(summary),
      isReaction: /\breaction\b/i.test(summary)
    });
  });
  return spells.slice(0, 16);
}

function extractPrimaryWeaponProfile(md) {
  const weapons = parseWeaponsFromMarkdown(md);
  if (weapons.length > 0) {
    const w = weapons[0];
    return { name: w.name, atkMod: w.atkMod, count: w.count, sides: w.sides, dmgMod: w.dmgMod };
  }
  return { name: 'Weapon', atkMod: 3, count: 1, sides: 8, dmgMod: 0 };
}

function getActiveWeaponProfile() {
  const base = extractPrimaryWeaponProfile(getCombinedCharacterMarkdown());
  return (state?.equippedWeapon && state.equippedWeapon.name) ? { ...base, ...state.equippedWeapon } : base;
}

function setEquippedWeaponProfile(nextWep, announce = true) {
  if (!nextWep || !nextWep.name) return false;
  const clean = {
    name: String(nextWep.name).trim(),
    atkMod: Number(nextWep.atkMod) || 0,
    count: Math.max(1, Number(nextWep.count) || 1),
    sides: Math.max(4, Number(nextWep.sides) || 8),
    dmgMod: Number(nextWep.dmgMod) || 0
  };
  state.equippedWeapon = clean;
  const dmgSuffix = clean.dmgMod === 0 ? '' : (clean.dmgMod > 0 ? `+${clean.dmgMod}` : clean.dmgMod);
  const atkStr = clean.atkMod >= 0 ? `+${clean.atkMod}` : clean.atkMod;
  const weapLine = `${clean.name} (${atkStr} to hit, ${clean.count}d${clean.sides}${dmgSuffix})`;

  mutateCharFile('character', (md) => {
    const u = replaceStatInMarkdown(md, 'Weapon|Primary\\s*Weapon|Weapons', weapLine);
    return u !== md ? u : `${md.trim()}\n- **Weapon:** ${weapLine}\n`;
  });
  renderCharacterUI(parseCharacterMarkdown(getCombinedCharacterMarkdown()));
  scheduleCharacterStatCommit();
  saveCampaignMemory();
  if (announce) appendSystemMessage(`Equipped weapon updated: ${weapLine}`, 'success');
  return true;
}

function hasPreparedMovesSection(md) {
  return /#{2,3}\s*[^\n]*(?:Prepared\s*Moves?|Signature\s*Moves?|Combat\s*Moves?|Quick\s*Actions?|Standard\s*Tactics)[^\n]*\n/i.test(String(md || ''));
}

function parsePreparedMoves(md, parsedChar) {
  const moves = [];
  const seen = new Set();
  const addMove = (label, action, tone = 'default') => {
    const l = String(label || '').replace(/[*_`]/g, '').trim();
    const a = String(action || l).trim();
    if (!l || !a || seen.has(l.toLowerCase())) return;
    seen.add(l.toLowerCase());
    moves.push({ label: l, action: a, tone });
  };

  if (!md) return moves;

  const sec = md.match(/#{2,3}\s*[^\n]*(?:Prepared\s*Moves?|Signature\s*Moves?|Combat\s*Moves?|Quick\s*Actions?|Standard\s*Tactics)[^\n]*\n([\s\S]*?)(?=\n#{1,3}\s|$)/i);
  if (sec) {
    sec[1].split('\n').forEach((rawLine) => {
      const line = rawLine.replace(/^\s*[-*•\d.)]+\s*/, '').replace(/[*_`]/g, '').trim();
      if (!line || line.startsWith('|')) return;
      const colonIdx = line.indexOf(':');
      if (colonIdx > 1 && colonIdx <= 34) addMove(line.slice(0, colonIdx), line.slice(colonIdx + 1));
      else addMove(line.length > 26 ? `${line.slice(0, 24)}…` : line, line);
    });
    return moves.slice(0, 12);
  }

  const primary = getActiveWeaponProfile();
  const hasShortsword = /\bshortsword\b/i.test(md);
  const hasDaggerNick = /\bdagger\b/i.test(md) && /\bnick\b/i.test(md);

  if (/longsword|hellreaver/i.test(primary.name)) addMove(primary.name, `Strike with ${primary.name}`, 'weapon');
  else if (hasShortsword && hasDaggerNick) addMove('Shortsword + Nick', 'Attack with Shortsword (Vex), then follow up with Off-Hand Dagger (Nick Mastery)', 'weapon');
  else if (primary.name && primary.name !== 'Weapon') addMove(primary.name, `Attack with ${primary.name}`, 'weapon');
  else addMove('Weapon Attack', 'Attack the nearest enemy with primary weapon', 'weapon');

  if (/\bbooming\s*blade\b/i.test(md)) addMove('Booming Blade', `Cast Booming Blade and strike with ${primary.name || 'weapon'}`, 'spell');
  if (/\btoll\s*the\s*dead\b/i.test(md)) addMove('Toll the Dead', 'Cast Toll the Dead (WIS Save) at the wounded enemy', 'spell');
  if (/\bfire\s*bolt\b/i.test(md)) addMove('Fire Bolt', 'Cast Fire Bolt at the nearest enemy', 'spell');
  if (/\beldritch\s*blast\b/i.test(md)) addMove('Eldritch Blast', 'Cast Eldritch Blast at the target', 'spell');
  if (/\bhex\b/i.test(md.replace(/\bhexblade/gi, ''))) addMove('Hex (Bonus)', 'Cast Hex on the primary enemy (Bonus Action)', 'buff');
  if (/\bhexblade'?s\s*curse\b/i.test(md)) addMove("Hexblade's Curse", "Invoke Hexblade's Curse on the primary enemy (Bonus Action)", 'buff');
  if (/\bfaerie\s*fire\b/i.test(md)) addMove('Faerie Fire', 'Cast Faerie Fire to silhouette enemies in glowing light', 'spell');
  if (/\bdarkness\b/i.test(md)) addMove('Darkness', 'Cast Darkness to shroud the area in magical shadow', 'spell');
  if (/\bmisty\s*step\b/i.test(md)) addMove('Misty Step', 'Cast Misty Step (Bonus Action) to teleport 30 ft', 'move');
  if (/\bsecond\s*wind\b/i.test(md)) addMove('Second Wind', 'Use Second Wind (Bonus Action) to heal', 'heal');
  if (/\bcunning\s*action\b/i.test(md)) addMove('Cunning Disengage', 'Use Cunning Action (Bonus Action) to Disengage and reposition', 'move');
  if (/\bstealth\b/i.test(md)) addMove('Prowl & Hide', 'Slip into cover and Hide (Stealth) to set up an unseen ambush', 'move');
  if (/\bdisguise\s*kit\b/i.test(md) && /\bactor\b/i.test(md)) addMove('Actor + Disguise Bluff', 'Use Disguise Kit & Actor feat to mimic voices and deceive with Advantage', 'buff');
  if (typeof characterKnowsShield === 'function' && characterKnowsShield()) addMove('Cast Shield', 'Cast Shield (+5 AC until start of next turn)', 'buff');

  const pot = (parsedChar?.inventory || []).find((i) => /potion.*healing|healing.*potion/i.test(i.name) && i.count > 0);
  if (pot) addMove('Healing Potion', 'Drink a Potion of Healing (Bonus Action)', 'heal');

  return moves.slice(0, 12);
}

function materializePreparedMovesIntoMarkdown(md, movesList) {
  const bullets = (Array.isArray(movesList) ? movesList : []).map((m) => `- **${m.label}:** ${m.action}`).join('\n');
  const secRx = /(##\s*[^\n]*(?:Prepared\s*Moves?|Signature\s*Moves?|Combat\s*Moves?|Quick\s*Actions?|Standard\s*Tactics)[^\n]*\n)([\s\S]*?)(?=\n#{1,3}\s|$)/i;
  if (secRx.test(md)) return md.replace(secRx, `$1${bullets ? `${bullets}\n` : ''}`);
  const resAnchor = /\n(##\s*Class\s*Resources)/i;
  const block = `\n## Prepared Moves\n${bullets ? `${bullets}\n` : ''}`;
  return resAnchor.test(md) ? md.replace(resAnchor, `${block}$1`) : `${md.trim()}\n${block}`;
}

function parseCharacterMarkdown(md) {
  if (!md || !md.trim()) {
    return {
      name: 'Active Character',
      subtitle: 'Load repo to sync character',
      hp: null,
      maxHp: null,
      ac: null,
      gold: 0,
      xp: 0,
      currencyUnit: 'gp',
      resources: [],
      inventory: [],
      weapons: [],
      spells: [],
      skills: [...DEFAULT_SKILLS],
      saves: [],
      details: [],
      portrait: ''
    };
  }

  const rawName =
    extractStatValue(md, 'True\\s*Name|Character\\s*Name|Character|Name') ||
    (md.match(/^#\s+(.+)/m)?.[1] || '')
      .replace(/[*_`]/g, '')
      .replace(/\s*[—–-]\s*(?:Character\s*Sheet|Live\s*State|Inventory|History.*).*$/i, '')
      .trim() ||
    'Adventurer';

  const classVal = extractStatValue(md, 'Class(?:\\s*&\\s*Level)?|Archetype|Class\\s*/\\s*Level|Role|Profession');
  const levelVal = extractStatValue(md, 'Level|Lvl');
  const raceVal = extractStatValue(md, 'Species|Race|Ancestry|Lineage');

  const subtitleParts = [];
  if (raceVal) subtitleParts.push(raceVal);
  if (classVal) subtitleParts.push(classVal);
  if (levelVal && (!classVal || !/\blevel\b|\blvl\b/i.test(classVal))) {
    subtitleParts.push(/\d+/.test(levelVal) && !/level/i.test(levelVal) ? `Level ${levelVal}` : levelVal);
  }
  if (subtitleParts.length === 0) {
    const subM = md.match(/^#\s+.+\n+(?:[-*]\s*)?(?:##\s*|_)([^\n_]+)/m);
    if (subM) subtitleParts.push(subM[1].replace(/[*_`]/g, '').trim());
  }
  const subtitle = subtitleParts.join(' · ') || 'Synced from repository';

  let hp = null;
  let maxHp = null;
  const hpRaw = extractStatValue(md, '(?:Current\\s+)?HP|Hit\\s*Points') || (md.match(/\b(?:HP|Hit\s*Points)\b[^\n\d-]{0,6}(-?\d+\s*\/\s*\d+)/i)?.[1] || null);
  if (hpRaw) {
    const sM = hpRaw.match(/(-?\d+)\s*\/\s*(\d+)/);
    if (sM) {
      hp = Number(sM[1]);
      maxHp = Number(sM[2]);
    } else {
      const nM = hpRaw.match(/(-?\d+)/);
      if (nM) {
        hp = Number(nM[1]);
        maxHp = hp;
      }
    }
  }

  let ac = null;
  const acRaw = extractStatValue(md, 'AC|Armor\\s*Class|Defense') || (md.match(/\b(?:AC|Armor\s*Class)\b[^\n\d]{0,12}(\d+)/i)?.[1] || null);
  if (acRaw) {
    const acM = acRaw.match(/(\d+)/);
    if (acM) ac = Number(acM[1]);
  }

  let gold = 0;
  let currencyUnit = 'gp';
  const goldRaw = extractStatValue(md, 'Gold|Currency|Wealth|Coins?|Purse|Credits|Money');
  if (goldRaw) {
    const gM = goldRaw.match(/(-?\d+(?:,\d{3})*)\s*([a-zA-Z]+)?/);
    if (gM) {
      gold = Number(gM[1].replace(/,/g, '')) || 0;
      if (gM[2]) currencyUnit = gM[2];
    }
  } else {
    const cM = md.match(/\b(\d+(?:,\d{3})*)\s*(gp|sp|cp|ep|pp|credits?)\b/i);
    if (cM) {
      gold = Number(cM[1].replace(/,/g, '')) || 0;
      currencyUnit = cM[2].toLowerCase();
    }
  }

  const xp = parseXpFromMarkdown(md) ?? 0;
  const resources = parseCharacterResources(md);
  const inventory = parseInventoryFromMarkdown(md, resources.map((r) => r.name));

  const foundSkills = [];
  const seenSkills = new Set();
  const addSkill = (name, mod) => {
    const cleanName = name.replace(/[*_`]/g, '').trim();
    const key = cleanName.toLowerCase();
    if (cleanName && !seenSkills.has(key) && !Number.isNaN(mod)) {
      seenSkills.add(key);
      foundSkills.push({ name: cleanName, mod });
    }
  };

  const skillsSection = md.match(/#{2,3}\s*(?:Quick\s*)?(?:Skills|Proficiencies|Checks|Attributes)[^\n]*\n([\s\S]*?)(?=\n#{1,3}\s|$)/i);
  if (skillsSection) {
    skillsSection[1].split('\n').forEach((line) => {
      if (isMarkdownDividerRow(line)) return;
      line.replace(/[*_`]/g, '').split('|').forEach((seg) => {
        const cleaned = seg.trim();
        if (!cleaned) return;
        const m1 = cleaned.match(/^(?:[-*]\s*)?([A-Za-z][A-Za-z\s]{1,22}?)(?:\s*\([^)]*\))?\s*[:(]\s*([+-]?\d+)\s*\)?/);
        if (m1 && !/^skill|attribute|stat$/i.test(m1[1].trim())) {
          addSkill(m1[1], Number(m1[2]));
          return;
        }
        const inlineRx = /([A-Za-z][A-Za-z\s]{1,20}?)\s+([+-]\d+)\b/g;
        let im;
        while ((im = inlineRx.exec(cleaned)) !== null) addSkill(im[1], Number(im[2]));
      });
    });
  }

  const skills = foundSkills.length > 0 ? foundSkills.slice(0, 18) : [...DEFAULT_SKILLS];
  const FULL_SAVES = { STR: 'Strength', DEX: 'Dexterity', CON: 'Constitution', INT: 'Intelligence', WIS: 'Wisdom', CHA: 'Charisma' };
  const savesSection = md.match(/#{2,3}\s*[^\n]*Saving\s*Throws?[^\n]*\n([\s\S]*?)(?=\n#{1,3}\s|$)/i);
  const saveScope = savesSection ? savesSection[1] : md;

  const saves = ABILITY_SAVES.map((ab) => {
    const full = FULL_SAVES[ab];
    const explicitM = saveScope.match(new RegExp(`\\b(?:${ab}|${full})\\s*(?:Save|Saving\\s*Throw)?\\b[^\\n+-]{0,20}([+-]\\d+)`, 'i'));
    if (explicitM) return { name: ab, mod: Number(explicitM[1]) };
    const docM = md.match(new RegExp(`\\b(?:${ab}|${full})\\s+(?:Save|Saving\\s*Throw)\\b[^\\n+-]{0,20}([+-]\\d+)`, 'i'));
    return { name: ab, mod: docM ? Number(docM[1]) : 0 };
  });

  const weapons = parseWeaponsFromMarkdown(md);
  const spells = parseSpellsFromMarkdown(md);
  const portrait =
    extractStatValue(md, 'Portrait|Avatar|Image|Token') ||
    (md.match(/!\[[^\]]*\]\(([^)]+)\)/)?.[1] || '').trim() ||
    '';

  return { name: rawName, subtitle, hp, maxHp, ac, gold, xp, currencyUnit, resources, inventory, weapons, spells, skills, saves, details: [], portrait };
}

function buildNotesMarkdown(cfg = (typeof getConfig === 'function' ? getConfig() : {})) {
  const list = Array.isArray(state?.notes) ? state.notes : [];
  const lines = [`# Personal Notes — ${cfg.campaignName || 'Campaign'}`, ''];
  if (list.length === 0) {
    lines.push('_No personal notes yet._', '');
    return lines.join('\n');
  }
  list.forEach((n) => {
    const created = Number(n.createdAt) || Date.now();
    const updated = Number(n.updatedAt) || created;
    const stamp = new Date(updated).toLocaleString([], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    lines.push(`### ${stamp} <!-- note:${n.id}|${created}|${updated} -->`, String(n.text || '').trim(), '');
  });
  return lines.join('\n');
}

function parseNotesMarkdown(md) {
  if (!md || !md.trim()) return [];
  const lines = md.split(/\r?\n/);
  const notes = [];
  let current = null;

  const flush = () => {
    if (!current) return;
    const body = current.lines.join('\n').trim();
    if (body && body !== '_No personal notes yet._') {
      notes.push({ id: current.id, text: body, createdAt: current.createdAt, updatedAt: current.updatedAt });
    }
    current = null;
  };

  lines.forEach((line, idx) => {
    const hM = line.match(/^###\s+(.+)$/);
    if (hM) {
      flush();
      const metaM = hM[1].match(/<!--\s*note:([^|>]+)\|(\d+)\|(\d+)\s*-->/);
      const ts = metaM
        ? Number(metaM[2])
        : (Date.parse(hM[1].replace(/<!--[\s\S]*?-->/g, '').trim()) || (Date.now() - (lines.length - idx) * 1000));
      current = {
        id: metaM ? metaM[1].trim() : `note_gh_${idx}_${ts.toString(36)}`,
        createdAt: ts,
        updatedAt: metaM ? Number(metaM[3]) : ts,
        lines: []
      };
    } else if (current) {
      current.lines.push(line);
    } else {
      const bM = line.match(/^\s*[-*]\s+(.+)/);
      if (bM && !/^_no personal notes/i.test(bM[1].trim())) {
        const ts = Date.now() - (lines.length - idx) * 1000;
        notes.push({ id: `note_b_${idx}`, text: bM[1].trim(), createdAt: ts, updatedAt: ts });
      }
    }
  });

  flush();
  return notes;
}

function updateClockInMarkdown(md, clockMatch, delta = 0, setValue = null) {
  if (!md || !clockMatch) return md;
  const q = String(clockMatch).trim().toLowerCase();
  return md
    .split('\n')
    .map((line) => {
      if (isMarkdownDividerRow(line) || !line.toLowerCase().includes(q)) return line;
      return line.replace(/(\d+)\s*\/\s*(\d+)/, (_, cStr, mStr) => {
        const max = Number(mStr) || 6;
        const cur = Number(cStr) || 0;
        const next = (setValue !== null && setValue !== undefined)
          ? Math.max(0, Math.min(max, Number(setValue)))
          : Math.max(0, Math.min(max, cur + (Number(delta) || 0)));
        return `${next} / ${max}`;
      });
    })
    .join('\n');
}

function upsertNpcRowInMarkdown(md, npc) {
  if (!npc || !npc.name) return md || '';
  const base = (md && md.trim())
    ? md
    : '# NPC Ledger\n\n| Name | Role / Faction | Status | Trust | Familiarity | Leverage | Friction | Notes |\n|---|---|---|---|---|---|---|---|\n';
  const lines = base.split('\n');
  const target = npc.name.trim().toLowerCase();
  let updated = false;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed.startsWith('|') || isMarkdownDividerRow(trimmed)) continue;
    const cols = trimmed.split('|').slice(1, -1).map((c) => c.trim());
    if (cols.length >= 8 && cols[0].toLowerCase() === target) {
      cols[1] = npc.role || cols[1];
      cols[2] = npc.status || cols[2];
      cols[3] = npc.trust || cols[3];
      cols[4] = npc.familiarity || cols[4];
      cols[5] = npc.leverage || cols[5];
      cols[6] = npc.friction || cols[6];
      cols[7] = npc.notes || cols[7];
      lines[i] = `| ${cols.join(' | ')} |`;
      updated = true;
      break;
    }
  }

  if (!updated) {
    lines.push(
      `| ${npc.name} | ${npc.role || 'Unknown'} | ${npc.status || 'Active'} | ${npc.trust || '?'} | ${npc.familiarity || '?'} | ${npc.leverage || '?'} | ${npc.friction || '?'} | ${npc.notes || ''} |`
    );
  }
  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n')}\n`;
}

function parseCampaignTracker(campaignMd, storyMd, clocksMd = '', threadsMd = '') {
  const combined = [campaignMd, storyMd].filter(Boolean).join('\n\n');
  const clockSrc = [clocksMd, campaignMd, storyMd].filter(Boolean).join('\n\n');
  const threadSrc = [threadsMd, campaignMd, storyMd].filter(Boolean).join('\n\n');

  if (!combined.trim() && !clockSrc.trim() && !threadSrc.trim()) {
    return { location: null, tagline: '', sceneDesc: '', openingIntro: '', pacingGear: null, clocks: [], milestones: [] };
  }

  const location = extractStatValue(combined, 'Current\\s*Location|Location|Current\\s*Scene');
  const tagline = extractStatValue(combined, 'Campaign\\s*Description|Campaign\\s*Subtitle|Tagline|Adventure\\s*Type|Summary|Premise') || '';
  const timeWeather = extractStatValue(combined, 'Time\\s*\\/\\s*Weather|Weather|Time');
  const pacingLine = extractStatValue(combined, 'Active\\s*Pacing\\s*Mode|Pacing\\s*Mode');
  const pacingGear = pacingLine
    ? (/tactical/i.test(pacingLine) ? 'TACTICAL' : (/mid|intent/i.test(pacingLine) ? 'MID' : 'NOVEL'))
    : (state?.pacingGear || null);

  const sceneDesc =
    extractStatValue(combined, 'Scene\\s*Description|Current\\s*Scene\\s*Description|Location\\s*Description|Atmosphere|Setting') ||
    [pacingGear ? `Pacing: ${pacingGear}` : '', timeWeather].filter(Boolean).join(' · ');

  const introSec = combined.match(/#{2,3}\s*(?:Opening\s*(?:Scene|Intro|Introduction)|Introduction)\s*\n+([\s\S]*?)(?=\n#{1,3}\s|$)/i);
  const openingIntro =
    extractStatValue(combined, 'Opening\\s*(?:Intro|Introduction|Scene)|Introduction|Intro') ||
    (introSec ? introSec[1].replace(/^\s*[-*]\s*/gm, '').trim() : '');

  const clocks = [];
  const seenClocks = new Set();
  const addClock = (label, cur, max) => {
    const clean = label.replace(/[*_`]/g, '').replace(/[:\-–]+$/, '').trim();
    if (!clean || max < 2 || max > 24 || cur < 0 || cur > max) return;
    if (/^(?:hp|hit points|ac|gold|slots|pact|level|turn|session|xp)$/i.test(clean)) return;
    const key = clean.toLowerCase();
    if (!seenClocks.has(key)) {
      seenClocks.add(key);
      clocks.push({ label: clean, cur, max });
    }
  };

  const clockSection = clockSrc.match(/#{2,3}\s*[^\n]*Clocks?[^\n]*\n([\s\S]*?)(?=\n#{1,3}\s|$)/i);
  (clockSection ? clockSection[1] : clockSrc).split('\n').forEach((rawLine) => {
    const line = rawLine.replace(/[*_`]/g, '').trim();
    if (!line || isMarkdownDividerRow(line) || /https?:\/\//i.test(line)) return;
    const tblM = line.match(/^\|\s*([^|]+?)\s*\|\s*(\d+)\s*\/\s*(\d+)\s*\|?/);
    if (tblM) {
      addClock(tblM[1], Number(tblM[2]), Number(tblM[3]));
      return;
    }
    const kvM = line.match(/^(?:[-*]\s*)?([^:[\]()|]{3,50}?)\s*(?::|\[|\()\s*(\d+)\s*(?:\/|of)\s*(\d+)\s*(?:\]|\))?/i);
    if (kvM) addClock(kvM[1], Number(kvM[2]), Number(kvM[3]));
  });

  const milestones = [];
  const seenMilestones = new Set();
  const addMilestone = (status, text) => {
    const clean = text.replace(/[*_`]/g, '').trim();
    if (clean && !seenMilestones.has(clean.toLowerCase())) {
      seenMilestones.add(clean.toLowerCase());
      milestones.push({ status, text: clean });
    }
  };

  const activeObj = extractStatValue(combined, 'Active\\s*Objective|Current\\s*Objective|Main\\s*Objective');
  if (activeObj) addMilestone('ACTIVE', activeObj);

  const milestoneSection = threadSrc.match(/#{2,3}\s*[^\n]*(?:Milestone|Quest|Objective|Mission|Goal|Arc|Threads?)[^\n]*\n([\s\S]*?)(?=\n#{1,3}\s|$)/i);
  (milestoneSection ? milestoneSection[1] : threadSrc).split('\n').forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line || isMarkdownDividerRow(line)) return;
    const tagM = line.match(/^(?:[-*]|\d+\.)?\s*\[(ACTIVE|UPCOMING|COMPLETED|DONE|FAILED|IN PROGRESS)\]\s*(.+)/i);
    if (tagM) {
      addMilestone(tagM[1].toUpperCase(), tagM[2]);
      return;
    }
    const chkM = line.match(/^(?:[-*]|\d+\.)?\s*\[([ xX])\]\s*(.+)/);
    if (chkM) {
      addMilestone(chkM[1].trim().toLowerCase() === 'x' ? 'COMPLETED' : 'ACTIVE', chkM[2]);
      return;
    }
    if (milestoneSection) {
      const bM = line.match(/^(?:[-*]|\d+\.)\s+(.+)/);
      if (bM && !/^\d+\s*\/\s*\d+$/.test(bM[1])) addMilestone('ACTIVE', bM[1]);
    }
  });

  return {
    location,
    tagline,
    sceneDesc,
    openingIntro,
    pacingGear,
    clocks: clocks.slice(0, 8),
    milestones: milestones.slice(0, 10)
  };
}

function parseStyleGuideMarkdown(md) {
  const out = { globalStyle: '', presets: {}, anchors: [] };
  if (!md || !md.trim()) return out;

  const globalM = md.match(/#{2,3}\s*Global\s*Visual\s*Style[^\n]*\n+([\s\S]*?)(?=\n#{1,3}\s|$)/i);
  if (globalM) out.globalStyle = globalM[1].replace(/\n+/g, ' ').replace(/[*_`]/g, '').trim();

  const presetsM = md.match(/#{2,3}\s*Framing\s*Presets[^\n]*\n([\s\S]*?)(?=\n#{1,3}\s|$)/i);
  if (presetsM) {
    presetsM[1].split('\n').forEach((raw) => {
      if (isMarkdownDividerRow(raw)) return;
      const m = raw.replace(/^\s*[-*]\s*/, '').replace(/[*_`]/g, '').match(/^([a-z_ ]+)\s*:\s*(.+)$/i);
      if (m) out.presets[m[1].trim().toLowerCase().replace(/\s+/g, '_')] = m[2].trim();
    });
  }

  const anchorsM = md.match(/#{2,3}\s*Character\s*Visual\s*Anchors[^\n]*\n([\s\S]*?)(?=\n#{1,3}\s|$)/i);
  if (anchorsM) {
    anchorsM[1].split('\n').forEach((raw) => {
      if (isMarkdownDividerRow(raw)) return;
      const m = raw.replace(/^\s*[-*]\s*/, '').replace(/[*_`]/g, '').match(/^([^:]+):\s*(.+)$/);
      if (!m) return;
      const keys = m[1].split(/[/,|]/).map((k) => k.trim().toLowerCase()).filter(Boolean);
      if (keys.length > 0 && m[2].trim()) out.anchors.push({ keys, text: m[2].trim() });
    });
  }
  return out;
}
