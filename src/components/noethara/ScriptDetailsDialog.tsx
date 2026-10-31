import { useEffect, useState } from "react";
import {
  Bookmark, Check, Clock3, Code2, Copy, ExternalLink, Eye, Heart,
  Play, ShieldCheck, ThumbsDown, ThumbsUp, X,
} from "lucide-react";
import type { DiscoveryItem } from "@/lib/discovery-api";

type Props = {
  script: DiscoveryItem;
  code: string;
  variant: number;
  loading: boolean;
  error: string | null;
  saved: boolean;
  onVariant: (index: number) => void;
  onClose: () => void;
  onSave: () => void;
  onOpenEditor: () => void;
  onPreviewExecute: () => void;
};

const number = (value: number | null) =>
  value === null ? "—" : new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value);
const age = (iso: string) => {
  const at = Date.parse(iso);
  if (!Number.isFinite(at)) return "Unknown";
  const days = Math.max(0, Math.floor((Date.now() - at) / 86_400_000));
  if (days === 0) return "Today";
  if (days < 30) return days + "d ago";
  const months = Math.floor(days / 30);
  if (months < 12) return months + "mo ago";
  const years = Math.floor(days / 365);
  return years + "y ago";
};
const providerName = (name: DiscoveryItem["source"]) => name === "scriptblox" ? "ScriptBlox" : "RobloxScripts";

function Stat({ icon: Icon, value, label }: {
  icon: typeof Eye; value: string; label: string;
}) {
  return (
    <div className="nd-detail-stat flex min-w-0 flex-col justify-center gap-1.5 border border-border/70 px-3 py-2.5">
      <strong className="truncate text-[16px] font-semibold text-foreground">{value}</strong>
      <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
        <Icon className="h-3 w-3 shrink-0" /> {label}
      </span>
    </div>
  );
}

