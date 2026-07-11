import { StatsCard } from "@/components/StatsCard";
import { useComments } from "@/hooks/useComments";
import { WelcomeWalkthrough } from "@/components/WelcomeWalkthrough";
import { MessageSquare, CheckCircle2, Clock, Zap, TrendingUp, ArrowUpRight, BarChart3, PieChart as PieChartIcon, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow, format, subDays, isSameDay } from "date-fns";
import { useNavigate } from "react-router-dom";
import { useMemo } from "react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from "recharts";

const SENTIMENT_COLORS = {
  positive: "hsl(var(--success))",
  neutral: "hsl(var(--muted-foreground))",
  negative: "hsl(var(--destructive))",
};

const TAG_COLORS = {
  question: "hsl(var(--primary))",
  praise: "hsl(142 71% 45%)",
  hate: "hsl(var(--destructive))",
  spam: "hsl(var(--warning))",
  suggestion: "hsl(221 83% 53%)",
  none: "hsl(var(--muted-foreground))",
};

export default function Dashboard() {
  const { comments, stats } = useComments();
  const navigate = useNavigate();

  const recentComments = comments.slice(0, 5);
  const generatedCount = comments.filter((c) => c.replyStatus === "generated" && c.reply).length;
  const spamCount = comments.filter((c) => c.isSpam).length;

  const activityData = useMemo(() => {
    if (comments.length === 0) return [];
    const days: { date: Date; label: string; comments: number; replied: number }[] = [];
    for (let i = 29; i >= 0; i--) {
      const day = subDays(new Date(), i);
      days.push({ date: day, label: format(day, "MMM d"), comments: 0, replied: 0 });
    }
    comments.forEach((c) => {
      const pubDate = new Date(c.publishedAt);
      const match = days.find((d) => isSameDay(d.date, pubDate));
      if (match) {
        match.comments++;
        if (c.replyStatus === "posted") match.replied++;
      }
    });
    return days.map(({ label, comments: count, replied }) => ({ name: label, comments: count, replied }));
  }, [comments]);

  const sentimentData = useMemo(() => {
    if (comments.length === 0) return [];
    const counts = { positive: 0, neutral: 0, negative: 0 };
    comments.forEach((c) => {
      if (c.sentiment) counts[c.sentiment]++;
      else counts.neutral++;
    });
    return Object.entries(counts)
      .filter(([, v]) => v > 0)
      .map(([name, value]) => ({ name, value }));
  }, [comments]);

  const tagData = useMemo(() => {
    if (comments.length === 0) return [];
    const counts: Record<string, number> = {};
    comments.forEach((c) => {
      counts[c.tag] = (counts[c.tag] || 0) + 1;
    });
    return Object.entries(counts)
      .filter(([, v]) => v > 0)
      .map(([name, value]) => ({ name, value }));
  }, [comments]);

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <WelcomeWalkthrough />
      <div className="animate-fade-in">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Overview of your YouTube comment activity</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard title="Total Comments" value={stats.totalComments.toLocaleString()} subtitle="across all videos" icon={MessageSquare} />
        <StatsCard title="Replied" value={stats.repliedComments.toLocaleString()} subtitle="comments replied to" icon={CheckCircle2} />
        <StatsCard title="Pending" value={stats.pendingComments.toLocaleString()} subtitle="awaiting reply" icon={Clock} />
        <StatsCard title="Generated" value={stats.avgResponseTime} subtitle="replies ready" icon={Zap} />
      </div>

      {/* Activity Chart */}
      <div className="rounded-xl border border-border/50 bg-card p-6 animate-fade-in">
        <h2 className="font-semibold mb-5 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-primary" />
          Comment Activity (Last 30 Days)
        </h2>
        {activityData.length === 0 || activityData.every((d) => d.comments === 0) ? (
          <p className="text-sm text-muted-foreground text-center py-12">No comment activity to display yet.</p>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={activityData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorComments" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorReplied" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--success))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--success))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              <Area type="monotone" dataKey="comments" stroke="hsl(var(--primary))" fill="url(#colorComments)" strokeWidth={2} name="Comments" />
              <Area type="monotone" dataKey="replied" stroke="hsl(var(--success))" fill="url(#colorReplied)" strokeWidth={2} name="Replied" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Sentiment & Tags Charts */}
      {comments.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-border/50 bg-card p-6 animate-fade-in">
            <h2 className="font-semibold mb-5 flex items-center gap-2">
              <PieChartIcon className="h-4 w-4 text-primary" />
              Sentiment Distribution
            </h2>
            {sentimentData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={sentimentData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {sentimentData.map((entry) => (
                      <Cell key={entry.name} fill={SENTIMENT_COLORS[entry.name as keyof typeof SENTIMENT_COLORS] || "#888"} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No sentiment data yet</p>
            )}
          </div>

          <div className="rounded-xl border border-border/50 bg-card p-6 animate-fade-in">
            <h2 className="font-semibold mb-5 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Comment Tags
              {spamCount > 0 && (
                <Badge variant="outline" className="text-[10px] gap-1 bg-warning/10 text-warning border-warning/20">
                  <ShieldAlert className="h-3 w-3" /> {spamCount} spam
                </Badge>
              )}
            </h2>
            {tagData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={tagData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {tagData.map((entry) => (
                      <Cell key={entry.name} fill={TAG_COLORS[entry.name as keyof typeof TAG_COLORS] || "#888"} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No tag data yet</p>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-border/50 bg-card p-6 animate-fade-in">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Recent Comments
            </h2>
            {comments.length > 0 && (
              <Badge variant="secondary" className="text-xs">{comments.length} total</Badge>
            )}
          </div>
          {recentComments.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No comments yet. Go to <button onClick={() => navigate("/comments")} className="text-primary underline">Comments</button> to fetch from YouTube.
            </p>
          ) : (
            <div className="space-y-4">
              {recentComments.map((comment) => (
                <div key={comment.id} className="flex items-start gap-3 group">
                  <img src={comment.authorProfileImageUrl} alt={comment.authorDisplayName} className="h-8 w-8 rounded-full bg-secondary shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{comment.authorDisplayName}</span>
                      <span className="text-[11px] text-muted-foreground">
                        {formatDistanceToNow(new Date(comment.publishedAt), { addSuffix: true })}
                      </span>
                      {comment.sentiment && (
                        <span className="text-[11px]">
                          {comment.sentiment === "positive" ? "😊" : comment.sentiment === "negative" ? "😠" : "😐"}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{comment.textDisplay}</p>
                  </div>
                  {comment.replyStatus === "posted" && (
                    <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-1" />
                  )}
                  {comment.isSpam && (
                    <ShieldAlert className="h-4 w-4 text-warning shrink-0 mt-1" />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border/50 bg-card p-6 animate-fade-in">
          <h2 className="font-semibold mb-5 flex items-center gap-2">
            <ArrowUpRight className="h-4 w-4 text-primary" />
            Quick Actions
          </h2>
          <div className="space-y-3">
            <div onClick={() => navigate("/comments")} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors cursor-pointer group">
              <div className="h-9 w-9 rounded-lg gradient-primary flex items-center justify-center shrink-0">
                <Zap className="h-4 w-4 text-primary-foreground" />
              </div>
              <div>
                <span className="text-sm font-medium group-hover:text-primary transition-colors">Generate All Replies</span>
                <p className="text-xs text-muted-foreground">{stats.pendingComments} comments pending</p>
              </div>
            </div>
            <div onClick={() => navigate("/comments")} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors cursor-pointer group">
              <div className="h-9 w-9 rounded-lg bg-success/10 flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-4 w-4 text-success" />
              </div>
              <div>
                <span className="text-sm font-medium group-hover:text-success transition-colors">Post All Generated</span>
                <p className="text-xs text-muted-foreground">{generatedCount} replies ready to post</p>
              </div>
            </div>
            <div onClick={() => navigate("/templates")} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors cursor-pointer group">
              <div className="h-9 w-9 rounded-lg bg-accent flex items-center justify-center shrink-0">
                <MessageSquare className="h-4 w-4 text-accent-foreground" />
              </div>
              <div>
                <span className="text-sm font-medium group-hover:text-primary transition-colors">Reply Templates</span>
                <p className="text-xs text-muted-foreground">Manage reusable templates</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
