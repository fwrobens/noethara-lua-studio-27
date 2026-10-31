/**
 * Public read-only discovery feeds.
 * ScriptBlox: https://docs.scriptblox.com/docs/scripts/
 * RobloxScripts: https://docs.robloxscripts.com/
 * Provider content is untrusted: never execute it while browsing.
 */
export type DiscoverySource = "scriptblox" | "robloxscripts";
export type DiscoverySort = "newest" | "trending" | "views" | "likes";
export type DiscoveryOptions = {
  source: DiscoverySource;
  query: string;
  game: string;
  verified: boolean;
  keyless: boolean;
  sort: DiscoverySort;
  page: number;
};

export type DiscoveryItem = {
  id: string;
  externalId: string;
  source: DiscoverySource;
  title: string;
  game: string;
  author: string;
  description: string;
  image: string | null;
  verified: boolean;
  keyless: boolean;
  patched: boolean;
  paid: boolean;
  universal: boolean;
  views: number;
  likes: number;
  dislikes: number | null;
  executions: number | null;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  scriptType: string;
  url: string;
  content: string;
  variants: Array<{ name: string; content: string }>;
};

export type DiscoveryPage = {
  items: DiscoveryItem[];
  page: number;
  totalPages: number;
  total: number | null;
  hasMore: boolean;
  fetchedAt: number;
};

const cache = new Map<string, { expires: number; data: DiscoveryPage }>();
const ONE_MINUTE = 60_000;
const asRecord = (input: unknown): Record<string, unknown> =>
  input && typeof input === "object" && !Array.isArray(input) ? (input as Record<string, unknown>) : {};
const asString = (input: unknown, fallback = ""): string => typeof input === "string" ? input : fallback;
const asNumber = (input: unknown): number => typeof input === "number" && Number.isFinite(input) ? input : 0;
const imageUrl = (input: unknown, domain: string): string | null => {
  const raw = asString(input).trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw, domain);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch { return null; }
};

const scriptbloxBase = "https://scriptblox.com";
const robloxBase = "https://robloxscripts.com";

function normalizeScriptBlox(item: unknown): DiscoveryItem {
  const s = asRecord(item);
  const game = asRecord(s.game);
  const owner = asRecord(s.owner);
  const slug = asString(s.slug);
  const externalId = asString(s._id, slug);
  return {
    id: "scriptblox:" + externalId,
    externalId,
    source: "scriptblox",
    title: asString(s.title, "Untitled script"),
    game: asString(game.name, s.isUniversal ? "Universal" : "Unspecified game"),
    author: asString(owner.username, asString(s.owner, "Community upload")),
    description: asString(s.features, "Community script listed on ScriptBlox."),
    image: imageUrl(s.image || game.imageUrl, scriptbloxBase),
    verified: s.verified === true,
    keyless: s.keyless === true || s.key === false,
    patched: s.isPatched === true,
    paid: s.scriptType === "paid",
    universal: s.isUniversal === true,
    views: asNumber(s.views),
    likes: asNumber(s.likeCount),
    dislikes: typeof s.dislikeCount === "number" ? asNumber(s.dislikeCount) : null,
    executions: typeof s.executes === "number" ? asNumber(s.executes) : null,
    createdAt: asString(s.createdAt),
    updatedAt: asString(s.updatedAt, asString(s.lastBump, asString(s.createdAt))),
    tags: Array.isArray(s.tags) ? s.tags.filter((tag): tag is string => typeof tag === "string").slice(0, 18) : [],
    scriptType: asString(s.scriptType, "free"),
    url: scriptbloxBase + "/script/" + encodeURIComponent(slug || externalId),
    content: asString(s.script),
    variants: [],
  };
}

function normalizeRobloxScripts(item: unknown): DiscoveryItem {
  const s = asRecord(item);
  const game = asRecord(s.game);
  const author = asRecord(s.author);
  const variants = Array.isArray(s.variants) ? s.variants.map((value) => {
    const variant = asRecord(value);
    return {
      name: asString(variant.name, "Variant"),
      content: asString(variant.script),
    };
  }).filter(value => value.content.length > 0) : [];
  const slug = asString(s.slug);
  const externalId = asString(s.id, slug);
  const features = Array.isArray(s.features) ? s.features.filter(value => typeof value === "string").slice(0, 5).join(" · ") : "";
  return {
    id: "robloxscripts:" + externalId,
    externalId,
    source: "robloxscripts",
    title: asString(s.title, "Untitled script"),
    game: asString(game.name, s.isUniversal ? "Universal" : "Unspecified game"),
    author: asString(author.username, "Community upload"),
    description: asString(s.description, features || "Community script listed on RobloxScripts."),
    image: imageUrl(s.image || game.iconUrl, robloxBase),
    verified: author.verified === true,
    keyless: s.accessType === "free" && s.key !== true,
    patched: false,
    paid: s.accessType === "paid",
    universal: s.isUniversal === true,
    views: asNumber(s.views),
    likes: asNumber(s.likes),
    dislikes: null,
    executions: typeof s.executions === "number" ? asNumber(s.executions) : null,
    createdAt: asString(s.createdAt),
    updatedAt: asString(s.updatedAt, asString(s.createdAt)),
    tags: Array.isArray(s.tags) ? s.tags.filter((tag): tag is string => typeof tag === "string").slice(0, 18) : [],
    scriptType: asString(s.accessType, "free"),
    url: asString(s.scriptPageUrl, robloxBase),
    content: asString(s.script),
    variants,
  };
}

