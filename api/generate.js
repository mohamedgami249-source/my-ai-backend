export default async function handler(req, res) {
  // إعدادات CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // التعامل مع طلب preflight
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { prompt } = req.body;

    // 1) التحقق من وجود المفتاح
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('ERROR: GEMINI_API_KEY is missing!');
      return res.status(500).json({ error: 'GEMINI_API_KEY is not configured in Vercel' });
    }

    // 2) التحقق من وجود prompt
    if (!prompt) {
      return res.status(400).json({ error: 'prompt is required in request body' });
    }

    // 3) استدعاء Gemini API (نموذج gemini-2.5-flash)
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    const data = await response.json();

    // 4) إذا أعادت Google خطأ، اعرضه بوضوح في السجلات
    if (!response.ok) {
      console.error('Gemini API error status:', response.status);
      console.error('Gemini API error body:', JSON.stringify(data));
      return res.status(response.status).json({
        error: 'Gemini API error',
        status: response.status,
        details: data,
      });
    }

    // 5) استخراج النص
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    return res.status(200).json({ result: text });

  } catch (err) {
    console.error('Handler exception:', err);
    return res.status(500).json({ error: err.message, stack: err.stack });
  }
}
