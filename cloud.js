/* cloud.js — Compte (email + mot de passe), mêmes données sur tous les téléphones, rappels par notification.
   Le même fichier sert à Sawt et à l'agent. Si Supabase n'est pas encore installé, l'appli marche comme avant. */
(function () {
"use strict";
const K = ["title","intro","email","pass","signIn","signUp","logged","synced","notif","notifOn","notifInfo","iosHome","denied","unsupported","notReady","errLogin","errExists","errShort","errEmail","errGen","signOut","close","wait"];
const RAW = {
fr:["Compte et rappels","Crée un compte pour retrouver tes données sur un autre téléphone et recevoir des rappels.","Email","Mot de passe (6 caractères minimum)","Se connecter","Créer un compte","Connecté :","Tes données sont enregistrées dans ton compte. Sur un autre téléphone, connecte-toi avec le même email.","Activer les rappels","Rappels activés ✓","Tu recevras une notification à l'heure prévue, même quand l'appli est fermée.","Sur iPhone : touche Partager, puis « Sur l'écran d'accueil ». Ouvre l'appli depuis l'écran d'accueil, puis active les rappels.","Les notifications sont bloquées. Autorise-les dans les réglages du téléphone.","Ce téléphone ne permet pas les rappels ici.","La connexion n'est pas encore installée.","Email ou mot de passe incorrect.","Ce compte existe déjà. Touche « Se connecter ».","Le mot de passe doit avoir au moins 6 caractères.","Écris une adresse email valide.","Ça n'a pas marché. Réessaie.","Se déconnecter","Fermer","Un instant…"],
en:["Account & reminders","Create an account to find your data on another phone and get reminders.","Email","Password (at least 6 characters)","Sign in","Create account","Signed in:","Your data is saved in your account. On another phone, sign in with the same email.","Turn on reminders","Reminders on ✓","You'll get a notification at the right time, even when the app is closed.","On iPhone: tap Share, then “Add to Home Screen”. Open the app from the home screen, then turn on reminders.","Notifications are blocked. Allow them in your phone settings.","This phone can't receive reminders here.","Sign-in is not set up yet.","Wrong email or password.","This account already exists. Tap “Sign in”.","The password needs at least 6 characters.","Type a valid email address.","That didn't work. Try again.","Sign out","Close","One moment…"],
ar:["الحساب والتذكيرات","أنشئ حسابًا لتجد بياناتك على هاتف آخر وتصلك التذكيرات.","البريد الإلكتروني","كلمة المرور (6 أحرف على الأقل)","تسجيل الدخول","إنشاء حساب","متصل:","بياناتك محفوظة في حسابك. على هاتف آخر، سجّل الدخول بنفس البريد.","فعّل التذكيرات","التذكيرات مفعّلة ✓","سيصلك إشعار في الوقت المحدد، حتى عندما يكون التطبيق مغلقًا.","على الآيفون: اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية». افتح التطبيق من الشاشة الرئيسية، ثم فعّل التذكيرات.","الإشعارات محظورة. اسمح بها من إعدادات الهاتف.","هذا الهاتف لا يستقبل التذكيرات هنا.","تسجيل الدخول غير مجهّز بعد.","البريد أو كلمة المرور غير صحيحة.","هذا الحساب موجود. اضغط «تسجيل الدخول».","كلمة المرور تحتاج 6 أحرف على الأقل.","اكتب بريدًا إلكترونيًا صحيحًا.","لم ينجح ذلك. حاول مرة أخرى.","تسجيل الخروج","إغلاق","لحظة…"],
es:["Cuenta y recordatorios","Crea una cuenta para encontrar tus datos en otro teléfono y recibir recordatorios.","Email","Contraseña (mínimo 6 caracteres)","Entrar","Crear cuenta","Conectado:","Tus datos se guardan en tu cuenta. En otro teléfono, entra con el mismo email.","Activar recordatorios","Recordatorios activados ✓","Recibirás una notificación a la hora prevista, aunque la app esté cerrada.","En iPhone: toca Compartir y luego «Añadir a pantalla de inicio». Abre la app desde la pantalla de inicio y activa los recordatorios.","Las notificaciones están bloqueadas. Permítelas en los ajustes del teléfono.","Este teléfono no puede recibir recordatorios aquí.","El acceso aún no está instalado.","Email o contraseña incorrectos.","Esta cuenta ya existe. Toca «Entrar».","La contraseña necesita al menos 6 caracteres.","Escribe un email válido.","No ha funcionado. Inténtalo otra vez.","Cerrar sesión","Cerrar","Un momento…"],
it:["Account e promemoria","Crea un account per ritrovare i tuoi dati su un altro telefono e ricevere promemoria.","Email","Password (almeno 6 caratteri)","Accedi","Crea account","Connesso:","I tuoi dati sono salvati nel tuo account. Su un altro telefono, accedi con la stessa email.","Attiva i promemoria","Promemoria attivi ✓","Riceverai una notifica all'ora prevista, anche con l'app chiusa.","Su iPhone: tocca Condividi, poi «Aggiungi alla schermata Home». Apri l'app dalla schermata Home, poi attiva i promemoria.","Le notifiche sono bloccate. Consentile nelle impostazioni del telefono.","Questo telefono non può ricevere promemoria qui.","L'accesso non è ancora installato.","Email o password errata.","Questo account esiste già. Tocca «Accedi».","La password deve avere almeno 6 caratteri.","Scrivi un indirizzo email valido.","Non ha funzionato. Riprova.","Esci","Chiudi","Un momento…"],
hi:["खाता और रिमाइंडर","खाता बनाएँ, ताकि दूसरे फ़ोन पर भी आपका डेटा मिले और रिमाइंडर आएँ।","ईमेल","पासवर्ड (कम से कम 6 अक्षर)","लॉग इन करें","खाता बनाएँ","लॉग इन:","आपका डेटा आपके खाते में सुरक्षित है। दूसरे फ़ोन पर उसी ईमेल से लॉग इन करें।","रिमाइंडर चालू करें","रिमाइंडर चालू हैं ✓","तय समय पर आपको सूचना मिलेगी, ऐप बंद होने पर भी।","iPhone पर: शेयर दबाएँ, फिर “होम स्क्रीन में जोड़ें”। होम स्क्रीन से ऐप खोलें, फिर रिमाइंडर चालू करें।","सूचनाएँ बंद हैं। फ़ोन की सेटिंग में इन्हें अनुमति दें।","यह फ़ोन यहाँ रिमाइंडर नहीं ले सकता।","लॉग इन अभी तैयार नहीं है।","ईमेल या पासवर्ड ग़लत है।","यह खाता पहले से है। “लॉग इन करें” दबाएँ।","पासवर्ड में कम से कम 6 अक्षर चाहिए।","सही ईमेल लिखें।","नहीं हुआ। फिर कोशिश करें।","लॉग आउट","बंद करें","एक पल…"],
ur:["اکاؤنٹ اور یاد دہانیاں","اکاؤنٹ بنائیں تاکہ دوسرے فون پر بھی آپ کا ڈیٹا ملے اور یاد دہانیاں آئیں۔","ای میل","پاس ورڈ (کم از کم 6 حروف)","لاگ ان کریں","اکاؤنٹ بنائیں","لاگ ان:","آپ کا ڈیٹا آپ کے اکاؤنٹ میں محفوظ ہے۔ دوسرے فون پر اسی ای میل سے لاگ ان کریں۔","یاد دہانیاں چالو کریں","یاد دہانیاں چالو ہیں ✓","مقررہ وقت پر آپ کو اطلاع ملے گی، ایپ بند ہونے پر بھی۔","آئی فون پر: شیئر دبائیں، پھر «ہوم اسکرین میں شامل کریں»۔ ہوم اسکرین سے ایپ کھولیں، پھر یاد دہانیاں چالو کریں۔","اطلاعات بند ہیں۔ فون کی سیٹنگز میں اجازت دیں۔","یہ فون یہاں یاد دہانیاں نہیں لے سکتا۔","لاگ ان ابھی تیار نہیں۔","ای میل یا پاس ورڈ غلط ہے۔","یہ اکاؤنٹ پہلے سے موجود ہے۔ «لاگ ان کریں» دبائیں۔","پاس ورڈ میں کم از کم 6 حروف چاہییں۔","درست ای میل لکھیں۔","نہیں ہوا۔ دوبارہ کوشش کریں۔","لاگ آؤٹ","بند کریں","ایک لمحہ…"],
ml:["അക്കൗണ്ടും ഓർമ്മപ്പെടുത്തലുകളും","മറ്റൊരു ഫോണിലും നിങ്ങളുടെ വിവരങ്ങൾ കിട്ടാനും ഓർമ്മപ്പെടുത്തലുകൾ ലഭിക്കാനും ഒരു അക്കൗണ്ട് ഉണ്ടാക്കൂ.","ഇമെയിൽ","പാസ്‌വേഡ് (കുറഞ്ഞത് 6 അക്ഷരം)","ലോഗിൻ ചെയ്യൂ","അക്കൗണ്ട് ഉണ്ടാക്കൂ","ലോഗിൻ ചെയ്തത്:","നിങ്ങളുടെ വിവരങ്ങൾ അക്കൗണ്ടിൽ സൂക്ഷിച്ചിട്ടുണ്ട്. മറ്റൊരു ഫോണിൽ അതേ ഇമെയിൽ കൊണ്ട് ലോഗിൻ ചെയ്യൂ.","ഓർമ്മപ്പെടുത്തലുകൾ ഓണാക്കൂ","ഓർമ്മപ്പെടുത്തലുകൾ ഓൺ ✓","ആപ്പ് അടച്ചിരിക്കുമ്പോഴും കൃത്യസമയത്ത് അറിയിപ്പ് വരും.","iPhone-ൽ: ഷെയർ അമർത്തി «ഹോം സ്ക്രീനിലേക്ക് ചേർക്കുക» തിരഞ്ഞെടുക്കൂ. ഹോം സ്ക്രീനിൽ നിന്ന് ആപ്പ് തുറന്ന് ഓർമ്മപ്പെടുത്തലുകൾ ഓണാക്കൂ.","അറിയിപ്പുകൾ തടഞ്ഞിരിക്കുന്നു. ഫോൺ സെറ്റിംഗ്സിൽ അനുവദിക്കൂ.","ഈ ഫോണിൽ ഇവിടെ ഓർമ്മപ്പെടുത്തലുകൾ ലഭിക്കില്ല.","ലോഗിൻ ഇതുവരെ തയ്യാറായിട്ടില്ല.","ഇമെയിൽ അല്ലെങ്കിൽ പാസ്‌വേഡ് തെറ്റാണ്.","ഈ അക്കൗണ്ട് നിലവിലുണ്ട്. «ലോഗിൻ ചെയ്യൂ» അമർത്തൂ.","പാസ്‌വേഡിന് കുറഞ്ഞത് 6 അക്ഷരം വേണം.","ശരിയായ ഇമെയിൽ എഴുതൂ.","നടന്നില്ല. വീണ്ടും ശ്രമിക്കൂ.","ലോഗൗട്ട്","അടയ്ക്കൂ","ഒരു നിമിഷം…"],
bn:["অ্যাকাউন্ট ও রিমাইন্ডার","অন্য ফোনেও আপনার তথ্য পেতে আর রিমাইন্ডার পেতে একটি অ্যাকাউন্ট খুলুন।","ইমেইল","পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)","লগ ইন করুন","অ্যাকাউন্ট খুলুন","লগ ইন:","আপনার তথ্য অ্যাকাউন্টে রাখা আছে। অন্য ফোনে একই ইমেইল দিয়ে লগ ইন করুন।","রিমাইন্ডার চালু করুন","রিমাইন্ডার চালু ✓","ঠিক সময়ে নোটিফিকেশন পাবেন, অ্যাপ বন্ধ থাকলেও।","iPhone-এ: শেয়ার চাপুন, তারপর «হোম স্ক্রিনে যোগ করুন»। হোম স্ক্রিন থেকে অ্যাপ খুলে রিমাইন্ডার চালু করুন।","নোটিফিকেশন বন্ধ আছে। ফোনের সেটিংসে অনুমতি দিন।","এই ফোনে এখানে রিমাইন্ডার পাওয়া যাবে না।","লগ ইন এখনো তৈরি হয়নি।","ইমেইল বা পাসওয়ার্ড ভুল।","এই অ্যাকাউন্ট আগে থেকেই আছে। «লগ ইন করুন» চাপুন।","পাসওয়ার্ডে কমপক্ষে ৬ অক্ষর লাগবে।","সঠিক ইমেইল লিখুন।","হলো না। আবার চেষ্টা করুন।","লগ আউট","বন্ধ করুন","এক মুহূর্ত…"]
};
const TX = {}; Object.keys(RAW).forEach((l) => { TX[l] = {}; K.forEach((k, i) => (TX[l][k] = RAW[l][i])); });

let sb = null, cfg = null, user = null, opt = {}, pushT = null, remT = null, lastPull = 0, lang = "en";
const tx = (k) => (TX[lang] || TX.en)[k] || TX.en[k];
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
             set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };
const loadScript = (src) => new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });

