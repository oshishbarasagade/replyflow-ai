import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  MessageSquare,
  Sparkles,
  Smile,
  FileText,
  BarChart3,
  ShieldCheck,
  Zap,
  Check,
  Youtube,
  ArrowRight,
} from "lucide-react";

const features = [
  {
    icon: Sparkles,
    title: "AI-Powered Replies",
    desc: "Generate context-aware, on-brand replies in seconds using advanced AI tuned to your creator voice.",
  },
  {
    icon: Smile,
    title: "Sentiment Analysis",
    desc: "Instantly see how viewers feel — positive, neutral, or negative — so you can prioritize what matters.",
  },
  {
    icon: FileText,
    title: "Reply Templates",
    desc: "Save reusable responses with dynamic variables like {author} and {videoTitle} for lightning-fast replies.",
  },
  {
    icon: BarChart3,
    title: "Analytics Dashboard",
    desc: "Track engagement, sentiment trends, and top tags with beautiful, real-time visualizations.",
  },
  {
    icon: ShieldCheck,
    title: "Spam Detection",
    desc: "Automatically flag spam, scams, and low-quality comments so your community stays clean.",
  },
  {
    icon: Zap,
    title: "Auto-Reply Mode",
    desc: "Let AI handle the routine — auto-generate and optionally auto-post replies to new comments.",
  },
];

const steps = [
  { n: "01", title: "Connect YouTube", desc: "Securely link your channel in one click with Google OAuth." },
  { n: "02", title: "AI Analyzes Comments", desc: "We import, categorize, and score every comment automatically." },
  { n: "03", title: "Reply at Scale", desc: "Generate, edit, and post replies in bulk — or fully automated." },
];

const plans = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    features: ["100 comments / month", "Basic AI replies", "Sentiment analysis", "1 connected channel"],
    cta: "Get Started",
    highlighted: false,
  },
  {
    name: "Pro",
    price: "$29",
    period: "/month",
    features: ["Unlimited comments", "Advanced AI + templates", "Auto-reply mode", "Full analytics", "Priority support"],
    cta: "Start Free Trial",
    highlighted: true,
  },
  {
    name: "Agency",
    price: "Custom",
    period: "",
    features: ["Multiple channels", "Team collaboration", "API access", "Dedicated support", "Custom integrations"],
    cta: "Contact Sales",
    highlighted: false,
  },
];

