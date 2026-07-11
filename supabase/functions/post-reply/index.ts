
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { verifyFirebaseIdToken, supabase } from "../_shared/firebase-admin.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://replyflow-ai-lemon.vercel.app",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

const GOOGLE_CLIENT_ID = Deno.env.get("GOOGLE_CLIENT_ID") || "39522346416-dt3htjkvnotcjs9urcu0fsrrvh9sn32s.apps.googleusercontent.com";
const GOOGLE_CLIENT_SECRET = Deno.env.get("GOOGLE_CLIENT_SECRET");

const jsonOk = (body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

async function getAuthenticatedChannel(accessToken: string) {
  const channelRes = await fetch(
    "https://www.googleapis.com/youtube/v3/channels?part=id,snippet&mine=true",
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!channelRes.ok) {
    console.error("Failed to fetch authenticated channel:", channelRes.status, await channelRes.text());
    return null;
  }

  const channelData = await channelRes.json();
  const channel = channelData.items?.[0];

  if (!channel?.id) {
    return null;
  }

  return {
    id: channel.id as string,
    title: (channel.snippet?.title as string | undefined) || "your channel",
  };
}

async function getReplyTargetVideo(accessToken: string, commentId: string) {
  const commentRes = await fetch(
    `https://www.googleapis.com/youtube/v3/comments?part=snippet&id=${encodeURIComponent(commentId)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!commentRes.ok) {
    console.error("Failed to fetch comment metadata:", commentRes.status, await commentRes.text());
    return null;
  }

  const commentData = await commentRes.json();
  const videoId = commentData.items?.[0]?.snippet?.videoId as string | undefined;

  if (!videoId) {
    return null;
  }

  const videoRes = await fetch(
    `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${encodeURIComponent(videoId)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!videoRes.ok) {
    console.error("Failed to fetch video metadata:", videoRes.status, await videoRes.text());
    return null;
  }

  const videoData = await videoRes.json();
  const video = videoData.items?.[0];

  return {
    videoId,
    channelId: video?.snippet?.channelId as string | undefined,
    channelTitle: (video?.snippet?.channelTitle as string | undefined) || "this video owner",
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("authorization");
    const decodedToken = await verifyFirebaseIdToken(authHeader);
    const userId = decodedToken.uid;

    const { commentId, replyText } = await req.json();
    if (!commentId || !replyText?.trim()) {
      return jsonOk({ ok: false, error: "commentId and replyText are required" });
    }

    // Get stored YouTube token
    const { data: tokenData, error: tokenError } = await supabase
      .from("youtube_tokens")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (tokenError || !tokenData) {
      return jsonOk({ ok: false, error: "YouTube not connected. Please connect your YouTube account first.", needsReconnect: true });
    }

    let accessToken = tokenData.access_token;

    // Check if token is expired and refresh if needed
    if (tokenData.token_expires_at && new Date(tokenData.token_expires_at) < new Date()) {
      if (!tokenData.refresh_token) {
        return jsonOk({ ok: false, error: "YouTube token expired. Please reconnect your account.", needsReconnect: true });
      }

      if (!GOOGLE_CLIENT_SECRET) {
        return jsonOk({ ok: false, error: "Google OAuth is not configured correctly. Please add the client secret and reconnect YouTube.", needsReconnect: true });
      }

      const refreshRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: GOOGLE_CLIENT_ID,
          client_secret: GOOGLE_CLIENT_SECRET,
          refresh_token: tokenData.refresh_token,
          grant_type: "refresh_token",
        }),
      });

      if (!refreshRes.ok) {
        const errText = await refreshRes.text();
        console.error("Refresh token error:", refreshRes.status, errText);
        await supabase.from("youtube_tokens").delete().eq("user_id", userId);
        return jsonOk({ ok: false, error: "Failed to refresh YouTube token. Please reconnect.", needsReconnect: true });
      }

      const newTokens = await refreshRes.json();
      accessToken = newTokens.access_token;

      // Update stored token
      await supabase
        .from("youtube_tokens")
        .update({
          access_token: newTokens.access_token,
          token_expires_at: new Date(Date.now() + newTokens.expires_in * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", userId);
    }

    const connectedChannel = await getAuthenticatedChannel(accessToken);
    if (!connectedChannel) {
      return jsonOk({ ok: false, error: "Could not verify your connected YouTube channel. Please reconnect and try again.", needsReconnect: true });
    }

    const replyTargetVideo = await getReplyTargetVideo(accessToken, commentId);
    if (replyTargetVideo?.channelId && replyTargetVideo.channelId !== connectedChannel.id) {
      return jsonOk({
        ok: false,
        error: `You can only reply to comments on your own videos. This comment belongs to ${replyTargetVideo.channelTitle}.`,
      });
    }

    // Post reply to YouTube
    const ytRes = await fetch(
      "https://www.googleapis.com/youtube/v3/comments?part=snippet",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          snippet: {
            parentId: commentId,
            textOriginal: replyText,
          },
        }),
      }
    );

    if (!ytRes.ok) {
      const errText = await ytRes.text();
      console.error("YouTube post reply error:", ytRes.status, errText);

      if (ytRes.status === 401) {
        return jsonOk({ ok: false, error: "Your YouTube session expired. Please reconnect your account.", needsReconnect: true });
      }

      if (ytRes.status === 403) {
        return jsonOk({
          ok: false,
          error: "Google denied this reply. Disconnect and reconnect YouTube, then try again on one of your own videos.",
          needsReconnect: true,
        });
      }

      return jsonOk({ ok: false, error: "Failed to post reply to YouTube" });
    }

    const replyData = await ytRes.json();

    return jsonOk({ ok: true, success: true, replyId: replyData.id });
  } catch (error) {
    console.error("post-reply error:", error);
    return jsonOk({ ok: false, error: error instanceof Error ? error.message : "Unknown error" });
  }
});
