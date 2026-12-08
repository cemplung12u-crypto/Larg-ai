export async function onRequestPost(context) {
  const { request, env } = context;
  const apiKey = env.ELEVENLABS_API_KEY;

  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: { message: 'ELEVENLABS_API_KEY belum terpasang di environment.' } }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const body = await request.json();
  const { voiceId = '21m00Tcm4TlvDq8ikWAM', ...payload } = body;

  const upstream = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg',
        'xi-api-key': apiKey
      },
      body: JSON.stringify(payload)
    }
  );

  if (!upstream.ok) {
    const errText = await upstream.text();
    return new Response(
      JSON.stringify({ error: { message: errText || `HTTP ${upstream.status}` } }),
      { status: upstream.status, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const audioBuffer = await upstream.arrayBuffer();
  return new Response(audioBuffer, {
    status: upstream.status,
    headers: { 'Content-Type': 'audio/mpeg' }
  });
}
