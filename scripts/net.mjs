// Weekly refresh of the "Net Japanese" page: reads the public RSS feeds of a fixed list of Japanese sites and keeps the
// headlines about slang, language and internet culture. Only the title, link and date are stored, never the article.
// Runs in GitHub Actions (.github/workflows/net.yml) with no packages installed. Usage: node scripts/net.mjs public/net.json
import { readFile, writeFile } from "node:fs/promises";

/** id, name shown in the app, the host links must point to, feed addresses to try in order, and how closely the site fits (added to each score). */
export const SOURCES = [
  ["nlab", "ねとらぼ", "itmedia.co.jp", ["https://rss.itmedia.co.jp/rss/2.0/netlab.xml"], 2],
  ["kaiyou", "KAI-YOU", "kai-you.net", ["https://kai-you.net/contents/feed.rss", "https://kai-you.net/feed", "https://kai-you.net/rss"], 2],
  ["withnews", "withnews", "withnews.jp", ["https://withnews.jp/rss/consumer/new.rdf", "https://withnews.jp/rss/all/new.rdf"], 2],
  ["jcast", "J-CASTニュース", "j-cast.com", ["https://www.j-cast.com/index.xml", "https://www.j-cast.com/trend/index.xml"], 0],
  ["rocket", "ロケットニュース24", "rocketnews24.com", ["https://rocketnews24.com/feed/"], 1],
  ["iwatch", "INTERNET Watch", "impress.co.jp", ["https://internet.watch.impress.co.jp/data/rss/1.0/iw/feed.rdf"], 0],
  ["itnews", "ITmedia NEWS", "itmedia.co.jp", ["https://rss.itmedia.co.jp/rss/2.0/news_bursts.xml"], 0],
  ["kotobaplus", "毎日ことばplus", "mainichi-kotoba.jp", ["https://salon.mainichi-kotoba.jp/feed", "https://salon.mainichi-kotoba.jp/archives/feed"], 4],
  ["kotobaken", "ことば研究館", "kotobaken.jp", ["https://kotobaken.jp/feed/", "https://kotobaken.jp/feed"], 4],
  ["sanseido", "三省堂 ことばのコラム", "sanseido-publ.co.jp", ["https://dictionary.sanseido-publ.co.jp/feed", "https://dictionary.sanseido-publ.co.jp/column/feed"], 4],
  ["dpz", "デイリーポータルZ", "dailyportalz.jp", ["https://dailyportalz.jp/feed/headline"], 2],
  ["realsound", "Real Sound テック", "realsound.jp", ["https://realsound.jp/tech/feed", "https://realsound.jp/tech/index.xml"], 1],
  ["gakumado", "マイナビ学生の窓口", "mynavi.jp", ["https://gakumado.mynavi.jp/feed", "https://gakumado.mynavi.jp/rss"], 2],
  ["denfami", "電ファミニコゲーマー", "denfaminicogamer.jp", ["https://news.denfaminicogamer.jp/feed"], 0],
  ["nhk", "NHK", "nhk", ["https://news.web.nhk/n-data/conf/na/rss/cat0.xml", "https://www.nhk.or.jp/rss/news/cat0.xml"], 0],
  ["numan", "numan", "numan.tokyo", ["https://numan.tokyo/feed"], 1],
];

