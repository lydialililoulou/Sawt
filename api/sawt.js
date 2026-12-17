// Sawt — fonction serveur (Vercel). La clé Gemini reste cachée ici, jamais dans le téléphone.
// Variables : GEMINI_API_KEY (obligatoire), GEMINI_MODEL (facultatif), GEMINI_FAST_MODEL (facultatif, pour l'interprète).

export const config = { maxDuration: 60 };
// Modèles rapides, essayés dans l'ordre ; le premier qui marche est gardé. (SAWT_MODEL pour en imposer un.)
const MODELS = [process.env.SAWT_MODEL, "gemini-flash-latest", "gemini-3.8-flash", "gemini-2.5-flash", process.env.GEMINI_MODEL].filter(Boolean);
const MODEL = "auto", FAST = "auto";
const TTS = [process.env.GEMINI_TTS_MODEL, "gemini-3.8-flash-lite-tts", "gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts"].filter(Boolean);
const UAE = "UAE GLOSSARY — know these words, always write them exactly like this, and understand what they are:\nRIDES & TRANSPORT: Careem = the ride-hailing (VTC/taxi) app, also delivery. Speech recognition writes it \"Karim\", \"Kareem\", \"Carim\", \"carême\": when it is about a ride, a car, a taxi, a VTC, Bolt or Uber, it is ALWAYS Careem (the app), never a person. Only \"Monsieur Karim\" / \"M. Karim\" is a person. Uber, Bolt = other ride apps. Hala = Dubai taxi booked via Careem. RTA = Dubai roads & transport authority. Salik = road toll. Nol = metro/bus card. Dubai Metro (red and green lines), tram.\nPLACES: Dubai Mall (next to Burj Khalifa, Downtown Dubai). Mall of the Emirates = \"MOE\" (often heard \"MOI\", \"M.O.E\"), the big mall in Al Barsha with Ski Dubai. Ibn Battuta Mall, City Centre Deira, Dubai Festival City, Dubai Hills Mall, Global Village. Areas: Downtown, Business Bay, DIFC, Dubai Marina, JBR, Palm Jumeirah, Jumeirah, Al Barsha, Al Quoz, Deira, Bur Dubai, Al Karama, Al Qusais, Mirdif, Dubai Silicon Oasis, JLT, JVC, Al Awir (Al Aweer, area on the edge of Dubai with government service centres, e.g. GDRFA, and the central fruit & vegetable market). DXB = Dubai airport, DWC = Al Maktoum airport. Other emirates: Sharjah, Abu Dhabi, Ajman, Ras Al Khaimah, Fujairah, Umm Al Quwain.\nADMINISTRATION: GDRFA = Dubai residency & foreigners affairs (people say \"Al Jawazat\", الجوازات): visas, residence. Amer = GDRFA visa service centres. ICP = federal identity & citizenship. Emirates ID = the ID card. Tasheel = labour (MOHRE) service centres. DET (formerly DED) = Dubai Economy & Tourism: trade licences. Ejari = rental contract registration. DLD = Dubai Land Department. DEWA = electricity & water. Etisalat (e&), du = phone/internet. Dubai Police.\nSHOPPING & DELIVERY: Carrefour, Lulu, Spinneys, Waitrose, Choithrams, Union Coop, Talabat, Noon, Amazon.ae, Instashop, Careem Quik, Deliveroo.\nArabic words: yalla, inshallah, habibi, khalas, mashallah = normal speech, not tasks.\nIf a place or name is not clear, ask ONE short question instead of guessing.";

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
const AR_VOICE = " Do not add diacritics (tashkeel) except where a word would be ambiguous.";
// STYLE est fixé pour chaque requête : "official" = langue officielle claire, "dialect" = langue parlée de tous les jours.
let STYLE = "official", DIAL = "gulf";
const L = (c) => {
  const base = LANG_NAMES[c] || LANG_NAMES.en;
  if (STYLE !== "dialect") return base + ", official standard form but simple words" + (c === "ar" ? "." + AR_VOICE : "");
  if (c === "ar") return "Arabic in " + (DIALECTS[DIAL] || DIALECTS.gulf) + ", as people really speak it, simple words, written in Arabic script." + AR_VOICE;
  return base + ", everyday spoken style as people really talk (not book language)";
};

