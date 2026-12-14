// Page à ouvrir UNE seule fois : crée les 2 clés des notifications à copier dans Vercel.
import crypto from "node:crypto";
export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store"); res.setHeader("Content-Type", "text/html; charset=utf-8");
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY)
    return res.status(200).send('<meta name="viewport" content="width=device-width"><body style="font:18px system-ui;padding:24px">Les clés des notifications sont déjà installées. Rien à faire ✓</body>');
  const { privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const j = privateKey.export({ format: "jwk" });
  const pub = Buffer.concat([Buffer.from([4]), Buffer.from(j.x, "base64url"), Buffer.from(j.y, "base64url")]).toString("base64url");
  const box = (name, val) => `<p style="margin:22px 0 6px"><b>${name}</b></p><textarea readonly onclick="this.select()" style="width:100%;height:84px;font:14px monospace;padding:10px">${val}</textarea>`;
  res.status(200).send(`<meta name="viewport" content="width=device-width"><body style="font:17px/1.5 system-ui;padding:24px;max-width:640px">
<h2>Clés des notifications</h2><p>Copie ces 2 valeurs dans Vercel → Settings → Environment Variables, <b>avec exactement ces noms</b>, dans les 2 projets (Sawt et l'agent). Mets les MÊMES valeurs dans les deux.</p>
${box("VAPID_PUBLIC_KEY", pub)}${box("VAPID_PRIVATE_KEY", j.d)}
<p style="color:#a33">Ne partage pas VAPID_PRIVATE_KEY. Si tu recharges cette page, elle crée de nouvelles clés : prends-en une seule paire.</p></body>`);
}
