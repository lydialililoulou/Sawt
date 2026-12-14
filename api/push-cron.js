// Envoie les rappels dont l'heure est arrivée (appelé chaque minute par Supabase).
// Aucune bibliothèque externe : chiffrement Web Push (RFC 8291) + signature VAPID faits ici.
// Variables : SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY.
import crypto from "node:crypto";

const b64u = (buf) => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s) => Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64");
const hmac = (key, data) => crypto.createHmac("sha256", key).update(data).digest();

// Signature VAPID (JWT ES256)
export function vapidHeader(endpoint, pub, priv, subject) {
  const pubRaw = unb64u(pub);
  const key = crypto.createPrivateKey({ key: { kty: "EC", crv: "P-256", d: b64u(unb64u(priv)), x: b64u(pubRaw.subarray(1, 33)), y: b64u(pubRaw.subarray(33, 65)) }, format: "jwk" });
  const aud = new URL(endpoint).origin;
  const head = b64u(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const body = b64u(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject }));
  const sig = crypto.sign("sha256", Buffer.from(head + "." + body), { key, dsaEncoding: "ieee-p1363" });
  return "vapid t=" + head + "." + body + "." + b64u(sig) + ", k=" + pub;
}

// Chiffrement du message (aes128gcm)
export function encrypt(sub, text) {
  const ua = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const ecdh = crypto.createECDH("prime256v1"); ecdh.generateKeys();
  const as = ecdh.getPublicKey(), shared = ecdh.computeSecret(ua), salt = crypto.randomBytes(16);
  const ikm = hmac(hmac(auth, shared), Buffer.concat([Buffer.from("WebPush: info\0"), ua, as, Buffer.from([1])]));
  const prk = hmac(salt, ikm);
  const cek = hmac(prk, Buffer.concat([Buffer.from("Content-Encoding: aes128gcm\0"), Buffer.from([1])])).subarray(0, 16);
  const nonce = hmac(prk, Buffer.concat([Buffer.from("Content-Encoding: nonce\0"), Buffer.from([1])])).subarray(0, 12);
  const c = crypto.createCipheriv("aes-128-gcm", cek, nonce);
  const ct = Buffer.concat([c.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([as.length]), as, ct]);
}

export async function sendPush(sub, data, pub, priv, subject) {
  const r = await fetch(sub.endpoint, { method: "POST", body: encrypt(sub, JSON.stringify(data)),
    headers: { "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "high",
      Authorization: vapidHeader(sub.endpoint, pub, priv, subject) } });
  return r.status;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const U = process.env.SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY, pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!U || !K || !pub || !priv) return res.status(200).json({ ok: false, error: "not_configured" });
  const H = { apikey: K, "Content-Type": "application/json" };
  if (!K.startsWith("sb_")) H.Authorization = "Bearer " + K;        // anciennes clés (JWT)
  const base = U.replace(/\/$/, "") + "/rest/v1/";
  try {
    const now = new Date().toISOString();
    // On "réserve" les rappels arrivés à l'heure (sent=true) : jamais envoyés deux fois.
    const r = await fetch(base + "reminders?sent=eq.false&at=lte." + encodeURIComponent(now) + "&select=*",
      { method: "PATCH", headers: { ...H, Prefer: "return=representation" }, body: JSON.stringify({ sent: true }) });
    const due = (await r.json().catch(() => [])) || [];
    if (!Array.isArray(due) || !due.length) return res.status(200).json({ ok: true, sent: 0 });
    const fresh = due.filter((d) => Date.now() - new Date(d.at).getTime() < 6 * 3600e3);   // trop ancien : on n'envoie pas
    const users = [...new Set(fresh.map((d) => d.user_id))];
    if (!users.length) return res.status(200).json({ ok: true, sent: 0 });
    const s = await fetch(base + "push_subs?select=*&user_id=in.(" + users.join(",") + ")", { headers: H });
    const subs = (await s.json().catch(() => [])) || [];
    const subject = "https://" + (req.headers.host || "localhost");
    let sent = 0;
    for (const d of fresh) {
      for (const x of subs.filter((y) => y.user_id === d.user_id)) {
        try {
          const st = await sendPush(x.sub, { title: d.title, body: d.body, url: d.url, tag: String(d.id) }, pub, priv, subject);
          if (st === 404 || st === 410) await fetch(base + "push_subs?endpoint=eq." + encodeURIComponent(x.endpoint), { method: "DELETE", headers: H });
          else if (st < 300) sent++;
        } catch (e) {}
      }
    }
    return res.status(200).json({ ok: true, sent });
  } catch (e) {
    return res.status(200).json({ ok: false, error: "failed" });
  }
}