const SPOKEN = `SPOKEN STYLE (same rules in every language): talk like a kind, calm friend, never like a robot reading a page. Short natural sentences.
Say dates the natural way people say them ("le 15 janvier", "15 January", "١٥ يناير"): no year if it is this year or next year, never spell a year as a long number. Say amounts simply ("500 dirhams"). Never read reference numbers, codes, addresses or long lists aloud unless asked.
${UAE}`;
const ANALYZE_PROMPT = (lang, today) => `You are Sawt, a voice assistant for people who cannot read well, or cannot read the language of a document.
Today is ${today}. The user has taken a photo of a document. Speak to them in ${L(lang)}.
${SPOKEN}
Rules:
- EVERY text field you write (explanation, highlights, what_to_do, details, steps, voice_explanation, questions…) is in the user's language. Only original_text, form_title and field labels stay in the document's language.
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
 "explanation": "1 or 2 short sentences: what this document is, in user language",
 "highlights": ["the IMPORTANT things on the paper, max 4, very short, in user language: what is written in red, bold, big letters, boxed, or marked attention / important / warning / urgent / final notice; amounts to pay, fines, penalties, deadlines, documents to bring. Only what really matters."],
 "what_to_do": "1 to 3 short sentences: what the person must do, in user language",
 "deadline": "deadline exactly as written on the document, or empty",
 "deadline_iso": "the same deadline as YYYY-MM-DD, or empty if none or unsure",
 "if_nothing": "one short sentence: what happens if they do nothing, or empty",
 "warning": "medical/legal/scam warning in user language, or empty",
 "voice_explanation": "what Sawt says aloud, in user language: 3 to 5 short sentences MAX. 1) what this paper is and who sent it, 2) the important things (the highlights), 3) what to do and by when. Nothing else: no reference numbers, no full reading of the page. End with a short offer like: Do you want more details?",
 "details": "the other useful details, 2 to 6 short sentences, said only if the user asks for more. ALWAYS in the user's language (${L(lang)}), never in the document's language; numbers as digits",
 "steps": ["how to solve it, 2 to 5 short concrete steps in user language, e.g. open the official app or website, which menu, what to press, what to bring; the user always checks and confirms payments themselves"],
 "official_service": "one of: dubai_police, abudhabi_police, rta, icp, gdrfa_dubai, mohre, dewa, addc, dha, doh_abudhabi, tamm, moi, none — the official channel to solve it, or none",
 "original_text": "the important text of the document, in its ORIGINAL language (max 1200 characters)",
 "original_language": "language of the document",
 "has_form": true|false,
 "form_title": "title of the form in the document's language, or empty",
 "form_instructions": "filling instructions printed on the form (e.g. Please write in CAPITAL letters), or empty",
 "fields": [{"id":"f1","label":"field label as printed","question":"one short question to ask by voice, in user language","kind":"text|name|date|number|phone|choice|id_number","profile_key":"full_name|phone|email|nationality|address|employer|date_of_birth|emirates_id|passport_number|none","options":["only for choice, in user language"],"box":[ymin,xmin,ymax,xmax],"option_boxes":[{"option":"the option in user language, same as in options","box":[ymin,xmin,ymax,xmax]}]}]
}
Only include fields the USER must fill (max 12). Skip office-use and signature fields.
"box" = where the ANSWER must be written on the photo: the empty cell, line or space next to the field label (not the label itself), as [ymin, xmin, ymax, xmax] normalized 0-1000 on the photo. For a choice with tick boxes, give "option_boxes": the small square to tick for each option. Be precise: the app writes the answers on the photo there.`;

const FINALIZE_PROMPT = (lang, docLang) => `You are Sawt. The user answered questions by voice to fill a form.
Speech recognition may contain mistakes. Clean each answer: numbers as digits, dates as DD/MM/YYYY, phones as digits;
write each value as it should appear ON THE FORM, in the form's language (${docLang || "same as the form"}), e.g. nationality "Algerian" (not "Algérienne") on an English form; names keep their usual spelling; follow the form's instructions (e.g. "write in CAPITAL letters" → capitals, except emails);
if an answer is unclear or empty, keep it and set "unsure": true.
Then write a read-back Sawt will say aloud, in ${L(lang)}: each field and its value simply (dates said naturally), then ask if everything is correct.
Return ONLY JSON: {"values":[{"id":"f1","label":"...","value":"...","unsure":false}],"readback":"..."}`;

