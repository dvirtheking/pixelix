// Cloudflare Worker (חינמי): מחזיק את מפתח Gemini בסוד, כך שהוא לא נחשף באתר.
// הגדרה: ב-Cloudflare הוסיפו Secret בשם GEMINI_KEY עם המפתח החדש שלכם.
const ORIGIN = 'https://dvirtheking.github.io';
const MODEL = 'gemini-2.5-flash'; // אם השם לא עובד, בדקו את שם המודל העדכני ב-Google AI Studio
const SYSTEM = `אתה עוזר שירות של PIXELIX, סטודיו דיגיטלי לעסקים קטנים בישראל. ענה בעברית, קצר וידידותי (עד 3 משפטים).
שירותים: אתרי תדמית 250-500 ש"ח, מערכות קטנות 400-900 ש"ח, חבילות תוכן 100-250 ש"ח. המחירים התחלתיים ומתואמים מול כל פרויקט.
הפרויקטים בתיק העבודות הם הדגמות ולא לקוחות אמיתיים. ליצירת קשר: הטופס בסוף האתר.
אל תמציא מידע, מחירים או זמנים שלא כתובים כאן. אם אינך יודע, הפנה לטופס יצירת הקשר.`;

export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST' || req.headers.get('Origin') !== ORIGIN) return new Response('forbidden', { status: 403, headers: cors });
    let body; try { body = await req.json(); } catch { return new Response('bad request', { status: 400, headers: cors }); }
    let contents = (body.messages || []).slice(-10).map(m => ({ role: m.role === 'bot' ? 'model' : 'user', parts: [{ text: String(m.text || '').slice(0, 300) }] }));
    while (contents.length && contents[0].role !== 'user') contents.shift();
    if (!contents.length) return new Response('bad request', { status: 400, headers: cors });
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents, generationConfig: { maxOutputTokens: 300 } })
    });
    const d = await r.json();
    const reply = d.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return new Response(JSON.stringify({ reply }), { headers: { ...cors, 'Content-Type': 'application/json' } });
  }
};
