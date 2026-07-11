import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://replyflow-ai-lemon.vercel.app",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
};

interface YouTubeCommentThread {
  id: string;
  snippet: {
    topLevelComment: {
      id: string;
      snippet: {
        authorDisplayName: string;
        authorProfileImageUrl: string;
        textDisplay: string;
        publishedAt: string;
        likeCount: number;
        videoId: string;
      };
    };
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { videoId, channelId, maxResults = 50, pageToken } = await req.json();

    if (!videoId && !channelId) {
      return new Response(
        JSON.stringify({ error: "videoId or channelId is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const YOUTUBE_API_KEY = Deno.env.get("YOUTUBE_API_KEY");
    if (!YOUTUBE_API_KEY) {
      throw new Error("YOUTUBE_API_KEY is not configured");
    }

    let comments: any[] = [];
    let nextPageToken: string | undefined;

    if (videoId) {
      // Fetch comments for a specific video
      const params = new URLSearchParams({
        part: "snippet",
        videoId,
        maxResults: String(Math.min(maxResults, 100)),
        order: "time",
        key: YOUTUBE_API_KEY,
      });
      if (pageToken) params.set("pageToken", pageToken);

      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/commentThreads?${params}`
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error("YouTube API error:", response.status, errorText);

        if (response.status === 403) {
          return new Response(
            JSON.stringify({ error: "YouTube API quota exceeded or comments are disabled for this video." }),
            { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        return new Response(
          JSON.stringify({ error: "Failed to fetch YouTube comments" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const data = await response.json();
      nextPageToken = data.nextPageToken;

      // Get video title
      let videoTitle = "Unknown Video";
      let videoData: any = {};
      const videoRes = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${YOUTUBE_API_KEY}`
      );
      if (videoRes.ok) {
        videoData = await videoRes.json();
        videoTitle = videoData.items?.[0]?.snippet?.title || "Unknown Video";
      }

      comments = (data.items || []).map((thread: YouTubeCommentThread) => {
        const snippet = thread.snippet.topLevelComment.snippet;
        const text = snippet.textDisplay.toLowerCase();

        // Simple tag classification
        let tag = "none";
        if (text.includes("?") || text.includes("how") || text.includes("what") || text.includes("why") || text.includes("can you") || text.includes("help")) {
          tag = "question";
        } else if (text.includes("love") || text.includes("great") || text.includes("amazing") || text.includes("awesome") || text.includes("best") || text.includes("thank")) {
          tag = "praise";
        } else if (text.includes("hate") || text.includes("worst") || text.includes("terrible") || text.includes("wrong") || text.includes("stupid") || text.includes("trash")) {
          tag = "hate";
        }

        return {
          id: thread.snippet.topLevelComment.id,
          authorDisplayName: snippet.authorDisplayName,
          authorProfileImageUrl: snippet.authorProfileImageUrl,
          textDisplay: snippet.textDisplay,
          publishedAt: snippet.publishedAt,
          likeCount: snippet.likeCount,
          videoTitle,
          videoChannelId: videoData.items?.[0]?.snippet?.channelId || null,
          tag,
          isHighlighted: snippet.likeCount >= 10,
        };
      });
    } else if (channelId) {
      // Fetch latest videos from channel, then get comments
      const videosRes = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channelId}&maxResults=5&order=date&type=video&key=${YOUTUBE_API_KEY}`
      );

      if (!videosRes.ok) {
        const errorText = await videosRes.text();
        console.error("YouTube search API error:", videosRes.status, errorText);
        return new Response(
          JSON.stringify({ error: "Failed to fetch channel videos" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const videosData = await videosRes.json();
      const videoIds = (videosData.items || []).map((v: any) => v.id.videoId).filter(Boolean);

      for (const vid of videoIds.slice(0, 3)) {
        try {
          const params = new URLSearchParams({
            part: "snippet",
            videoId: vid,
            maxResults: "20",
            order: "time",
            key: YOUTUBE_API_KEY,
          });

          const [commentsRes, videoInfoRes] = await Promise.all([
            fetch(`https://www.googleapis.com/youtube/v3/commentThreads?${params}`),
            fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${vid}&key=${YOUTUBE_API_KEY}`),
          ]);

          let videoTitle = "Unknown Video";
          if (videoInfoRes.ok) {
            const videoInfo = await videoInfoRes.json();
            videoTitle = videoInfo.items?.[0]?.snippet?.title || "Unknown Video";
          }

          if (commentsRes.ok) {
            const commentsData = await commentsRes.json();
            const mapped = (commentsData.items || []).map((thread: YouTubeCommentThread) => {
              const snippet = thread.snippet.topLevelComment.snippet;
              const text = snippet.textDisplay.toLowerCase();

              let tag = "none";
              if (text.includes("?") || text.includes("how") || text.includes("what") || text.includes("why")) {
                tag = "question";
              } else if (text.includes("love") || text.includes("great") || text.includes("amazing") || text.includes("awesome")) {
                tag = "praise";
              } else if (text.includes("hate") || text.includes("worst") || text.includes("terrible") || text.includes("wrong")) {
                tag = "hate";
              }

              return {
                id: thread.snippet.topLevelComment.id,
                authorDisplayName: snippet.authorDisplayName,
                authorProfileImageUrl: snippet.authorProfileImageUrl,
                textDisplay: snippet.textDisplay,
                publishedAt: snippet.publishedAt,
                likeCount: snippet.likeCount,
                videoTitle,
                videoChannelId: videoInfo.items?.[0]?.snippet?.channelId || null,
                tag,
                isHighlighted: snippet.likeCount >= 10,
              };
            });
            comments.push(...mapped);
          }
        } catch (err) {
          console.error(`Error fetching comments for video ${vid}:`, err);
        }
      }
    }

    return new Response(
      JSON.stringify({ comments, nextPageToken }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("fetch-youtube-comments error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
