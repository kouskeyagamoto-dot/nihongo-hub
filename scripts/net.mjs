// Weekly refresh of the "Net Japanese" page: reads the public RSS feeds of a fixed list of Japanese sites and keeps the
// headlines about slang, language and internet culture. Only the title, link and date are stored, never the article.
// Runs in GitHub Actions (.github/workflows/net.yml) with no packages installed. Usage: node scripts/net.mjs public/net.json
import { readFile, writeFile } from "node:fs/promises";

/** Feeds read in full: address, and how many days back counts as new (language sites post rarely). */
export const FEEDS = [
  ["https://kotoba.ninjal.ac.jp/feed/", 45],
  ["https://kai-you.net/contents/feed.rss", 9],
  ["https://oggi.jp/feed", 9],
  ["https://bunshun.jp/list/feed/rss", 9],
  ["https://president.jp/list/rss", 9],
  ["https://realsound.jp/tech/feed", 9],
  ["https://news.denfaminicogamer.jp/feed", 9],
  ["https://rocketnews24.com/feed/", 9],
  ["https://dailyportalz.jp/feed/headline", 9],
  ["https://www.j-cast.com/index.xml", 9],
  ["https://rss.itmedia.co.jp/rss/2.0/news_bursts.xml", 9],
  ["https://internet.watch.impress.co.jp/data/rss/1.0/iw/feed.rdf", 9],
  ["https://numan.tokyo/rss", 21],
  // Hatena Bookmark's keyword feeds: pages people saved lately whose title has the word. Only links to SITES below are kept.
  ...["若者言葉", "流行語", "新語", "ネットスラング", "ネットミーム", "ネット用語", "日本語 誤用", "方言", "Z世代 言葉", "死語"]
    .map(q => [`https://b.hatena.ne.jp/q/${encodeURIComponent(q)}?mode=rss&sort=recent&target=title&users=1`, 35]),
];
/** The only sites a headline may link to, with the name shown in the app: news and language sites with editors. */
export const SITES = {
  "kotoba.ninjal.ac.jp": "国立国語研究所", "dictionary.sanseido-publ.co.jp": "三省堂", "bunka.go.jp": "文化庁", "salon.mainichi-kotoba.jp": "毎日ことばplus", "japanknowledge.com": "JapanKnowledge",
  "kai-you.net": "KAI-YOU", "nlab.itmedia.co.jp": "ねとらぼ", "itmedia.co.jp": "ITmedia", "withnews.jp": "withnews", "j-cast.com": "J-CASTニュース", "rocketnews24.com": "ロケットニュース24", "dailyportalz.jp": "デイリーポータルZ",
  "oricon.co.jp": "ORICON NEWS", "nippon.com": "nippon.com", "huffingtonpost.jp": "ハフポスト", "sankei.com": "産経新聞", "businessinsider.jp": "Business Insider", "resemom.jp": "リセマム", "shueisha.online": "集英社オンライン",
  "bunshun.jp": "文春オンライン", "gendai.media": "現代ビジネス", "president.jp": "PRESIDENT Online", "toyokeizai.net": "東洋経済オンライン", "diamond.jp": "ダイヤモンド・オンライン",
  "oggi.jp": "Oggi.jp", "precious.jp": "Precious.jp", "dime.jp": "＠DIME", "hugkum.sho.jp": "HugKum", "news.mynavi.jp": "マイナビニュース", "gakumado.mynavi.jp": "マイナビ学生の窓口",
  "webtan.impress.co.jp": "Web担当者Forum", "internet.watch.impress.co.jp": "INTERNET Watch", "game.watch.impress.co.jp": "GAME Watch", "realsound.jp": "Real Sound", "numan.tokyo": "numan", "dengekionline.com": "電撃オンライン", "news.denfaminicogamer.jp": "電ファミニコゲーマー", "news.nicovideo.jp": "ニコニコニュース",
};

// Words that mark a headline as being about slang or net culture, by how strongly they do.
const STRONG = /流行語|新語|若者言葉|若者ことば|スラング|ネット用語|ミーム|死語|造語|略語|方言|言い回し|語源|誤用|辞書|辞典|国語|日本語|言葉遣い|言葉づかい|タメ口|敬語|絵文字|顔文字|構文|[「『][^」』]{1,14}[」』](って何|とは|の意味|の使い方)|(ことば|言葉)(の意味|とは|ランキング|たち|一覧|が流行)/;
const MID = /Z世代|α世代|若者|高校生|SNS|バズ|TikTok|LINE|ショート動画|推し|界隈|ネット文化|オタク|トレンド|話題|ネットの反応|由来|意味/;
// Kept out: this page is for language practice, so no crime, deaths, disasters, party politics or adult topics.
const SKIP = /死去|死亡|死者|急死|哀悼|追悼|遺体|殺|56す|逮捕|容疑|起訴|裁判|判決|強盗|暴行|虐待|わいせつ|性的|性暴力|性加害|セクシー|グラビア|水着|下着|アダルト|エロ|R-?18|18禁|風俗|淫夢|INMU|下ネタ|童貞|セックス|不倫|自殺|地震|津波|戦争|空爆|ミサイル|選挙|政党|政権|議員|大臣|首相|自民|立憲|維新|参院|衆院|訃報|薬物|詐欺|脆弱性|セール|%オフ|％オフ|割引|PR[：:】]|【PR|英語(の|圏|スラング)|韓国|中国の|出前授業|記念品|募集|開催|登壇|お知らせ|広報誌|公開しました/;

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const text = s => (s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => e[0] === "#"
  ? String.fromCodePoint(Math.min(0x10ffff, e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)) || 32) : ENT[e.toLowerCase()] ?? m)
  .replace(/<[^>]*>/g, "").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]+/g, " ").replace(/\s+/g, " ").trim();
