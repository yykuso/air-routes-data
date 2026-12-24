// 就航路線の表から、today に運航している行き先を読み取る
import { findDestinationTables, isPassengerTable, isSuspended, templateEnd } from "./wikitext.mjs";

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MONTH = MONTHS.map((m) => `${m}|${m.slice(0, 3)}`).join("|");
const monthOf = (s) => MONTHS.findIndex((m) => m.startsWith(s.toLowerCase().slice(0, 3))) + 1;

/** 日付を YYYY-MM-DD にする。日がなければ月初（endOfMonth なら月末）。年がなければ null */
export function parseDate(text, { endOfMonth = false } = {}) {
  let y, m, d, r;
  if ((r = /(\d{4})[-|](\d{1,2})[-|](\d{1,2})/.exec(text))) [, y, m, d] = r;
  else if ((r = /(\d{4})年\s*(\d{1,2})月(?:\s*(\d{1,2})日)?/.exec(text))) [, y, m, d] = r;
  else if ((r = new RegExp(`(?:(\\d{1,2})\\s+)?\\b(${MONTH})\\b\\.?,?\\s+(\\d{4})`, "i").exec(text))) [d, m, y] = [r[1], monthOf(r[2]), r[3]];
  else if ((r = new RegExp(`\\b(${MONTH})\\b\\.?\\s+(\\d{1,2}),?\\s+(\\d{4})`, "i").exec(text))) [m, d, y] = [monthOf(r[1]), r[2], r[3]];
  else return null;
  d ??= endOfMonth ? new Date(Date.UTC(+y, +m, 0)).getUTCDate() : 1;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

const HAS_DATE = new RegExp(`\\d{4}|\\d月|\\b(?:${MONTH})\\b`, "i");

/**
 * かっこの中の但し書きを読む。
 * active: today に運航しているか、seasonal: 季節運航か、unreadable: 日付が読めない
 */
export function readNote(note, today) {
  const out = { active: true, seasonal: /季節|seasonal/i.test(note), unreadable: false };
  const off = () => { out.active = false; };
  const dated = (text, opt, fn) => {
    const date = parseDate(text, opt);
    if (date) fn(date);
    else if (HAS_DATE.test(text)) out.unreadable = true;
    return Boolean(date);
  };
  if (/チャーター|貨物|\bcharter|\bcargo/i.test(note)) off();

  if (/[ぁ-んァ-ヶ一-龠]/.test(note)) {
    if (/通年/.test(note)) return out;
    if (/運休|休止|欠航/.test(note)) {
      if (/まで/.test(note)) dated(note, { endOfMonth: true }, (d) => { if (today <= d) off(); }) || off();
      else if (/より|から|以降/.test(note)) dated(note, {}, (d) => { if (today >= d) off(); }) || off();
      else off();
    } else if (/廃止|終了|撤退|最終/.test(note)) {
      dated(note, { endOfMonth: true }, (d) => { if (today > d) off(); }) || out.unreadable || off();
    } else if (/まで/.test(note)) {
      dated(note, { endOfMonth: true }, (d) => { if (today > d) off(); });
    } else if (/就航|開設|開始|再開|予定|より|から/.test(note)) {
      if (!dated(note, {}, (d) => { if (today < d) off(); }) && !out.unreadable && /予定|未定/.test(note)) off();
    }
    return out;
  }

  // 動詞ごとに、次の動詞までの日付を読む
  const verbs = [...note.matchAll(/\b(begin(?:s|ning)?|starts?|starting|resum(?:es?|ing)|commenc(?:es?|ing)|ends?|ending|until|suspended|suspends?)\b/gi)];
  verbs.forEach((v, i) => {
    const text = note.slice(v.index + v[0].length, verbs[i + 1]?.index ?? note.length);
    const verb = v[1].toLowerCase();
    if (verb.startsWith("suspend")) {
      const next = verbs[i + 1]?.[1].toLowerCase();
      if (next !== "until" && !/^(begin|start|resum)/.test(next ?? "")) off();
    } else if (verb === "until") {
      const suspended = verbs[i - 1]?.[1].toLowerCase().startsWith("suspend");
      const ok = dated(text, { endOfMonth: true }, (d) => { if (suspended ? today < d : today > d) off(); });
      if (suspended && !ok) off();
    } else if (/^end/.test(verb)) dated(text, { endOfMonth: true }, (d) => { if (today > d) off(); });
    else dated(text, {}, (d) => { if (today < d) off(); });
  });
  return out;
}

const LINK = /\[\[([^\]|]*)(?:\|([^\]]*))?\]\]/;
const stripMarkup = (s) => s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/'{2,}/g, "").replace(/\s+/g, " ").trim();
const toLink = (m) => {
  const title = m[1].replace(/_/g, " ").split("#")[0].replace(/^:/, "").trim();
  return { title: title ? title[0].toUpperCase() + title.slice(1) : null, name: stripMarkup(m[2] || m[1]) };
};

