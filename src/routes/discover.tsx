import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle, ArrowDownToLine, ArrowLeft, ArrowRight, Bookmark,
  Check, CheckCircle2, ExternalLink, Eye, Gamepad2, Heart,
  KeyRound, LoaderCircle, RefreshCcw, Search, ShieldCheck,
  SlidersHorizontal, Sparkles, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/components/noethara/workspace";
import { useSaved } from "@/components/noethara/saved";
import {
  getScriptDetails, loadDiscoveryPage,
  type DiscoveryItem, type DiscoveryPage, type DiscoverySort, type DiscoverySource,
} from "@/lib/discovery-api";
import gameArt from "@/assets/game-world.jpg";

export const Route = createFileRoute("/discover")({
  head: () => ({ meta: [
    { title: "Discover — Noethara Studio" },
    { name: "description", content: "Discover public Lua scripts from ScriptBlox and RobloxScripts." },
  ] }),
  component: Discover,
});

const games = ["Blox Fruits", "Brookhaven", "Adopt Me", "Murder Mystery 2", "Grow a Garden", "Dress to Impress"];
const names: Record<DiscoverySource, string> = {
  scriptblox: "ScriptBlox",
  robloxscripts: "RobloxScripts",
};
const docs: Record<DiscoverySource, string> = {
  scriptblox: "https://docs.scriptblox.com/docs/scripts/fetch",
  robloxscripts: "https://docs.robloxscripts.com/",
};
const compact = (value: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
const elapsed = (value: string) => {
  const when = Date.parse(value);
  if (!Number.isFinite(when)) return "Recently";
  const diff = Math.max(0, Date.now() - when);
  if (diff < 86_400_000) return "Today";
  if (diff < 86_400_000 * 30) return Math.floor(diff / 86_400_000) + "d ago";
  if (diff < 86_400_000 * 365) return Math.floor(diff / (86_400_000 * 30)) + "mo ago";
  return Math.floor(diff / (86_400_000 * 365)) + "y ago";
};

function Discover() {
  const [source, setSource] = useState<DiscoverySource>("scriptblox");
  const [game, setGame] = useState("");
  const [gameSearch, setGameSearch] = useState("");
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [verified, setVerified] = useState(false);
  const [keyless, setKeyless] = useState(false);
  const [sort, setSort] = useState<DiscoverySort>("newest");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<DiscoveryPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [savedOnly, setSavedOnly] = useState(false);
  const [selected, setSelected] = useState<DiscoveryItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [variant, setVariant] = useState(0);
  const { saved, toggle } = useSaved();
  const workspace = useWorkspace();
  const navigate = useNavigate();

  useEffect(() => {
    const handle = window.setTimeout(() => setQuery(queryInput.trim()), 380);
    return () => window.clearTimeout(handle);
  }, [queryInput]);

  useEffect(() => {
    setPage(1);
  }, [source, game, verified, keyless, sort, query]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setData(null);
    loadDiscoveryPage({ source, game, query, verified, keyless, sort, page }, controller.signal, refresh > 0)
      .then((result) => {
        if (!controller.signal.aborted) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : "Couldn't reach this provider.");
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [source, game, query, verified, keyless, sort, page, refresh]);

  const results = useMemo(() => data?.items.filter((item) => !savedOnly || saved.has(item.id)) ?? [], [data, savedOnly, saved]);
  const searching = queryInput.trim() !== query;
  const gameChoices = useMemo(() =>
    ["All games", ...games].filter((label) => label.toLowerCase().includes(gameSearch.trim().toLowerCase())),
    [gameSearch],
  );

  const reset = () => {
    setQueryInput("");
    setQuery("");
    setGame("");
    setVerified(false);
    setKeyless(false);
    setSavedOnly(false);
    setSort("newest");
    setPage(1);
  };

  const viewDetails = async (item: DiscoveryItem) => {
    setSelected(item);
    setVariant(0);
    setDetailError(null);
    if (item.source !== "scriptblox") return;
    setDetailLoading(true);
    try {
      const details = await getScriptDetails(item);
      setSelected((previous) => previous?.id === item.id ? details : previous);
    } catch (cause) {
      setDetailError(cause instanceof Error ? cause.message : "Script details unavailable.");
    } finally {
      setDetailLoading(false);
    }
  };

  const openInEditor = async (item: DiscoveryItem) => {
    let script = item;
    if (!item.content && item.source === "scriptblox") {
      setDetailLoading(true);
      try { script = await getScriptDetails(item); }
      catch (cause) {
        setDetailError(cause instanceof Error ? cause.message : "Couldn't load this script.");
        setDetailLoading(false);
        return;
      }
      setDetailLoading(false);
    }
    const text = variant > 0 && script.variants[variant - 1] ? script.variants[variant - 1].content : script.content;
    if (!text) {
      setDetailError("This listing does not include readable script content.");
      return;
    }
    const filename = script.title.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "discovered";
    workspace.create("file", null, filename + ".lua", text);
    workspace.log("Opened " + script.title + " in the editor for review (" + names[script.source] + ")", "info");
    setSelected(null);
    navigate({ to: "/" });
  };

  const activeScriptText = selected ? (variant > 0 && selected.variants[variant - 1] ? selected.variants[variant - 1].content : selected.content) : "";

  return (
    <div className="hub-layout nd-discover-root">
      <aside className="hub-rail nd-discover-sidebar">
        <h2 className="mb-4 flex items-center gap-2 text-[13px] font-semibold"><Gamepad2 className="h-4 w-4 text-primary" /> Browse games</h2>
        <label className="nd-discover-search mb-4 flex items-center gap-2 border border-border px-3 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input aria-label="Search games" placeholder="Filter games" value={gameSearch} onChange={(event) => setGameSearch(event.target.value)} className="min-w-0 flex-1 bg-transparent text-xs outline-none" />
        </label>
        <div className="rail-items space-y-1">
          {gameChoices.map((label) => {
            const selected = (label === "All games" ? "" : label) === game;
            return (
              <button
                type="button" key={label} onClick={() => setGame(label === "All games" ? "" : label)}
                aria-pressed={selected}
                className={"nd-discover-game flex h-10 w-full items-center gap-2.5 px-3 text-left text-[12px] transition-colors " + (selected ? "is-active" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground")}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center border border-border bg-secondary font-mono text-[10px] text-primary">{label === "All games" ? <Gamepad2 className="h-3.5 w-3.5" /> : label.slice(0, 2).toUpperCase()}</span>
                <span className="min-w-0 flex-1 truncate">{label}</span>
                {selected && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
              </button>
            );
          })}
        </div>
        <div className="mt-8 border-t border-border/70 pt-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">Live sources</p>
          <div className="mt-3 space-y-2 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-2"><span className={"h-1.5 w-1.5 rounded-full " + (source === "scriptblox" ? "bg-success" : "bg-muted-foreground/50")} /> ScriptBlox.com</div>
            <div className="flex items-center gap-2"><span className={"h-1.5 w-1.5 rounded-full " + (source === "robloxscripts" ? "bg-success" : "bg-muted-foreground/50")} /> RobloxScripts.com</div>
          </div>
        </div>
      </aside>
      <main className="hub-content nd-discover-main">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="mb-1 block text-[10px] font-medium uppercase tracking-[0.2em] text-primary">COMMUNITY LIBRARY</span>
            <h1 className="text-[25px] font-semibold tracking-tight">Discover scripts</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="nd-discover-live flex items-center gap-2 px-3 py-2 text-[11px] text-muted-foreground"><span className={"h-1.5 w-1.5 rounded-full " + (error ? "bg-destructive" : "bg-success")} /> {loading ? "Connecting" : error ? "Unavailable" : "Live feed"}</span>
            <button type="button" aria-label="Refresh scripts" title="Refresh feed" onClick={() => setRefresh((value) => value + 1)} className="nd-discover-square grid h-9 w-9 place-items-center text-muted-foreground hover:text-primary"><RefreshCcw className={"h-4 w-4 " + (loading ? "animate-spin" : "")} /></button>
          </div>
        </div>
        <section className="nd-discover-hero relative mb-5 overflow-hidden">
          <img src={gameArt} className="absolute inset-0 h-full w-full object-cover opacity-[0.31]" alt="" />
          <div className="nd-discover-hero-mask absolute inset-0" />
          <div className="relative z-10 flex min-h-[175px] flex-col justify-end p-6">
            <span className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.19em] text-primary"><Sparkles className="h-3.5 w-3.5" /> {names[source]} collection</span>
            <h2 className="text-[27px] font-semibold tracking-tight">{game || "Explore the community"}</h2>
            <p className="mt-2 max-w-[650px] text-[12px] text-foreground/70">
              Browse public script listings, inspect their details, and bring code into your Noethara workspace for review.
            </p>
          </div>
        </section>

        <div className="nd-discover-toolbar mb-4 flex flex-wrap items-center gap-2">
          <label className="nd-discover-search flex h-10 min-w-[180px] flex-[1_1_250px] items-center gap-2 border border-border px-3">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input aria-label="Find scripts" placeholder="Search titles, games, tags…" value={queryInput} onChange={(event) => setQueryInput(event.target.value)} className="min-w-0 flex-1 bg-transparent text-[12px] outline-none" maxLength={100} />
            {queryInput && <button type="button" onClick={() => setQueryInput("")} aria-label="Clear search" className="text-muted-foreground hover:text-foreground"><X className="h-3.5 w-3.5" /></button>}
          </label>
          <label className="nd-discover-select flex h-10 shrink-0 items-center gap-2 border border-border px-3">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Source</span>
            <select aria-label="Script source" value={source} onChange={(event) => setSource(event.target.value as DiscoverySource)} className="min-w-[100px] bg-transparent text-[12px] font-medium text-foreground outline-none">
              <option value="scriptblox">ScriptBlox</option>
              <option value="robloxscripts">RobloxScripts</option>
            </select>
          </label>
          <label className="nd-discover-select flex h-10 shrink-0 items-center border border-border px-3">
            <select aria-label="Sort scripts" value={sort} onChange={(event) => setSort(event.target.value as DiscoverySort)} className="bg-transparent text-[12px] text-foreground outline-none">
              <option value="newest">Recently updated</option>
              <option value="trending">Trending</option>
              <option value="views">Most viewed</option>
              <option value="likes">Most liked</option>
            </select>
          </label>
        </div>
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setVerified(!verified)} aria-pressed={verified} className={"nd-discover-filter " + (verified ? "is-active" : "")}><ShieldCheck className="h-3.5 w-3.5" /> Verified only</button>
          <button type="button" onClick={() => setKeyless(!keyless)} aria-pressed={keyless} className={"nd-discover-filter " + (keyless ? "is-active" : "")}><KeyRound className="h-3.5 w-3.5" /> Keyless / free</button>
          <button type="button" onClick={() => setSavedOnly(!savedOnly)} aria-pressed={savedOnly} className={"nd-discover-filter " + (savedOnly ? "is-active" : "")}><Bookmark className="h-3.5 w-3.5" /> Saved on page</button>
          {(game || queryInput || verified || keyless || savedOnly) && <button type="button" onClick={reset} className="ml-1 text-[11px] text-muted-foreground hover:text-primary">Reset filters</button>}
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-2"><SlidersHorizontal className="h-3.5 w-3.5" />
            {loading || searching ? "Loading live results…" : error ? "Results unavailable" : data?.total != null ? compact(data.total) + " published scripts" : data ? data.items.length + " scripts on this page" : "No scripts"}
          </span>
          <span>Scripts from <a href={source === "scriptblox" ? "https://scriptblox.com/" : "https://robloxscripts.com/"} target="_blank" rel="noreferrer" className="text-primary hover:underline">{source === "scriptblox" ? "ScriptBlox.com" : "RobloxScripts.com"}</a></span>
        </div>

        {error && !loading ? (
          <div role="alert" className="nd-discover-empty flex min-h-[210px] flex-col items-center justify-center gap-3 border border-border p-7 text-center">
            <AlertCircle className="h-7 w-7 text-destructive" />
            <h3 className="text-sm font-semibold">{names[source]} could not be reached</h3>
            <p className="max-w-md text-xs text-muted-foreground">{error}</p>
            <Button size="sm" variant="outline" onClick={() => setRefresh((value) => value + 1)}><RefreshCcw className="h-3.5 w-3.5" /> Retry request</Button>
          </div>
        ) : loading || searching ? (
          <div aria-label="Loading scripts" className="nd-discover-grid grid">
            {Array.from({ length: 6 }, (_, index) => <div key={index} className="nd-discover-card animate-pulse overflow-hidden border border-border"><div className="h-[125px] bg-secondary" /><div className="space-y-3 p-4"><div className="h-4 w-2/3 bg-secondary" /><div className="h-3 w-1/3 bg-secondary" /><div className="h-8 bg-secondary" /></div></div>)}
          </div>
        ) : (
          <>
            <div className="nd-discover-grid grid">
              {results.map((item) => (
                <article key={item.id} className="nd-discover-card group flex min-w-0 flex-col overflow-hidden border border-border/70">
                  <div className="nd-discover-thumb relative h-[136px] shrink-0 overflow-hidden">
                    {item.image ? <img src={item.image} loading="lazy" alt="" className="absolute inset-0 h-full w-full object-cover opacity-80 transition-transform duration-300 group-hover:scale-[1.04]" onError={(event) => { event.currentTarget.style.display = "none"; }} /> : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/0 to-black/0" />
                    <span className="absolute bottom-3 left-3 max-w-[85%] truncate bg-panel/90 px-2 py-1 text-[10px] font-medium">{item.game}</span>
                    {item.patched && <span className="absolute right-3 top-3 bg-destructive/85 px-2 py-1 text-[10px] font-medium text-white">Patched</span>}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="nd-discover-title line-clamp-2 min-h-[39px] text-[13px] font-semibold leading-5">{item.title}</h3>
                      <button type="button" aria-label={"Save " + item.title} aria-pressed={saved.has(item.id)} onClick={() => toggle(item.id)} className="grid h-7 w-7 shrink-0 place-items-center text-muted-foreground transition-colors hover:text-primary">
                        <Bookmark className={"h-4 w-4 " + (saved.has(item.id) ? "fill-primary text-primary" : "")} />
                      </button>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[10px] text-muted-foreground">
                      <span className="max-w-[115px] truncate">{item.author}</span><span>·</span><span>{elapsed(item.updatedAt)}</span>
                    </div>
                    <p className="mt-3 line-clamp-2 min-h-[32px] text-[11px] leading-4 text-muted-foreground">{item.description}</p>
                    <div className="mt-3 flex min-h-5 flex-wrap items-center gap-2 text-[10px]">
                      {item.verified && <span className="flex items-center gap-1 text-success"><ShieldCheck className="h-3 w-3" /> Verified</span>}
                      {item.keyless && <span className="text-primary">Keyless</span>}
                      {item.paid && <span className="text-amber-300">Paid</span>}
                      {item.universal && <span className="text-muted-foreground">Universal</span>}
                    </div>
                    <div className="mt-auto flex items-center justify-between border-t border-border/70 pt-3 text-[10px] text-muted-foreground">
                      <div className="flex items-center gap-3"><span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {compact(item.views)}</span>{item.likes > 0 && <span className="flex items-center gap-1"><Heart className="h-3.5 w-3.5" /> {compact(item.likes)}</span>}</div>
                      <button type="button" onClick={() => viewDetails(item)} className="nd-discover-card-action flex items-center gap-1.5 px-3 py-2 text-[11px] font-semibold text-foreground transition-colors hover:text-primary"><ArrowDownToLine className="h-3.5 w-3.5" /> View script</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            {results.length === 0 && <div className="nd-discover-empty flex min-h-[190px] flex-col items-center justify-center gap-3 border border-border p-7 text-center"><Search className="h-6 w-6 text-muted-foreground/60" /><h3 className="text-sm font-medium">No scripts match this view</h3><p className="text-[11px] text-muted-foreground">{savedOnly ? "No bookmarks appear in the current results." : "Try another search, filter, or source."}</p><Button variant="outline" size="sm" onClick={reset}>Reset filters</Button></div>}
            {data && !savedOnly && <div className="mt-6 flex items-center justify-between gap-3 border-t border-border/70 pt-4 text-[11px] text-muted-foreground">
              <span>Page {page} of {data.totalPages} · {names[source]}</span>
              <div className="flex gap-2">
                <Button aria-label="Previous page" size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((n) => Math.max(1, n - 1))}><ArrowLeft className="h-3.5 w-3.5" /> Previous</Button>
                <Button aria-label="Next page" size="sm" variant="outline" disabled={!data.hasMore} onClick={() => setPage((n) => n + 1)}>Next <ArrowRight className="h-3.5 w-3.5" /></Button>
              </div>
            </div>}
          </>
        )}
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/70 pt-3 text-[10px] text-muted-foreground">
          <span>Third-party listings are not reviewed by Noethara. Inspect code before use.</span>
          <a className="flex shrink-0 items-center gap-1 hover:text-primary" href={docs[source]} target="_blank" rel="noreferrer">API docs <ExternalLink className="h-3 w-3" /></a>
        </div>
      </main>

      {selected && (
        <div className="nd-discover-modal fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
          <section role="dialog" aria-modal="true" aria-label={"Script details: " + selected.title} className="nd-discover-dialog flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden border border-border">
            <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
              <div className="min-w-0"><p className="text-[10px] uppercase tracking-widest text-primary">{names[selected.source]} · Script details</p><h2 className="mt-1 text-lg font-semibold">{selected.title}</h2><p className="mt-1 text-xs text-muted-foreground">{selected.game} · {selected.author}</p></div>
              <button type="button" aria-label="Close script details" onClick={() => setSelected(null)} className="grid h-8 w-8 place-items-center text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
            </div>
            <div className="min-h-0 overflow-y-auto px-5 py-4">
              <p className="whitespace-pre-line text-[12px] leading-5 text-muted-foreground">{selected.description}</p>
              <div className="my-3 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{compact(selected.views)} views</span>
                {selected.verified && <span className="flex items-center gap-1 text-success"><ShieldCheck className="h-3.5 w-3.5" />Verified</span>}
                {selected.keyless && <span className="flex items-center gap-1 text-primary"><CheckCircle2 className="h-3.5 w-3.5" />Keyless</span>}
                {selected.patched && <span className="text-destructive">Marked patched</span>}
              </div>
              {selected.variants.length > 0 && <label className="mb-3 flex items-center gap-2 text-[11px] text-muted-foreground">Variant <select aria-label="Script variant" value={variant} onChange={(event) => setVariant(Number(event.target.value))} className="border border-border bg-secondary px-2 py-1 text-foreground"><option value={0}>Primary</option>{selected.variants.map((choice, index) => <option key={index} value={index + 1}>{choice.name}</option>)}</select></label>}
              <div className="mb-2 flex items-center justify-between"><span className="text-[11px] font-semibold">Code preview</span><span className="text-[10px] text-muted-foreground">Read-only · not executed</span></div>
              <pre className="nd-discover-code max-h-[245px] min-h-[100px] overflow-auto border border-border p-4 font-mono text-[11px] leading-5">{detailLoading ? "Loading source…" : activeScriptText || "-- Script content was not provided by the API."}</pre>
              {detailError && <p role="alert" className="mt-3 text-xs text-destructive">{detailError}</p>}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3">
              <a href={selected.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary">Original listing <ExternalLink className="h-3.5 w-3.5" /></a>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => toggle(selected.id)}>{saved.has(selected.id) ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}{saved.has(selected.id) ? "Saved" : "Save"}</Button>
                <Button size="sm" disabled={detailLoading} onClick={() => openInEditor(selected)}><ArrowDownToLine className="h-3.5 w-3.5" /> Open in Studio</Button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