async function init(o) {
  opt = o || {}; lang = opt.lang || "en";
  try { cfg = await (await fetch("/api/config", { cache: "no-store" })).json(); } catch (e) { cfg = null; }
  if (!cfg || !cfg.url || !cfg.anon) return false;
  try { await loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js"); } catch (e) { return false; }
  sb = window.supabase.createClient(cfg.url, cfg.anon, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "acct_" + opt.app } });
  try { const { data } = await sb.auth.getSession(); user = data && data.session ? data.session.user : null; } catch (e) { user = null; }
  if (user) { await pull(); refreshSub(); syncReminders(); }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && user && Date.now() - lastPull > 30000) pull(); });
  return true;
}

/* ---------- Données ---------- */
async function pull() {
  lastPull = Date.now();
  if (!user || pushT) return false;                         // un envoi est en attente : on ne l'écrase pas
  const { data, error } = await sb.from("app_data").select("data").eq("app", opt.app).maybeSingle();
  if (error || !data || !data.data) return false;
  let diff = false;
  (opt.keys || []).forEach((k) => { const v = data.data[k] == null ? null : data.data[k]; if (ls.get(k) !== v) { ls.set(k, v); diff = true; } });
  if (diff && opt.onChange) opt.onChange();
  return true;
}
async function push() {
  pushT = null; if (!user) return;
  const d = {}; (opt.keys || []).forEach((k) => (d[k] = ls.get(k)));
  await sb.from("app_data").upsert({ user_id: user.id, app: opt.app, data: d, updated_at: new Date().toISOString() });
}
function changed() {
  if (!user) return;
  clearTimeout(pushT); pushT = setTimeout(push, 1000);
  clearTimeout(remT); remT = setTimeout(syncReminders, 1500);
}

