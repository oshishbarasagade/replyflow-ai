import { useState, useMemo, useEffect, useRef } from "react";
import { Tone, CommentTag, Sentiment } from "@/types";
import { CommentCard } from "@/components/CommentCard";
import { Button } from "@/components/ui/button";
import { ToneSelector } from "@/components/ToneSelector";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Sparkles, Search, Filter, CheckSquare, Download, Loader2, ShieldAlert, FileDown, Heart, Bell } from "lucide-react";
import { useComments } from "@/hooks/useComments";
import { useSettings } from "@/hooks/useSettings";
import { useKeywordAlerts, matchKeywords } from "@/hooks/useKeywordAlerts";
import { toast } from "sonner";

export default function Comments() {
  const {
    comments, isFetching, nextPageToken,
    fetchComments, loadMore, updateComment,
    toggleSelect, selectAllFiltered, bulkGenerate,
  } = useComments();
  const { settings, updateSettings } = useSettings();
  const { alerts } = useKeywordAlerts();
  const keywords = useMemo(() => alerts.map((a) => a.keyword), [alerts]);

  const [tone, setTone] = useState<Tone>("friendly");
  const [search, setSearch] = useState("");
  const [filterTag, setFilterTag] = useState<string>("all");
  const [filterSentiment, setFilterSentiment] = useState<string>("all");
  const [priorityOnly, setPriorityOnly] = useState(false);
  const [alertsOnly, setAlertsOnly] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");

  const selectedCount = comments.filter((c) => c.selected).length;

  const extractVideoId = (url: string): string | null => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
      /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
      /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
      /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    ];
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    if (/^[a-zA-Z0-9_-]{11}$/.test(url.trim())) return url.trim();
    return null;
  };

  const extractChannelId = (url: string): string | null => {
    const match = url.match(/(?:youtube\.com\/channel\/)([a-zA-Z0-9_-]+)/);
    if (match) return match[1];
    if (/^UC[a-zA-Z0-9_-]{22}$/.test(url.trim())) return url.trim();
    return null;
  };

  const handleFetchComments = async () => {
    if (!videoUrl.trim()) {
      toast.error("Please enter a YouTube video URL or channel ID");
      return;
    }
    const videoId = extractVideoId(videoUrl);
    const channelId = extractChannelId(videoUrl);
    if (!videoId && !channelId) {
      toast.error("Invalid YouTube URL. Please enter a valid video URL or channel ID.");
      return;
    }
    await fetchComments(videoId ? { videoId } : { channelId: channelId! });
  };

  const handleLoadMore = async () => {
    if (!nextPageToken) return;
    const videoId = extractVideoId(videoUrl);
    if (!videoId) return;
    await loadMore({ videoId, pageToken: nextPageToken });
  };

  const handleExportCSV = () => {
    const rows = [["Author", "Comment", "Tag", "Sentiment", "Spam", "Reply", "Status", "Date"]];
    comments.forEach((c) => {
      rows.push([
        c.authorDisplayName,
        `"${c.textDisplay.replace(/"/g, '""')}"`,
        c.tag,
        c.sentiment || "unknown",
        c.isSpam ? "Yes" : "No",
        `"${(c.reply || "").replace(/"/g, '""')}"`,
        c.replyStatus || "idle",
        c.publishedAt,
      ]);
    });
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `comments-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Comments exported!");
  };

  const filtered = useMemo(() => {
    const result = comments.filter((c) => {
      if (settings.hideSpam && c.isSpam) return false;
      if (priorityOnly && !c.isSuperThanks) return false;
      if (alertsOnly && matchKeywords(c.textDisplay, keywords).length === 0) return false;
      const matchSearch =
        !search ||
        c.textDisplay.toLowerCase().includes(search.toLowerCase()) ||
        c.authorDisplayName.toLowerCase().includes(search.toLowerCase());
      const matchTag = filterTag === "all" || c.tag === filterTag;
      const matchSentiment = filterSentiment === "all" || c.sentiment === filterSentiment;
      return matchSearch && matchTag && matchSentiment;
    });
    // Always surface Super Thanks comments at the top of the queue
    return [...result].sort((a, b) => {
      const aST = a.isSuperThanks ? 1 : 0;
      const bST = b.isSuperThanks ? 1 : 0;
      return bST - aST;
    });
  }, [comments, search, filterTag, filterSentiment, settings.hideSpam, priorityOnly, alertsOnly, keywords]);

  const spamCount = comments.filter((c) => c.isSpam).length;
  const superThanksCount = comments.filter((c) => c.isSuperThanks).length;
  const alertCount = useMemo(
    () => comments.filter((c) => matchKeywords(c.textDisplay, keywords).length > 0).length,
    [comments, keywords]
  );

  // Notify when a fetch surfaces keyword matches
  const notifiedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (keywords.length === 0 || comments.length === 0) return;
    const matched = comments.filter(
      (c) => !notifiedRef.current.has(c.id) && matchKeywords(c.textDisplay, keywords).length > 0
    );
    if (matched.length === 0) return;
    matched.forEach((c) => notifiedRef.current.add(c.id));
    const sampleKw = matchKeywords(matched[0].textDisplay, keywords)[0];
    toast.warning(
      matched.length === 1
        ? `Keyword alert: "${sampleKw}" matched a comment`
        : `${matched.length} new comments match your keyword alerts`,
      { icon: "🔔" }
    );
  }, [comments, keywords]);

  const selectAll = () => {
    const allSelected = filtered.every((c) => c.selected);
    const filteredIds = new Set(filtered.map((c) => c.id));
    selectAllFiltered(filteredIds, !allSelected);
  };

  const handleBulkGenerate = async () => {
    const selected = comments.filter((c) => c.selected);
    await bulkGenerate(selected, tone);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Comments</h1>
          <p className="text-muted-foreground mt-1">Manage and reply to your YouTube comments</p>
        </div>
        {comments.length > 0 && (
          <Button variant="outline" size="sm" onClick={handleExportCSV} className="gap-1.5 text-xs">
            <FileDown className="h-3.5 w-3.5" /> Export CSV
          </Button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 p-4 rounded-xl border border-border/50 bg-card animate-fade-in">
        <div className="relative flex-1">
          <Input
            placeholder="Paste YouTube video URL or channel ID..."
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleFetchComments()}
            className="bg-secondary/50"
          />
        </div>
        <Button onClick={handleFetchComments} disabled={isFetching} className="gap-2 gradient-primary text-primary-foreground hover:opacity-90">
          {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {isFetching ? "Fetching..." : "Fetch Comments"}
        </Button>
      </div>

      {comments.length > 0 && (
        <>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 animate-fade-in">
            <div className="relative flex-1 w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search comments..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 bg-secondary/50" />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                size="sm"
                variant={priorityOnly ? "default" : "outline"}
                onClick={() => setPriorityOnly((v) => !v)}
                className={`h-8 text-xs gap-1.5 ${priorityOnly ? "bg-pink-500 hover:bg-pink-600 text-white border-pink-500" : "border-pink-500/40 text-pink-600 hover:bg-pink-500/10"}`}
                title="Show only Super Thanks comments"
              >
                <Heart className={`h-3 w-3 ${priorityOnly ? "fill-white" : "fill-pink-500"}`} />
                Priority Queue{superThanksCount > 0 ? ` (${superThanksCount})` : ""}
              </Button>
              {keywords.length > 0 && (
                <Button
                  size="sm"
                  variant={alertsOnly ? "default" : "outline"}
                  onClick={() => setAlertsOnly((v) => !v)}
                  className={`h-8 text-xs gap-1.5 ${alertsOnly ? "bg-warning hover:bg-warning/90 text-warning-foreground border-warning" : "border-warning/40 text-warning hover:bg-warning/10"}`}
                  title="Show only comments matching your keyword alerts"
                >
                  <Bell className="h-3 w-3" />
                  Alerts{alertCount > 0 ? ` (${alertCount})` : ""}
                </Button>
              )}
              {["all", "question", "praise", "hate", "suggestion", "spam"].map((tag) => (
                <Button key={tag} size="sm" variant={filterTag === tag ? "default" : "outline"} onClick={() => setFilterTag(tag)} className="h-8 text-xs capitalize">
                  {tag === "all" ? "All" : tag}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap animate-fade-in">
            {/* Sentiment filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Sentiment:</span>
              {["all", "positive", "neutral", "negative"].map((s) => (
                <Button key={s} size="sm" variant={filterSentiment === s ? "default" : "outline"} onClick={() => setFilterSentiment(s)} className="h-7 text-[11px] capitalize px-2">
                  {s === "positive" ? "😊" : s === "negative" ? "😠" : s === "neutral" ? "😐" : ""} {s}
                </Button>
              ))}
            </div>
            {/* Spam toggle */}
            {spamCount > 0 && (
              <div className="flex items-center gap-2 ml-auto">
                <ShieldAlert className="h-3.5 w-3.5 text-warning" />
                <Label className="text-xs">Hide Spam ({spamCount})</Label>
                <Switch checked={settings.hideSpam} onCheckedChange={(checked) => updateSettings({ hideSpam: checked })} />
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border/50 bg-card animate-fade-in">
            <div className="flex items-center gap-3">
              <Button size="sm" variant="outline" onClick={selectAll} className="h-8 text-xs gap-1.5">
                <CheckSquare className="h-3 w-3" />
                {filtered.every((c) => c.selected) ? "Deselect All" : "Select All"}
              </Button>
              {selectedCount > 0 && <Badge variant="secondary" className="text-xs">{selectedCount} selected</Badge>}
            </div>
            <div className="flex items-center gap-2">
              <ToneSelector value={tone} onChange={setTone} compact />
              <Button size="sm" onClick={handleBulkGenerate} disabled={selectedCount === 0} className="h-8 text-xs gap-1.5 gradient-primary text-primary-foreground hover:opacity-90">
                <Sparkles className="h-3 w-3" />
                Generate All ({selectedCount})
              </Button>
            </div>
          </div>
        </>
      )}

      <div className="space-y-4">
        {comments.length === 0 && !isFetching && (
          <div className="text-center py-16 text-muted-foreground animate-fade-in">
            <Download className="h-10 w-10 mx-auto mb-4 opacity-30" />
            <p className="text-sm font-medium">No comments loaded yet</p>
            <p className="text-xs mt-1">Paste a YouTube video URL above to fetch comments</p>
          </div>
        )}

        {filtered.map((comment) => {
          const matched = matchKeywords(comment.textDisplay, keywords);
          return (
            <div key={comment.id} className="space-y-1.5">
              {matched.length > 0 && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-warning/10 border border-warning/30 text-warning text-xs animate-fade-in">
                  <Bell className="h-3 w-3" />
                  <span className="font-medium">Keyword alert:</span>
                  <div className="flex flex-wrap gap-1">
                    {matched.map((kw) => (
                      <span key={kw} className="px-1.5 py-0.5 rounded bg-warning/20 font-semibold">{kw}</span>
                    ))}
                  </div>
                </div>
              )}
              <CommentCard comment={comment} defaultTone={tone} onSelect={toggleSelect} onUpdate={updateComment} />
            </div>
          );
        })}

        {comments.length > 0 && filtered.length === 0 && (
          <div className="text-center py-12 text-muted-foreground animate-fade-in">
            <Filter className="h-8 w-8 mx-auto mb-3 opacity-50" />
            <p className="text-sm">No comments match your filters</p>
          </div>
        )}

        {nextPageToken && (
          <div className="text-center pt-4">
            <Button variant="outline" onClick={handleLoadMore} disabled={isFetching} className="gap-2">
              {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Load More Comments
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
