// cache/ のデータから public/ の 3 ファイルと reports/ を作る
// 使い方: node scripts/build.mjs [--force]（--force は件数の大きな変化を認める）
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseDestinations } from "./lib/destinations.mjs";
import { checkChange, mergeRoutes } from "./lib/merge.mjs";
import { ROOT, loadAirportIndex, loadPages, loadTitles, loadVrsPairs, readJson, todayInJapan } from "./lib/sources.mjs";

const today = todayInJapan();
const titles = loadTitles();
const index = loadAirportIndex(titles.redirects);
const overrides = readJson(path.join(ROOT, "data/overrides.json"));
const out = (...p) => path.join(ROOT, ...p);
const count = (map, key, detail) => { const v = map.get(key) ?? { n: 0, detail }; v.n++; map.set(key, v); };
const plain = (title) => title.replace(/\s*[(（][^)）]*[)）]$/, "");

/** 航空会社を、英語版の題名を基準に 1 つにそろえる */
function toAirline(lang, { title, name }) {
  if (!title) return { key: name, name, nameJa: lang === "ja" ? name : null };
  const { title: own, other } = titles.airlines[lang][title] ?? { title, other: null };
  const [en, ja] = lang === "en" ? [own, other] : [other, own];
  return { key: en ?? ja, name: plain(en ?? ja), nameJa: ja && plain(ja) };
}

const airports = new Map();
const suspended = new Set(), listings = [], unknownPages = [], unknownDests = new Map(), warnings = [];
for (const lang of ["en", "ja"]) for (const page of loadPages(lang)) {
  const airport = index.byTitle(lang, page.title);
  if (lang === "ja" && airport?.country !== "JP") continue;
  const parsed = parseDestinations(page.text, { today });
  if (!airport) { if (parsed.rows.length) unknownPages.push(`${page.title}（${parsed.rows.length} 件）`); continue; }
  warnings.push(...parsed.warnings.map((w) => `${page.title}: ${w}`));
  if (parsed.suspended) suspended.add(airport.id);
  if (!parsed.tables) continue;
  airports.set(airport.id, airport);
  const rows = [];
  for (const { airline, dest, seasonal } of parsed.rows) {
    const to = index.byTitle(lang, dest.title);
    if (!to) { count(unknownDests, dest.title ?? `（リンクなし）${dest.name}`, page.title); continue; }
    airports.set(to.id, to);
    rows.push({ destId: to.id, airline: toAirline(lang, airline), seasonal });
  }
  listings.push({ airportId: airport.id, lang, rows });
}

const vrsPairs = loadVrsPairs(index);
const { routes, report } = mergeRoutes({ listings, vrsPairs, overrides, suspended });
const routeCount = new Map();
for (const { from, to } of routes) for (const id of [from, to]) {
  routeCount.set(id, (routeCount.get(id) ?? 0) + 1);
  if (!airports.has(id)) airports.set(id, index.byIcao(id));
}

const served = [...routeCount.keys()].sort().map((id) => airports.get(id));
const point = ({ lon, lat }) => [lon, lat];
const collection = (features) => `{"type":"FeatureCollection","features":[\n${features.map((f) => JSON.stringify(f)).join(",\n")}\n]}\n`;
const airportsJson = collection(served.map((a) => {
  const { lon, lat, ...properties } = a;
  return { type: "Feature", properties: { ...properties, routeCount: routeCount.get(a.id) }, geometry: { type: "Point", coordinates: [lon, lat] } };
}));
const routesJson = collection(routes.map(({ from, to, airlines, source }) => ({
  type: "Feature", properties: { from, to, airlines, source },
  geometry: { type: "LineString", coordinates: [point(airports.get(from)), point(airports.get(to))] },
})));

const prev = readJson(out("public/meta.json"), null);
const counts = { airports: served.length, routes: routes.length };
const bySource = Object.fromEntries(["wikipedia", "vrs", "official"].map((s) => [s, routes.filter((r) => r.source === s).length]));
const meta = {
  updated: today, ...counts, routesBySource: bySource, license: "CC BY-SA 4.0",
  sources: [
    { name: "Wikipedia", url: "https://en.wikipedia.org/", license: "CC BY-SA 4.0" },
    { name: "Virtual Radar Server standing-data", url: "https://github.com/vradarserver/standing-data", license: "CC0 1.0" },
    { name: "OurAirports", url: "https://ourairports.com/data/", license: "Public Domain" },
    { name: "Wikidata", url: "https://www.wikidata.org/", license: "CC0 1.0" },
  ],
};

