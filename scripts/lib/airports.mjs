// 記事の題名・ICAO コードから OurAirports の空港を引く

const round = (v) => Math.round(Number(v) * 1e4) / 1e4;

function titleFromLink(link) {
  const m = /^https?:\/\/en\.wikipedia\.org\/wiki\/([^?#]+)/.exec(link);
  if (!m) return null;
  try { return decodeURIComponent(m[1]).replace(/_/g, " "); } catch { return null; }
}

export function createAirportIndex({ ourairports, wikidata, redirects }) {
  const byIcao = new Map(), byIata = new Map(), byLink = new Map();
  const setOnce = (map, key, value) => { if (key && !map.has(key)) map.set(key, value); };
  const open = ourairports.filter((a) => a.type !== "closed");
  const airports = open.map((a) => ({
    raw: a,
    airport: { id: a.ident, iata: a.iata_code || null, icao: a.icao_code || null, name: a.name, nameJa: null, country: a.iso_country, lon: round(a.longitude_deg), lat: round(a.latitude_deg) },
  }));
  // 正式な ICAO コードを先に登録し、別の欄のコードで上書きしない
  for (const { raw, airport } of airports) { setOnce(byIcao, raw.icao_code, airport); setOnce(byIata, raw.iata_code, airport); setOnce(byLink, titleFromLink(raw.wikipedia_link), airport); }
  for (const { raw, airport } of airports) { setOnce(byIcao, raw.ident, airport); setOnce(byIcao, raw.gps_code, airport); }

  const items = new Map();
  for (const { a, iata, icao, en, ja } of wikidata) {
    const item = items.get(a) ?? { iata: new Set(), icao: new Set(), en, ja };
    if (iata) item.iata.add(iata);
    if (icao) item.icao.add(icao);
    items.set(a, item);
  }
  const titles = { en: new Map(), ja: new Map() };
  const first = (codes, map) => { for (const c of codes) if (map.has(c)) return map.get(c); return null; };
  for (const { iata, icao, en, ja } of items.values()) {
    // ICAO があるのに見つからない空港は閉鎖済みのことが多く、IATA は使い回されるので、名前も同じときだけ使う
    const byCode = first(icao, byIcao);
    const byIataCode = first(iata, byIata);
    const airport = byCode ?? (icao.size === 0 || !byIataCode?.icao || byIataCode.name === en ? byIataCode : null) ?? byLink.get(en) ?? null;
    if (!airport) continue;
    if (ja) airport.nameJa ??= ja.replace(/\s*[(（][^)）]*[)）]$/, "");
    if (en) titles.en.set(en, airport);
    if (ja) titles.ja.set(ja, airport);
  }
  return {
    byIcao: (code) => byIcao.get(code) ?? null,
    byTitle(lang, title) {
      if (!title) return null;
      const target = redirects[lang]?.[title] ?? title;
      return titles[lang].get(target) ?? (lang === "en" ? byLink.get(target) ?? null : null);
    },
  };
}
