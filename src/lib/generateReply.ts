import { supabase } from "@/integrations/supabase/client";
import { Tone } from "@/types";

interface GenerateReplyParams {
  comment: string;
  tone: Tone;
  authorName?: string;
  videoTitle?: string;
  variations?: number;
}

export async function generateReply({
  comment,
  tone,
  authorName,
  videoTitle,
}: GenerateReplyParams): Promise<string> {
  const { data, error } = await supabase.functions.invoke("generate-reply", {
    body: { comment, tone, authorName, videoTitle },
  });

  if (error) {
    console.error("Edge function error:", error);
    throw new Error("Failed to generate reply");
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return data.reply;
}

export async function generateReplyVariations({
  comment,
  tone,
  authorName,
  videoTitle,
  variations = 3,
}: GenerateReplyParams): Promise<string[]> {
  const { data, error } = await supabase.functions.invoke("generate-reply", {
    body: { comment, tone, authorName, videoTitle, variations },
  });
  if (error) {
    console.error("Edge function error:", error);
    throw new Error("Failed to generate reply variations");
  }
  if (data?.error) throw new Error(data.error);
  return (data.replies as string[]) || (data.reply ? [data.reply] : []);
}
