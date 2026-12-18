// Pont Node -> tts_worker.py : une seule requête à la fois, cache des phrases déjà dites.
import { spawn } from "child_process";
import path from "path";
const PY = process.env.PYTHON || "python3";
let worker = null, pending = new Map(), seq = 0, buf = "";
const cache = new Map(); const CACHE_MAX = 400;
function start() {
  worker = spawn(PY, [path.resolve("tts_worker.py")], { stdio: ["pipe", "pipe", "inherit"] });
  worker.stdout.on("data", d => {
    buf += d.toString(); let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 1);
      try { const m = JSON.parse(line); const p = pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.rej(new Error(m.error)) : p.res(Buffer.from(m.wav, "base64")); } } catch (e) {}
    }
  });
  const fail = (msg) => { worker = null; for (const [, p] of pending) p.rej(new Error(msg)); pending.clear(); };
  worker.on("error", e => fail("worker erreur: " + e.message));
  worker.on("exit", () => fail("worker arrêté"));
}
export function speak(text) {
  if (cache.has(text)) return Promise.resolve(cache.get(text));
  if (!worker) start();
  const id = ++seq;
  return new Promise((res, rej) => {
    pending.set(id, { res: wav => { if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value); cache.set(text, wav); res(wav); }, rej });
    try { worker.stdin.write(JSON.stringify({ id, text }) + "\n"); } catch (e) { pending.delete(id); rej(e); }
  });
}