export function buildDiscoveryUrl(options: DiscoveryOptions): string {
  const { source, query, game, verified, keyless, sort, page } = options;
  const q = query.trim().slice(0, 100);
  const g = game.trim().slice(0, 100);
  if (source === "scriptblox") {
    const params = new URLSearchParams();
    const combined = [g, q].filter(Boolean).join(" ");
    const trending = sort === "trending" && !combined && !verified && !keyless && page === 1;
    if (trending) return scriptbloxBase + "/api/script/trending";
    params.set("max", "18");
    params.set("page", String(Math.max(1, page)));
    params.set("sortBy", sort === "views" || sort === "trending" ? "views" : sort === "likes" ? "likeCount" : "updatedAt");
    params.set("order", "desc");
    if (verified) params.set("verified", "1");
    if (keyless) {
      params.set("key", "0");
      params.set("mode", "free");
    }
    if (combined) {
      params.set("q", combined);
      params.set("strict", "false");
    }
    return scriptbloxBase + (combined ? "/api/script/search?" : "/api/script/fetch?") + params.toString();
  }
  const params = new URLSearchParams({ page: String(Math.max(1, page)), limit: "18" });
  params.set("sort", sort === "views" ? "most-viewed" : sort === "likes" ? "most-liked" : sort);
  if (q) params.set("q", q);
  if (g) params.set("game", g);
  if (verified) params.set("verified", "true");
  if (keyless) params.set("access", "free");
  return robloxBase + "/api/v1/scripts?" + params.toString();
}

/** Desktop uses Tauri's scoped HTTP plugin; browser uses normal CORS fetch. */
export async function discoveryFetch(url: string, signal?: AbortSignal): Promise<Response> {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" ||
      ![scriptbloxBase, robloxBase].includes(parsed.origin) ||
      !parsed.pathname.startsWith(parsed.origin === scriptbloxBase ? "/api/script/" : "/api/v1/scripts")) {
    throw new Error("Blocked unknown discovery API URL.");
  }
  if (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window) {
    const { fetch: nativeFetch } = await import("@tauri-apps/plugin-http");
    return nativeFetch(url, { method: "GET", signal });
  }
  return fetch(url, { signal, headers: { Accept: "application/json" } });
}

async function jsonFromResponse(response: Response): Promise<Record<string, unknown>> {
  if (!response.ok) {
    if (response.status === 429) throw new Error("API rate limit reached. Try again in a minute.");
    if (response.status === 503) throw new Error("This provider is temporarily unavailable.");
    throw new Error("Provider returned HTTP " + response.status + ".");
  }
  if (!(response.headers.get("content-type") || "").includes("json")) {
    throw new Error("Provider returned something other than JSON.");
  }
  return asRecord(await response.json());
}

export async function loadDiscoveryPage(options: DiscoveryOptions, signal?: AbortSignal, force = false): Promise<DiscoveryPage> {
  const url = buildDiscoveryUrl(options);
  const existing = cache.get(url);
  if (!force && existing && existing.expires > Date.now()) return existing.data;
  const response = await discoveryFetch(url, signal);
  const json = await jsonFromResponse(response);
  if (options.source === "scriptblox") {
    const result = asRecord(json.result);
    if (!Array.isArray(result.scripts)) {
      throw new Error(asString(json.message, "ScriptBlox returned an unexpected response."));
    }
    const items = result.scripts.map(normalizeScriptBlox);
    const trending = url.endsWith("/trending");
    const totalPages = trending ? 1 : Math.max(1, asNumber(result.totalPages) || 1);
    const data = {
      items, page: options.page, totalPages,
      total: null,
      hasMore: !trending && options.page < totalPages,
      fetchedAt: Date.now(),
    };
    cache.set(url, { data, expires: Date.now() + ONE_MINUTE });
    return data;
  }
  if (!Array.isArray(json.data)) {
    throw new Error(asString(json.error, "RobloxScripts returned an unexpected response."));
  }
  const paging = asRecord(json.pagination);
  const pages = Math.max(1, asNumber(paging.pages) || 1);
  const data = {
    items: json.data.map(normalizeRobloxScripts),
    page: options.page,
    totalPages: pages,
    total: typeof paging.total === "number" ? paging.total : null,
    hasMore: paging.hasMore === true || options.page < pages,
    fetchedAt: Date.now(),
  };
  cache.set(url, { data, expires: Date.now() + ONE_MINUTE });
  return data;
}

/** Get individual details if the list omitted code or author information. */
export async function getScriptDetails(item: DiscoveryItem, signal?: AbortSignal): Promise<DiscoveryItem> {
  if (item.source === "robloxscripts") return item; // list includes full published script details
  const slug = item.externalId;
  const url = scriptbloxBase + "/api/script/" + encodeURIComponent(slug);
  const body = await jsonFromResponse(await discoveryFetch(url, signal));
  const detail = asRecord(body.script);
  if (!detail._id && !detail.title) return item;
  const normalized = normalizeScriptBlox(detail);
  return {
    ...item,
    ...normalized,
    id: item.id,
    externalId: item.externalId,
    description: asString(detail.features, item.description),
    image: normalized.image || item.image,
    content: normalized.content || item.content,
    createdAt: normalized.createdAt || item.createdAt,
    updatedAt: normalized.updatedAt || item.updatedAt,
    scriptType: normalized.scriptType || item.scriptType,
    author: normalized.author === "Community upload" ? item.author : normalized.author,
    tags: normalized.tags.length > 0 ? normalized.tags : item.tags,
    dislikes: normalized.dislikes ?? item.dislikes,
    executions: normalized.executions ?? item.executions,
  };
}
