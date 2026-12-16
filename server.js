import express from "express";
import { createServer } from "http";
import path from "path";
import { WebSocketServer } from "ws";
import * as TL from "tiktok-live-connector";
import { parseChat, parseGift, parseLikes, isStale, userId } from "./lib.js";

const PORT = process.env.PORT || 3000;
const app = express();
app.get("/", (req, res) => res.sendFile(path.resolve("index.html")));
const srv = createServer(app);
const wss = new WebSocketServer({ server: srv });

// Clé optionnelle (Euler Stream) si TikTok bloque la connexion
if (process.env.EULER_KEY && TL.SignConfig) TL.SignConfig.apiKey = process.env.EULER_KEY;

function send(ws, o) { if (ws.readyState === 1) ws.send(JSON.stringify(o)); }
function all(o) { wss.clients.forEach((c) => send(c, o)); }

let conn = null, current = null, quietUntil = Infinity;
const st = { recu: 0, ignore: 0 };

async function connect(username) {
  if (conn && current === username) {
    all({ type: "status", ok: true, text: "Connecté au live de @" + username });
    return;
  }
  try { conn && conn.disconnect(); } catch {}
  console.log("CONNECT demandé pour", username, "clé euler:", process.env.EULER_KEY ? "oui" : "non");
  current = username;
  st.recu = 0; st.ignore = 0;
  const Conn = TL.TikTokLiveConnection || TL.WebcastPushConnection;
  quietUntil = Infinity; // on ignore les anciens commentaires que TikTok renvoie à la connexion
  try {
    const opts = { processInitialData: false };
    if (process.env.EULER_KEY) opts.signApiKey = process.env.EULER_KEY;
    conn = new Conn(username, opts);
  } catch (e) {
    current = null; conn = null;
    console.log("erreur création connexion", e && e.message);
    all({ type: "status", ok: false, text: "Connexion impossible (" + (e.message || e) + "). Mode manuel." });
    return;
  }
  const E = TL.WebcastEvent || {};
  conn.on(E.CHAT || "chat", (d) => { st.recu++; if (Date.now() < quietUntil || isStale(d)) { st.ignore++; console.log("chat ignoré (ancien ou trop tôt)"); all({ type: "dbg", recu: st.recu, ignore: st.ignore }); return; } all({ type: "dbg", recu: st.recu, ignore: st.ignore }); const m = parseChat(d); if (m) { console.log("chat", m.user, JSON.stringify(m.text)); all({ type: "chat", ...m }); } else console.log("chat illisible", JSON.stringify(d).slice(0, 300)); });
  conn.on(E.GIFT || "gift", (d) => { const g = parseGift(d); if (g) all({ type: "gift", ...g }); });
  conn.on(E.MEMBER || "member", (d) => { if (Date.now() < quietUntil) return; const id = userId(d); if (id) all({ type: "join", user: "@" + id }); });
  conn.on(E.LIKE || "like", (d) => { const t = parseLikes(d); if (t) all({ type: "likes", total: t }); });
  let nEv = 0;
  conn.on(E.MEMBER || "member", () => { if (++nEv % 5 === 1) console.log("événement join reçu, total", nEv); });
  conn.on(E.DISCONNECTED || "disconnected", () => console.log("DÉCONNECTÉ du live"));
  conn.on(E.ERROR || "error", (er) => console.log("erreur live", String(er && (er.message || er)).slice(0, 200)));
  try {
    await conn.connect();
    quietUntil = Date.now() + 4000;
    console.log("CONNECTÉ au live de", username);
    all({ type: "status", ok: true, text: "Connecté au live de @" + username });
  } catch (e) {
    current = null;
    console.log("CONNEXION ÉCHOUÉE:", String(e && (e.message || e)).slice(0, 400));
    all({ type: "status", ok: false, text: "Connexion impossible (" + (e.message || e) + "). Vérifie que le live est lancé. Mode manuel." });
  }
}

process.on("uncaughtException", (e) => console.log("erreur", e && e.message));
process.on("unhandledRejection", (e) => console.log("rejet", e && e.message));

wss.on("connection", (ws) => {
  ws.on("message", (m) => {
    try {
      const o = JSON.parse(m);
      if (o.type === "connect" && /^[\w.]{2,40}$/.test(o.username)) connect(String(o.username).toLowerCase());
    } catch {}
  });
});

srv.listen(PORT, () => console.log("Quiz prêt : http://localhost:" + PORT));
