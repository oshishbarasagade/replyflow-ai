
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2, FileText, Loader2, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { invokeEdgeFunction } from "@/utils/supabase-edge-functions";
import { toast } from "sonner";
import { ReplyTemplate } from "@/types";

const CATEGORIES = ["general", "thank-you", "FAQ", "promotion", "apology"];

const STARTER_TEMPLATES: { name: string; content: string; category: string }[] = [
  { name: "Thank You", category: "thank-you", content: "Thanks so much for watching, {author}! Really glad you enjoyed this one. 🙌" },
  { name: "Appreciate the Support", category: "thank-you", content: "Hey {author}, your support means the world to me. Thanks for being here! ❤️" },
  { name: "Answering a Question", category: "FAQ", content: "Great question, {author}! I actually cover that in more detail around the middle of \"{videoTitle}\" — let me know if it clears things up!" },
  { name: "Where to Find Links", category: "FAQ", content: "Hey {author}! All the links and resources for this video are in the description. Let me know if you can't find something!" },
  { name: "Subscribe Nudge", category: "promotion", content: "Thanks {author}! If you liked this, consider subscribing — I post new videos every week. 🎬" },
  { name: "Check Out Related Video", category: "promotion", content: "Glad you liked it, {author}! You might also enjoy my other video on this topic — it's linked in the description." },
  { name: "Apology for Delay", category: "apology", content: "Sorry for the late reply, {author}! Thanks for your patience — really appreciate you watching." },
  { name: "Fixing an Error", category: "apology", content: "Great catch, {author}! You're right, I misspoke there. I've pinned a correction — thanks for keeping me honest!" },
  { name: "Friendly Hello", category: "general", content: "Hey {author}! Thanks for dropping a comment on \"{videoTitle}\" 🙌" },
  { name: "Feedback Welcome", category: "general", content: "Love hearing this, {author}! What would you like to see next?" },
];

