export async function onRequestPost(context) {
  const { request, env } = context;

  const apiKey =
    env.larg_ai_api_key ||
    env.LARG_AI_API_KEY ||
    env.OPENROUTER_API_KEY;

  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error: {
          message: 'API key di Environment EdgeOne kosong atau nama variabelnya belum cocok.'
        }
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const body = await request.json();

    const upstream = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey.trim()}`,
        'HTTP-Referer': 'https://larg-ai.edgeone.dev',
        'X-Title': 'larg-ai'
      },
      body: JSON.stringify(body)
    });

    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: { message: err?.message || 'Gagal menghubungi OpenRouter dari Edge Function.' }
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
