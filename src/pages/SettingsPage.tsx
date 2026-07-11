import { ToneSelector } from "@/components/ToneSelector";
import { KeywordAlertsManager } from "@/components/KeywordAlertsManager";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Save, Shield, Sparkles, Zap, CheckCircle2, Loader2, Unplug, StopCircle, ShieldAlert } from "lucide-react";
import { PlayCircle } from "lucide-react";
import { WelcomeWalkthrough, useReplayWalkthrough } from "@/components/WelcomeWalkthrough";
import { useYouTubeConnection } from "@/hooks/useYouTubeConnection";
import { useSettings } from "@/hooks/useSettings";
import { useComments } from "@/hooks/useComments";
import { useState } from "react";

export default function SettingsPage() {
  const { settings, updateSettings, saveSettings } = useSettings();
  const { isAutoProcessing, stopAutoProcessing } = useComments();
  const { isConnected, channelTitle, isLoading, connectYouTube, disconnectYouTube } = useYouTubeConnection();
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const resetWalkthrough = useReplayWalkthrough();

  const handleConnect = async () => {
    setConnecting(true);
    await connectYouTube();
    setConnecting(false);
  };

  const handleDisconnect = async () => {
    setDisconnecting(true);
    await disconnectYouTube();
    setDisconnecting(false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="animate-fade-in">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Configure your ReplyFlow AI preferences</p>
      </div>

      {/* AI Settings */}
      <div className="rounded-xl border border-border/50 bg-card p-6 space-y-6 animate-fade-in">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h2 className="font-semibold text-lg">AI Configuration</h2>
        </div>

        <div className="space-y-5">
          <div className="space-y-2">
            <Label className="text-sm font-medium">Default Tone</Label>
            <p className="text-xs text-muted-foreground">Choose the default tone for AI-generated replies</p>
            <ToneSelector
              value={settings.defaultTone}
              onChange={(tone) => updateSettings({ defaultTone: tone })}
            />
          </div>

          <div className="flex items-center justify-between py-3 border-t border-border/50">
            <div className="space-y-1">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Zap className="h-3.5 w-3.5 text-primary" />
                Auto-generate replies
              </Label>
              <p className="text-xs text-muted-foreground">Automatically generate replies for new comments</p>
            </div>
            <div className="flex items-center gap-2">
              {isAutoProcessing && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={stopAutoProcessing}
                  className="gap-1.5 h-7 text-xs"
                >
                  <StopCircle className="h-3.5 w-3.5" />
                  Stop
                </Button>
              )}
              <Switch
                checked={settings.autoGenerate}
                onCheckedChange={(checked) => updateSettings({ autoGenerate: checked })}
              />
            </div>
          </div>

          <div className="flex items-center justify-between py-3 border-t border-border/50">
            <div className="space-y-1">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Shield className="h-3.5 w-3.5 text-warning" />
                Auto-post replies
              </Label>
              <p className="text-xs text-muted-foreground">Automatically post generated replies (use with caution)</p>
            </div>
            <Switch
              checked={settings.autoPost}
              onCheckedChange={(checked) => updateSettings({ autoPost: checked })}
            />
          </div>

          <div className="flex items-center justify-between py-3 border-t border-border/50">
            <div className="space-y-1">
              <Label className="text-sm font-medium flex items-center gap-2">
                <ShieldAlert className="h-3.5 w-3.5 text-warning" />
                Hide spam comments
              </Label>
              <p className="text-xs text-muted-foreground">Automatically hide detected spam from the comment list</p>
            </div>
            <Switch
              checked={settings.hideSpam}
              onCheckedChange={(checked) => updateSettings({ hideSpam: checked })}
            />
          </div>
        </div>
      </div>

      {/* YouTube Connection */}
      <div className="rounded-xl border border-border/50 bg-card p-6 space-y-4 animate-fade-in">
        <h2 className="font-semibold text-lg">YouTube Connection</h2>
        <p className="text-sm text-muted-foreground">
          Connect your YouTube account to fetch comments and post replies.
        </p>

        {isLoading ? (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm">Checking connection...</span>
          </div>
        ) : isConnected ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 p-3 rounded-lg bg-success/10 border border-success/20">
              <CheckCircle2 className="h-5 w-5 text-success" />
              <div>
                <p className="text-sm font-medium text-success">YouTube Connected ✅</p>
                {channelTitle && (
                  <p className="text-xs text-muted-foreground">Channel: {channelTitle}</p>
                )}
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDisconnect}
              disabled={disconnecting}
              className="gap-2 text-destructive hover:text-destructive"
            >
              {disconnecting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Unplug className="h-4 w-4" />
              )}
              Disconnect YouTube
            </Button>
          </div>
        ) : (
          <Button
            variant="outline"
            onClick={handleConnect}
            disabled={connecting}
            className="gap-2"
          >
            {connecting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814z" />
                <path d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" fill="hsl(var(--background))" />
              </svg>
            )}
            Connect YouTube Account
          </Button>
        )}
      </div>

      <KeywordAlertsManager />

      <div className="rounded-xl border border-border/50 bg-card p-6 space-y-3 animate-fade-in">
        <h2 className="font-semibold text-lg flex items-center gap-2">
          <PlayCircle className="h-5 w-5 text-primary" />
          Getting Started Tour
        </h2>
        <p className="text-sm text-muted-foreground">
          Replay the welcome walkthrough to see how ReplyFlow AI works.
        </p>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={() => {
            resetWalkthrough();
            setTourOpen(true);
          }}
        >
          <PlayCircle className="h-4 w-4" />
          Replay tour
        </Button>
      </div>

      <WelcomeWalkthrough open={tourOpen} onOpenChange={setTourOpen} />

      <Button onClick={saveSettings} className="gap-2 gradient-primary text-primary-foreground hover:opacity-90">
        <Save className="h-4 w-4" />
        Save Settings
      </Button>
    </div>
  );
}
