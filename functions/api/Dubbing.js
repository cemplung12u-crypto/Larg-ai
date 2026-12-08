export async function onRequestPost(context) {
  const { request, env } = context;
  const apiKey = env.ELEVENLABS_API_KEY || env.elevenlabs_api_key;

  let body = {};
  try {
    body = await request.json();
  } catch (_) {}

  if (body && body.checkOnly) {
    return new Response(
      JSON.stringify({ configured: Boolean(apiKey && apiKey.trim()) }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: 'ELEVENLABS_API_KEY belum terpasang di environment.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const text = String(body.text || '').trim();
  const voiceId = String(body.voiceId || '21m00Tcm4TlvDq8ikWAM').trim();
  const modelId = String(body.modelId || 'eleven_multilingual_v2').trim();
  const voiceSettings = body.voiceSettings || {
    stability: 0.55,
    similarity_boost: 0.78,
    style: 0.25,
    use_speaker_boost: true
  };

  if (!text) {
    return new Response(
      JSON.stringify({ error: 'Naskah teks kosong.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const upstream = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg',
        'xi-api-key': apiKey.trim()
      },
      body: JSON.stringify({
        text,
        model_id: modelId,
        voice_settings: voiceSettings
      })
    }
  );

  if (!upstream.ok) {
    const errText = await upstream.text();
    return new Response(
      JSON.stringify({ error: `ElevenLabs error (${upstream.status}): ${errText}` }),
      { status: upstream.status, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const audioBuffer = await upstream.arrayBuffer();
  return new Response(audioBuffer, {
    status: 200,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'no-store'
    }
  });
}
