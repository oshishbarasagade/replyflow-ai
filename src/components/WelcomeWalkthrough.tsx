import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Sparkles, MessageSquare, Bot, FileText, Bell, Settings, CheckCircle2 } from "lucide-react";

const STORAGE_KEY = "replyflow_onboarding_completed_v1";

type Step = {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  highlight: string;
};

const STEPS: Step[] = [
  {
    icon: Sparkles,
    title: "Welcome to ReplyFlow AI",
    description:
      "Manage YouTube comments and respond faster with AI. Let's take a quick 60-second tour so you know exactly where to click.",
    highlight: "Reply to your community 10× faster",
  },
  {
    icon: Settings,
    title: "1. Connect your YouTube channel",
    description:
      "Head to Settings and sign in with Google to link your channel. We only fetch comments from videos you own.",
    highlight: "Settings → Connect YouTube",
  },
  {
    icon: MessageSquare,
    title: "2. Fetch your comments",
    description:
      "Open the Comments page and pull the latest comments across your videos. Filter by sentiment, tags, or keywords.",
    highlight: "Comments → Fetch Comments",
  },
  {
    icon: Bot,
    title: "3. Generate AI replies",
    description:
      "Pick a tone (Friendly, Professional, Witty…) and let AI draft a reply. Edit it, then post to YouTube in one click.",
    highlight: "Generate → Edit → Post",
  },
  {
    icon: FileText,
    title: "4. Save reusable templates",
    description:
      "Add your own templates or import our 10 starter templates for thanks, questions, apologies, and more.",
    highlight: "Templates → Add All Starters",
  },
  {
    icon: Bell,
    title: "5. Set keyword alerts",
    description:
      "Get notified when comments mention words like ‘refund’, ‘broken’, or your product name. Never miss what matters.",
    highlight: "Settings → Keyword Alerts",
  },
  {
    icon: CheckCircle2,
    title: "You're all set!",
    description:
      "Jump into Settings to connect your channel, or explore the Dashboard for an overview. You can replay this tour anytime from Settings.",
    highlight: "Happy replying 🎉",
  },
];

export function WelcomeWalkthrough({
  open: openProp,
  onOpenChange,
}: {
  open?: boolean;
  onOpenChange?: (v: boolean) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [step, setStep] = useState(0);
  const navigate = useNavigate();

  const isControlled = openProp !== undefined;
  const open = isControlled ? openProp : internalOpen;
  const setOpen = (v: boolean) => {
    if (isControlled) onOpenChange?.(v);
    else setInternalOpen(v);
  };

  useEffect(() => {
    if (isControlled) return;
    const done = localStorage.getItem(STORAGE_KEY);
    if (!done) {
      const t = setTimeout(() => setInternalOpen(true), 400);
      return () => clearTimeout(t);
    }
  }, [isControlled]);

  const complete = () => {
    localStorage.setItem(STORAGE_KEY, "true");
    setOpen(false);
    setStep(0);
  };

  const current = STEPS[step];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;
  const isFirst = step === 0;

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : complete())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="mx-auto h-14 w-14 rounded-2xl gradient-primary flex items-center justify-center mb-3 animate-scale-in">
            <Icon className="h-7 w-7 text-primary-foreground" />
          </div>
          <DialogTitle className="text-center text-xl">{current.title}</DialogTitle>
          <DialogDescription className="text-center pt-1">
            {current.description}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg bg-secondary/60 border border-border/50 px-4 py-3 text-center text-sm font-medium text-primary">
          {current.highlight}
        </div>

        <div className="flex items-center justify-center gap-1.5 py-1">
          {STEPS.map((_, i) => (
            <button
              key={i}
              onClick={() => setStep(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === step ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/50"
              }`}
              aria-label={`Go to step ${i + 1}`}
            />
          ))}
        </div>

        <DialogFooter className="flex-row sm:justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={complete}>
            Skip tour
          </Button>
          <div className="flex gap-2">
            {!isFirst && (
              <Button variant="outline" size="sm" onClick={() => setStep((s) => s - 1)}>
                Back
              </Button>
            )}
            {!isLast ? (
              <Button size="sm" onClick={() => setStep((s) => s + 1)}>
                Next
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => {
                  complete();
                  navigate("/settings");
                }}
              >
                Get started
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function useReplayWalkthrough() {
  return () => localStorage.removeItem(STORAGE_KEY);
}