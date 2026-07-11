import { createContext, useContext, useState, ReactNode, useCallback, useMemo, useRef } from "react";
import { YouTubeComment, Tone, DashboardStats } from "@/types";
import { fetchYouTubeComments, analyzeComments } from "@/lib/fetchYouTubeComments";
import { generateReply } from "@/lib/generateReply";
import { useSettings } from "@/hooks/useSettings";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface CommentsContextType {
  comments: YouTubeComment[];
  isFetching: boolean;
  isAutoProcessing: boolean;
  nextPageToken: string | undefined;
  stats: DashboardStats;
  fetchComments: (params: { videoId?: string; channelId?: string }) => Promise<void>;
  loadMore: (params: { videoId?: string; pageToken: string }) => Promise<void>;
  updateComment: (comment: YouTubeComment) => void;
  toggleSelect: (id: string, selected: boolean) => void;
  selectAllFiltered: (filteredIds: Set<string>, selectAll: boolean) => void;
  bulkGenerate: (selected: YouTubeComment[], tone: Tone) => Promise<void>;
  stopAutoProcessing: () => void;
}

const CommentsContext = createContext<CommentsContextType | null>(null);

export const useComments = () => {
  const ctx = useContext(CommentsContext);
  if (!ctx) throw new Error("useComments must be used within CommentsProvider");
  return ctx;
};

