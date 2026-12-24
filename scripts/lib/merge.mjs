// 各空港の行き先の一覧を、2 空港を結ぶ路線にまとめる

const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

export function mergeRoutes({ listings, vrsPairs, overrides, suspended = new Set() }) {
  const pairs = new Map();
  const add = (a, b, airline, seasonal, source) => {
    const key = pairKey(a, b);
    const route = pairs.get(key) ?? { source, airlines: new Map() };
    pairs.set(key, route);
    if (!airline) return;
    const id = airline.key ?? airline.name;
    const known = route.airlines.get(id);
    if (known) { known.seasonal &&= seasonal; known.nameJa ??= airline.nameJa; }
    else route.airlines.set(id, { name: airline.name, nameJa: airline.nameJa ?? null, seasonal });
  };

  const listed = new Set(listings.map((l) => l.airportId));
  for (const { airportId, rows } of listings) for (const { destId, airline, seasonal } of rows)
    if (destId !== airportId) add(airportId, destId, airline, seasonal, "wikipedia");

  for (const { from, to, airlines } of vrsPairs) {
    if (from === to || listed.has(from) || listed.has(to)) continue;
    add(from, to, null, false, "vrs");
    for (const airline of airlines) add(from, to, airline, false, "vrs");
  }

  // 全便運休の空港は、相手側の表や VRS が古いまま残していても載せない
  for (const key of pairs.keys()) if (key.split("|").some((id) => suspended.has(id))) pairs.delete(key);

  const unusedRemovals = [];
  for (const { from, to, airline } of overrides.remove) {
    const key = pairKey(from, to), route = pairs.get(key);
    const label = `${from}-${to}${airline ? ` ${airline}` : ""}`;
    if (!route) { unusedRemovals.push(label); continue; }
    if (!airline) { pairs.delete(key); continue; }
    const id = [...route.airlines].find(([, a]) => a.name === airline)?.[0];
    if (id === undefined) { unusedRemovals.push(label); continue; }
    route.airlines.delete(id);
    if (!route.airlines.size) pairs.delete(key);
  }
  for (const { from, to, airlines } of overrides.add) {
    const key = pairKey(from, to);
    const route = pairs.get(key) ?? { airlines: new Map() };
    pairs.set(key, route);
    route.source = "official";
    for (const a of airlines) {
      const id = [...route.airlines].find(([, x]) => x.name === a.name)?.[0] ?? a.name;
      route.airlines.set(id, { name: a.name, nameJa: a.nameJa ?? null, seasonal: Boolean(a.seasonal) });
    }
  }

  const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const routes = [...pairs].sort(([a], [b]) => compare(a, b)).map(([key, { source, airlines }]) => {
    const [from, to] = key.split("|");
    return { from, to, source, airlines: [...airlines.values()].sort((a, b) => compare(a.name, b.name)) };
  });
  return { routes, report: { unusedRemovals } };
}

/** 前回から 10% 以上変わった項目（表の書式変更による大量の抜けを疑う） */
export function checkChange(prev, next) {
  if (!prev) return [];
  return ["airports", "routes"].filter((k) => Math.abs(next[k] - prev[k]) * 10 >= prev[k]).map((k) => `${k}: ${prev[k]} → ${next[k]}`);
}
