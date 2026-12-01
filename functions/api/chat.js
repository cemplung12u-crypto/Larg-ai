export async function onRequestPost(context) {
  try {
    const apiKey =
      context?.env?.larg_ai_api_key ||
      (typeof process !== 'undefined' ? process.env?.larg_ai_api_key : '') ||
      globalThis?.larg_ai_api_key;

    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error: {
            message: 'API key tidak terbaca di context.env maupun process.env. Pastikan Environment Variable sudah diset untuk Production.'
          }
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const body = await context.request.json();
    const openRouterRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey.trim()}`,
        'HTTP-Referer': 'https://larg-ai.edgeone.dev',
        'X-Title': 'larg-ai'
      },
      body: JSON.stringify({
        model: body.model || 'nvidia/nemotron-3-ultra-550b-a55b:free',
        messages: body.messages || [],
        temperature: typeof body.temperature === 'number' ? body.temperature : 0.7
      })
    });

    const data = await openRouterRes.text();
    return new Response(data, {
      status: openRouterRes.status,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: { message: err?.message || 'Gagal memproses permintaan ke OpenRouter.' }
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