// Words that mark a headline as being about slang or net culture, by how strongly they do.
const STRONG = /流行語|新語|若者言葉|若者ことば|スラング|ネット用語|ネットミーム|ミーム|死語|造語|略語|方言|言い回し|語源|誤用|辞書|辞典|国語|日本語|ことば|言葉|タメ口|敬語|絵文字|顔文字|構文|[「『][^」』]{1,14}[」』](って何|とは|の意味|の使い方)/;
const MID = /Z世代|α世代|若者|SNS|バズ|話題|TikTok|インスタ|LINE|YouTube|ショート動画|推し|界隈|炎上|ネット文化|オタク|トレンド|流行|高校生|大学生|投稿|配信|VTuber|ニコニコ|あるある|共感|ハッシュタグ|ネットの反応|ポスト/;
// Kept out: this page is for language practice, so no crime, deaths, disasters, party politics or adult topics.
const SKIP = /死去|死亡|死者|遺体|殺|逮捕|容疑|起訴|裁判|判決|強盗|暴行|虐待|わいせつ|性的|性暴力|セクシー|グラビア|水着|下着|アダルト|エロ|R18|18禁|風俗|不倫|自殺|地震|津波|戦争|空爆|ミサイル|選挙|政党|自民|立憲|首相|訃報|事故|薬物|詐欺|流出|障害発生|脆弱性|セール|%オフ|％オフ|割引|PR[：:】]|【PR/;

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
/** A plain https link on the source's own site, without tracking parameters; anything else is dropped. */
export function cleanUrl(u, host) {
  try {
    const x = new URL(u);
    if (x.protocol !== "https:" && x.protocol !== "http:") return "";
    if (x.username || x.port || !(x.hostname === host || x.hostname.endsWith("." + host))) return "";
    x.protocol = "https:"; x.hash = "";
    for (const k of [...x.searchParams.keys()]) if (/^(utm_|ref|from|rss|fm)/i.test(k)) x.searchParams.delete(k);
    return x.href.length <= 300 ? x.href : "";
  } catch { return ""; }
}
export const score = (t, base) => SKIP.test(t) || !/[\u3040-\u30ff]/.test(t) ? -1 : (STRONG.test(t) ? 6 : 0) + (MID.test(t) ? 3 : 0) + base;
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

export async function collect(now = Date.now()) {
  const report = [], all = [];
  await Promise.all(SOURCES.map(async ([id, name, host, urls, base]) => {
    let why = "";
    for (const url of urls) {
      try {
        const items = parseFeed(await read(url)).map(i => ({ ...i, t: i.t.slice(0, 140), u: cleanUrl(i.u, host) })).filter(i => i.t && i.u && (!i.d || (i.d > now - 10 * 864e5 && i.d < now + 864e5)));
        const good = items.map(i => ({ ...i, s: id, k: score(i.t, base) })).filter(i => i.k >= 4).sort((a, b) => b.k - a.k || b.d - a.d).slice(0, 4);
        all.push(...good); report.push({ id, name, ok: true, seen: items.length, kept: good.length, url }); return;
      } catch (e) { why += `${url} ${String(e.cause?.code || e.message).slice(0, 60)}; `; }
    }
    report.push({ id, name, ok: false, why });
  }));
  const seen = new Set();
  const items = all.sort((a, b) => b.k - a.k || b.d - a.d).filter(i => !seen.has(i.u) && !seen.has(i.t) && seen.add(i.u) && seen.add(i.t)).slice(0, 24)
    .map(i => ({ t: i.t, u: i.u, s: i.s, d: new Date((i.d || now) + 9 * 3600e3).toISOString().slice(0, 10) }));
  return { items, report: report.sort((a, b) => a.id.localeCompare(b.id)) };
}

if (process.argv[1]?.endsWith("net.mjs")) {
  const file = process.argv[2] || "public/net.json", now = Date.now();
  const { items, report } = await collect(now);
  for (const r of report) console.log(r.ok ? `ok   ${r.id}: ${r.seen} recent, kept ${r.kept}` : `FAIL ${r.id}: ${r.why}`);
  if (items.length < 5) { console.error(`Only ${items.length} headlines found, so last week's page stays.`); process.exit(1); }
  const old = await readFile(file, "utf8").then(JSON.parse).catch(() => ({ weeks: [] }));
  const w = weekOf(now);
  const weeks = [{ w, items }, ...old.weeks.filter(x => x.w !== w)].slice(0, 6);
  await writeFile(file, JSON.stringify({ at: new Date(now).toISOString(), src: Object.fromEntries(SOURCES.map(s => [s[0], s[1]])), weeks }, null, 1) + "\n");
  if (process.argv[3]) await writeFile(process.argv[3], JSON.stringify(report, null, 1));
  console.log(`${items.length} headlines for the week of ${w}`);
}