/** 国旗などのテンプレートを除く。中身が本文に出るものは中身を残す */
function dropTemplates(s) {
  let out = "";
  for (let i = 0; i < s.length;) {
    const end = s.startsWith("{{", i) ? templateEnd(s, i) : -1;
    if (end < 0) { out += s[i++]; continue; }
    const parts = s.slice(i + 2, end - 2).split("|");
    const name = parts[0].trim().toLowerCase();
    if (name === "date") out += parts.slice(1).join("|").replace(/\|/g, "-");
    else if (/^(nowrap|small|nobr)$/.test(name)) out += dropTemplates(parts.slice(1).join("|"));
    else if (/^(ill|interlanguage link|仮リンク)$/.test(name)) out += `[[${parts[1]?.trim() ?? ""}]]`;
    i = end;
  }
  return out;
}

/** 開きかっこに対応する閉じかっこの次の位置。なければ行末 */
function parenEnd(s, start) {
  let depth = 0;
  for (let i = start; i < s.length; i++) {
    if (/[(（]/.test(s[i])) depth++;
    else if (/[)）]/.test(s[i]) && --depth === 0) return i + 1;
  }
  const eol = s.indexOf("\n", start);
  return eol < 0 ? s.length : eol;
}

function parseAirline(cell) {
  const s = dropTemplates(cell);
  const notes = [];
  let plain = "";
  for (let i = 0; i < s.length;) {
    const link = s.startsWith("[[", i) && LINK.exec(s.slice(i));
    if (link?.index === 0) { plain += link[0]; i += link[0].length; continue; }
    if (/[(（]/.test(s[i])) { const end = parenEnd(s, i); notes.push(s.slice(i + 1, end - 1)); i = end; continue; }
    plain += s[i++];
  }
  const m = LINK.exec(plain);
  const airline = m ? toLink(m) : { title: null, name: stripMarkup(plain).replace(/[★☆※†*]/g, "").trim() };
  return { airline, notes };
}

/** 行き先の欄を { dest, notes, mode } の並びにする */
function parseCell(cell, labels) {
  const s = dropTemplates(cell).replace(/^\s*;.*$/gm, "\n").replace(/^\s*[:*]+/gm, "\n");
  const items = [];
  let mode = "regular", group = 0, text = "", linkedSinceSep = false;
  const push = (dest) => items.push({ dest, notes: [], mode, group });
  const flush = () => {
    const t = stripMarkup(text).replace(/^(?:and|&|及び|と)\s+/i, "").replace(/\s+(?:and|&)$/i, "").replace(/^[・\s,.;/|]+|[・\s,.;:|]+$/g, "").trim();
    text = "";
    // リンクの前後に付いた飾りの文字は行き先ではない
    const heading = /^\[?(?:季節(?:運航|便|限定|運行)?|(チャーター)便?|(通年)(?:運航|便)?)\]?\s*[：:]?$/.exec(t);
    if (heading) {
      group++;
      mode = heading[1] ? "charter" : heading[2] ? "regular" : "seasonal";
      return;
    }
    if (!t || /^(?:and|&|both|via|or)$/i.test(t)) return;
    if (linkedSinceSep && !s.includes("・")) return;
    if (labels.has(t)) return push({ title: labels.get(t), name: t });
    const parts = t.split("・").map((p) => p.trim()).filter(Boolean);
    if (parts.length > 1 && parts.some((p) => labels.has(p))) for (const p of parts) push({ title: labels.get(p) ?? null, name: p });
    else push({ title: null, name: t });
  };
  for (let i = 0; i < s.length;) {
    const rest = s.slice(i, i + 400);
    let m;
    if ((m = /^'''?\s*(?:''\s*)?((?:seasonal|charter|regular|year[- ]round)[^'\n]{0,30}?)\s*:?\s*'{2,5}\s*:?/i.exec(rest))) {
      flush(); linkedSinceSep = false; group++;
      mode = /ch[ae]rter/i.test(m[1]) ? "charter" : /seasonal/i.test(m[1]) ? "seasonal" : "regular";
      i += m[0].length;
    } else if (rest.startsWith("[[") && (m = LINK.exec(rest)) && m.index === 0) {
      flush();
      if (!/^(?:file|image|ファイル|画像):/i.test(m[1])) push(toLink(m));
      linkedSinceSep = true;
      i += m[0].length;
    } else if (/[(（]/.test(s[i])) {
      flush();
      const end = parenEnd(s, i), note = s.slice(i + 1, end - 1);
      const size = /\ball\b/i.test(note) ? Infinity : /\bboth\b/i.test(note) ? 2 : 1;
      const current = items.filter((x) => x.group === group);
      for (const x of current.slice(-size)) x.notes.push(note);
      i = end;
    } else if ((m = /^(?:<br\s*\/?>|[,、，;\n])/i.exec(rest))) {
      flush(); linkedSinceSep = false; i += m[0].length;
    } else text += s[i++];
  }
  flush();
  return items;
}

/** 表の中で最初に出たリンクの「表示名 → 記事名」。日本語版は 2 回目からリンクを省くため */
function collectLabels(tables) {
  const labels = new Map();
  for (const t of tables) for (const p of t.params) for (const m of dropTemplates(p).matchAll(new RegExp(LINK, "g"))) {
    const { title, name } = toLink(m);
    if (title && !labels.has(name)) labels.set(name, title);
  }
  return labels;
}

export function parseDestinations(pageText, { today }) {
  const all = findDestinationTables(pageText);
  const labels = collectLabels(all);
  const rows = [], warnings = [];
  let tables = 0;
  for (const t of all) {
    if (!isPassengerTable(t.headings)) continue;
    if (t.unclosed) { warnings.push("表が閉じていない"); continue; }
    tables++;
    for (let i = 0; i < t.params.length;) {
      if (!t.params[i].trim()) { i++; continue; }
      const [airlineCell, destCell = ""] = t.params.slice(i, i + t.columns);
      i += t.columns;
      const { airline, notes: airlineNotes } = parseAirline(airlineCell);
      for (const { dest, notes, mode } of parseCell(destCell, labels)) {
        if (mode === "charter") continue;
        const read = [...airlineNotes, ...notes].map((n) => readNote(n, today));
        if (read.some((r) => r.unreadable)) warnings.push(`日付が読めない: ${airline.name} → ${dest.name}（${notes.join(" / ")}）`);
        if (read.some((r) => !r.active)) continue;
        rows.push({ airline, dest, seasonal: mode === "seasonal" || read.some((r) => r.seasonal) });
      }
    }
  }
  return { rows, warnings, tables, suspended: !tables && all.some((t) => isSuspended(t.headings)) };
}
