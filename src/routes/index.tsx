import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CodiAvatar, FlagIcon, renderCodiCard } from "@/components/CodiAvatar";
import {
  CURRENT_EVENT,
  INSTALL_URL,
  captureReferral,
  pendingReferral,
  resetAll,
  getMember,
  getSession,
  loadAnalytics,
  loadMembers,
  referralLink,
  saveMember,
  setSession,
  tierFor,
  trackEvent,
  type Codi,
  type Member,
} from "@/lib/codi-store";

export const Route = createFileRoute("/")({
  component: BuilderPage,
});

const FLAGS = ["USA", "EU", "Japan", "India", "Nigeria", "UK", "Brazil", "Germany", "Codi"];
const EXPRESSIONS = [">_", "<->", ":)", "^^", "o_o", "0.0"];
const PRESETS: Record<string, { body: string; trim: string }> = {
  "Classic Coder": { body: "#f4f4f8", trim: "#6b5dd3" },
  "Mars Explorer": { body: "#e8a87c", trim: "#c93d1b" },
  "Neon City": { body: "#1a1a2e", trim: "#00f0ff" },
  "Forest Op": { body: "#8fbc8f", trim: "#2d5016" },
};

const DEFAULT_CODI: Codi = {
  name: "Captain Pixel",
  flag: "USA",
  expression: "<->",
  bodyColor: "#f4f4f8",
  trimColor: "#6b5dd3",
  preset: "Classic Coder",
};

