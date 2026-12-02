'use strict';
// ====== הגדרות – החליפו לפני פרסום (בהסכמת הורה) ======
const CONTACT_EMAIL = 'kabla.div@gmail.com
';

// תפריט נייד
const burger = document.getElementById('burger');
const menu = document.getElementById('menu');
burger.addEventListener('click', () => {
  const open = menu.classList.toggle('open');
  burger.setAttribute('aria-expanded', open);
});
menu.addEventListener('click', e => {
  if (e.target.tagName === 'A') { menu.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }
});

// שנה בפוטר
document.getElementById('year').textContent = new Date().getFullYear();

// הופעה עדינה בגלילה
const targets = document.querySelectorAll('.card, .work, .why li, .form, .notice');
targets.forEach(el => el.classList.add('reveal'));
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: .15 });
  targets.forEach(el => io.observe(el));
} else targets.forEach(el => el.classList.add('in'));

// טופס: פותח מייל מוכן (אין שרת ואין שמירת מידע)
document.getElementById('form').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const status = document.getElementById('status');
  if (!f.get('name').trim() || !f.get('contact').trim()) {
    status.textContent = 'נא למלא שם ודרך ליצירת קשר.';
    return;
  }
  const body = `שם: ${f.get('name')}\nעסק: ${f.get('biz')}\nיצירת קשר: ${f.get('contact')}\nשירות: ${f.get('service')}\n\n${f.get('msg')}`;
  window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('פנייה חדשה ל-PIXELIX')}&body=${encodeURIComponent(body)}`;
  status.textContent = 'פתחנו לכם הודעה במייל. לחצו שליחה כדי לסיים.';
});

// רשת פיקסלים בהירו: רגע הדגשה אחד בטעינה + תגובה לעכבר/מגע
const canvas = document.getElementById('grid');
const ctx = canvas.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = 34; let cols, rows, cells, W, H, pointer = { x: -999, y: -999 }, t0 = performance.now();

function resize() {
  const dpr = devicePixelRatio || 1;
  W = canvas.clientWidth; H = canvas.clientHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cols = Math.ceil(W / S); rows = Math.ceil(H / S);
  cells = Array.from({ length: cols * rows }, () => Math.random());
}
function draw(now) {
  ctx.clearRect(0, 0, W, H);
  const wave = ((now - t0) / 1800) * (W + H) * 0.6; // גל אחד שעובר על המסך
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = i * S, y = j * S, d = Math.hypot(x - pointer.x, y - pointer.y);
    let a = 0.035 + cells[i * rows + j] * 0.03;
    a += Math.max(0, 1 - d / 160) * 0.55;
    const w = Math.abs((x + y) * 0.7 - wave);
    if (!reduce) a += Math.max(0, 1 - w / 120) * 0.45;
    ctx.fillStyle = `rgba(155,131,255,${Math.min(a, .9)})`;
    ctx.fillRect(x + 3, y + 3, S - 6, S - 6);
  }
  if (!reduce || now - t0 < 100) requestAnimationFrame(draw);
}
function move(e) {
  const r = canvas.getBoundingClientRect(), p = e.touches ? e.touches[0] : e;
  pointer = { x: p.clientX - r.left, y: p.clientY - r.top };
}
addEventListener('resize', resize);
addEventListener('mousemove', move);
addEventListener('touchmove', move, { passive: true });
resize(); requestAnimationFrame(draw);

// ====== צ'אט ללקוחות ======
// כתובת ה-Worker (ראו worker.js). ריק = הבוט עונה רק מתשובות מוכנות, בחינם ובלי מפתח.
const CHAT_ENDPOINT = '';
// חיבור ישיר ל-Gemini: הדביקו כאן מפתח חדש (ורק אחרי שהגבלתם אותו לכתובת האתר, ראו ההסבר).
const GEMINI_KEY = 'AQ.Ab8RN6JIwn7VB5nXo09b8zmvVybZj5KGWuofeW4Ig_aL1NRkIw';
const GEMINI_MODEL = 'gemini-2.5-flash';
const SYSTEM_PROMPT = 'אתה עוזר שירות של PIXELIX, סטודיו דיגיטלי לעסקים קטנים בישראל. ענה בעברית, קצר וידידותי (עד 3 משפטים). שירותים: אתרי תדמית 250-500 ש"ח, מערכות קטנות 400-900 ש"ח, חבילות תוכן 100-250 ש"ח. המחירים התחלתיים ומתואמים מול כל פרויקט. הפרויקטים בתיק העבודות הם הדגמות ולא לקוחות אמיתיים. ליצירת קשר: הטופס בסוף האתר. אל תמציא מידע שלא כתוב כאן; אם אינך יודע, הפנה לטופס.';
async function askGemini(msgs) {
  let contents = msgs.map(m => ({ role: m.role === 'bot' ? 'model' : 'user', parts: [{ text: m.text }] }));
  while (contents.length && contents[0].role !== 'user') contents.shift();
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_KEY },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] }, contents, generationConfig: { maxOutputTokens: 300 } })
  });
  if (!r.ok) return '';
  const d = await r.json();
  return d.candidates?.[0]?.content?.parts?.[0]?.text || '';
}
const FAQ_BOT = [
  { k: ['מחיר', 'עולה', 'כמה', 'עלות', 'תשלום'], a: 'אתר תדמית: 250–500 ₪. מערכת קטנה: 400–900 ₪. חבילת תוכן: 100–250 ₪. אלה מחירים התחלתיים, והמחיר הסופי מתואם מול כל פרויקט.' },
  { k: ['שירות', 'בונים', 'מה אתם', 'עושים'], a: 'אנחנו בונים אתרי תדמית, מערכות קטנות (טפסים, ניהול פניות, מחשבון מחירים) וחבילות תוכן לרשתות.' },
  { k: ['נייד', 'טלפון', 'מובייל'], a: 'כל אתר נבנה קודם כול לנייד, ורק אחר כך למחשב.' },
  { k: ['תיק', 'עבודות', 'לקוחות', 'דוגמ', 'הדגמ'], a: 'הפרויקטים בתיק העבודות הם הדגמות שיצרנו כדי להראות את היכולות שלנו, ולא לקוחות אמיתיים.' },
  { k: ['קשר', 'להתחיל', 'הצעה', 'מייל'], a: 'ממלאים את הטופס בסוף העמוד, והוא פותח הודעת מייל מוכנה לשליחה.' }
];
const chatEl = document.getElementById('chat'), chatFab = document.getElementById('chatFab');
const chatLog = document.getElementById('chatLog'), chatInput = document.getElementById('chatInput');
const chatHistory = [];
function addMsg(text, who) {
  const d = document.createElement('div');
  d.className = 'msg ' + who; d.textContent = text;
  chatLog.appendChild(d); chatLog.scrollTop = chatLog.scrollHeight;
  return d;
}
function toggleChat(open) {
  chatEl.hidden = !open; chatFab.setAttribute('aria-expanded', open);
  if (open) { if (!chatLog.children.length) addMsg('שלום! אני הבוט של PIXELIX. אפשר לשאול על שירותים, מחירים והזמנה.', 'bot'); chatInput.focus(); }
}
chatFab.addEventListener('click', () => toggleChat(chatEl.hidden));
document.getElementById('chatClose').addEventListener('click', () => { toggleChat(false); chatFab.focus(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !chatEl.hidden) toggleChat(false); });
function localAnswer(q) {
  const hit = FAQ_BOT.find(f => f.k.some(w => q.includes(w)));
  return hit ? hit.a : 'לא בטוח שיש לי תשובה מדויקת לזה. אפשר להשאיר פרטים בטופס בסוף העמוד, ונחזור אליכם.';
}
document.getElementById('chatForm').addEventListener('submit', async e => {
  e.preventDefault();
  const q = chatInput.value.trim(); if (!q) return;
  chatInput.value = ''; addMsg(q, 'me'); chatHistory.push({ role: 'user', text: q });
  const bubble = addMsg('...', 'bot');
  let reply = '';
  if (CHAT_ENDPOINT) {
    try {
      const r = await fetch(CHAT_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: chatHistory.slice(-10) }) });
      if (r.ok) reply = (await r.json()).reply || '';
    } catch (err) { /* נופלים לתשובה מוכנה */ }
  }
  if (!reply && GEMINI_KEY) {
    try { reply = await askGemini(chatHistory.slice(-10)); } catch (err) { /* נופלים לתשובה מוכנה */ }
  }
  if (!reply) reply = localAnswer(q);
  bubble.textContent = reply; chatHistory.push({ role: 'bot', text: reply });
  chatLog.scrollTop = chatLog.scrollHeight;
});
