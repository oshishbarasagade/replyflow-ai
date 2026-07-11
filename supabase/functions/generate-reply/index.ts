import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://replyflow-ai-lemon.vercel.app",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { comment, tone, authorName, videoTitle, variations } = await req.json();
    const variationCount = Math.min(Math.max(Number(variations) || 1, 1), 5);

    if (!comment || !tone) {
      return new Response(
        JSON.stringify({ error: "comment and tone are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const toneInstructions: Record<string, string> = {
      friendly:
        "Respond in a warm, friendly, and approachable tone. Use emojis sparingly. Be encouraging and grateful.",
      funny:
        "Respond with humor and wit. Keep it light-hearted and entertaining. Use emojis and playful language.",
      professional:
        "Respond in a polished, professional tone. Be respectful, concise, and articulate.",
      savage:
        "Respond with confident, witty, slightly sarcastic humor. Be clever but not mean-spirited. Keep it playful.",
    };

    const baseTone = toneInstructions[tone] || toneInstructions.friendly;
    const systemPrompt = variationCount > 1
      ? `You are an AI assistant helping a YouTube creator reply to comments. ${baseTone}
Generate exactly ${variationCount} DISTINCT reply variations. Each must take a different angle (e.g. grateful, witty, question-back, story, call-to-action). Keep each reply concise (1-3 sentences).
Return ONLY a JSON array of strings, like: ["reply 1","reply 2","reply 3"]. No markdown, no code fences, no extra text.`
      : `You are an AI assistant helping a YouTube creator reply to comments on their videos.
Generate a single reply to the comment below.
${baseTone}
Keep the reply concise (1-3 sentences). Do not include quotation marks around the reply. Just output the reply text directly.`;

    const userPrompt = `Video: "${videoTitle || "Unknown"}"
Commenter: ${authorName || "Anonymous"}
Comment: "${comment}"

${variationCount > 1 ? `Generate ${variationCount} different ${tone} reply options as a JSON array:` : `Generate a ${tone} reply:`}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);

      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add funds in Settings > Workspace > Usage." }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ error: "Failed to generate reply" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const rawText = data.choices?.[0]?.message?.content || "";

    if (variationCount > 1) {
      let replies: string[] = [];
      try {
        const cleaned = rawText.replace(/```json\s*|\s*```/g, "").trim();
        const match = cleaned.match(/\[[\s\S]*\]/);
        const parsed = JSON.parse(match ? match[0] : cleaned);
        if (Array.isArray(parsed)) {
          replies = parsed.map((r) => String(r).trim()).filter(Boolean).slice(0, variationCount);
        }
      } catch (e) {
        console.error("Failed to parse variations JSON:", e, rawText);
      }
      if (replies.length === 0) {
        replies = [rawText.trim() || "Could not generate a reply."];
      }
      return new Response(
        JSON.stringify({ replies, reply: replies[0] }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ reply: rawText || "Could not generate a reply." }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("generate-reply error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