function BuilderPage() {
  const [codi, setCodi] = useState<Codi>(DEFAULT_CODI);
  const [email, setEmail] = useState("");
  const [member, setMember] = useState<Member | null>(null);
  const [showWelcome, setShowWelcome] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [busy, setBusy] = useState(false);
  const avatarRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    captureReferral();
    const session = getSession();
    if (session) {
      const m = getMember(session);
      if (m) {
        setMember(m);
        setCodi(m.codi);
        setEmail(m.email);
      }
    }
  }, []);

  const tier = tierFor(member);
  const analytics = loadAnalytics();

  function update<K extends keyof Codi>(k: K, v: Codi[K]) {
    setCodi((c) => ({ ...c, [k]: v }));
    if (k === "flag") trackEvent("flag", String(v));
  }

  function applyPreset(name: string) {
    const p = PRESETS[name];
    if (p) setCodi((c) => ({ ...c, preset: name, bodyColor: p.body, trimColor: p.trim }));
  }

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes("@")) return;
    const existing = getMember(email);
    const isReturning = !!existing && !existing.events.includes(CURRENT_EVENT);
    const events = existing
      ? existing.events.includes(CURRENT_EVENT)
        ? existing.events
        : [...existing.events, CURRENT_EVENT]
      : [CURRENT_EVENT];
    const updated: Member = existing
      ? {
          ...existing,
          events,
          codi,
          // 3+ events = Champion; any return visit = Veteran
          cape: events.length >= 3 ? "champion" : isReturning ? "veteran" : existing.cape,
        }
      : {
          email,
          events: [CURRENT_EVENT],
          installs: 0,
          codi,
          cape: null,
          helmet: null,
          createdAt: Date.now(),
          referredBy: pendingReferral(),
        };
    saveMember(updated);
    setSession(email);
    setMember(updated);
    trackEvent("signup", CURRENT_EVENT);
    if (isReturning) {
      setShowWelcome(true);
      setTimeout(() => setShowWelcome(false), 4000);
    }
  }

  function handleLogout() {
    setSession(null);
    setMember(null);
    setEmail("");
    setInstalled(false);
  }

  function handleInstall() {
    trackEvent("install");
    setInstalled(true);
    window.open(INSTALL_URL, "_blank", "noopener");
    if (member) {
      const installed = { ...member, installs: member.installs + 1, codi };
      // Installing Coder unlocks tier 2, which comes with the Neon Visor
      const updated = {
        ...installed,
        helmet: tierFor(installed) >= 2 ? ("neon" as const) : member.helmet,
      };
      saveMember(updated);
      setMember(updated);
    }
  }

  async function handleDownload() {
    if (!avatarRef.current || busy) return;
    setBusy(true);
    try {
      const blob = await renderCodiCard(avatarRef.current, codi.name, `${import.meta.env.BASE_URL}coder-logo-white.svg`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `codi-${(codi.name || "avatar").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      trackEvent("download");
    } finally {
      setBusy(false);
    }
  }

  function shareUrl() {
    return member ? referralLink(member.email) : window.location.origin + window.location.pathname;
  }

  function handleShare(network: "x" | "linkedin") {
    const url = shareUrl();
    const text = `I just built my own Codi, "${codi.name || "Codi"}", with @coderhq! Build yours:`;
    const href =
      network === "x"
        ? `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`
        : `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
    trackEvent("share", network);
    window.open(href, "_blank", "noopener,width=640,height=640");
  }

  const qrPayload = useMemo(
    () =>
      JSON.stringify({
        e: member?.email || "guest",
        ev: CURRENT_EVENT,
        codi: codi.name,
        t: Date.now(),
      }),
    [member, codi.name],
  );

  return (
    <div className="min-h-screen p-4 md:p-6">
      {/* Header */}
      <header className="flex items-center justify-between mb-6 panel px-5 py-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-foreground text-background grid place-items-center font-mono font-black">
            C▮
          </div>
          <h1
            className="text-2xl md:text-3xl font-black tracking-wider text-glow"
            style={{ fontFamily: "var(--font-display)" }}
          >
            BUILD YOUR OWN CODI
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowAdmin((s) => !s)}
            className="text-xs uppercase tracking-wider px-3 py-1.5 rounded-md bg-secondary hover:bg-secondary/70"
          >
            Mission Control
          </button>
          {member ? (
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-xs text-muted-foreground">Logged in</div>
                <div className="text-sm font-semibold">{member.email}</div>
              </div>
              <button
                onClick={handleLogout}
                className="text-xs px-3 py-1.5 rounded-md bg-destructive/80 hover:bg-destructive"
              >
                Logout
              </button>
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">Not logged in</span>
          )}
        </div>
      </header>

      {showWelcome && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 panel px-8 py-5 neon-glow animate-in fade-in zoom-in">
          <div
            className="text-2xl font-black text-glow"
            style={{ fontFamily: "var(--font-display)", color: "var(--color-veteran)" }}
          >
            WELCOME BACK, COMMANDER
          </div>
          <div className="text-sm text-muted-foreground mt-1">
            Veteran Cape unlocked for your Codi.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr_320px] gap-5">
        {/* LEFT: Builder controls */}
        <aside className="panel p-4 space-y-5">
          <Section title="Name your Codi">
            <input
              value={codi.name}
              onChange={(e) => update("name", e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-input border border-border text-sm"
              placeholder="Captain Pixel"
            />
          </Section>

          <Section title="Select Flag">
            <div className="grid grid-cols-3 gap-2">
              {FLAGS.map((f) => (
                <button
                  key={f}
                  onClick={() => update("flag", f)}
                  className={`p-2 rounded-md text-xs flex flex-col items-center gap-1 border transition ${
                    codi.flag === f
                      ? "bg-primary/20 border-primary neon-glow"
                      : "bg-secondary border-border hover:border-primary/60"
                  }`}
                >
                  <FlagIcon flag={f} width={34} />
                  <span>{f}</span>
                </button>
              ))}
            </div>
          </Section>

          <Section title="Helmet Expression">
            <div className="grid grid-cols-3 gap-2">
              {EXPRESSIONS.map((ex) => (
                <button
                  key={ex}
                  onClick={() => update("expression", ex)}
                  className={`py-3 rounded-md font-mono text-sm border transition ${
                    codi.expression === ex
                      ? "bg-primary/20 border-primary text-glow"
                      : "bg-secondary border-border hover:border-primary/60"
                  }`}
                >
                  {ex}
                </button>
              ))}
            </div>
          </Section>

          <Section title="Color Palette">
            <label className="text-xs text-muted-foreground">Main body</label>
            <input
              type="color"
              value={codi.bodyColor}
              onChange={(e) => update("bodyColor", e.target.value)}
              className="w-full h-10 rounded-md bg-input border border-border cursor-pointer"
            />
            <label className="text-xs text-muted-foreground mt-2 block">Helmet trim</label>
            <input
              type="color"
              value={codi.trimColor}
              onChange={(e) => update("trimColor", e.target.value)}
              className="w-full h-10 rounded-md bg-input border border-border cursor-pointer"
            />
            <label className="text-xs text-muted-foreground mt-2 block">Preset</label>
            <select
              value={codi.preset}
              onChange={(e) => applyPreset(e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-input border border-border text-sm"
            >
              {Object.keys(PRESETS).map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </Section>
        </aside>

        {/* CENTER: Preview + share */}
        <main className="space-y-5">
          <div className="panel p-6">
            <div className="text-center mb-4">
              <div className="inline-block px-6 py-2 rounded-md bg-secondary/60 border border-panel-border">
                <div className="text-xs text-muted-foreground tracking-widest">MY CODI:</div>
                <div
                  className="text-3xl font-black text-glow"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {codi.name || "Unnamed"}
                </div>
              </div>
            </div>
            <div
              className="rounded-lg p-8 relative overflow-hidden"
              style={{
                background:
                  "radial-gradient(ellipse at center, oklch(0.3 0.08 240) 0%, oklch(0.15 0.05 260) 70%)",
                minHeight: 380,
              }}
            >
              <CodiAvatar
                ref={avatarRef}
                codi={codi}
                cape={member?.cape}
                helmet={member?.helmet}
                size={280}
              />
              {member && (
                <div className="absolute top-3 right-3 flex flex-col gap-1 items-end">
                  {member.cape === "veteran" && (
                    <Badge color="var(--color-veteran)">⭐ VETERAN</Badge>
                  )}
                  {member.cape === "champion" && (
                    <Badge color="var(--color-champion)">🏆 CHAMPION</Badge>
                  )}
                  {member.helmet === "neon" && <Badge color="var(--color-neon)">NEON VISOR</Badge>}
                </div>
              )}
            </div>
          </div>

          <div className="panel p-5">
            <h3 className="text-sm tracking-widest text-muted-foreground mb-3">
              DOWNLOAD & SHARE
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleDownload}
                disabled={busy}
                className="px-4 py-2 rounded-md bg-primary text-primary-foreground font-semibold text-sm disabled:opacity-60"
              >
                {busy ? "Rendering…" : "⬇ Download PNG"}
              </button>
              <button onClick={() => handleShare("x")} className="px-4 py-2 rounded-md bg-secondary hover:bg-secondary/70 text-sm">
                Share to X
              </button>
              <button onClick={() => handleShare("linkedin")} className="px-4 py-2 rounded-md bg-secondary hover:bg-secondary/70 text-sm">
                Share to LinkedIn
              </button>
              {member && (
                <input
                  readOnly
                  value={referralLink(member.email)}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 min-w-[220px] px-3 py-2 rounded-md bg-input border border-border text-xs font-mono"
                />
              )}
            </div>
          </div>
        </main>

        {/* RIGHT: Stages + perks */}
        <aside className="space-y-5">
          {!member ? (
            <div className="panel p-5">
              <div className="text-xs text-muted-foreground tracking-widest">STAGE 1:</div>
              <h3
                className="text-xl font-black mb-2"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Log in to your Codi
              </h3>
              <p className="text-sm text-muted-foreground mb-3">
                Returning member? Sign in to unlock your veteran perks.
              </p>
              <form onSubmit={handleLogin} className="space-y-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@coder.com"
                  className="w-full px-3 py-2 rounded-md bg-input border border-border text-sm"
                />
                <button className="w-full py-2 rounded-md bg-primary text-primary-foreground font-semibold text-sm">
                  Continue
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail("github@coder.com");
                    setTimeout(
                      () =>
                        document
                          .querySelector("form")
                          ?.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true })),
                      0,
                    );
                  }}
                  className="w-full py-2 rounded-md bg-secondary text-sm"
                >
                  Continue with GitHub (mock)
                </button>
              </form>
              <p className="text-[10px] text-muted-foreground mt-3">
                Signed up at a past event? Sign in with the same email to unlock the Veteran Cape.
              </p>
            </div>
          ) : (
            <div className="panel p-5">
              <div className="text-xs text-muted-foreground tracking-widest">PERKS STATUS</div>
              <h3
                className="text-xl font-black mb-3"
                style={{ fontFamily: "var(--font-display)" }}
              >
                CODI LEVEL {tier}
              </h3>
              <ul className="space-y-2 text-sm">
                <PerkRow on={tier >= 1} label="Digital Codi + 'I Joined' post" />
                <PerkRow on={tier >= 2} label="Neon Visor + Codi enamel pin" />
                <PerkRow on={tier >= 3} label="Champion Glow + Founding Member tee" />
              </ul>
              <div className="mt-3 text-xs text-muted-foreground">
                Events attended: {member.events.join(", ")}
              </div>
            </div>
          )}

          <div
            className="panel p-5"
            style={{ borderColor: "var(--color-accent)" }}
          >
            <div className="text-xs tracking-widest" style={{ color: "var(--color-accent)" }}>
              STAGE 2: FINAL STEP
            </div>
            <h3
              className="text-xl font-black mb-3"
              style={{ fontFamily: "var(--font-display)" }}
            >
              INSTALL CODER
            </h3>
            {!installed ? (
              <button
                onClick={handleInstall}
                className="w-full py-3 rounded-md font-bold neon-glow"
                style={{
                  background: "var(--color-neon)",
                  color: "var(--color-neon-foreground)",
                }}
              >
                INSTALL CODER
              </button>
            ) : (
              <div className="space-y-3">
                <div className="text-center text-sm">
                  ✓ Coder Installed — Show this QR at the booth for your sticker!
                </div>
                <div className="bg-white p-3 rounded-md mx-auto w-fit">
                  <QRCodeSVG value={qrPayload} size={160} />
                </div>
                <div className="text-[10px] text-center text-muted-foreground font-mono break-all">
                  {qrPayload}
                </div>
              </div>
            )}
          </div>

          <div className="panel p-5">
            <h3 className="text-sm font-bold mb-2">Coder News</h3>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li>• KubeCon 2026 — Codi booth #B12, free swag all week</li>
              <li>• New: Veteran Capes for repeat attendees</li>
              <li>• Champion tier launches with the new Coder release</li>
            </ul>
          </div>
        </aside>
      </div>

      {showAdmin && <AdminPanel onClose={() => setShowAdmin(false)} />}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs tracking-widest text-muted-foreground mb-2">
        {title.toUpperCase()}
      </h3>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function PerkRow({ on, label }: { on: boolean; label: string }) {
  return (
    <li className={`flex items-center gap-2 ${on ? "" : "opacity-40"}`}>
      <span
        className={`w-5 h-5 rounded grid place-items-center text-xs ${on ? "bg-neon text-neon-foreground" : "bg-secondary"}`}
      >
        {on ? "✓" : "•"}
      </span>
      <span>{label}</span>
    </li>
  );
}

function Badge({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span
      className="px-2 py-1 rounded text-[10px] font-black tracking-wider"
      style={{ background: color, color: "#0a0a14" }}
    >
      {children}
    </span>
  );
}

function AdminPanel({ onClose }: { onClose: () => void }) {
  const a = loadAnalytics();
  const members = Object.values(loadMembers());
  const repeats = members.filter((m) => m.events.length > 1).length;
  const newAcq = members.filter((m) => m.events.length === 1).length;
  const conv = a.installClicks ? Math.round((a.downloads / a.installClicks) * 100) : 0;
  const topFlag =
    Object.entries(a.flagPicks).sort((x, y) => y[1] - x[1])[0]?.[0] || "—";

  return (
    <div
      className="fixed inset-0 z-40 grid place-items-center p-6"
      style={{ background: "rgba(0,0,0,0.7)" }}
      onClick={onClose}
    >
      <div
        className="panel p-6 max-w-2xl w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-start mb-4">
          <div>
            <div className="text-xs text-muted-foreground tracking-widest">
              ADMIN — MISSION CONTROL
            </div>
            <h2
              className="text-2xl font-black"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Event Analytics
            </h2>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            ✕
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <Stat label="Members" value={members.length} />
          <Stat label="New (this event)" value={newAcq} />
          <Stat label="Repeat attendees" value={repeats} />
          <Stat label="Install → Download" value={`${conv}%`} />
        </div>
        <div className="grid grid-cols-3 gap-3 mb-4">
          <Stat label="Install clicks" value={a.installClicks} />
          <Stat label="Downloads" value={a.downloads} />
          <Stat label="Shares" value={a.shares} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="bg-secondary/40 rounded-md p-3">
            <div className="text-xs text-muted-foreground mb-2">Flag Heatmap</div>
            {Object.entries(a.flagPicks).length === 0 && (
              <div className="text-xs">No data yet.</div>
            )}
            {Object.entries(a.flagPicks)
              .sort((x, y) => y[1] - x[1])
              .map(([f, n]) => (
                <div key={f} className="flex items-center gap-2 text-xs mb-1">
                  <span className="w-16">{f}</span>
                  <div
                    className="h-2 rounded bg-primary"
                    style={{ width: `${n * 16}px`, maxWidth: "100%" }}
                  />
                  <span className="text-muted-foreground">{n}</span>
                </div>
              ))}
            <div className="mt-2 text-xs">
              Top flag: <strong>{topFlag}</strong>
            </div>
          </div>
          <div className="bg-secondary/40 rounded-md p-3">
            <div className="text-xs text-muted-foreground mb-2">Event Signups</div>
            {Object.entries(a.eventSignups).map(([ev, n]) => (
              <div key={ev} className="text-xs flex justify-between">
                <span>{ev}</span>
                <span>{n}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between text-[10px] text-muted-foreground">
          <span>Data is stored in this browser only.</span>
          <button
            onClick={() => {
              if (confirm("Reset all members and analytics on this device?")) {
                resetAll();
                window.location.reload();
              }
            }}
            className="px-3 py-1.5 rounded-md bg-destructive/80 hover:bg-destructive text-foreground"
          >
            Reset local data
          </button>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-secondary/40 rounded-md p-3">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
        {label}
      </div>
      <div
        className="text-2xl font-black text-glow"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {value}
      </div>
    </div>
  );
}