const testimonials = [
  {
    quote: "ReplyFlow saved me 10+ hours every week. The AI replies sound like me — my community can't tell the difference.",
    name: "Alex Miller",
    role: "Tech Reviewer · 2.1M subs",
  },
  {
    quote: "Sentiment analysis is a game-changer. I instantly see which comments need a personal touch.",
    name: "Sarah Jones",
    role: "Lifestyle Vlogger · 850K subs",
  },
  {
    quote: "Finally a tool that actually understands YouTube. Templates + auto-reply = pure magic.",
    name: "Mike Peterson",
    role: "Gaming Streamer · 1.4M subs",
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <header className="sticky top-0 z-50 backdrop-blur-lg bg-background/80 border-b border-border">
        <nav className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-blue-400 flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg">ReplyFlow AI</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#how" className="hover:text-foreground transition-colors">How it Works</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
            <a href="#testimonials" className="hover:text-foreground transition-colors">Reviews</a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm text-muted-foreground hover:text-foreground transition-colors hidden sm:inline">
              Sign in
            </Link>
            <Button asChild size="sm">
              <Link to="/login">Get Started</Link>
            </Button>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.15),transparent_60%)]" />
        {/* Animated blobs */}
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-primary/20 blur-3xl -z-10 animate-blob" />
        <div className="pointer-events-none absolute top-32 -right-24 w-[28rem] h-[28rem] rounded-full bg-blue-400/20 blur-3xl -z-10 animate-blob" style={{ animationDelay: "3s" }} />
        <div className="max-w-7xl mx-auto px-6 pt-20 pb-24 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-border bg-card text-xs font-medium text-muted-foreground mb-8 animate-fade-up">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            AI-powered YouTube comment management
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.05] max-w-4xl mx-auto animate-fade-up" style={{ animationDelay: "0.1s" }}>
            Reply to every comment{" "}
            <span className="bg-[linear-gradient(90deg,hsl(var(--primary)),#60a5fa,hsl(var(--primary)))] bg-[length:200%_auto] bg-clip-text text-transparent animate-gradient-shift">
              without lifting a finger
            </span>
          </h1>
          <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto animate-fade-up" style={{ animationDelay: "0.2s" }}>
            ReplyFlow AI reads, analyzes, and replies to your YouTube comments — saving you hours
            while keeping your community engaged and growing.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 animate-fade-up" style={{ animationDelay: "0.3s" }}>
            <Button asChild size="lg" className="h-12 px-6 text-base shadow-lg shadow-primary/20 hover-scale">
              <Link to="/login">
                Start Free <ArrowRight className="ml-2 w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
              <a href="#how">See how it works</a>
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground animate-fade-up" style={{ animationDelay: "0.4s" }}>No credit card required · Free forever plan</p>

          {/* Mock product preview */}
          <div className="mt-16 max-w-5xl mx-auto animate-fade-up" style={{ animationDelay: "0.5s" }}>
            <div className="rounded-2xl border border-border bg-card shadow-2xl shadow-primary/10 overflow-hidden animate-float">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-muted/30">
                <div className="w-3 h-3 rounded-full bg-destructive/60" />
                <div className="w-3 h-3 rounded-full bg-warning/60" />
                <div className="w-3 h-3 rounded-full bg-success/60" />
                <span className="ml-3 text-xs text-muted-foreground">replyflow.ai / dashboard</span>
              </div>
              <div className="grid grid-cols-3 gap-4 p-6 bg-gradient-to-br from-background to-muted/20">
                <div className="col-span-2 space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="p-4 rounded-xl border border-border bg-background">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/30 to-blue-300/30 shrink-0" />
                        <div className="flex-1 min-w-0 text-left">
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-20 rounded bg-muted" />
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-success/10 text-success font-medium">
                              {i === 2 ? "😐 Neutral" : "😊 Positive"}
                            </span>
                          </div>
                          <div className="mt-2 space-y-1.5">
                            <div className="h-2 w-full rounded bg-muted" />
                            <div className="h-2 w-4/5 rounded bg-muted" />
                          </div>
                          <div className="mt-3 p-2.5 rounded-lg bg-primary/5 border border-primary/20">
                            <div className="flex items-center gap-1.5 mb-1.5">
                              <Sparkles className="w-3 h-3 text-primary" />
                              <span className="text-[10px] font-semibold text-primary">AI Reply</span>
                            </div>
                            <div className="h-2 w-full rounded bg-primary/15" />
                            <div className="h-2 w-3/4 rounded bg-primary/15 mt-1" />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="space-y-3">
                  <div className="p-4 rounded-xl border border-border bg-background">
                    <div className="text-[10px] text-muted-foreground text-left mb-2">Sentiment</div>
                    <div className="aspect-square rounded-full bg-gradient-conic from-success via-warning to-destructive opacity-80"
                         style={{ background: "conic-gradient(hsl(var(--success)) 0 65%, hsl(var(--warning)) 65% 85%, hsl(var(--destructive)) 85% 100%)" }} />
                  </div>
                  <div className="p-4 rounded-xl border border-border bg-background text-left">
                    <div className="text-[10px] text-muted-foreground mb-2">This week</div>
                    <div className="text-2xl font-bold">+247%</div>
                    <div className="text-[10px] text-success">↑ Engagement</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Logos / Social proof */}
      <section className="border-y border-border bg-muted/20 py-10">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-center text-xs uppercase tracking-widest text-muted-foreground mb-6">
            Trusted by creators on
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4 text-muted-foreground">
            <div className="flex items-center gap-2 font-semibold"><Youtube className="w-5 h-5" /> YouTube</div>
            <div className="font-semibold">TechCrunch</div>
            <div className="font-semibold">Product Hunt</div>
            <div className="font-semibold">Indie Hackers</div>
            <div className="font-semibold">Creator Economy</div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight">Everything you need to manage comments</h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Powerful AI tools designed to help creators scale their community engagement.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div
                key={f.title}
                className="group p-7 rounded-2xl border border-border bg-card hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-1 transition-all duration-300 animate-fade-up"
                style={{ animationDelay: `${i * 0.08}s` }}
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-5 group-hover:bg-primary/20 group-hover:scale-110 transition-all duration-300">
                  <f.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="py-24 bg-muted/30 border-y border-border">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight">Get started in 3 steps</h2>
            <p className="mt-4 text-lg text-muted-foreground">From signup to first AI reply in under 2 minutes.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {steps.map((s, i) => (
              <div key={s.n} className="relative p-8 rounded-2xl bg-card border border-border hover:shadow-lg hover:shadow-primary/10 transition-all animate-fade-up" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className="text-5xl font-bold text-primary/20 mb-4">{s.n}</div>
                <h3 className="text-xl font-semibold mb-2">{s.title}</h3>
                <p className="text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight">Loved by creators worldwide</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <div key={t.name} className="p-7 rounded-2xl border border-border bg-card hover:-translate-y-1 transition-transform duration-300 animate-fade-up" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className="flex gap-1 mb-4 text-warning">{"★★★★★"}</div>
                <p className="text-foreground leading-relaxed mb-6">"{t.quote}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/30 to-blue-300/30" />
                  <div>
                    <div className="font-semibold text-sm">{t.name}</div>
                    <div className="text-xs text-muted-foreground">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 bg-muted/30 border-y border-border">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight">Simple, transparent pricing</h2>
            <p className="mt-4 text-lg text-muted-foreground">Start free. Upgrade when you're ready to scale.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {plans.map((p, i) => (
              <div
                key={p.name}
                className={`relative p-8 rounded-2xl border bg-card flex flex-col animate-fade-up transition-all duration-300 hover:-translate-y-1 ${
                  p.highlighted
                    ? "border-primary shadow-xl shadow-primary/20 md:scale-105 animate-pulse-glow"
                    : "border-border"
                }`}
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                {p.highlighted && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-semibold">
                    Most Popular
                  </div>
                )}
                <h3 className="text-xl font-semibold">{p.name}</h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-bold">{p.price}</span>
                  <span className="text-muted-foreground">{p.period}</span>
                </div>
                <ul className="mt-6 space-y-3 flex-1">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  asChild
                  className="mt-8 w-full"
                  variant={p.highlighted ? "default" : "outline"}
                >
                  <Link to="/login">{p.cta}</Link>
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24">
        <div className="max-w-4xl mx-auto px-6">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-blue-500 p-12 md:p-16 text-center text-primary-foreground">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.2),transparent_60%)]" />
            <div className="relative">
              <h2 className="text-3xl md:text-5xl font-bold tracking-tight">Ready to reclaim your time?</h2>
              <p className="mt-4 text-lg opacity-90 max-w-xl mx-auto">
                Join thousands of creators using ReplyFlow AI to grow their community on autopilot.
              </p>
              <Button asChild size="lg" variant="secondary" className="mt-8 h-12 px-8 text-base">
                <Link to="/login">
                  Get Started Free <ArrowRight className="ml-2 w-4 h-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-blue-400 flex items-center justify-center">
              <MessageSquare className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-semibold">ReplyFlow AI</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} ReplyFlow AI. All rights reserved.
          </p>
          <div className="flex gap-6 text-sm text-muted-foreground">
            <a href="#" className="hover:text-foreground">Privacy</a>
            <a href="#" className="hover:text-foreground">Terms</a>
            <a href="#" className="hover:text-foreground">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}