export default function TemplatesPage() {
  const { user, getToken } = useAuth();
  const [templates, setTemplates] = useState<ReplyTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ReplyTemplate | null>(null);
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("general");
  const [saving, setSaving] = useState(false);

  const fetchTemplates = async () => {
    if (!user) {
      setTemplates([]);
      setLoading(false);
      return;
    }
    try {
      const token = await getToken();
      const result = await invokeEdgeFunction("reply-templates", {
        token,
        method: "GET",
      });
      if (result.error) {
        toast.error("Failed to load templates");
      } else {
        setTemplates((result.data || []) as unknown as ReplyTemplate[]);
      }
    } catch {
      toast.error("Failed to load templates");
    }
    setLoading(false);
  };

  useEffect(() => { fetchTemplates(); }, [user, getToken]);

  const handleSave = async () => {
    if (!name.trim() || !content.trim()) {
      toast.error("Name and content are required");
      return;
    }
    setSaving(true);
    try {
      const token = await getToken();
      if (editing) {
        await invokeEdgeFunction("reply-templates", {
          token,
          method: "PUT",
          body: { id: editing.id, name, content, category },
          searchParams: { action: "update" },
        });
        toast.success("Template updated!");
      } else {
        await invokeEdgeFunction("reply-templates", {
          token,
          method: "POST",
          body: { name, content, category },
          searchParams: { action: "create" },
        });
        toast.success("Template created!");
      }
      setSaving(false);
      setDialogOpen(false);
      resetForm();
      fetchTemplates();
    } catch {
      toast.error(editing ? "Failed to update template" : "Failed to create template");
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const token = await getToken();
      await invokeEdgeFunction("reply-templates", {
        token,
        method: "DELETE",
        body: { id },
        searchParams: { action: "delete" },
      });
      toast.success("Template deleted");
      fetchTemplates();
    } catch {
      toast.error("Failed to delete template");
    }
  };

  const openEdit = (t: ReplyTemplate) => {
    setEditing(t);
    setName(t.name);
    setContent(t.content);
    setCategory(t.category);
    setDialogOpen(true);
  };

  const resetForm = () => {
    setEditing(null);
    setName("");
    setContent("");
    setCategory("general");
  };

  const variableHints = ["{author}", "{videoTitle}"];

  const addStarter = async (tpl: { name: string; content: string; category: string }) => {
    try {
      const token = await getToken();
      await invokeEdgeFunction("reply-templates", {
        token,
        method: "POST",
        body: { name: tpl.name, content: tpl.content, category: tpl.category },
        searchParams: { action: "create" },
      });
      toast.success(`Added "${tpl.name}"`);
      fetchTemplates();
    } catch {
      toast.error("Failed to add template");
    }
  };

  const addAllStarters = async () => {
    const existing = new Set(templates.map((t) => t.name.toLowerCase()));
    const toAdd = STARTER_TEMPLATES.filter((t) => !existing.has(t.name.toLowerCase()));
    if (toAdd.length === 0) {
      toast.info("All starter templates already added");
      return;
    }
    try {
      const token = await getToken();
      for (const tpl of toAdd) {
        await invokeEdgeFunction("reply-templates", {
          token,
          method: "POST",
          body: { name: tpl.name, content: tpl.content, category: tpl.category },
          searchParams: { action: "create" },
        });
      }
      toast.success(`Added ${toAdd.length} starter templates`);
      fetchTemplates();
    } catch {
      toast.error("Failed to add starter templates");
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reply Templates</h1>
          <p className="text-muted-foreground mt-1">Create reusable reply templates with variables</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="gap-2 gradient-primary text-primary-foreground hover:opacity-90">
              <Plus className="h-4 w-4" /> New Template
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Edit Template" : "Create Template"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Thank You Reply" />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Content</Label>
                <Textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Thanks for watching, {author}! Glad you enjoyed the video." className="min-h-[120px]" />
                <div className="flex gap-1.5 flex-wrap">
                  <span className="text-xs text-muted-foreground">Variables:</span>
                  {variableHints.map((v) => (
                    <Badge key={v} variant="outline" className="text-[10px] cursor-pointer hover:bg-secondary" onClick={() => setContent((prev) => prev + " " + v)}>
                      {v}
                    </Badge>
                  ))}
                </div>
              </div>
              <Button onClick={handleSave} disabled={saving} className="w-full gap-2">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Update" : "Create"} Template
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-5 space-y-4 animate-fade-in">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <h2 className="font-semibold text-sm">Starter Templates</h2>
              <span className="text-xs text-muted-foreground">Quick-add ready-to-use replies</span>
            </div>
            <Button size="sm" variant="outline" onClick={addAllStarters} className="h-8 text-xs gap-1.5 border-primary/30 text-primary hover:bg-primary/10">
              <Plus className="h-3 w-3" /> Add All
            </Button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {STARTER_TEMPLATES.map((t) => (
              <div key={t.name} className="rounded-lg border border-border/50 bg-card p-3 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-xs font-semibold truncate">{t.name}</span>
                    <Badge variant="secondary" className="text-[9px] capitalize">{t.category}</Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground line-clamp-2">{t.content}</p>
                </div>
                <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0 text-primary hover:bg-primary/10" onClick={() => addStarter(t)} title="Add to my templates">
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </div>

        {templates.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground animate-fade-in">
          <FileText className="h-10 w-10 mx-auto mb-4 opacity-30" />
          <p className="text-sm font-medium">No templates yet</p>
          <p className="text-xs mt-1">Add one from the starter templates above or create your own</p>
        </div>
      ) : (
        <div className="grid gap-4 animate-fade-in">
          {templates.map((t) => (
            <div key={t.id} className="rounded-xl border border-border/50 bg-card p-5 space-y-3 hover:border-primary/30 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-sm">{t.name}</h3>
                  <Badge variant="secondary" className="text-[10px] capitalize">{t.category}</Badge>
                </div>
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(t)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDelete(t.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{t.content}</p>
            </div>
          ))}
        </div>
      )}
        </>
      )}
    </div>
  );
}
