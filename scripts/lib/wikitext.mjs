// Wikipedia の記事から「就航路線」の表を切り出す

/** start にある {{ に対応する }} の次の位置。閉じていなければ -1 */
export function templateEnd(text, start) {
  let depth = 0;
  for (let i = start; i < text.length - 1; i++) {
    if (text.startsWith("{{", i)) { depth++; i++; }
    else if (text.startsWith("}}", i)) { depth--; i++; if (depth === 0) return i + 1; }
  }
  return -1;
}

/** 本文に出ない注釈のテンプレート */
const NOTE_TEMPLATE = /\{\{\s*(?:efn[\w-]*|refn|sfn|cn|fact|citation needed|dead link|better source needed|update inline|要出典|リンク切れ)\s*[|}]/i;

export function cleanWikitext(text) {
  let s = text
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref\b[^<>]*\/>/gi, "")
    .replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/<\/?nowiki\s*\/?>/gi, "");
  for (let from = 0; ;) {
    const m = NOTE_TEMPLATE.exec(s.slice(from));
    if (!m) return s;
    const start = from + m.index;
    const end = templateEnd(s, start);
    if (end < 0) from = start + 2;
    else { s = s.slice(0, start) + s.slice(end); from = start; }
  }
}

export function splitParams(body) {
  const out = [];
  let links = 0, templates = 0, from = 0;
  for (let i = 0; i < body.length; i++) {
    const two = body.slice(i, i + 2);
    if (two === "[[") { links++; i++; }
    else if (two === "]]") { links = Math.max(0, links - 1); i++; }
    else if (two === "{{") { templates++; i++; }
    else if (two === "}}") { templates = Math.max(0, templates - 1); i++; }
    else if (body[i] === "\n") links = 0; // 閉じ忘れたリンクに、以降の列を巻き込ませない
    else if (body[i] === "|" && !links && !templates) { out.push(body.slice(from, i)); from = i + 1; }
  }
  out.push(body.slice(from));
  return out;
}

const TABLE = /\{\{\s*(?:airport[ _-]dest(?:ination)?[ _-]list|空港就航地)\s*(?=[|}\n])/gi;
const HEADING = /^(={1,6})\s*(.*?)\s*\1\s*$/gm;

const ALL_SUSPENDED = /\ball (?:\w+ ){0,2}flights\b[^.]*\bsuspended\b|\bflights\b[^.]*\b(?:before \d|prior to the suspension)/i;

/** 表のすぐ上の行のうち、見出しの代わりになるもの（太字だけの行・定義の行・全便運休の一文） */
function introBefore(text, at) {
  const line = text.slice(0, at).trimEnd().split("\n").pop();
  const title = /^\s*(?:'{3}(.+?)'{3}|;\s*(.+?))\s*$/.exec(line);
  return title ? [title[1] ?? title[2]] : ALL_SUSPENDED.test(line) && !/\bha(?:s|ve) resumed\b/i.test(line) ? [ALL_SUSPENDED.exec(line)[0]] : [];
}

export function findDestinationTables(rawText) {
  const text = cleanWikitext(rawText);
  const headings = [...text.matchAll(HEADING)].map((m) => ({ at: m.index, level: m[1].length, title: m[2] }));
  return [...text.matchAll(TABLE)].map((m) => {
    const path = [];
    for (const h of headings) {
      if (h.at > m.index) break;
      while (path.length && path.at(-1).level >= h.level) path.pop();
      path.push(h);
    }
    const base = { headings: [...path.map((h) => h.title), ...introBefore(text, m.index)], params: [], columns: 2 };
    const end = templateEnd(text, m.index);
    if (end < 0) return { ...base, unclosed: true };
    let columns = 2;
    const params = [];
    let position = 0;
    // 最初の要素はテンプレート名の後ろ（空）なので捨てる
    for (const p of splitParams(text.slice(m.index + m[0].length, end - 2)).slice(1)) {
      const named = /^\s*([A-Za-z0-9_]{1,30})\s*=/.exec(p);
      if (!named) params[position++] = p;
      else if (/^\d+$/.test(named[1]) && +named[1] >= 1 && +named[1] <= 2000) params[+named[1] - 1] = p.slice(named[0].length);
      else if (/^3rdcoltitle$/i.test(named[1])) columns = 3;
    }
    return { ...base, params: Array.from(params, (p) => p ?? ""), columns };
  });
}

const CARGO = /cargo|freight|貨物/i;
const PASSENGER = /passenger|旅客/i;
const NOT_CURRENT = /former|previous|\bpast\b|defunct|histor|charter|unscheduled|restriction|future|planned|terminated|suspended|closure|before \d|prior to the suspension|かつて|以前|過去|歴史|沿革|廃止|休止|運休|撤退|チャーター|就航予定|新規就航|就航計画|時代|未定/i;

/** 空港そのものが全便運休・閉鎖中であることを表す見出しか */
export const isSuspended = (headings) => headings.some((h) => ALL_SUSPENDED.test(h) || /\bairport closure\b/i.test(h));

export function isPassengerTable(headings) {
  return headings.every((h) => !NOT_CURRENT.test(h) && (!CARGO.test(h) || PASSENGER.test(h)));
}
