import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "./useAuth";
import { invokeEdgeFunction } from "@/utils/supabase-edge-functions";

export interface KeywordAlert {
  id: string;
  keyword: string;
  created_at: string;
}

export function useKeywordAlerts() {
  const [alerts, setAlerts] = useState<KeywordAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, getToken } = useAuth();

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const token = await getToken();
      const result = await invokeEdgeFunction("keyword-alerts", {
        token,
        method: "GET",
      });
      if (!result.error && result.data) {
        setAlerts(result.data as KeywordAlert[]);
      }
    } catch {
      // Handle error
    }
    setLoading(false);
  }, [user, getToken]);

  useEffect(() => {
    load();
  }, [load]);

  const addKeyword = useCallback(async (raw: string) => {
    const keyword = raw.trim().toLowerCase();
    if (!keyword) return;
    if (keyword.length > 60) {
      toast.error("Keyword too long");
      return;
    }
    if (!user) {
      toast.error("Sign in required");
      return;
    }
    try {
      const token = await getToken();
      const result = await invokeEdgeFunction("keyword-alerts", {
        token,
        method: "POST",
        body: { keyword },
        searchParams: { action: "create" },
      });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(`Alert added: "${keyword}"`);
      await load();
    } catch (error: any) {
      toast.error("Failed to add keyword");
    }
  }, [load, user, getToken]);

  const removeKeyword = useCallback(async (id: string) => {
    if (!user) {
      toast.error("Sign in required");
      return;
    }
    try {
      const token = await getToken();
      await invokeEdgeFunction("keyword-alerts", {
        token,
        method: "DELETE",
        body: { id },
        searchParams: { action: "delete" },
      });
      await load();
    } catch {
      toast.error("Failed to remove keyword");
    }
  }, [load, user, getToken]);

  return { alerts, loading, addKeyword, removeKeyword, reload: load };
}

/** Returns the list of user keywords present in the given text (case-insensitive). */
export function matchKeywords(text: string, keywords: string[]): string[] {
  if (!text || keywords.length === 0) return [];
  const lower = text.toLowerCase();
  const matches: string[] = [];
  for (const kw of keywords) {
    const k = kw.toLowerCase();
    if (k && lower.includes(k)) matches.push(kw);
  }
  return matches;
}