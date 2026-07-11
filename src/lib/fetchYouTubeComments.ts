import { supabase } from "@/integrations/supabase/client";
import { YouTubeComment } from "@/types";

// Heuristic Super Thanks detection. YouTube Data API doesn't expose paid
// comments directly, so we detect them via common patterns: a leading
// currency amount (e.g. "$5.00 ·", "₹100 ·", "€2 •") that YouTube prepends
// to Super Thanks purchase comments, plus a few high-signal keywords.
const CURRENCY_RE =
  /^\s*(?:[$£€¥₹₩₽฿]|US\$|CA\$|A\$|NZ\$|HK\$|S\$|R\$|Rs\.?)\s?\d+(?:[.,]\d+)?\s*[·•|\-–—:]/i;
const KEYWORD_RE = /\bsuper\s*thanks\b/i;

function detectSuperThanks(text: string): { isSuperThanks: boolean; amount?: string } {
  if (!text) return { isSuperThanks: false };
  const stripped = text.replace(/<[^>]+>/g, "").trim();
  const currencyMatch = stripped.match(CURRENCY_RE);
  if (currencyMatch) {
    const amount = currencyMatch[0].replace(/[·•|\-–—:]\s*$/, "").trim();
    return { isSuperThanks: true, amount };
  }
  if (KEYWORD_RE.test(stripped)) return { isSuperThanks: true };
  return { isSuperThanks: false };
}

interface FetchCommentsParams {
  videoId?: string;
  channelId?: string;
  maxResults?: number;
  pageToken?: string;
}

interface FetchCommentsResult {
  comments: YouTubeComment[];
  nextPageToken?: string;
}

export async function fetchYouTubeComments(
  params: FetchCommentsParams
): Promise<FetchCommentsResult> {
  const { data, error } = await supabase.functions.invoke("fetch-youtube-comments", {
    body: params,
  });

  if (error) {
    console.error("Edge function error:", error);
    throw new Error("Failed to fetch YouTube comments");
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  const comments: YouTubeComment[] = (data.comments || []).map((c: any) => {
    const st = detectSuperThanks(c.textDisplay || "");
    return {
      ...c,
      selected: false,
      replyStatus: "idle" as const,
      sentiment: undefined,
      isSpam: false,
      isSuperThanks: st.isSuperThanks,
      superThanksAmount: st.amount,
    };
  });

  return {
    comments,
    nextPageToken: data.nextPageToken,
  };
}

export async function analyzeComments(comments: YouTubeComment[]): Promise<YouTubeComment[]> {
  if (comments.length === 0) return comments;

  try {
    const { data, error } = await supabase.functions.invoke("analyze-comments", {
      body: {
        comments: comments.map((c) => ({ id: c.id, textDisplay: c.textDisplay })),
      },
    });

    if (error || data?.error) {
      console.error("Analysis error:", error || data?.error);
      return comments;
    }

    const analyses = data?.analyses || {};
    return comments.map((c) => {
      const analysis = analyses[c.id];
      if (analysis) {
        return {
          ...c,
          sentiment: analysis.sentiment,
          tag: analysis.tag,
          isSpam: analysis.isSpam,
        };
      }
      return c;
    });
  } catch (e) {
    console.error("Failed to analyze comments:", e);
    return comments;
  }
}