export function CommentsProvider({ children }: { children: ReactNode }) {
  const [comments, setComments] = useState<YouTubeComment[]>([]);
  const [isFetching, setIsFetching] = useState(false);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>();
  const { settings } = useSettings();
  const autoProcessingRef = useRef(false);
  const stopRequestedRef = useRef(false);
  const [isAutoProcessing, setIsAutoProcessing] = useState(false);

  const stopAutoProcessing = useCallback(() => {
    stopRequestedRef.current = true;
    toast.info("Stopping auto-processing...");
  }, []);

  const stats = useMemo<DashboardStats>(() => {
    const total = comments.length;
    const replied = comments.filter((c) => c.replyStatus === "posted").length;
    const generated = comments.filter((c) => c.replyStatus === "generated" || c.reply).length;
    const pending = total - replied;
    return {
      totalComments: total,
      repliedComments: replied,
      pendingComments: pending,
      avgResponseTime: total > 0 ? `${generated} ready` : "—",
    };
  }, [comments]);

  const postReplyToYouTube = useCallback(async (commentId: string, replyText: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase.functions.invoke("post-reply", {
        body: { commentId, replyText },
      });
      if (error) {
        console.error("Post reply error:", error);
        return false;
      }
      if (data?.ok === false) {
        console.error("Post reply failed:", data.error);
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  const autoProcessComments = useCallback(async (newComments: YouTubeComment[], autoGenerate: boolean, autoPost: boolean, defaultTone: Tone) => {
    if (!autoGenerate || autoProcessingRef.current) return;
    autoProcessingRef.current = true;
    stopRequestedRef.current = false;
    setIsAutoProcessing(true);

    const pendingComments = newComments.filter((c) => !c.reply && c.replyStatus !== "posted");
    if (pendingComments.length === 0) {
      autoProcessingRef.current = false;
      setIsAutoProcessing(false);
      return;
    }

    toast.info(`Auto-generating replies for ${pendingComments.length} comments...`);
    let processed = 0;

    for (const comment of pendingComments) {
      if (stopRequestedRef.current) {
        toast.info(`Stopped after processing ${processed} of ${pendingComments.length} comments`);
        break;
      }
      setComments((prev) => prev.map((c) => (c.id === comment.id ? { ...c, replyStatus: "generating" as const } : c)));
      try {
        const reply = await generateReply({
          comment: comment.textDisplay,
          tone: defaultTone,
          authorName: comment.authorDisplayName,
          videoTitle: comment.videoTitle,
        });

        if (stopRequestedRef.current) {
          setComments((prev) => prev.map((c) => (c.id === comment.id ? { ...c, reply, replyStatus: "generated" as const } : c)));
          processed++;
          toast.info(`Stopped after processing ${processed} of ${pendingComments.length} comments`);
          break;
        }

        if (autoPost) {
          setComments((prev) => prev.map((c) => (c.id === comment.id ? { ...c, reply, replyStatus: "posting" as const } : c)));
          const posted = await postReplyToYouTube(comment.id, reply);
          if (posted) {
            setComments((prev) => prev.map((c) => (c.id === comment.id ? { ...c, reply, replyStatus: "posted" as const } : c)));
          } else {
            setComments((prev) => prev.map((c) => (c.id === comment.id ? { ...c, reply, replyStatus: "generated" as const } : c)));
          }
        } else {
          setComments((prev) => prev.map((c) => (c.id === comment.id ? { ...c, reply, replyStatus: "generated" as const } : c)));
        }
        processed++;
      } catch (error) {
        console.error("Auto-generate error:", error);
        setComments((prev) => prev.map((c) => (c.id === comment.id ? { ...c, replyStatus: "error" as const } : c)));
      }
    }

    if (!stopRequestedRef.current) {
      toast.success(`Auto-generated ${processed} replies${autoPost ? " and posted them" : ""}`);
    }
    autoProcessingRef.current = false;
    stopRequestedRef.current = false;
    setIsAutoProcessing(false);
  }, [postReplyToYouTube]);

  const fetchCommentsHandler = useCallback(async (params: { videoId?: string; channelId?: string }) => {
    setIsFetching(true);
    try {
      const result = await fetchYouTubeComments(params);
      setComments(result.comments);
      setNextPageToken(result.nextPageToken);
      toast.success(`Fetched ${result.comments.length} comments. Analyzing...`);

      // Run AI analysis for sentiment, tags, spam
      if (result.comments.length > 0) {
        const analyzed = await analyzeComments(result.comments);
        setComments(analyzed);
        toast.success(`Analysis complete for ${analyzed.length} comments`);
      }

      // Trigger auto-generate if enabled
      if (settings.autoGenerate && result.comments.length > 0) {
        setTimeout(() => {
          autoProcessComments(result.comments, settings.autoGenerate, settings.autoPost, settings.defaultTone);
        }, 500);
      }
    } catch (error) {
      console.error("Failed to fetch comments:", error);
      toast.error(error instanceof Error ? error.message : "Failed to fetch comments");
    } finally {
      setIsFetching(false);
    }
  }, [settings, autoProcessComments]);

  const loadMore = useCallback(async (params: { videoId?: string; pageToken: string }) => {
    setIsFetching(true);
    try {
      const result = await fetchYouTubeComments(params);
      setComments((prev) => [...prev, ...result.comments]);
      setNextPageToken(result.nextPageToken);
      toast.success(`Loaded ${result.comments.length} more comments`);

      if (settings.autoGenerate && result.comments.length > 0) {
        setTimeout(() => {
          autoProcessComments(result.comments, settings.autoGenerate, settings.autoPost, settings.defaultTone);
        }, 500);
      }
    } catch (error) {
      toast.error("Failed to load more comments");
    } finally {
      setIsFetching(false);
    }
  }, [settings, autoProcessComments]);

  const updateComment = useCallback((updated: YouTubeComment) => {
    setComments((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  }, []);

  const toggleSelect = useCallback((id: string, selected: boolean) => {
    setComments((prev) => prev.map((c) => (c.id === id ? { ...c, selected } : c)));
  }, []);

  const selectAllFiltered = useCallback((filteredIds: Set<string>, selectAll: boolean) => {
    setComments((prev) =>
      prev.map((c) => (filteredIds.has(c.id) ? { ...c, selected: selectAll } : c))
    );
  }, []);

  const bulkGenerate = useCallback(async (selected: YouTubeComment[], tone: Tone) => {
    for (const comment of selected) {
      setComments((prev) => prev.map((c) => (c.id === comment.id ? { ...c, replyStatus: "generating" as const } : c)));
      try {
        const reply = await generateReply({
          comment: comment.textDisplay,
          tone,
          authorName: comment.authorDisplayName,
          videoTitle: comment.videoTitle,
        });
        setComments((prev) => prev.map((c) => (c.id === comment.id ? { ...c, reply, replyStatus: "generated" as const } : c)));
      } catch (error) {
        console.error("Bulk generate error:", error);
        toast.error(`Failed to generate reply for ${comment.authorDisplayName}`);
        setComments((prev) => prev.map((c) => (c.id === comment.id ? { ...c, replyStatus: "error" as const } : c)));
      }
    }
  }, []);

  return (
    <CommentsContext.Provider
      value={{
        comments,
        isFetching,
        isAutoProcessing,
        nextPageToken,
        stats,
        fetchComments: fetchCommentsHandler,
        loadMore,
        updateComment,
        toggleSelect,
        selectAllFiltered,
        bulkGenerate,
        stopAutoProcessing,
      }}
    >
      {children}
    </CommentsContext.Provider>
  );
}