/* ---------- Rappels ---------- */
async function syncReminders() {
  if (!user || !opt.reminders) return;
  let list = []; try { list = opt.reminders() || []; } catch (e) {}
  const now = Date.now();
  list = list.filter((r) => r && r.at && new Date(r.at).getTime() > now - 60000).slice(0, 300);
  await sb.from("reminders").delete().eq("app", opt.app).eq("sent", false);
  if (list.length) await sb.from("reminders").insert(list.map((r) => ({ user_id: user.id, app: opt.app, at: new Date(r.at).toISOString(), title: r.title || opt.name || "", body: r.body || "", url: location.origin + "/" })));
}

/* ---------- Notifications ---------- */
const b64ToU8 = (s) => { const b = atob((s + "=".repeat((4 - (s.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = () => (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
const canPush = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
async function swReg() {
  let r = await navigator.serviceWorker.getRegistration();
  if (!r) r = await navigator.serviceWorker.register("/sw.js");
  return navigator.serviceWorker.ready;
}
async function enablePush() {
  if (!cfg || !cfg.vapid) throw "notReady";
  if (!canPush()) throw (isIOS() && !standalone() ? "iosHome" : "unsupported");
  const p = await Notification.requestPermission(); if (p !== "granted") throw "denied";
  const reg = await swReg();
  let s = await reg.pushManager.getSubscription();
  if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(cfg.vapid) });
  const j = s.toJSON();
  const { error } = await sb.from("push_subs").upsert({ endpoint: j.endpoint, user_id: user.id, sub: j }); if (error) throw "errGen";
  await syncReminders();
}
async function pushOn() {
  try { if (!canPush() || Notification.permission !== "granted") return false; const r = await navigator.serviceWorker.getRegistration(); return !!(r && (await r.pushManager.getSubscription())); } catch (e) { return false; }
}
async function refreshSub() {
  try { if (!(await pushOn())) return; const r = await navigator.serviceWorker.getRegistration(); const s = await r.pushManager.getSubscription(); const j = s.toJSON();
    await sb.from("push_subs").upsert({ endpoint: j.endpoint, user_id: user.id, sub: j }); } catch (e) {}
}

/* ---------- Compte ---------- */
const errKey = (e) => { if (typeof e === "string" && TX.en[e]) return e;
  const m = String((e && (e.message || e.code)) || e || "").toLowerCase();
  if (TX.en[m]) return m;
  if (/invalid login|credentials/.test(m)) return "errLogin";
  if (/already|registered|exists/.test(m)) return "errExists";
  if (/confirm/.test(m)) return "errGen";
  if (/password/.test(m)) return "errShort";
  if (/email/.test(m)) return "errEmail";
  return "errGen"; };
async function afterLogin() {
  const had = await pull();
  if (!had) await push();
  await syncReminders(); refreshSub();
  if (opt.onChange) opt.onChange();
}
async function signIn(email, pass) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password: pass }); if (error) throw error;
  user = data.user; await afterLogin();
}
async function signUp(email, pass) {
  if (String(pass).length < 6) throw "errShort";
  const { data, error } = await sb.auth.signUp({ email, password: pass }); if (error) throw error;
  if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length) throw "errExists";
  if (!data.session) { const r = await sb.auth.signInWithPassword({ email, password: pass }); if (r.error) throw r.error; user = r.data.user; } else user = data.user;
  await afterLogin();
}
async function signOut() {
  clearTimeout(pushT); pushT = null;
  try { await sb.auth.signOut(); } catch (e) {}
  user = null; (opt.keys || []).forEach((k) => ls.set(k, null));
  if (opt.onChange) opt.onChange();
}
async function deleteCloud() {           // "Supprimer toutes mes données" : aussi dans le compte
  if (!user) return;
  clearTimeout(pushT); pushT = null; clearTimeout(remT);
  await sb.from("app_data").delete().eq("app", opt.app);
  await sb.from("reminders").delete().eq("app", opt.app);
}

/* ---------- Écran Compte et rappels ---------- */
let box = null;
function css() {
  if (document.getElementById("cx-css")) return;
  const th = Object.assign({ bg: "#FFFFFF", ink: "#1F1B16", soft: "#6F675C", line: "#E7DFD2", acc: "#C8582A", accInk: "#FFFFFF", field: "#FFFFFF" }, opt.theme || {});
  const s = document.createElement("style"); s.id = "cx-css";
  s.textContent = `.cx-ov{position:fixed;inset:0;background:rgba(0,0,0,.35);display:flex;align-items:flex-end;justify-content:center;z-index:99}
.cx-p{background:${th.bg};color:${th.ink};width:100%;max-width:560px;border-radius:22px 22px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom));max-height:92vh;overflow:auto;font:16px/1.5 inherit}
.cx-p h2{margin:0 0 6px;font-size:22px;font-weight:600}.cx-p p{margin:8px 0;color:${th.soft};font-size:15px}
.cx-p input{width:100%;box-sizing:border-box;border:1px solid ${th.line};background:${th.field};color:${th.ink};border-radius:12px;padding:12px;font:inherit;margin-top:10px}
.cx-b{width:100%;border:1px solid ${th.line};background:transparent;color:${th.ink};border-radius:12px;padding:13px;font:inherit;margin-top:12px;cursor:pointer}
.cx-b.pr{background:${th.acc};border-color:${th.acc};color:${th.accInk};font-weight:600}.cx-b:disabled{opacity:.6}
.cx-e{color:#C0392B !important;min-height:1px}.cx-ok{color:${th.ink} !important;font-weight:600}`;
  document.head.appendChild(s);
}
function close() { if (box) { box.remove(); box = null; } }
async function open(l) {
  if (l) lang = l; css(); close();
  box = document.createElement("div"); box.className = "cx-ov"; box.dir = ["ar", "ur"].includes(lang) ? "rtl" : "ltr";
  box.onclick = (e) => { if (e.target === box) close(); };
  const p = document.createElement("div"); p.className = "cx-p"; box.appendChild(p); document.body.appendChild(box);
  const el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; p.appendChild(x); return x; };
  el("h2", "", tx("title"));
  if (!sb) { el("p", "", tx("notReady")); el("button", "cx-b", tx("close")).onclick = close; return; }
  if (!user) {
    el("p", "", tx("intro"));
    const em = el("input"); em.type = "email"; em.placeholder = tx("email"); em.autocomplete = "email"; em.dir = "ltr";
    const pw = el("input"); pw.type = "password"; pw.placeholder = tx("pass"); pw.autocomplete = "current-password"; pw.dir = "ltr";
    const err = el("p", "cx-e", "");
    const go = async (fn, b) => {
      const e = em.value.trim(), w = pw.value;
      if (!/^\S+@\S+\.\S+$/.test(e)) { err.textContent = tx("errEmail"); return; }
      if (w.length < 6) { err.textContent = tx("errShort"); return; }
      const lab = b.textContent; b.disabled = true; b.textContent = tx("wait"); err.textContent = "";
      try { await fn(e, w); open(); } catch (x) { err.textContent = tx(errKey(x)); b.disabled = false; b.textContent = lab; }
    };
    const bi = el("button", "cx-b pr", tx("signIn")); bi.onclick = () => go(signIn, bi);
    const bu = el("button", "cx-b", tx("signUp")); bu.onclick = () => go(signUp, bu);
    el("button", "cx-b", tx("close")).onclick = close;
    return;
  }
  el("p", "cx-ok", tx("logged") + " " + (user.email || ""));
  el("p", "", tx("synced"));
  const on = await pushOn();
  if (on) el("p", "cx-ok", tx("notifOn"));
  else {
    el("p", "", tx("notifInfo"));
    const nb = el("button", "cx-b pr", tx("notif"));
    const ne = el("p", "cx-e", isIOS() && !standalone() ? tx("iosHome") : "");
    nb.onclick = async () => { nb.disabled = true; nb.textContent = tx("wait"); ne.textContent = "";
      try { await enablePush(); open(); } catch (x) { ne.textContent = tx(errKey(x)); nb.disabled = false; nb.textContent = tx("notif"); } };
  }
  const so = el("button", "cx-b", tx("signOut")); so.onclick = async () => { await signOut(); close(); };
  el("button", "cx-b", tx("close")).onclick = close;
}

window.Cloud = { init, changed, open, close, deleteCloud, pull, setLang: (l) => (lang = l),
  ready: () => !!sb, email: () => (user ? user.email : null), _tx: TX };
})();
