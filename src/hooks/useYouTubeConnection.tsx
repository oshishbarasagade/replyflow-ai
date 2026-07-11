import { useState, useEffect, createContext, useContext, ReactNode, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { invokeEdgeFunction } from "@/utils/supabase-edge-functions";
import { toast } from "sonner";

interface YouTubeConnectionContextType {
  isConnected: boolean;
  channelTitle: string | null;
  channelId: string | null;
  isLoading: boolean;
  connectYouTube: () => Promise<void>;
  disconnectYouTube: () => Promise<void>;
  postReply: (commentId: string, replyText: string) => Promise<{ success: boolean; error?: string; needsReconnect?: boolean }>;
}

const YouTubeConnectionContext = createContext<YouTubeConnectionContextType>({
  isConnected: false,
  channelTitle: null,
  channelId: null,
  isLoading: true,
  connectYouTube: async () => {},
  disconnectYouTube: async () => {},
  postReply: async () => ({ success: false }),
});

export const useYouTubeConnection = () => useContext(YouTubeConnectionContext);

export function YouTubeConnectionProvider({ children }: { children: ReactNode }) {
  const { user, getToken } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [channelTitle, setChannelTitle] = useState<string | null>(null);
  const [channelId, setChannelId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const checkConnection = useCallback(async () => {
    if (!user) {
      setIsConnected(false);
      setChannelTitle(null);
      setChannelId(null);
      setIsLoading(false);
      return;
    }

    try {
      const token = await getToken();
      const result = await invokeEdgeFunction("youtube-tokens", {
        token,
        method: "GET",
      });

      if (result.data) {
        setIsConnected(true);
        setChannelTitle(result.data.channel_title);
        setChannelId(result.data.channel_id || null);
      } else {
        setIsConnected(false);
        setChannelTitle(null);
        setChannelId(null);
      }
    } catch {
      setIsConnected(false);
      setChannelTitle(null);
      setChannelId(null);
    }
    setIsLoading(false);
  }, [user, getToken]);

  useEffect(() => {
    checkConnection();
  }, [checkConnection]);

  // Handle OAuth callback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const state = params.get("state");

    if (code && state) {
      // Clean URL
      window.history.replaceState({}, "", window.location.pathname);
      
      // Exchange code for tokens
      (async () => {
        try {
          if (!user) {
            toast.error("Please log in first");
            return;
          }
          const token = await getToken();
          const result = await invokeEdgeFunction("youtube-oauth", {
            token,
            body: { code, redirectUri: window.location.origin + "/settings" },
            searchParams: { action: "callback" },
          });

          if (result.error) {
            toast.error(result.error || "Failed to connect YouTube");
            return;
          }

          setIsConnected(true);
          setChannelTitle(result.channelTitle || null);
          toast.success("YouTube connected successfully! ✅");
        } catch {
          toast.error("Failed to connect YouTube");
        }
      })();
    }
  }, [user, getToken]);

  const connectYouTube = async () => {
    try {
      if (!user) {
        toast.error("Please log in first");
        return;
      }
      const token = await getToken();
      const result = await invokeEdgeFunction("youtube-oauth", {
        token,
        body: { redirectUri: window.location.origin + "/settings" },
        searchParams: { action: "authorize" },
      });

      if (result.error) {
        toast.error("Failed to start YouTube connection");
        return;
      }

      window.location.href = result.authUrl;
    } catch {
      toast.error("Failed to connect YouTube");
    }
  };

  const disconnectYouTube = async () => {
    try {
      if (!user) {
        toast.error("Please log in first");
        return;
      }
      const token = await getToken();
      await invokeEdgeFunction("youtube-oauth", {
        token,
        searchParams: { action: "disconnect" },
      });
      
      setIsConnected(false);
      setChannelTitle(null);
      setChannelId(null);
      toast.success("YouTube disconnected");
    } catch {
      toast.error("Failed to disconnect YouTube");
    }
  };

  const postReply = async (commentId: string, replyText: string): Promise<{ success: boolean; error?: string; needsReconnect?: boolean }> => {
    try {
      if (!user) {
        toast.error("Please log in first");
        return { success: false, error: "Not logged in" };
      }
      const token = await getToken();
      const result = await invokeEdgeFunction("post-reply", {
        token,
        body: { commentId, replyText },
      });

      if (!result.ok || result.error) {
        const message = result.error || "Failed to post reply";
        if (result.needsReconnect) {
          toast.error(message, {
            action: { label: "Reconnect", onClick: connectYouTube },
          });
        } else {
          toast.error(message);
        }
        return { success: false, error: message, needsReconnect: result.needsReconnect };
      }

      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to post reply";
      toast.error(message);
      return { success: false, error: message };
    }
  };

  return (
    <YouTubeConnectionContext.Provider
      value={{ isConnected, channelTitle, channelId, isLoading, connectYouTube, disconnectYouTube, postReply }}
    >
      {children}
    </YouTubeConnectionContext.Provider>
  );
}
