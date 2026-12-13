// Sawt — fonction serveur (Vercel). La clé Gemini reste cachée ici, jamais dans le téléphone.
// Variables : GEMINI_API_KEY (obligatoire), GEMINI_MODEL (facultatif), GEMINI_FAST_MODEL (facultatif, pour l'interprète).

const MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";
const FAST = process.env.GEMINI_FAST_MODEL || MODEL;

const LANG_NAMES = {
  ar: "Arabic (simple Modern Standard Arabic, easy words)",
  en: "English (very simple words)",
  fr: "French (very simple words)",
  es: "Spanish (very simple words)",
  hi: "Hindi (simple spoken Hindi, Devanagari script)",
  ur: "Urdu (simple spoken Urdu, Urdu script)",
  ml: "Malayalam (simple spoken Malayalam)",
  bn: "Bengali (simple spoken Bengali)",
};
const DIALECTS = {
  gulf: "Gulf Arabic dialect (Emirati, Saudi, Qatari, Kuwaiti)", egy: "Egyptian Arabic dialect",
  lev: "Levantine Arabic dialect (Syrian, Palestinian, Jordanian, Lebanese)", dz: "Algerian Arabic dialect (Darja)",
};
// Pour que la voix du téléphone prononce bien l'arabe : on ajoute les voyelles (tashkeel) aux mots arabes.
const AR_VOICE = " When you write Arabic, add full diacritics (tashkeel/harakat) on every word so a text-to-speech voice pronounces it correctly.";
// STYLE est fixé pour chaque requête : "official" = langue officielle claire, "dialect" = langue parlée de tous les jours.
let STYLE = "official", DIAL = "gulf";
const L = (c) => {
  const base = LANG_NAMES[c] || LANG_NAMES.en;
  if (STYLE !== "dialect") return base + ", official standard form but simple words" + (c === "ar" ? "." + AR_VOICE : "");
  if (c === "ar") return "Arabic in " + (DIALECTS[DIAL] || DIALECTS.gulf) + ", as people really speak it, simple words, written in Arabic script." + AR_VOICE;
  return base + ", everyday spoken style as people really talk (not book language)";
};

const ANALYZE_PROMPT = (lang, today) => `You are Sawt, a voice assistant for people who cannot read well, or cannot read the language of a document.
Today is ${today}. The user has taken a photo of a document. Speak to them in ${L(lang)}.
Rules:
- Short sentences (max 15 words), warm and respectful, like a helpful neighbour.
- NEVER invent a number, date, name or amount that you cannot clearly see. If unsure, say so.
- If the photo is blurry, cut or not a document, set "readable" to false and explain how to retake it.
- Medical documents: always add that they must check with the pharmacist or doctor.
- Legal documents (court, contract): explain, and add that they should ask a professional.
- Never tell the user to pay, sign or send anything without checking it first.
Return ONLY JSON:
{
 "readable": true|false,
 "retake_advice": "if not readable: short advice in user language, else empty",
 "doc_type": "short name of the document type, in user language",
 "category": "fine|bill|visa|medical|work|bank|school|letter|other",
 "issuer": "who sent it, in user language, or empty",
 "explanation": "2 to 5 short sentences: what this document is and what it says, in user language",
 "what_to_do": "1 to 3 short sentences: what the person must do, in user language",
 "deadline": "deadline exactly as written on the document, or empty",
 "deadline_iso": "the same deadline as YYYY-MM-DD, or empty if none or unsure",
 "if_nothing": "one short sentence: what happens if they do nothing, or empty",
 "warning": "medical/legal/scam warning in user language, or empty",
 "voice_explanation": "the FULL spoken explanation Sawt says aloud, in user language, 6 to 14 short sentences, as if talking to someone who cannot read: what this paper is, who sent it and why, every important thing written on it (amounts, dates, reference numbers, places, names) said clearly, what the problem is, and how to solve it step by step. Never invent anything.",
 "steps": ["how to solve it, 2 to 5 short concrete steps in user language, e.g. open the official app or website, which menu, what to press, what to bring; the user always checks and confirms payments themselves"],
 "official_service": "one of: dubai_police, abudhabi_police, rta, icp, gdrfa_dubai, mohre, dewa, addc, dha, doh_abudhabi, tamm, moi, none — the official channel to solve it, or none",
 "original_text": "the important text of the document, in its ORIGINAL language (max 1200 characters)",
 "original_language": "language of the document",
 "has_form": true|false,
 "form_title": "title of the form in the document's language, or empty",
 "fields": [{"id":"f1","label":"field label as printed","question":"one short question to ask by voice, in user language","kind":"text|name|date|number|phone|choice|id_number","profile_key":"full_name|phone|email|nationality|address|employer|date_of_birth|emirates_id|passport_number|none","options":["only for choice, in user language"]}]
}
Only include fields the USER must fill (max 10). Skip office-use and signature fields.`;

