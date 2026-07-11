import { useState } from "react";
import { YouTubeComment, Tone } from "@/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ToneSelector } from "@/components/ToneSelector";
import {
  Sparkles, Send, ThumbsUp, Star, Clock, Loader2, CheckCircle2, AlertCircle, ShieldAlert, Heart,
  Shuffle, Check, Mic, Download,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { generateReply, generateReplyVariations } from "@/lib/generateReply";
import { generateVoice, VOICE_OPTIONS } from "@/lib/generateVoice";
import { useYouTubeConnection } from "@/hooks/useYouTubeConnection";
import { toast } from "sonner";

interface CommentCardProps {
  comment: YouTubeComment;
  defaultTone: Tone;
  onSelect: (id: string, selected: boolean) => void;
  onUpdate: (comment: YouTubeComment) => void;
}

const tagConfig: Record<string, { label: string; className: string }> = {
  question: { label: "Question", className: "bg-primary/10 text-primary border-primary/20" },
  praise: { label: "Praise", className: "bg-success/10 text-success border-success/20" },
  hate: { label: "Hate", className: "bg-destructive/10 text-destructive border-destructive/20" },
  spam: { label: "Spam", className: "bg-warning/10 text-warning border-warning/20" },
  suggestion: { label: "Suggestion", className: "bg-accent/50 text-accent-foreground border-accent" },
  none: { label: "", className: "" },
};

const sentimentConfig: Record<string, { emoji: string; className: string }> = {
  positive: { emoji: "😊", className: "bg-success/10 text-success border-success/20" },
  negative: { emoji: "😠", className: "bg-destructive/10 text-destructive border-destructive/20" },
  neutral: { emoji: "😐", className: "bg-muted text-muted-foreground border-border" },
};

export function CommentCard({ comment, defaultTone, onSelect, onUpdate }: CommentCardProps) {
  const [tone, setTone] = useState<Tone>(defaultTone);
  const [reply, setReply] = useState(comment.reply || "");
  const [variations, setVariations] = useState<string[]>([]);
  const [variationsLoading, setVariationsLoading] = useState(false);
  const [selectedVariationIdx, setSelectedVariationIdx] = useState<number | null>(null);
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceId, setVoiceId] = useState<string>(VOICE_OPTIONS[0].id);
  const { isConnected, channelId, postReply } = useYouTubeConnection();
  const isOwnVideo = !!(channelId && comment.videoChannelId && channelId === comment.videoChannelId);

  const handleGenerateReply = async () => {
    onUpdate({ ...comment, replyStatus: "generating", replyError: undefined });
    try {
      const generated = await generateReply({
        comment: comment.textDisplay,
        tone,
        authorName: comment.authorDisplayName,
        videoTitle: comment.videoTitle,
      });
      setReply(generated);
      setVariations([]);
      setSelectedVariationIdx(null);
      onUpdate({ ...comment, reply: generated, replyStatus: "generated", replyError: undefined });
    } catch (error) {
      console.error("Failed to generate reply:", error);
      toast.error(error instanceof Error ? error.message : "Failed to generate reply");
      onUpdate({ ...comment, replyStatus: "error" });
    }
  };

  const handleGenerateVariations = async () => {
    setVariationsLoading(true);
    setSelectedVariationIdx(null);
    try {
      const opts = await generateReplyVariations({
        comment: comment.textDisplay,
        tone,
        authorName: comment.authorDisplayName,
        videoTitle: comment.videoTitle,
        variations: 4,
      });
      setVariations(opts);
      if (opts.length > 0) {
        setReply(opts[0]);
        setSelectedVariationIdx(0);
        onUpdate({ ...comment, reply: opts[0], replyStatus: "generated", replyError: undefined });
      }
    } catch (error) {
      console.error("Failed to generate variations:", error);
      toast.error(error instanceof Error ? error.message : "Failed to generate variations");
    } finally {
      setVariationsLoading(false);
    }
  };

  const pickVariation = (idx: number) => {
    const text = variations[idx];
    setSelectedVariationIdx(idx);
    setReply(text);
    onUpdate({ ...comment, reply: text, replyStatus: "generated", replyError: undefined });
  };

  const handleGenerateVoice = async () => {
    if (!reply.trim()) {
      toast.error("Generate a reply first");
      return;
    }
    setVoiceLoading(true);
    try {
      const blob = await generateVoice(reply, voiceId);
      if (voiceUrl) URL.revokeObjectURL(voiceUrl);
      setVoiceUrl(URL.createObjectURL(blob));
      toast.success("Voice generated!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Voice generation failed");
    } finally {
      setVoiceLoading(false);
    }
  };

  const handlePostReply = async () => {
    if (!isConnected) {
      toast.error("Please connect your YouTube account in Settings first");
      return;
    }
    onUpdate({ ...comment, reply, replyStatus: "posting", replyError: undefined });
    const result = await postReply(comment.id, reply);
    if (result.success) {
      onUpdate({ ...comment, reply, replyStatus: "posted", replyError: undefined });
      toast.success("Reply posted to YouTube!");
    } else {
      onUpdate({ ...comment, reply, replyStatus: "error", replyError: result.error });
    }
  };

  const tag = tagConfig[comment.tag] || tagConfig.none;
  const sentiment = comment.sentiment ? sentimentConfig[comment.sentiment] : null;
  const status = comment.replyStatus || "idle";

  return (
    <div
      className={`group rounded-xl border bg-card p-5 transition-all duration-300 animate-fade-in hover:border-primary/30 ${
        comment.isSpam ? "opacity-60" : ""
      } ${comment.isSuperThanks ? "border-pink-500/50 shadow-glow ring-1 ring-pink-500/20" : comment.isHighlighted ? "border-primary/40 shadow-glow" : "border-border/50"
      } ${comment.selected ? "ring-2 ring-primary/50" : ""}`}
    >
      {/* Header */}
      <div className="flex items-start gap-3 mb-3">
        <Checkbox
          checked={comment.selected}
          onCheckedChange={(checked) => onSelect(comment.id, !!checked)}
          className="mt-1"
        />
        <img
          src={comment.authorProfileImageUrl}
          alt={comment.authorDisplayName}
          className="h-10 w-10 rounded-full bg-secondary shrink-0"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm">{comment.authorDisplayName}</span>
            {comment.isHighlighted && <Star className="h-3.5 w-3.5 text-warning fill-warning" />}
            {comment.isSuperThanks && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-pink-500/10 text-pink-600 border-pink-500/30 gap-1 font-semibold">
                <Heart className="h-3 w-3 fill-pink-500 text-pink-500" />
                Super Thanks{comment.superThanksAmount ? ` · ${comment.superThanksAmount}` : ""}
              </Badge>
            )}
            {tag.label && (
              <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${tag.className}`}>
                {tag.label}
              </Badge>
            )}
            {sentiment && (
              <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${sentiment.className}`}>
                {sentiment.emoji} {comment.sentiment}
              </Badge>
            )}
            {comment.isSpam && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-warning/10 text-warning border-warning/20 gap-1">
                <ShieldAlert className="h-3 w-3" /> Spam
              </Badge>
            )}
            {isOwnVideo && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-primary/10 text-primary border-primary/20">
                Your Video
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-3 mt-0.5">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatDistanceToNow(new Date(comment.publishedAt), { addSuffix: true })}
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <ThumbsUp className="h-3 w-3" />
              {comment.likeCount}
            </span>
          </div>
        </div>
      </div>

      {/* Comment text */}
      <p className="text-sm leading-relaxed ml-[52px] mb-4">{comment.textDisplay}</p>
      <div className="text-[11px] text-muted-foreground ml-[52px] mb-4">on: {comment.videoTitle}</div>

      {/* Reply section */}
      <div className="ml-[52px] space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <ToneSelector value={tone} onChange={setTone} compact />
          <Button
            size="sm"
            variant="outline"
            onClick={handleGenerateReply}
            disabled={status === "generating" || status === "posting" || variationsLoading}
            className="h-8 text-xs gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
          >
            {status === "generating" ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Sparkles className="h-3 w-3" />
            )}
            Generate Reply
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={handleGenerateVariations}
            disabled={status === "generating" || status === "posting" || variationsLoading}
            className="h-8 text-xs gap-1.5 border-primary/40 text-primary hover:bg-primary/10 hover:text-primary"
            title="Generate 4 different reply options and pick the best"
          >
            {variationsLoading ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Shuffle className="h-3 w-3" />
            )}
            Variations
          </Button>
        </div>

        {variations.length > 0 && (
          <div className="space-y-2 animate-fade-in">
            <div className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">
              Pick the best reply ({variations.length} options)
            </div>
            <div className="grid gap-2">
              {variations.map((v, idx) => {
                const isSelected = selectedVariationIdx === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => pickVariation(idx)}
                    className={`text-left text-xs leading-relaxed rounded-lg border p-3 transition-all ${
                      isSelected
                        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                        : "border-border/50 bg-secondary/30 hover:border-primary/30 hover:bg-secondary/50"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span className={`shrink-0 h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        isSelected ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                      }`}>
                        {isSelected ? <Check className="h-3 w-3" /> : idx + 1}
                      </span>
                      <span className="flex-1">{v}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {(reply || status === "generated" || status === "posted") && (
          <div className="space-y-2 animate-fade-in">
            <Textarea
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="AI-generated reply will appear here..."
              className="min-h-[80px] text-sm bg-secondary/50 border-border/50 resize-none"
              disabled={status === "posting" || status === "posted"}
            />
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={handlePostReply}
                disabled={!reply || !isConnected || status === "posting" || status === "posted"}
                className="h-8 text-xs gap-1.5 gradient-primary text-primary-foreground hover:opacity-90"
                title={!isConnected ? "Connect YouTube in Settings first" : undefined}
              >
                {status === "posting" ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : status === "posted" ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <Send className="h-3 w-3" />
                )}
                {status === "posted" ? "Posted!" : "Post Reply"}
              </Button>
              {!isConnected && status !== "posted" && (
                <span className="text-xs text-muted-foreground">
                  Connect YouTube in Settings to post
                </span>
              )}
              {status === "posted" && (
                <span className="text-xs text-success flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Reply posted successfully
                </span>
              )}
              {status === "error" && (
                <span className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="h-3 w-3 shrink-0" /> {comment.replyError || "Failed to post reply"}
                </span>
              )}
            </div>
            {/* Voice Reply Generator */}
            <div className="rounded-lg border border-border/50 bg-secondary/30 p-3 space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Mic className="h-3.5 w-3.5 text-primary" />
                <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Voice Reply
                </span>
                <select
                  value={voiceId}
                  onChange={(e) => setVoiceId(e.target.value)}
                  disabled={voiceLoading}
                  className="h-7 text-[11px] rounded-md border border-border/50 bg-background px-2 ml-auto"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </select>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleGenerateVoice}
                  disabled={!reply || voiceLoading}
                  className="h-7 text-[11px] gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
                >
                  {voiceLoading ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Mic className="h-3 w-3" />
                  )}
                  {voiceUrl ? "Regenerate" : "Generate Voice"}
                </Button>
              </div>
              {voiceUrl && (
                <div className="flex items-center gap-2 animate-fade-in">
                  <audio controls src={voiceUrl} className="h-9 flex-1 min-w-0" />
                  <a
                    href={voiceUrl}
                    download={`reply-${comment.id}.mp3`}
                    className="inline-flex items-center justify-center h-9 w-9 rounded-md border border-border/50 text-muted-foreground hover:text-primary hover:border-primary/30"
                    title="Download MP3"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
