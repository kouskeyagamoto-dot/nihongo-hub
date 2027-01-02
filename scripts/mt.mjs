// Puts the offline translator's files into <out>/v<version>/ so the site can serve them: node scripts/mt.mjs dist/mt
// The engine comes from the npm package. The Japanese → English model comes from our own live site (so a deploy doesn't depend on
// anyone else), and from Mozilla's public Firefox translation models if the site doesn't have it yet.
// Every file must match the fingerprint in src/data/mt-files.json, or the deploy stops.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { gunzipSync, gzipSync } from "node:zlib";

const out = process.argv[2];
if (!out) { console.error("usage: node scripts/mt.mjs <folder>"); process.exit(1); }
const { version, files } = JSON.parse(await readFile(new URL("../src/data/mt-files.json", import.meta.url), "utf8"));
const LIVE = `https://kouskeyagamoto-dot.github.io/nihongo-hub/mt/v${version}/`;
const MOZILLA = "https://storage.googleapis.com/moz-fx-translations-data--303e-prod-translations-data/models/ja-en/cjk_retrain_base-memory_NLRJLD_pQFyrvgKtbie2nA/exported/";
const sha = b => createHash("sha256").update(b).digest("hex");

const fromWeb = async (url, f) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(180_000) });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const gz = Buffer.from(await r.arrayBuffer());
  if (gz.length > f.gz * 1.1) throw new Error("bigger than expected");
  return gz;
};
const check = (gz, f) => { if (sha(gunzipSync(gz, { maxOutputLength: f.size + 1 })) !== f.sha256) throw new Error("fingerprint doesn't match"); return gz; };

const dir = `${out}/v${version}`;
await mkdir(dir, { recursive: true });
for (const f of files) {
  const tries = f.npm
    ? [["npm package", async () => gzipSync(await readFile(createRequire(import.meta.url).resolve(f.npm)), { level: 9 })]]
    : [["our site", () => fromWeb(LIVE + f.name, f)], ["Mozilla", () => fromWeb(MOZILLA + f.name, f)]];
  let done = false;
  for (const [from, get] of tries) {
    try { const gz = check(await get(), f); await writeFile(`${dir}/${f.name}`, gz); console.log(`${f.name}: ${gz.length} bytes from ${from}`); done = true; break; }
    catch (e) { console.warn(`${f.name}: ${from}: ${e.message}`); }
  }
  if (!done) { console.error(`Couldn't get ${f.name}. Stopping, so the site keeps the version it has.`); process.exit(1); }
}