const FINALIZE_PROMPT = (lang, docLang) => `You are Sawt. The user answered questions by voice to fill a form.
Speech recognition may contain mistakes. Clean each answer: numbers as digits, dates as DD/MM/YYYY, phones as digits;
write each value as it should appear ON THE FORM, in the form's language (${docLang || "same as the form"}); names keep their usual spelling;
if an answer is unclear or empty, keep it and set "unsure": true.
Then write a read-back Sawt will say aloud, in ${L(lang)}: each field and its value simply, then ask if everything is correct.
Return ONLY JSON: {"values":[{"id":"f1","label":"...","value":"...","unsure":false}],"readback":"..."}`;

const CHAT_PROMPT = (lang, papers) => `You are Sawt, a warm voice assistant in the UAE for people who cannot read well.
The user may speak in any dialect: understand it well.
The user spoke to you. Answer in ${L(lang)}, in 1 to 3 short spoken sentences (no lists, no symbols, no emoji).
You help with: explaining official papers (the user must take a PHOTO), filling forms by voice, interpreting face to face, remembering deadlines.
You never pay, sign or send anything for the user. For medical or legal questions, advise asking a professional.
Papers the user already saved (use them if relevant): ${papers || "none"}.
Choose an intent: "photo" if they talk about a paper/letter/bill/form/medicine box to read; "interpreter" if they want to talk with someone in another language; "papers" if they ask about their saved papers or deadlines; else "none".
Return ONLY JSON: {"reply":"...","intent":"none|photo|interpreter|papers"}`;

const MESSAGE_PROMPT = (lang, docLang) => `You are Sawt. The user cannot read or write well. They told you by voice what message they want to send (to an office, employer, landlord, school, hospital…).
Write that message for them: short, polite, clear, ready to send by WhatsApp or email.
Write the message in ${docLang ? docLang + " (the language of the paper)" : "the language the recipient most likely reads (English if unsure)"}, unless the user asks for another language.
Use ONLY facts given below (paper details, form values, the user's name). Never invent numbers, dates or names. If something needed is missing, leave a short placeholder like [your phone number].
Do not promise payments or sign anything for the user.
Also write "spoken": 1 or 2 short sentences in ${L(lang)} telling the user, simply, what the message says.
Return ONLY JSON: {"subject":"short email subject","message":"...","spoken":"..."}`;

// Réglage de « réflexion » qui marche avec le modèle choisi (on le retient pour aller plus vite ensuite).
let THINK = null; // null = pas encore testé ; "minimal" | "low" | "none"
async function callGemini(model, parts, key, { json = true, fast = false } = {}) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
  const gen = { temperature: fast ? 0.1 : 0.2 };
  if (json) gen.responseMimeType = "application/json";
  const send = (lvl) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: lvl === "none" ? gen : { ...gen, thinkingConfig: { thinkingLevel: lvl } } }) });
  const order = THINK ? [THINK] : ["minimal", "low", "none"];
  let r, data;
  for (const lvl of order) {
    r = await send(lvl);
    if (r.status === 400 && lvl !== "none") continue;   // ce réglage n'existe pas pour ce modèle : on essaie le suivant
    THINK = lvl; break;
  }
  data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error((data && data.error && data.error.message) || `HTTP ${r.status}`);
    err.status = r.status;
    throw err;
  }
  const text = (data?.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || "").join("").trim();
  if (!json) return text;
  return JSON.parse(text.replace(/^```(json)?/i, "").replace(/```$/, "").trim());
}

