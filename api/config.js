// Donne au téléphone les infos PUBLIQUES de connexion (jamais les clés secrètes).
export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ url: process.env.SUPABASE_URL || "", anon: process.env.SUPABASE_ANON_KEY || "", vapid: process.env.VAPID_PUBLIC_KEY || "" });
}
