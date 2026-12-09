export async function onRequestPost(context) {
  const { request, env } = context;
  const runtimeEnv = env || (typeof process !== 'undefined' ? process.env : {});
  const apiKey = String(
    runtimeEnv.ELEVENLABS_API_KEY ||
    runtimeEnv.elevenlabs_api_key ||
    runtimeEnv.VITE_ELEVENLABS_API_KEY ||
    ''
  ).trim();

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

  const voiceId = String(body.voiceId || body.voice_id || '21m00Tcm4TlvDq8ikWAM').trim();
  const modelId = String(body.modelId || body.model_id || 'eleven_multilingual_v2').trim();
  const outputFormat = String(body.outputFormat || body.output_format || 'mp3_44100_128').trim();

  const rawSettings = body.voiceSettings || body.voice_settings || {};
  const voiceSettings = {
    stability: Number.isFinite(Number(rawSettings.stability)) ? Number(rawSettings.stability) : 0.5,
    similarity_boost: Number.isFinite(Number(rawSettings.similarity_boost))
      ? Number(rawSettings.similarity_boost)
      : 0.78,
    style: Number.isFinite(Number(rawSettings.style)) ? Number(rawSettings.style) : 0.25,
    use_speaker_boost:
      typeof rawSettings.use_speaker_boost === 'boolean' ? rawSettings.use_speaker_boost : true
  };

  try {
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
      let errText = '';
      try {
        errText = await upstream.text();
      } catch (_) {
        errText = '';
      }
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
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: {
          message: err && err.message ? err.message : 'Gagal menghubungi server ElevenLabs.'
        }
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