// --- 報告 ---
const listedBy = new Map(listings.map((l) => [l.airportId, new Set()]));
for (const l of listings) for (const r of l.rows) listedBy.get(l.airportId).add(r.destId);
const oneSided = routes.filter((r) => listedBy.has(r.from) && listedBy.has(r.to) && !(listedBy.get(r.from).has(r.to) && listedBy.get(r.to).has(r.from)));
const changes = checkChange(prev, counts);
const top = [...unknownDests].sort((a, b) => b[1].n - a[1].n);
const list = (items) => (items.length ? items.map((s) => `- ${s}`).join("\n") : "なし");
const latest = `# データの報告（${today}）

| | 前回 | 今回 |
|---|---|---|
| 空港 | ${prev?.airports ?? "-"} | ${counts.airports} |
| 区間 | ${prev?.routes ?? "-"} | ${counts.routes} |

- 出どころ：Wikipedia ${bySource.wikipedia}、VRS（未確認）${bySource.vrs}、公式で確認 ${bySource.official}
- 両端に表があるのに片方にしか載っていない区間：${oneSided.length}
- 空港に結び付かなかった行き先：${top.length} 種類、のべ ${top.reduce((s, [, v]) => s + v.n, 0)} 件

## 10% 以上の変化

${list(changes)}

## 当たらなくなった除外（overrides.json）

${list(report.unusedRemovals)}

## 全便運休・閉鎖中とみなした空港

${list([...suspended].map((id) => index.byIcao(id)?.name ?? id))}

## 結び付かなかった行き先（多い順に 100 件）

${list(top.slice(0, 100).map(([t, v]) => `${t}：${v.n}（例 ${v.detail}）`))}

## 空港に結び付かなかった記事

${list(unknownPages)}

## 読み取りの警告

${list(warnings)}
`;

// 国内線：英語版・日本語版の両端の表と VRS で食い違う区間
const isJp = (id) => airports.get(id)?.country === "JP";
const label = (id) => { const a = airports.get(id) ?? index.byIcao(id); return `${a.nameJa ?? a.name}（${a.iata ?? id}）`; };
const tables = new Map(listings.filter((l) => isJp(l.airportId)).map((l) => [`${l.lang}|${l.airportId}`, l.rows]));
const jpPairs = new Map();
const note = (a, b) => { const k = [a, b].sort().join("|"); if (a !== b && !jpPairs.has(k)) jpPairs.set(k, { vrs: null }); return jpPairs.get(k); };
for (const l of listings) if (isJp(l.airportId)) for (const r of l.rows) if (isJp(r.destId)) note(l.airportId, r.destId);
for (const p of vrsPairs) if (index.byIcao(p.from)?.country === "JP" && index.byIcao(p.to)?.country === "JP") note(p.from, p.to).vrs = p.airlines.map((a) => a.name);
const decided = new Set([...overrides.add, ...overrides.remove].map((o) => [o.from, o.to].sort().join("|")));
const domestic = [];
for (const [key, { vrs }] of [...jpPairs].sort()) {
  const [a, b] = key.split("|");
  const cells = [["en", a, b], ["en", b, a], ["ja", a, b], ["ja", b, a]].map(([lang, x, y]) => {
    const rows = tables.get(`${lang}|${x}`);
    if (!rows) return "表なし";
    return [...new Set(rows.filter((r) => r.destId === y).map((r) => r.airline.nameJa ?? r.airline.name))].join("・") || "×";
  });
  if (!cells.includes("×") || decided.has(key)) continue;
  domestic.push({ wiki: cells.some((c) => c !== "×" && c !== "表なし"), line: `| ${key.replace("|", "-")} | ${label(a)} – ${label(b)} | ${cells.join(" | ")} | ${vrs ? vrs.join("・") || "あり" : "-"} |` });
}
const head = "| ID | 区間 | 英 A→B | 英 B→A | 日 A→B | 日 B→A | VRS |\n|---|---|---|---|---|---|---|\n";
const domesticMd = `# 国内線で食い違う区間（${today}）\n\n確かめたら \`data/overrides.json\` に書く（書いた区間はここから消える）。\n\n## Wikipedia のどれかの表にある（いまは路線として出る）\n\n${head}${domestic.filter((d) => d.wiki).map((d) => d.line).join("\n")}\n\n## VRS だけにある（いまは出ない）\n\n${head}${domestic.filter((d) => !d.wiki).map((d) => d.line).join("\n")}\n`;

mkdirSync(out("reports"), { recursive: true });
writeFileSync(out("reports/latest.md"), latest);
writeFileSync(out("reports/domestic.md"), domesticMd);
console.log(latest.split("## 当たらなく")[0]);
if (changes.length && !process.argv.includes("--force")) {
  console.error("件数が大きく変わったので public/ は書き換えない。確かめて問題なければ --force を付ける");
  process.exit(1);
}
mkdirSync(out("public"), { recursive: true });
writeFileSync(out("public/airports.geojson"), airportsJson);
writeFileSync(out("public/routes.geojson"), routesJson);
writeFileSync(out("public/meta.json"), `${JSON.stringify(meta, null, 2)}\n`);
