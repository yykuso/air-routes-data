// Wikimedia の API を 1 本ずつ呼ぶ。連絡先のない User-Agent の上限（毎分 10 回）を既定で守る
// https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits
const contact = process.env.WIKIMEDIA_CONTACT;
export const USER_AGENT = contact ? `air-routes-data/1.0 (${contact})` : "airport-table-reader/1.0";
const GAP_MS = contact ? 500 : 6500;
const MAX_TRIES = 12;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let last = 0;

export async function callApi(lang, params) {
  for (let tries = 1; tries <= MAX_TRIES; tries++) {
    await sleep(Math.max(0, last + GAP_MS - Date.now()));
    last = Date.now();
    try {
      const res = await fetch(`https://${lang}.wikipedia.org/w/api.php`, {
        method: "POST",
        headers: { "user-agent": USER_AGENT, "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ format: "json", formatversion: "2", maxlag: "5", ...params }),
        signal: AbortSignal.timeout(60_000),
      });
      if (!res.ok) {
        console.log(`  HTTP ${res.status}。待ってからやり直す`);
        await sleep((Number(res.headers.get("retry-after")) || 30) * 1000 + 1000);
        continue;
      }
      const json = await res.json();
      if (!json.error) return json;
      if (json.error.code !== "maxlag") throw Object.assign(new Error(`${json.error.code}: ${json.error.info}`), { fatal: true });
      await sleep(6000);
    } catch (error) {
      if (error.fatal) throw error;
      console.log(`  ${error.message}。やり直す`);
    }
  }
  throw new Error(`Wikipedia（${lang}）の API に ${MAX_TRIES} 回失敗した`);
}

/** 続きがあれば最後まで読み、応答を順に返す */
export async function* queryAll(lang, params) {
  let next = {};
  do {
    const json = await callApi(lang, { action: "query", ...params, ...next });
    yield json;
    next = json.continue;
  } while (next);
}

export const chunk = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));
