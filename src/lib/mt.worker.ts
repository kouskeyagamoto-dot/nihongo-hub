import { get } from "idb-keyval";
import engine from "virtual:bergamot";

// The offline translator (Bergamot, the engine inside Firefox) runs here so a long lesson never freezes the screen.
// The page checked every file's fingerprint when it was downloaded; this worker only reads the saved copies. Nothing is sent anywhere.

// The engine expects fast matrix routines that only Firefox has built in; these are its own slower versions of them.
const GEMM: Record<string, string> = {
  int8_prepare_a: "int8PrepareAFallback", int8_prepare_b: "int8PrepareBFallback", int8_prepare_b_from_transposed: "int8PrepareBFromTransposedFallback",
  int8_prepare_b_from_quantized_transposed: "int8PrepareBFromQuantizedTransposedFallback", int8_prepare_bias: "int8PrepareBiasFallback",
  int8_multiply_and_add_bias: "int8MultiplyAndAddBiasFallback", int8_select_columns_of_b: "int8SelectColumnsOfBFallback",
};
// The model file was made for one-candidate search; `workspace` is scratch memory in MB and grows by itself
// if it has to (a smaller one gives the same translations).
const CONFIG = ["beam-size: 1", "normalize: 1.0", "word-penalty: 0", "max-length-break: 128", "mini-batch-words: 1024", "workspace: 32", "max-length-factor: 2.0",
  "skip-cost: true", "cpu-threads: 0", "quiet: true", "quiet-translation: true", "gemm-precision: int8shiftAlphaAll", "alignment: soft"].join("\n") + "\n";

type Translate = (texts: string[]) => string[];
const bytes = async (key: string) => {
  const b = await get<Blob>(key);
  if (!b) throw new Error("missing");
  return b.arrayBuffer();
};

async function load(keys: Record<string, string>): Promise<Translate> {
  const wasm = await bytes(keys.wasm);
  const M: any = await new Promise((ok, no) => {
    const m: any = {
      print() {}, printErr() {},
      onAbort: (why: unknown) => no(new Error("The translator stopped: " + why)),
      instantiateWasm(info: WebAssembly.Imports, done: (i: WebAssembly.Instance) => void) {
        const wasm_gemm = Object.fromEntries(Object.entries(GEMM).map(([k, f]) => [k, (...a: number[]) => m.asm[f](...a)]));
        WebAssembly.instantiate(wasm, { ...info, wasm_gemm }).then(r => done(r.instance)).catch(no);
        return {};
      },
      onRuntimeInitialized: () => ok({ m }), // wrapped, because the engine object isn't a promise but may look like one
    };
    engine(m);
  }).then((r: any) => r.m);
  const aligned = async (key: string, n: number) => { const b = new Int8Array(await bytes(key)); const mem = new M.AlignedMemory(b.byteLength, n); mem.getByteArrayView().set(b); return mem; };
  const vocabs = new M.AlignedMemoryList();
  vocabs.push_back(await aligned(keys.vocab, 64));
  const lex = await aligned(keys.lex, 64), model = await aligned(keys.model, 256);
  const tm = new M.TranslationModel(CONFIG, model, lex, vocabs, null), service = new M.BlockingService({ cacheSize: 0 });
  return texts => {
    const input = new M.VectorString(), opts = new M.VectorResponseOptions();
    for (const t of texts) { input.push_back(t); opts.push_back({ qualityScores: false, alignment: false, html: false }); }
    const res = service.translate(tm, input, opts), out: string[] = [];
    for (let i = 0; i < res.size(); i++) out.push(res.get(i).getTranslatedText());
    res.delete(); input.delete(); opts.delete();
    return out;
  };
}

let ready: Promise<Translate> | null = null;
self.onmessage = async (e: MessageEvent<{ id: number; keys: Record<string, string>; texts: string[] }>) => {
  const { id, keys, texts } = e.data;
  try { self.postMessage({ id, out: (await (ready ||= load(keys)))(texts) }); }
  catch (err: any) { ready = null; self.postMessage({ id, err: String(err?.message || err) }); }
};
