// 元データを cache/ に取る。取得済みのものは飛ばすので、途中で止めても続きから再開できる
// 取り直すときは cache/ を消す。使い方: node scripts/fetch.mjs
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { parseDestinations } from "./lib/destinations.mjs";
import { inCache, loadAirportIndex, loadPages, loadTitles, readJson, todayInJapan } from "./lib/sources.mjs";
import { USER_AGENT, chunk, queryAll } from "./lib/wikimedia.mjs";

const TEMPLATES = { en: "Template:Airport destination list", ja: "Template:空港就航地" };
const OURAIRPORTS = "https://davidmegginson.github.io/ourairports-data/airports.csv";
const VRS = "https://github.com/vradarserver/standing-data.git";
const SPARQL = `SELECT ?a ?iata ?icao ?en ?ja WHERE {
  { ?a wdt:P238 [] } UNION { ?a wdt:P239 [] }
  OPTIONAL { ?a wdt:P238 ?iata } OPTIONAL { ?a wdt:P239 ?icao }
  OPTIONAL { ?e schema:about ?a; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?en }
  OPTIONAL { ?j schema:about ?a; schema:isPartOf <https://ja.wikipedia.org/>; schema:name ?ja }
}`;

/** 途中で止まっても壊れたファイルを残さない */
function save(file, data) {
  writeFileSync(`${file}.tmp`, data);
  renameSync(`${file}.tmp`, file);
}

async function download(name, url, init) {
  const file = inCache(name);
  if (existsSync(file)) return;
  console.log(name);
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(180_000) });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  save(file, await res.text());
}

async function fetchPages(lang) {
  const dir = inCache(`pages-${lang}`), idFile = inCache(`ids-${lang}.json`);
  mkdirSync(dir, { recursive: true });
  let ids = readJson(idFile);
  if (!ids) {
    ids = [];
    for await (const { query } of queryAll(lang, { list: "embeddedin", eititle: TEMPLATES[lang], einamespace: "0", eilimit: "500" })) ids.push(...query.embeddedin.map((p) => p.pageid));
    save(idFile, JSON.stringify(ids));
  }
  const batches = chunk(ids, 50);
  for (const [n, batch] of batches.entries()) {
    const file = `${dir}/${n}.json`;
    if (existsSync(file)) continue;
    const pages = new Map();
    for await (const { query } of queryAll(lang, { pageids: batch.join("|"), prop: "revisions", rvprop: "content|timestamp", rvslots: "main" }))
      for (const p of query.pages) if (p.revisions) pages.set(p.pageid, { title: p.title, ts: p.revisions[0].timestamp, text: p.revisions[0].slots.main.content });
    save(file, JSON.stringify([...pages.values()]));
    console.log(`pages-${lang} ${n + 1}/${batches.length}`);
  }
}

/** 題名の転送先と、もう一方の言語の題名を調べる */
async function resolveTitles(lang, titles, { withOther }) {
  const other = lang === "en" ? "ja" : "en";
  const result = {};
  const batches = chunk(titles.filter((t) => !/[<>[\]{}|#]/.test(t)), 50);
  for (const [n, batch] of batches.entries()) {
    const moved = new Map(), others = new Map();
    for await (const { query } of queryAll(lang, { titles: batch.join("|"), redirects: "1", ...(withOther ? { prop: "langlinks", lllang: other, lllimit: "500" } : {}) })) {
      for (const r of [...(query.normalized ?? []), ...(query.redirects ?? [])]) moved.set(r.from, r.to);
      for (const p of query.pages ?? []) if (p.langlinks) others.set(p.title, p.langlinks[0].title);
    }
    for (const from of batch) {
      let title = from;
      for (let i = 0; i < 4 && moved.has(title); i++) title = moved.get(title);
      result[from] = { title, other: others.get(title) ?? null };
    }
    console.log(`titles-${lang} ${n + 1}/${batches.length}`);
  }
  return result;
}

async function fetchTitles() {
  const titles = loadTitles();
  const index = loadAirportIndex(titles.redirects);
  for (const lang of ["en", "ja"]) {
    const dests = new Set(), airlines = new Set();
    for (const page of loadPages(lang)) {
      const airport = index.byTitle(lang, page.title);
      if (!airport && !(page.title in titles.redirects[lang])) dests.add(page.title);
      if (lang === "ja" && airport?.country !== "JP") continue;
      for (const { airline, dest } of parseDestinations(page.text, { today: todayInJapan() }).rows) {
        if (dest.title && !index.byTitle(lang, dest.title) && !(dest.title in titles.redirects[lang])) dests.add(dest.title);
        if (airline.title && !(airline.title in titles.airlines[lang])) airlines.add(airline.title);
      }
    }
    console.log(`調べる題名（${lang}）: 行き先 ${dests.size}、航空会社 ${airlines.size}`);
    for (const [from, { title }] of Object.entries(await resolveTitles(lang, [...dests], { withOther: false }))) titles.redirects[lang][from] = title;
    save(inCache("titles.json"), JSON.stringify(titles));
    Object.assign(titles.airlines[lang], await resolveTitles(lang, [...airlines], { withOther: true }));
    save(inCache("titles.json"), JSON.stringify(titles));
  }
}

mkdirSync(inCache(), { recursive: true });
await download("ourairports.csv", OURAIRPORTS);
await download("wikidata.csv", "https://query.wikidata.org/sparql", {
  method: "POST",
  headers: { "user-agent": USER_AGENT, accept: "text/csv", "content-type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ query: SPARQL }),
});
if (!existsSync(inCache("vrs"))) {
  execFileSync("git", ["clone", "-q", "--depth", "1", VRS, inCache("vrs.tmp")], { stdio: "inherit" });
  renameSync(inCache("vrs.tmp"), inCache("vrs"));
}
await fetchPages("ja");
await fetchPages("en");
await fetchTitles();
console.log("取得完了");
