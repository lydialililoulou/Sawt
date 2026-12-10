// Sawt — fonction serveur (Vercel). La clé Gemini reste cachée ici, jamais dans le téléphone.
// Variables d'environnement : GEMINI_API_KEY (obligatoire), GEMINI_MODEL (facultatif).

const MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";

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

const ANALYZE_PROMPT = (lang) => `You are Sawt, a voice assistant for people who cannot read well, or cannot read the language of a document.
The user has taken a photo of a document. Speak to them in ${LANG_NAMES[lang] || LANG_NAMES.en}.
Rules:
- Use short sentences (max 15 words), warm and respectful, like a helpful neighbour.
- NEVER invent a number, date, name or amount that you cannot clearly see. If unsure, say so.
- If the photo is blurry, cut or not a document, set "readable" to false and explain how to retake it.
- Medical documents: always add that they must check with the pharmacist or doctor.
- Legal documents (court, contract): explain, and add that they should ask a professional.
- Never tell the user to pay, sign or send anything without checking it first.
Return ONLY JSON with this shape:
{
 "readable": true|false,
 "retake_advice": "if not readable: short advice in user language, else empty",
 "doc_type": "short name of the document type, in user language",
 "issuer": "who sent it, in user language, or empty",
 "explanation": "2 to 5 short sentences: what this document is and what it says, in user language",
 "what_to_do": "1 to 3 short sentences: what the person must do, in user language",
 "deadline": "deadline exactly as written on the document, or empty",
 "if_nothing": "one short sentence: what happens if they do nothing, or empty",
 "warning": "medical/legal/scam warning in user language, or empty",
 "original_text": "the important text of the document, transcribed in its ORIGINAL language (max 1200 characters)",
 "original_language": "language of the document",
 "has_form": true|false,
 "form_title": "title of the form in the document's language, or empty",
 "fields": [
   {"id":"f1","label":"field label exactly as printed, in the document's language",
    "question":"one short question to ask the user by voice, in user language",
    "kind":"text|name|date|number|phone|choice|id_number",
    "options":["only for choice: options in user language"]}
 ],
 "confidence": "high|medium|low"
}
Only include fields that the USER must fill (max 10, empty ones). Skip fields for office use or signatures.`;

const FINALIZE_PROMPT = (lang, docLang) => `You are Sawt. The user answered questions by voice to fill a form.
Speech recognition may contain mistakes. Clean each answer:
- write numbers as digits, dates as DD/MM/YYYY, phone numbers as digits;
- write each value as it should appear ON THE FORM, in the form's language (${docLang || "same as the form"}); names keep their usual spelling;
- if an answer is unclear or empty, keep it and set "unsure": true.
Then write a read-back that Sawt will say aloud, in ${LANG_NAMES[lang] || LANG_NAMES.en}: list each field and its value simply, then ask "Is everything correct?".
Return ONLY JSON:
{"values":[{"id":"f1","label":"...","value":"...","unsure":false}],"readback":"..."}`;

async function callGemini(parts, key) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(key)}`;
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts }],
      generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
    }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = (data && data.error && data.error.message) || `HTTP ${r.status}`;
    const err = new Error(msg);
    err.status = r.status;
    throw err;
  }
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  const clean = text.replace(/^```(json)?/i, "").replace(/```$/, "").trim();
  return JSON.parse(clean);
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "no_key" });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const lang = LANG_NAMES[body.lang] ? body.lang : "en";
  const started = Date.now();

  try {
    let out;
    if (body.action === "analyze") {
      if (!body.image || typeof body.image !== "string") return res.status(400).json({ error: "no_image" });
      if (body.image.length > 4_000_000) return res.status(413).json({ error: "image_too_big" });
      const mime = body.mime || "image/jpeg";
      out = await callGemini([{ text: ANALYZE_PROMPT(lang) }, { inline_data: { mime_type: mime, data: body.image } }], key);
    } else if (body.action === "finalize") {
      const answers = Array.isArray(body.answers) ? body.answers.slice(0, 15) : [];
      out = await callGemini(
        [{ text: FINALIZE_PROMPT(lang, body.docLang) + "\n\nForm: " + (body.formTitle || "") + "\nAnswers:\n" + JSON.stringify(answers) }],
        key
      );
    } else {
      return res.status(400).json({ error: "bad_action" });
    }
    // Rien n'est enregistré : la photo et les réponses ne sont pas stockées.
    return res.status(200).json({ ok: true, ms: Date.now() - started, result: out });
  } catch (e) {
    const busy = e.status === 429;
    return res.status(busy ? 429 : 502).json({ error: busy ? "busy" : "ai_error", detail: String(e.message || e).slice(0, 300) });
  }
}

