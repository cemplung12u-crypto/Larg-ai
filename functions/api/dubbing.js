export async function onRequestPost(context) {
  const { request, env } = context;
  const apiKey = env.ELEVENLABS_API_KEY || env.elevenlabs_api_key;

  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: { message: 'ELEVENLABS_API_KEY belum terpasang di environment.' } }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  let body = {};
  try {
    body = await request.json();
  } catch (_) {
    return new Response(
      JSON.stringify({ error: { message: 'Payload JSON tidak valid.' } }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  if (body && body.checkOnly) {
    return new Response(
      JSON.stringify({ ok: true, configured: true }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const text = String(body.text || '').trim();
  if (!text) {
    return new Response(
      JSON.stringify({ error: { message: 'Naskah dubbing tidak boleh kosong.' } }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const voiceId = String(body.voiceId || '21m00Tcm4TlvDq8ikWAM').trim();
  const modelId = String(body.modelId || 'eleven_multilingual_v2').trim();
  const outputFormat = String(body.outputFormat || 'mp3_44100_128').trim();
  const voiceSettings = body.voiceSettings && typeof body.voiceSettings === 'object'
    ? body.voiceSettings
    : {
        stability: 0.5,
        similarity_boost: 0.78,
        style: 0.25,
        use_speaker_boost: true
      };

  const upstream = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=${encodeURIComponent(outputFormat)}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg',
        'xi-api-key': apiKey
      },
      body: JSON.stringify({
        text,
        model_id: modelId,
        voice_settings: voiceSettings
      })
    }
  );

  if (!upstream.ok) {
    const errText = await upstream.text().catch('');
    return new Response(
      JSON.stringify({
        error: {
          message: errText || `Gagal menghasilkan audio dubbing (HTTP ${upstream.status}).`
        }
      }),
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
