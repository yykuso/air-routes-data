// cache/ に取得済みのデータを読む
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createAirportIndex } from "./airports.mjs";
import { parseCsv } from "./csv.mjs";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const CACHE = path.join(ROOT, "cache");
export const inCache = (...p) => path.join(CACHE, ...p);
export const readJson = (file, fallback) => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : fallback);

export function loadPages(lang) {
  const dir = inCache(`pages-${lang}`);
  return readdirSync(dir).flatMap((f) => readJson(path.join(dir, f)));
}

/** { en: { 転送元: 転送先 }, ja: … } と、航空会社の { 題名: { title, other } }（other はもう一方の言語の題名） */
export const loadTitles = () => readJson(inCache("titles.json"), { redirects: { en: {}, ja: {} }, airlines: { en: {}, ja: {} } });

export function loadAirportIndex(redirects) {
  return createAirportIndex({
    ourairports: parseCsv(readFileSync(inCache("ourairports.csv"), "utf8")),
    wikidata: parseCsv(readFileSync(inCache("wikidata.csv"), "utf8")),
    redirects,
  });
}

/** VRS の便ごとの行を、2 空港の区間ごとの航空会社にまとめる */
export function loadVrsPairs(index) {
  const csvs = (dir) => readdirSync(inCache("vrs", dir), { recursive: true }).filter((f) => f.endsWith(".csv")).map((f) => readFileSync(inCache("vrs", dir, f), "utf8"));
  const names = new Map(csvs("airlines").flatMap(parseCsv).map((a) => [a.Code, { name: a.Name, nameJa: null }]));
  // VRS はコードが使い回された会社の名前が古いままなので、手で直した名前を優先する
  for (const [code, fixed] of Object.entries(readJson(path.join(ROOT, "data/airline-names.json"), {}))) names.set(code, fixed);
  const pairs = new Map();
  for (const text of csvs("routes")) for (const line of text.split(/\r?\n/).slice(1)) {
    const [, , , airline, codes] = line.split(",");
    if (!codes) continue;
    const stops = codes.split("-").map((c) => index.byIcao(c)?.id);
    for (let i = 1; i < stops.length; i++) {
      const [from, to] = [stops[i - 1], stops[i]].sort();
      if (!from || !to || from === to) continue;
      const key = `${from}|${to}`;
      const pair = pairs.get(key) ?? { from, to, airlines: new Map() };
      pairs.set(key, pair);
      if (names.has(airline)) pair.airlines.set(airline, { key: names.get(airline).name, ...names.get(airline) });
    }
  }
  return [...pairs.values()].map((p) => ({ ...p, airlines: [...p.airlines.values()] }));
}

/** 実行日（日本時間） */
export const todayInJapan = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
