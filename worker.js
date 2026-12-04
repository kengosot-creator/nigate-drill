// にがて卒業ドリル：Gemini API 中継サーバー（Cloudflare Workers）
// 環境変数（Cloudflareの「設定 → 変数とシークレット」で登録）
//   GEMINI_API_KEY : Gemini のAPIキー
//   APP_TOKEN      : アプリと共有する合言葉（アプリの設定画面に同じものを入れる）
//   ALLOW_ORIGIN   : アプリのURLのオリジン（例：https://yourname.github.io）。未設定なら *

export default {
  async fetch(req, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOW_ORIGIN || '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-App-Token',
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST') return json({ error: { message: 'POST only' } }, 405, cors);
    if (!env.APP_TOKEN || req.headers.get('X-App-Token') !== env.APP_TOKEN) {
      return json({ error: { message: '合言葉が違います' } }, 401, cors);
    }
    let payload;
    try { payload = await req.json(); } catch { return json({ error: { message: 'bad json' } }, 400, cors); }
    const model = String(payload.model || 'gemini-3.5-flash');
    if (!/^gemini-[\w.\-]+$/.test(model)) return json({ error: { message: 'model not allowed' } }, 400, cors);

    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify(payload.body),
    });
    return new Response(await r.text(), { status: r.status, headers: { ...cors, 'Content-Type': 'application/json' } });
  },
};

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
}