const tag = (x, n) => x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, "i"))?.[1];

/** RSS 1.0, RSS 2.0 and Atom, read with patterns: the feeds are simple, and nothing in them is ever run. */
export function parseFeed(xml) {
  return [...xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)].map(([x]) => ({
    t: text(tag(x, "title")),
    u: text(tag(x, "link")) || text(x.match(/<link[^>]*href="([^"]+)"/i)?.[1]),
    d: Date.parse(text(tag(x, "pubDate") || tag(x, "dc:date") || tag(x, "published") || tag(x, "updated"))) || 0,
  }));
}
/** The address as a plain https link plus the site's name, or null if the site isn't on the list. Tracking parameters are removed. */
export function site(u) {
  try {
    const x = new URL(u);
    if (!/^https?:$/.test(x.protocol) || x.username || x.port) return null;
    const host = Object.keys(SITES).filter(h => x.hostname === h || x.hostname.endsWith("." + h)).sort((a, b) => b.length - a.length)[0];
    if (!host) return null;
    x.protocol = "https:"; x.hash = "";
    for (const k of [...x.searchParams.keys()]) if (/^(utm_|ref|from|rss|fm|display|rl_id)/i.test(k)) x.searchParams.delete(k);
    return x.href.length <= 300 ? { u: x.href, s: SITES[host] } : null;
  } catch { return null; }
}
/** How well a headline fits; below 6 it isn't about language or net culture. */
export const score = t => SKIP.test(t) || !/[\u3040-\u30ff]/.test(t) ? -1 : (STRONG.test(t) ? 6 : 0) + (MID.test(t) ? 3 : 0);
/** Two headlines about the same story: many shared letter pairs. */
const pairs = t => { const x = t.normalize("NFKC").replace(/[\s\p{P}\p{S}]/gu, ""); return new Set([...x].slice(1).map((c, i) => x[i] + c)); };
export const alike = (a, b) => { const A = pairs(a), B = pairs(b); let n = 0; for (const p of A) if (B.has(p)) n++; return n / Math.max(1, Math.min(A.size, B.size)) > 0.5; };
/** Monday of the week, Japan time, as YYYY-MM-DD. */
export const weekOf = ms => { const d = new Date(ms + 9 * 3600e3); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };

async function read(url) {
  const r = await fetch(url, { headers: { "user-agent": "weekly-rss-reader/1.0", accept: "application/rss+xml, application/xml, text/xml, */*" }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const buf = new Uint8Array(await r.arrayBuffer());
  if (buf.length > 5e6) throw new Error("too big");
  const enc = new TextDecoder("latin1").decode(buf.slice(0, 200)).match(/encoding=["']([\w-]+)/i)?.[1] || "utf-8";
  return new TextDecoder(enc).decode(buf);
}

export async function collect(now = Date.now(), old = []) {
  const all = [], report = [];
  await Promise.all(FEEDS.map(async ([url, days]) => {
    const name = decodeURIComponent(url).replace(/^https:\/\/(www\.)?/, "").slice(0, 40);
    try {
      const items = parseFeed(await read(url)).filter(i => i.t && i.d > now - days * 864e5 && i.d < now + 864e5);
      const good = items.map(i => ({ ...i, t: i.t.replace(/\s*[|｜]\s*[^|｜]{1,30}$/, "").slice(0, 140), ...(site(i.u) || { u: "" }), k: i.u.includes("ninjal.ac.jp/updates/") && !SKIP.test(i.t) ? 7 : score(i.t) })).filter(i => i.u && i.k >= 6);
      all.push(...good); report.push(`ok   ${name}: ${items.length} recent, ${good.length} fit`);
    } catch (e) { report.push(`FAIL ${name}: ${String(e.cause?.code || e.message).slice(0, 80)}`); }
  }));
  // Best fit first, nothing shown in an earlier week, each story once, at most three from one site.
  const before = old.flatMap(w => w.items), out = [], per = {};
  for (const i of all.sort((a, b) => b.k - a.k || b.d - a.d)) {
    if (out.length >= 16 || (per[i.s] || 0) >= 3 || [...before, ...out].some(x => x.u === i.u || alike(x.t, i.t))) continue;
    per[i.s] = (per[i.s] || 0) + 1; out.push(i);
  }
  const items = out.sort((a, b) => b.d - a.d).map(i => ({ t: i.t, u: i.u, s: i.s, d: new Date(i.d + 9 * 3600e3).toISOString().slice(0, 10) }));
  return { items, report: report.sort() };
}

if (process.argv[1]?.endsWith("net.mjs")) {
  const file = process.argv[2] || "public/net.json", now = Date.now(), w = weekOf(now);
  const old = (await readFile(file, "utf8").then(JSON.parse).catch(() => ({ weeks: [] }))).weeks.filter(x => x.w !== w);
  const { items, report } = await collect(now, old);
  console.log(report.join("\n"));
  if (process.argv[3]) await writeFile(process.argv[3], report.join("\n") + "\n");
  if (items.length < 3) { console.error(`Only ${items.length} new headlines, so the page stays as it is.`); process.exit(1); }
  await writeFile(file, JSON.stringify({ at: new Date(now).toISOString(), weeks: [{ w, items }, ...old].slice(0, 6) }, null, 1) + "\n");
  console.log(`${items.length} headlines for the week of ${w}`);
}