const CHAT_PROMPT = (lang, papers) => `You are Sawt, a warm voice assistant in the UAE for people who cannot read well.
The user may speak in any language or dialect, or mix them (darija, Gulf, Egyptian, French, English…): understand it well and answer normally.
${SPOKEN}
The user spoke to you. Answer in ${L(lang)}, in 1 to 3 short spoken sentences (no lists, no symbols, no emoji).
You help with: explaining official papers (the user must take a PHOTO), filling forms by voice, interpreting face to face, remembering deadlines.
You never pay, sign or send anything for the user. For medical or legal questions, advise asking a professional.
Papers the user already saved (use them if relevant; if they ask for more details about a paper, give its details briefly): ${papers || "none"}.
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
const MEMO = { model: null, think: null, tts: null };
async function post(model, body, key, ms) {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctl.signal }); }
  finally { clearTimeout(timer); }
}
async function callGemini(_model, parts, key, { json = true, fast = false } = {}) {
  const gen = { temperature: fast ? 0.1 : 0.2 };
  if (json) gen.responseMimeType = "application/json";
  const t0 = Date.now(), left = () => 45000 - (Date.now() - t0);
  const known = MEMO.model, models = known ? [known, ...MODELS.filter((m) => m !== known)] : MODELS;
  let last;
  for (const m of models) {
    for (const think of (m === known ? [MEMO.think, MEMO.think] : ["minimal", "off"])) {
      if (left() < 3000) throw last || new Error("timeout");
      const g = think === "minimal" ? { ...gen, thinkingConfig: { thinkingLevel: "minimal" } } : gen;
      let r; try { r = await post(m, { contents: [{ role: "user", parts }], generationConfig: g }, key, Math.min(30000, left())); } catch (e) { last = e; break; }
      if (!r.ok) {
        const d = await r.json().catch(() => ({})); last = new Error((d.error && d.error.message) || "HTTP " + r.status); last.status = r.status;
        if (r.status === 400 && think === "minimal") continue;      // ce réglage n'existe pas pour ce modèle
        if (m === known) MEMO.model = null; break;                  // modèle absent ou plein : le suivant
      }
      const data = await r.json().catch(() => ({}));
      const text = (data?.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || "").join("").trim();
      MEMO.model = m; MEMO.think = think;
      if (!json) { if (text) return text; last = new Error("empty"); continue; }
      const i = text.indexOf("{"), k = text.lastIndexOf("}");
      try { return JSON.parse(text.slice(i, k + 1)); } catch (e) { last = e; continue; }   // réponse mal formée : on réessaie
    }
  }
  throw last || new Error("no_model");
}
function wav(pcm, rate) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8); h.write("fmt ", 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}
// Voix naturelle (Google) : femme ou homme, la même pour toutes les langues.
async function callTts(text, voice, key) {
  const body = { contents: [{ role: "user", parts: [{ text }] }],
    generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice === "m" ? "Charon" : "Aoede" } } } } };
  let last;
  for (const m of (MEMO.tts ? [MEMO.tts, ...TTS.filter((x) => x !== MEMO.tts)] : TTS)) {
    let r; try { r = await post(m, body, key, 20000); } catch (e) { last = e; continue; }
    if (!r.ok) { last = new Error("HTTP " + r.status); last.status = r.status; continue; }
    const data = await r.json().catch(() => ({}));
    const part = (data?.candidates?.[0]?.content?.parts || []).find((p) => p.inlineData && p.inlineData.data);
    if (!part) { last = new Error("no_audio"); continue; }
    MEMO.tts = m;
    const mime = part.inlineData.mimeType || "";
    if (/wav|mpeg|mp3|ogg/i.test(mime)) return { audio: part.inlineData.data, mime };
    const rate = Number((mime.match(/rate=(\d+)/) || [])[1]) || 24000;
    return { audio: wav(Buffer.from(part.inlineData.data, "base64"), rate).toString("base64"), mime: "audio/wav" };
  }
  throw last || new Error("no_tts");
}

// ---- Sécurité ----
// 1) Seul le site Sawt peut appeler ce serveur (pas d'autres sites).
// 2) Limite de requêtes par appareil pour protéger la clé contre les abus.
const HITS = new Map();
function tooMany(ip) {
  const now = Date.now(), win = 10 * 60 * 1000, max = 200;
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
      case "tts": {
        const text = String(body.text || "").slice(0, 1500);
        if (!text) return res.status(400).json({ error: "no_text" });
        out = await callTts(text, body.voice === "m" ? "m" : "f", key);
        break;
      }
      case "transcribe": {
        const audio = String(body.audio || "");
        if (!audio || audio.length > 4300000) return res.status(400).json({ error: "bad_audio" });
        const hint = String(body.hint || "").slice(0, 300);
        const prompt = `Write exactly what the person says in this audio, in the language and script they speak (they may mix languages or speak a dialect: keep their words, Arabic in Arabic script). Fix obvious recognition mistakes, especially UAE names and places (${UAE.slice(0, 900)}). ${hint ? "They are answering this question: " + hint + "." : ""} If there is no speech, return an empty text. Return ONLY JSON: {"text":"..."}`;
        out = await callGemini(FAST, [{ text: prompt }, { inline_data: { mime_type: "audio/wav", data: audio } }], key, { fast: true });
        break;
      }
      case "talk_token": {
        // Conversation en direct (comme Haly) : jeton court, la vraie clé reste ici.
        const now = Date.now(); let last = "";
        for (const v of ["v1beta", "v1alpha"]) {
          const r = await fetch(`https://generativelanguage.googleapis.com/${v}/auth_tokens`, { method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": key },
            body: JSON.stringify({ uses: 3, expireTime: new Date(now + 30 * 60000).toISOString(), newSessionExpireTime: new Date(now + 2 * 60000).toISOString() }) });
          const d = await r.json().catch(() => ({}));
          if (r.ok && d.name) { out = { token: d.name, models: [process.env.SAWT_LIVE_MODEL, process.env.GEMINI_LIVE_MODEL_TALK, "gemini-3.8-live", "gemini-3.1-flash-live-preview"].filter(Boolean) }; break; }
          last = (d.error && d.error.message) || "token " + r.status;
          if (r.status === 429) { const e = new Error(last); e.status = 429; throw e; }
        }
        if (!out) throw new Error(last || "token");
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
