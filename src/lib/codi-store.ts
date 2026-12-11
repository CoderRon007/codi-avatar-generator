/**
 * Codi store: members, session and event analytics.
 *
 * Everything lives in the browser's localStorage, which is what the Lovable
 * prototype did. That's fine for a single booth kiosk or a demo, but data is
 * per-browser: Mission Control only sees sign-ups made on the same device.
 * Swap these functions for API calls (Supabase, Firebase, a small backend)
 * when you need shared, cross-device data. The rest of the app only talks to
 * this module, so nothing else has to change.
 */

export const CURRENT_EVENT: string =
  (import.meta.env.VITE_CURRENT_EVENT as string | undefined) || "KubeCon 2026";

export const INSTALL_URL: string =
  (import.meta.env.VITE_INSTALL_URL as string | undefined) || "https://coder.com/docs/install";

export type Codi = {
  name: string;
  flag: string;
  expression: string;
  bodyColor: string;
  trimColor: string;
  preset: string;
};

export type Cape = "veteran" | "champion" | null;
export type Helmet = "neon" | null;

export type Member = {
  email: string;
  events: string[];
  installs: number;
  codi: Codi;
  cape: Cape;
  helmet: Helmet;
  createdAt: number;
  referredBy?: string | null;
};

export type Analytics = {
  installClicks: number;
  downloads: number;
  shares: number;
  flagPicks: Record<string, number>;
  eventSignups: Record<string, number>;
};

const KEYS = {
  members: "codi:members",
  session: "codi:session",
  analytics: "codi:analytics",
  ref: "codi:ref",
} as const;

const EMPTY_ANALYTICS: Analytics = {
  installClicks: 0,
  downloads: 0,
  shares: 0,
  flagPicks: {},
  eventSignups: {},
};

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null; // Private mode / blocked storage
  }
}

function read<T>(key: string, fallback: T): T {
  const s = storage();
  if (!s) return fallback;
  try {
    const raw = s.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    storage()?.setItem(key, JSON.stringify(value));
  } catch {
    /* quota or blocked storage: ignore */
  }
}

const norm = (email: string) => email.trim().toLowerCase();

// ---- Members ---------------------------------------------------------------

export function loadMembers(): Record<string, Member> {
  return read<Record<string, Member>>(KEYS.members, {});
}

export function getMember(email: string): Member | null {
  return loadMembers()[norm(email)] ?? null;
}

export function saveMember(member: Member) {
  const all = loadMembers();
  const email = norm(member.email);
  all[email] = { ...member, email };
  write(KEYS.members, all);
}

// ---- Session ---------------------------------------------------------------

export function getSession(): string | null {
  return read<string | null>(KEYS.session, null);
}

export function setSession(email: string | null) {
  if (email) write(KEYS.session, norm(email));
  else storage()?.removeItem(KEYS.session);
}

// ---- Perk tiers ------------------------------------------------------------
// 0: guest
// 1: signed up            -> Digital Codi + "I Joined" post
// 2: returning or installed -> Neon Visor + Codi enamel pin
// 3: 3+ events (or Champion cape) -> Champion Glow + Founding Member tee

export function tierFor(member: Member | null): 0 | 1 | 2 | 3 {
  if (!member) return 0;
  if (member.events.length >= 3 || member.cape === "champion") return 3;
  if (member.events.length >= 2 || member.installs >= 1) return 2;
  return 1;
}

// ---- Referrals -------------------------------------------------------------

/** Short, non-reversible code so emails never appear in shared URLs. */
export function referralCode(email: string): string {
  let h = 2166136261;
  for (const ch of norm(email)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function referralLink(email: string): string {
  if (typeof window === "undefined") return "";
  const { origin, pathname } = window.location;
  return `${origin}${pathname}?ref=${referralCode(email)}`;
}

/** Remember an incoming ?ref= code so it can be attached on sign-up. */
export function captureReferral() {
  if (typeof window === "undefined") return;
  const ref = new URLSearchParams(window.location.search).get("ref");
  if (ref) write(KEYS.ref, ref);
}

export function pendingReferral(): string | null {
  return read<string | null>(KEYS.ref, null);
}

// ---- Analytics -------------------------------------------------------------

export function loadAnalytics(): Analytics {
  return { ...EMPTY_ANALYTICS, ...read<Partial<Analytics>>(KEYS.analytics, {}) };
}

export type TrackType = "flag" | "signup" | "install" | "download" | "share";

export function trackEvent(type: TrackType, value?: string) {
  const a = loadAnalytics();
  switch (type) {
    case "flag":
      if (value) a.flagPicks[value] = (a.flagPicks[value] ?? 0) + 1;
      break;
    case "signup":
      if (value) a.eventSignups[value] = (a.eventSignups[value] ?? 0) + 1;
      break;
    case "install":
      a.installClicks += 1;
      break;
    case "download":
      a.downloads += 1;
      break;
    case "share":
      a.shares += 1;
      break;
  }
  write(KEYS.analytics, a);
}

/** Wipe all local data (Mission Control reset). */
export function resetAll() {
  const s = storage();
  if (!s) return;
  Object.values(KEYS).forEach((k) => s.removeItem(k));
}
