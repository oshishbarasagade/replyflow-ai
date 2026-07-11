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
    const { comments } = await req.json();

    if (!comments || !Array.isArray(comments) || comments.length === 0) {
      return new Response(
        JSON.stringify({ error: "comments array is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Process in batches of 20
    const batchSize = 20;
    const results: Record<string, { sentiment: string; tag: string; isSpam: boolean }> = {};

    for (let i = 0; i < comments.length; i += batchSize) {
      const batch = comments.slice(i, i + batchSize);
      const commentsText = batch.map((c: any, idx: number) => 
        `[${c.id}]: "${c.textDisplay}"`
      ).join("\n");

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-lite",
          messages: [
            {
              role: "system",
              content: `You are a comment analysis AI. For each comment, determine:
1. sentiment: "positive", "negative", or "neutral"
2. tag: "question", "praise", "hate", "spam", "suggestion", or "none"
3. isSpam: true if the comment is spam/bot/self-promotion, false otherwise

Spam indicators: links to external sites, "check out my channel", repetitive text, random characters, crypto/money schemes, excessive emojis with no substance.`
            },
            {
              role: "user",
              content: `Analyze these YouTube comments:\n${commentsText}`
            }
          ],
          tools: [{
            type: "function",
            function: {
              name: "analyze_comments",
              description: "Return analysis for each comment",
              parameters: {
                type: "object",
                properties: {
                  analyses: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        id: { type: "string" },
                        sentiment: { type: "string", enum: ["positive", "negative", "neutral"] },
                        tag: { type: "string", enum: ["question", "praise", "hate", "spam", "suggestion", "none"] },
                        isSpam: { type: "boolean" }
                      },
                      required: ["id", "sentiment", "tag", "isSpam"],
                      additionalProperties: false
                    }
                  }
                },
                required: ["analyses"],
                additionalProperties: false
              }
            }
          }],
          tool_choice: { type: "function", function: { name: "analyze_comments" } }
        }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          return new Response(
            JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        if (response.status === 402) {
          return new Response(
            JSON.stringify({ error: "AI credits exhausted." }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        console.error("AI gateway error:", response.status);
        continue;
      }

      const data = await response.json();
      const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
      if (toolCall?.function?.arguments) {
        try {
          const parsed = JSON.parse(toolCall.function.arguments);
          for (const analysis of parsed.analyses || []) {
            results[analysis.id] = {
              sentiment: analysis.sentiment,
              tag: analysis.tag,
              isSpam: analysis.isSpam,
            };
          }
        } catch (e) {
          console.error("Failed to parse analysis:", e);
        }
      }
    }

    return new Response(
      JSON.stringify({ analyses: results }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("analyze-comments error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