export function ScriptDetailsDialog({
  script, code, variant, loading, error, saved,
  onVariant, onClose, onSave, onOpenEditor, onPreviewExecute,
}: Props) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const lineCount = code ? code.split("\n").length : 0;
  const date = script.createdAt ? age(script.createdAt) : "Unknown";

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const copyCode = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setCopyError(false);
      window.setTimeout(() => setCopied(false), 1700);
    } catch {
      setCopyError(true);
    }
  };

  return (
    <div className="nd-discover-modal fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={"Script details: " + script.title}
        className="nd-discover-dialog nd-detail-dialog flex max-h-[min(90vh,760px)] w-full max-w-[705px] flex-col overflow-hidden border border-border/90"
      >
        <header className="nd-detail-header shrink-0 px-5 pb-3 pt-5">
          <div className="flex min-w-0 items-start gap-3.5">
            <div className="nd-detail-avatar relative h-[70px] w-[70px] shrink-0 overflow-hidden border border-border bg-secondary">
              {script.image ? <img src={script.image} alt="" className="h-full w-full object-cover" onError={event => { event.currentTarget.style.display = "none"; }} /> : <div className="flex h-full w-full items-center justify-center text-primary"><Code2 className="h-6 w-6" /></div>}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="pr-1 text-[19px] font-semibold leading-6 tracking-tight text-foreground">{script.title}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
                <span className="nd-detail-tag nd-detail-provider">{providerName(script.source)}</span>
                <span className="nd-detail-tag">{script.verified ? <ShieldCheck className="h-3 w-3 text-success" /> : null}{script.verified ? "Verified" : "Unverified"}</span>
                <span className="nd-detail-tag">{script.keyless ? "Keyless" : script.scriptType === "key" || script.scriptType === "free" && !script.keyless ? "Key required" : script.paid ? "Paid" : "Free"}</span>
                <span className="nd-detail-tag">{script.paid ? "Paid" : "Free"}</span>
                {script.universal && <span className="nd-detail-tag">Universal</span>}
                {script.patched && <span className="nd-detail-tag text-destructive">Patched</span>}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                <span className="flex items-center gap-1"><Code2 className="h-3 w-3" /> {script.universal ? "Universal script" : script.game}</span>
                <span>by <span className="text-foreground/80">{script.author}</span></span>
                <span className="flex items-center gap-1"><Clock3 className="h-3 w-3" /> {date}</span>
              </div>
            </div>
            <button type="button" aria-label="Close script details" onClick={onClose} className="nd-detail-close grid h-8 w-8 shrink-0 place-items-center border border-border text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-2">
          <div className="nd-detail-stats mb-3 mt-2 grid grid-cols-4 gap-2">
            <Stat icon={Eye} value={number(script.views)} label="Views" />
            <Stat icon={ThumbsUp} value={number(script.likes)} label="Likes" />
            <Stat icon={ThumbsDown} value={number(script.dislikes)} label="Dislikes" />
            <Stat icon={Clock3} value={date} label="Created" />
          </div>
          {script.executions !== null && <div className="mb-3 flex items-center gap-2 text-[11px] text-muted-foreground"><Play className="h-3 w-3" /> {number(script.executions)} reported runs</div>}
          <p className="nd-detail-description max-h-[110px] overflow-y-auto whitespace-pre-wrap text-[12px] leading-[1.7] text-foreground/80">{script.description || "No description was provided by the author."}</p>
          {script.tags.length > 0 && <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {script.tags.slice(0, 8).map((tag, index) => <span className="nd-detail-topic" key={index}>{tag}</span>)}
          </div>}
          <div className="nd-detail-source mt-4 overflow-hidden border border-border/80">
            <div className="nd-detail-sourcebar flex min-h-[36px] items-center justify-between gap-2 border-b border-border/80 px-3">
              <span className="flex items-center gap-2 text-[11px] text-muted-foreground"><Code2 className="h-3.5 w-3.5" /><span className="font-semibold text-foreground">Source</span><span>{loading ? "Loading…" : lineCount + " " + (lineCount === 1 ? "line" : "lines")}</span></span>
              <button type="button" aria-label="Copy script source" onClick={copyCode} disabled={!code || loading} className="nd-detail-copy flex h-7 items-center gap-1.5 border border-border/80 px-3 text-[10px] font-semibold text-muted-foreground hover:text-foreground disabled:opacity-40">
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}{copied ? "Copied" : "Copy"}
              </button>
            </div>
            {script.variants.length > 0 && <div className="border-b border-border/70 px-3 py-2">
              <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
                Script variant
                <select aria-label="Script variant" value={variant} onChange={event => onVariant(Number(event.target.value))} className="max-w-[250px] border border-border bg-secondary px-2 py-1 text-foreground">
                  <option value={0}>Primary</option>
                  {script.variants.map((choice, index) => <option key={index} value={index + 1}>{choice.name}</option>)}
                </select>
              </label>
            </div>}
            <pre className="nd-discover-code nd-detail-code max-h-[188px] min-h-[86px] overflow-auto p-4 font-mono text-[11px] leading-[1.8]">{loading ? "Loading source…" : code || "-- Script content was not provided by the API."}</pre>
          </div>
          {copyError && <p role="status" className="mt-2 text-[11px] text-destructive">Clipboard unavailable. Select the code to copy it.</p>}
          {error && <p role="alert" className="mt-2 text-[11px] text-destructive">{error}</p>}
          <p className="mb-2 mt-3 text-[10px] text-muted-foreground">Third-party code is untrusted. Preview or inspect it before use.</p>
        </div>

        <footer className="nd-detail-footer flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3">
          <div className="flex items-center gap-2">
            <a href={script.url} target="_blank" rel="noopener noreferrer" className="nd-detail-link flex h-8 items-center gap-1.5 px-2 text-[11px] text-muted-foreground hover:text-primary"><ExternalLink className="h-3.5 w-3.5" /> Original listing</a>
            <button type="button" aria-label="Bookmark script" aria-pressed={saved} onClick={onSave} className="nd-detail-bookmark grid h-8 w-8 place-items-center border border-border text-muted-foreground hover:text-primary">{saved ? <Bookmark className="h-4 w-4 fill-primary text-primary" /> : <Bookmark className="h-4 w-4" />}</button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button" onClick={onPreviewExecute} disabled={loading}
              title="Preview output locally; does not run on a Roblox client"
              className="nd-detail-preview flex h-9 items-center gap-1.5 border border-border px-3 text-[11px] font-medium text-muted-foreground hover:text-foreground disabled:opacity-50"
            ><Play className="h-3.5 w-3.5" /> Execute (demo)</button>
            <button type="button" onClick={onOpenEditor} disabled={loading} className="nd-detail-open flex h-9 items-center gap-2 px-4 text-[11px] font-semibold text-primary-foreground disabled:opacity-50">
              <Code2 className="h-3.5 w-3.5" /> Open in editor
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
