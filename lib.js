// Lecture tolérante des événements TikTok (les noms de champs varient selon la version de la bibliothèque)
export function userId(d) {
  const u = (d && d.user) || {};
  return u.uniqueId || u.displayId || u.nickname || (d && d.uniqueId) || null;
}

function userPic(d) {
  const u = (d && d.user) || {};
  const p = u.profilePicture || u.avatarThumb || u.avatarMedium || {};
  const url = (p.url && p.url[0]) || (p.urls && p.urls[0]) || (p.urlList && p.urlList[0]) || (typeof p === "string" ? p : "") || u.profilePictureUrl || "";
  return typeof url === "string" && url.startsWith("https://") ? url : null;
}

export function parseChat(d) {
  const id = userId(d);
  const text = d && (d.comment !== undefined ? d.comment : d.content);
  return id && typeof text === "string" ? { user: "@" + id, text, pic: userPic(d) } : null;
}

// Renvoie { user, coins, name } quand un cadeau est terminé, sinon null
export function parseGift(d) {
  const id = userId(d);
  if (!id) return null;
  const g = d.giftDetails || d.gift || {};
  const per = Number(g.diamondCount ?? d.diamondCount ?? 0);
  const type = g.giftType ?? g.type ?? d.giftType;
  const streakable = g.combo === true || type === 1;
  const ended = d.repeatEnd === true || Number(d.repeatEnd) === 1;
  if (streakable && !ended) return null; // série de cadeaux encore en cours
  const count = Math.max(1, Number(d.repeatCount) || 1);
  const coins = Math.max(0, Math.floor(per * (streakable ? count : 1)));
  if (!coins) return null;
  return { user: "@" + id, coins, name: g.giftName || g.name || "cadeau" };
}

export function parseLikes(d) {
  const t = Number(d && (d.totalLikeCount ?? d.total));
  return Number.isFinite(t) && t > 0 ? t : null;
}

// Commentaire déjà ancien (renvoyé par TikTok à la connexion) : on l'ignore
export function isStale(d) {
  let t = Number(d && (d.createTime ?? d.timestamp));
  if (!Number.isFinite(t) || t <= 0) return false;
  if (t < 1e12) t *= 1000;
  return Date.now() - t > 20000;
}
