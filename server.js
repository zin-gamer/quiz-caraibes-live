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

// Texte lisible pour les journaux (au lieu de « [object Object] »)
function reason(x) {
  try {
    if (x === undefined || x === null) return "aucun détail";
    if (typeof x === "string") return x;
    const parts = [x.message, x.code, x.info && (typeof x.info === "string" ? x.info : JSON.stringify(x.info))].filter(Boolean);
    return parts.length ? parts.join(" | ") : JSON.stringify(x);
  } catch (e) { return String(x); }
}

function send(ws, o) { if (ws.readyState === 1) ws.send(JSON.stringify(o)); }
function all(o) { wss.clients.forEach((c) => send(c, o)); }

let conn = null, quietUntil = Infinity;
let target = (process.env.TIKTOK_USER || "zindienplayz").toLowerCase();
let connected = false, connecting = false, lastTry = 0, waitUntil = 0, lastText = "Recherche du live…";
const st = { recu: 0, ignore: 0 };

function statusMsg() { return { type: "status", ok: connected, text: connected ? "Connecté au live de @" + target : lastText }; }
function sendStatus() { all(statusMsg()); }

async function connect() {
  if (connecting || connected) return;
  connecting = true; lastTry = Date.now();
  try { conn && conn.disconnect(); } catch {}
  conn = null;
  console.log("CONNECT demandé pour", target, "clé euler:", process.env.EULER_KEY ? "oui" : "non");
  st.recu = 0; st.ignore = 0;
  quietUntil = Infinity; // on ignore les anciens commentaires que TikTok renvoie à la connexion
  const Conn = TL.TikTokLiveConnection || TL.WebcastPushConnection;
  let c;
  try {
    const opts = { processInitialData: false };
    if (process.env.EULER_KEY) opts.signApiKey = process.env.EULER_KEY;
    c = new Conn(target, opts);
  } catch (e) {
    connecting = false;
    lastText = "Connexion impossible (" + (e.message || e) + "). Nouvelle tentative…";
    console.log("erreur création connexion", e && e.message); sendStatus(); return;
  }
  const E = TL.WebcastEvent || {};
  c.on(E.CHAT || "chat", (d) => { st.recu++; if (Date.now() < quietUntil || isStale(d)) { st.ignore++; console.log("chat ignoré (ancien ou trop tôt)"); all({ type: "dbg", recu: st.recu, ignore: st.ignore }); return; } all({ type: "dbg", recu: st.recu, ignore: st.ignore }); const m = parseChat(d); if (m) { console.log("chat", m.user, JSON.stringify(m.text)); all({ type: "chat", ...m }); } else console.log("chat illisible", JSON.stringify(d).slice(0, 300)); });
  c.on(E.GIFT || "gift", (d) => { const g = parseGift(d); if (g) all({ type: "gift", ...g }); });
  c.on(E.MEMBER || "member", (d) => { if (Date.now() < quietUntil) return; const id = userId(d); if (id) all({ type: "join", user: "@" + id }); });
  c.on(E.LIKE || "like", (d) => { const t = parseLikes(d); if (t) all({ type: "likes", total: t }); });
  c.on(E.DISCONNECTED || "disconnected", (why) => { if (conn === c) { console.log("DÉCONNECTÉ du live", reason(why).slice(0, 300)); connected = false; lastText = "Live interrompu, reconnexion…"; sendStatus(); } });
  c.on(E.ERROR || "error", (er) => console.log("erreur live", reason(er).slice(0, 300)));
  conn = c;
  try {
    await Promise.race([c.connect(), new Promise((_, rej) => setTimeout(() => rej(new Error("délai dépassé")), 30000))]);
    quietUntil = Date.now() + 4000;
    connected = true;
    console.log("CONNECTÉ au live de", target);
  } catch (e) {
    connected = false;
    const msg = String(e && (e.message || e));
    console.log("CONNEXION ÉCHOUÉE:", msg.slice(0, 400));
    if (/limit/i.test(msg)) { waitUntil = Date.now() + 5 * 60000; lastText = "Limite de connexions atteinte, nouvelle tentative dans 5 minutes."; }
    else if (/isn't online|not online/i.test(msg)) lastText = "En attente du live de @" + target + " (lance ton live, la connexion se fera toute seule)…";
    else lastText = "Connexion impossible (" + msg.slice(0, 90) + "). Nouvelle tentative…";
    try { c.disconnect(); } catch {}
    if (conn === c) conn = null;
  }
  connecting = false;
  sendStatus();
}

// Tant que quelqu'un a le jeu ouvert, on (re)connecte tout seul toutes les 15 secondes
function ensure() {
  if (!wss.clients.size || connected || connecting) return;
  if (Date.now() < waitUntil || Date.now() - lastTry < 15000) return;
  connect();
}
setInterval(ensure, 5000);

process.on("uncaughtException", (e) => console.log("erreur", e && e.message));
process.on("unhandledRejection", (e) => console.log("rejet", e && e.message));

wss.on("connection", (ws) => {
  send(ws, statusMsg());
  setTimeout(ensure, 300);
  ws.on("message", (m) => {
    try {
      const o = JSON.parse(m);
      if (o.type === "connect" && /^[\w.]{2,40}$/.test(o.username)) {
        const u = String(o.username).toLowerCase();
        if (u !== target) { target = u; connected = false; try { conn && conn.disconnect(); } catch {} conn = null; lastTry = 0; waitUntil = 0; lastText = "Recherche du live de @" + u + "…"; }
        send(ws, statusMsg());
        setTimeout(ensure, 200);
      }
    } catch {}
  });
});

srv.listen(PORT, () => console.log("Quiz prêt : http://localhost:" + PORT));
