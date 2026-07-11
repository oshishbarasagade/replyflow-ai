import { useState, KeyboardEvent } from "react";
import { Bell, Plus, X, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useKeywordAlerts } from "@/hooks/useKeywordAlerts";

export function KeywordAlertsManager() {
  const { alerts, loading, addKeyword, removeKeyword } = useKeywordAlerts();
  const [value, setValue] = useState("");
  const [adding, setAdding] = useState(false);

  const submit = async () => {
    if (!value.trim()) return;
    setAdding(true);
    await addKeyword(value);
    setValue("");
    setAdding(false);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="rounded-xl border border-border/50 bg-card p-6 space-y-4 animate-fade-in">
      <div className="flex items-center gap-2">
        <Bell className="h-5 w-5 text-primary" />
        <h2 className="font-semibold text-lg">Keyword Alerts</h2>
      </div>
      <p className="text-sm text-muted-foreground">
        Get notified when comments contain specific words (e.g. <span className="font-medium">refund</span>, <span className="font-medium">broken</span>, <span className="font-medium">scam</span>).
      </p>

      <div className="flex gap-2">
        <Input
          placeholder="Add a keyword..."
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKey}
          maxLength={60}
          className="bg-secondary/50"
        />
        <Button onClick={submit} disabled={adding || !value.trim()} className="gap-1.5 gradient-primary text-primary-foreground hover:opacity-90">
          {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Add
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 min-h-[2rem]">
        {loading ? (
          <span className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Loader2 className="h-3 w-3 animate-spin" /> Loading…
          </span>
        ) : alerts.length === 0 ? (
          <span className="text-xs text-muted-foreground">No keywords yet — add one above.</span>
        ) : (
          alerts.map((a) => (
            <Badge
              key={a.id}
              variant="secondary"
              className="gap-1.5 pl-2.5 pr-1 py-1 text-xs bg-primary/10 text-primary border border-primary/20"
            >
              {a.keyword}
              <button
                type="button"
                onClick={() => removeKeyword(a.id)}
                className="rounded-full p-0.5 hover:bg-primary/20 transition-colors"
                aria-label={`Remove ${a.keyword}`}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))
        )}
      </div>
    </div>
  );
}