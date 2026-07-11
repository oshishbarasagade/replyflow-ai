export const VOICE_OPTIONS: { id: string; name: string }[] = [
  { id: "EXAVITQu4vr4xnSDxMaL", name: "Sarah (Friendly)" },
  { id: "FGY2WhTYpPnrIDTdsKH5", name: "Laura (Warm)" },
  { id: "JBFqnCBsd6RMkjVDRZzb", name: "George (Calm M)" },
  { id: "IKne3meq5aSn9XLyUdCD", name: "Charlie (Casual M)" },
  { id: "XB0fDUnXU5powFXDhCwa", name: "Charlotte" },
  { id: "pFZP5JQG7iQjIQuC4Bku", name: "Lily" },
];

const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID;
const ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export async function generateVoice(text: string, voiceId?: string): Promise<Blob> {
  const res = await fetch(
    `https://${PROJECT_ID}.supabase.co/functions/v1/generate-voice`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ANON_KEY}`,
        apikey: ANON_KEY,
      },
      body: JSON.stringify({ text, voiceId }),
    }
  );
  if (!res.ok) {
    let msg = `Voice generation failed (${res.status})`;
    try {
      const j = await res.json();
      if (j?.error) msg = j.error;
    } catch { /* ignore */ }
    throw new Error(msg);
  }
  return await res.blob();
}