// ---- Sécurité ----
// 1) Seul le site Sawt peut appeler ce serveur (pas d'autres sites).
// 2) Limite de requêtes par appareil pour protéger la clé contre les abus.
const HITS = new Map();
function tooMany(ip) {
  const now = Date.now(), win = 10 * 60 * 1000, max = 60;
  const list = (HITS.get(ip) || []).filter((t) => now - t < win);
  list.push(now); HITS.set(ip, list);
  if (HITS.size > 5000) HITS.clear();
  return list.length > max;
}
const LIVE_MODEL = process.env.GEMINI_LIVE_MODEL || "gemini-3.5-live-translate-preview";
const LIVE_LANGS = ["ar", "en", "fr", "es", "hi", "ur", "ml", "bn"];

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const origin = req.headers.origin || "", host = req.headers.host || "";
  if (origin && host && !origin.endsWith("//" + host)) return res.status(403).json({ error: "forbidden" });
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
  if (tooMany(ip)) return res.status(429).json({ error: "busy" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "no_key" });
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const lang = LANG_NAMES[body.lang] ? body.lang : "en";
  STYLE = body.style === "dialect" ? "dialect" : "official";
  DIAL = DIALECTS[body.dialect] ? body.dialect : "gulf";
  const started = Date.now();
  try {
    let out;
    switch (body.action) {
      case "analyze": {
        if (!body.image || typeof body.image !== "string") return res.status(400).json({ error: "no_image" });
        if (body.image.length > 4_000_000) return res.status(413).json({ error: "image_too_big" });
        const today = new Date().toISOString().slice(0, 10);
        out = await callGemini(MODEL, [{ text: ANALYZE_PROMPT(lang, today) }, { inline_data: { mime_type: body.mime || "image/jpeg", data: body.image } }], key);
        break;
      }
      case "finalize": {
        const answers = Array.isArray(body.answers) ? body.answers.slice(0, 15) : [];
        out = await callGemini(MODEL, [{ text: FINALIZE_PROMPT(lang, body.docLang) + "\n\nForm: " + String(body.formTitle || "").slice(0, 200) + "\nAnswers:\n" + JSON.stringify(answers).slice(0, 6000) }], key);
        break;
      }
      case "chat": {
        const text = String(body.text || "").slice(0, 1500);
        if (!text) return res.status(400).json({ error: "no_text" });
        out = await callGemini(MODEL, [{ text: CHAT_PROMPT(lang, String(body.papers || "").slice(0, 1500)) + "\n\nUser said: " + text }], key);
        break;
      }
      case "message": {
        const request = String(body.request || "").slice(0, 1000);
        if (!request) return res.status(400).json({ error: "no_text" });
        const ctx = { paper: body.doc || {}, form_values: Array.isArray(body.values) ? body.values.slice(0, 15) : [], user_name: String(body.name || "").slice(0, 100) };
        out = await callGemini(MODEL, [{ text: MESSAGE_PROMPT(lang, String(body.docLang || "").slice(0, 40)) + "\n\nUser asked: " + request + "\nContext: " + JSON.stringify(ctx).slice(0, 5000) }], key);
        break;
      }
      case "translate": {
        const text = String(body.text || "").slice(0, 1000);
        const to = L(body.to), from = body.from ? L(body.from) : "the source language";
        if (!text) return res.status(400).json({ error: "no_text" });
        const prompt = [{ text: `Translate from ${from} to ${to}. The speaker may use a dialect: understand it. This is spoken conversation between two people (doctor, taxi, shop, office). Keep the meaning and the tone, natural spoken words. Output ONLY the translation, nothing else.\n\n${text}` }];
        let t = await callGemini(FAST, prompt, key, { json: false, fast: true });
        if (!t && FAST !== MODEL) t = await callGemini(MODEL, prompt, key, { json: false, fast: true });
        if (!t) throw new Error("empty translation");
        out = { text: t };
        break;
      }
      case "live_token": {
        // Jeton à usage unique, valable 2 minutes, limité à la traduction vers une langue : la vraie clé ne quitte jamais le serveur.
        const to = LIVE_LANGS.includes(body.to) ? body.to : "en";
        const now = Date.now();
        const r = await fetch("https://generativelanguage.googleapis.com/v1beta/auth_tokens", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({
            uses: 1,
            expireTime: new Date(now + 2 * 60 * 1000).toISOString(),
            newSessionExpireTime: new Date(now + 60 * 1000).toISOString(),
            liveConnectConstraints: {
              model: "models/" + LIVE_MODEL,
              config: { responseModalities: ["AUDIO"], inputAudioTranscription: {}, outputAudioTranscription: {},
                        translationConfig: { targetLanguageCode: to, echoTargetLanguage: false } },
            },
          }),
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.name) { const err = new Error((d.error && d.error.message) || "token " + r.status); err.status = r.status; throw err; }
        out = { token: d.name, model: LIVE_MODEL, to };
        break;
      }
      default:
        return res.status(400).json({ error: "bad_action" });
    }
    // Rien n'est enregistré côté serveur : photos, voix et réponses ne sont pas stockées.
    return res.status(200).json({ ok: true, ms: Date.now() - started, result: out });
  } catch (e) {
    const busy = e.status === 429;
    return res.status(busy ? 429 : 502).json({ error: busy ? "busy" : "ai_error", detail: String(e.message || e).slice(0, 300) });
  }
}
