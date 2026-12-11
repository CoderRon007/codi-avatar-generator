import { forwardRef, useId } from "react";
import type { Cape, Codi, Helmet } from "@/lib/codi-store";

/* ------------------------------------------------------------------------- */
/* Flags: drawn as SVG (not emoji) so they render the same on every OS and   */
/* survive PNG export. Each flag is drawn in a 30x20 box.                     */
/* ------------------------------------------------------------------------- */

function FlagArt({ flag }: { flag: string }) {
  switch (flag) {
    case "USA":
      return (
        <>
          <rect width="30" height="20" fill="#fff" />
          {Array.from({ length: 7 }).map((_, i) => (
            <rect key={i} y={(i * 2 * 20) / 13} width="30" height={20 / 13} fill="#b22234" />
          ))}
          <rect width="12" height={(20 / 13) * 7} fill="#3c3b6e" />
          {[2, 5, 8, 11].flatMap((x, i) =>
            [2.2, 5.4, 8.6].map((y) => (
              <circle key={`${x}-${y}`} cx={x - (i % 2 ? 0 : 0.6)} cy={y} r="0.7" fill="#fff" />
            )),
          )}
        </>
      );
    case "EU":
      return (
        <>
          <rect width="30" height="20" fill="#003399" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return <circle key={i} cx={15 + Math.cos(a) * 6} cy={10 + Math.sin(a) * 6} r="0.95" fill="#ffcc00" />;
          })}
        </>
      );
    case "Japan":
      return (
        <>
          <rect width="30" height="20" fill="#fff" />
          <circle cx="15" cy="10" r="6" fill="#bc002d" />
        </>
      );
    case "India":
      return (
        <>
          <rect width="30" height="6.67" fill="#ff9933" />
          <rect y="6.67" width="30" height="6.67" fill="#fff" />
          <rect y="13.33" width="30" height="6.67" fill="#138808" />
          <circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" strokeWidth="0.7" />
          <circle cx="15" cy="10" r="0.6" fill="#000080" />
        </>
      );
    case "Nigeria":
      return (
        <>
          <rect width="10" height="20" fill="#008751" />
          <rect x="10" width="10" height="20" fill="#fff" />
          <rect x="20" width="10" height="20" fill="#008751" />
        </>
      );
    case "UK":
      return (
        <>
          <rect width="30" height="20" fill="#012169" />
          <path d="M0,0 L30,20 M30,0 L0,20" stroke="#fff" strokeWidth="4" />
          <path d="M0,0 L30,20 M30,0 L0,20" stroke="#c8102e" strokeWidth="1.4" />
          <path d="M15,0 V20 M0,10 H30" stroke="#fff" strokeWidth="6" />
          <path d="M15,0 V20 M0,10 H30" stroke="#c8102e" strokeWidth="3.4" />
        </>
      );
    case "Brazil":
      return (
        <>
          <rect width="30" height="20" fill="#009c3b" />
          <polygon points="15,2.5 27.5,10 15,17.5 2.5,10" fill="#ffdf00" />
          <circle cx="15" cy="10" r="4.4" fill="#002776" />
          <path d="M10.8,9.2 Q15,7.6 19.2,10.6" stroke="#fff" strokeWidth="0.7" fill="none" />
        </>
      );
    case "Germany":
      return (
        <>
          <rect width="30" height="6.67" fill="#000" />
          <rect y="6.67" width="30" height="6.67" fill="#dd0000" />
          <rect y="13.33" width="30" height="6.67" fill="#ffce00" />
        </>
      );
    case "Codi":
    default:
      return (
        <>
          <rect width="30" height="20" fill="#0b0b16" />
          <text x="9.5" y="14.6" fontFamily="ui-monospace, Menlo, monospace" fontWeight="700" fontSize="12" fill="#fff">
            C
          </text>
          <rect x="17" y="5.4" width="3.6" height="9.4" fill="#00f0ff" />
        </>
      );
  }
}

/** A flag as a standalone inline SVG (used by the flag picker buttons). */
export function FlagIcon({ flag, width = 36 }: { flag: string; width?: number }) {
  const clip = useId();
  return (
    <svg width={width} height={(width * 2) / 3} viewBox="0 0 30 20" aria-hidden="true">
      <clipPath id={clip}>
        <rect width="30" height="20" rx="2.5" />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <FlagArt flag={flag} />
      </g>
      <rect width="30" height="20" rx="2.5" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="0.6" />
    </svg>
  );
}

/* ------------------------------------------------------------------------- */
/* Codi                                                                      */
/* ------------------------------------------------------------------------- */

const NEON = "#2ef2ff";

function shade(hex: string, amt: number) {
  // amt -1..1: darken (<0) or lighten (>0) a #rrggbb color
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) =>
    Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt),
  );
  return `#${ch.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

export type CodiAvatarProps = {
  codi: Codi;
  cape?: Cape;
  helmet?: Helmet;
  size?: number;
  /** Disable float/blink animation (used for export). */
  still?: boolean;
  className?: string;
};

export const CodiAvatar = forwardRef<SVGSVGElement, CodiAvatarProps>(function CodiAvatar(
  { codi, cape = null, helmet = null, size = 280, still = false, className = "" },
  ref,
) {
  const uid = useId().replace(/:/g, "");
  const id = (s: string) => `${s}-${uid}`;
  const body = codi.bodyColor;
  const trim = codi.trimColor;
  const bodyDark = shade(body, -0.18);
  const trimDark = shade(trim, -0.25);
  const neon = helmet === "neon";
  const visorText = neon ? NEON : "#7ef9ff";

  const capeFill =
    cape === "champion" ? `url(#${id("cape-champ")})` : cape === "veteran" ? `url(#${id("cape-vet")})` : null;

  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 360"
      width={size}
      height={(size * 360) / 300}
      role="img"
      aria-label={`${codi.name || "Codi"} avatar`}
      className={`block mx-auto ${className}`}
    >
      <defs>
        <linearGradient id={id("body")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={shade(body, 0.12)} />
          <stop offset="1" stopColor={bodyDark} />
        </linearGradient>
        <linearGradient id={id("visor")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b1b3a" />
          <stop offset="1" stopColor="#05050f" />
        </linearGradient>
        <linearGradient id={id("cape-vet")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd66b" />
          <stop offset="1" stopColor="#c9861a" />
        </linearGradient>
        <linearGradient id={id("cape-champ")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff5ccf" />
          <stop offset="1" stopColor="#7b3cff" />
        </linearGradient>
        <radialGradient id={id("aura")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff5ccf" stopOpacity="0.55" />
          <stop offset="1" stopColor="#7b3cff" stopOpacity="0" />
        </radialGradient>
        <filter id={id("glow")} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <clipPath id={id("flag")}>
          <rect width="30" height="20" rx="2.5" />
        </clipPath>
      </defs>

      {/* ground shadow */}
      <ellipse cx="150" cy="346" rx="74" ry="9" fill="#000" opacity="0.35" />

      <g className={still ? "" : "codi-float"}>
        {/* champion aura */}
        {cape === "champion" && <circle cx="150" cy="190" r="150" fill={`url(#${id("aura")})`} />}

        {/* cape */}
        {capeFill && (
          <path
            d="M104,178 C90,230 70,280 62,330 Q84,318 104,330 Q126,318 150,332 Q174,318 196,330 Q216,318 238,330 C230,280 210,230 196,178 Z"
            fill={capeFill}
            stroke={cape === "champion" ? "#ffb3ec" : "#fff1c2"}
            strokeOpacity="0.5"
            strokeWidth="2"
            filter={cape === "champion" ? `url(#${id("glow")})` : undefined}
          />
        )}

        {/* antenna */}
        <line x1="150" y1="42" x2="150" y2="20" stroke={trimDark} strokeWidth="5" strokeLinecap="round" />
        <circle cx="150" cy="16" r="8" fill={neon ? NEON : trim} className={still ? "" : "codi-blink"} filter={neon ? `url(#${id("glow")})` : undefined} />

        {/* legs + boots */}
        <rect x="110" y="268" width="34" height="52" rx="12" fill={`url(#${id("body")})`} />
        <rect x="156" y="268" width="34" height="52" rx="12" fill={`url(#${id("body")})`} />
        <rect x="102" y="312" width="46" height="24" rx="11" fill={trim} />
        <rect x="152" y="312" width="46" height="24" rx="11" fill={trim} />

        {/* arms + hands */}
        <g transform="rotate(10 78 186)">
          <rect x="62" y="180" width="32" height="80" rx="16" fill={`url(#${id("body")})`} />
          {/* flag patch on the shoulder */}
          <g transform="translate(65 196) scale(0.87)">
            <g clipPath={`url(#${id("flag")})`}>
              <FlagArt flag={codi.flag} />
            </g>
            <rect width="30" height="20" rx="2.5" fill="none" stroke={trimDark} strokeWidth="1.2" />
          </g>
          <circle cx="78" cy="266" r="16" fill={trim} />
        </g>
        <g transform="rotate(-10 222 186)">
          <rect x="206" y="180" width="32" height="80" rx="16" fill={`url(#${id("body")})`} />
          <circle cx="222" cy="266" r="16" fill={trim} />
        </g>

        {/* torso */}
        <rect x="96" y="172" width="108" height="104" rx="30" fill={`url(#${id("body")})`} stroke={trimDark} strokeOpacity="0.35" strokeWidth="2" />
        <rect x="96" y="248" width="108" height="10" fill={trim} />
        {/* chest console with the Coder "C + cursor" mark */}
        <rect x="120" y="192" width="60" height="44" rx="10" fill="#10102a" stroke={trim} strokeWidth="3" />
        <text x="134" y="224" fontFamily="ui-monospace, Menlo, monospace" fontWeight="800" fontSize="26" fill="#fff">
          C
        </text>
        <rect x="154" y="204" width="9" height="22" fill={neon ? NEON : "#7ef9ff"} className={still ? "" : "codi-blink"} />

        {/* neck */}
        <rect x="128" y="160" width="44" height="16" rx="6" fill={trimDark} />

        {/* helmet */}
        <circle cx="66" cy="104" r="15" fill={trim} />
        <circle cx="234" cy="104" r="15" fill={trim} />
        <rect x="70" y="40" width="160" height="128" rx="56" fill={`url(#${id("body")})`} stroke={trim} strokeWidth="8" />
        {/* visor */}
        <rect
          x="92"
          y="62"
          width="116"
          height="84"
          rx="32"
          fill={`url(#${id("visor")})`}
          stroke={neon ? NEON : trimDark}
          strokeWidth={neon ? 3.5 : 2}
          filter={neon ? `url(#${id("glow")})` : undefined}
        />
        <path d="M106,80 Q116,70 132,70" stroke="#fff" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" fill="none" />
        <text
          x="150"
          y="104"
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="ui-monospace, 'JetBrains Mono', Menlo, Consolas, monospace"
          fontWeight="700"
          fontSize={codi.expression.length > 2 ? 30 : 36}
          fill={visorText}
          filter={`url(#${id("glow")})`}
        >
          {codi.expression}
        </text>
      </g>
    </svg>
  );
});

/* ------------------------------------------------------------------------- */
/* PNG export                                                                */
/* ------------------------------------------------------------------------- */

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Render a share card (1080x1080) from the live avatar SVG and return it as a
 * PNG Blob. Works fully client-side; nothing is uploaded.
 */
export async function renderCodiCard(svg: SVGSVGElement, name: string, logoUrl?: string): Promise<Blob> {
  const W = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = W;
  const ctx = canvas.getContext("2d")!;

  // background
  const bg = ctx.createRadialGradient(W / 2, W / 2, 60, W / 2, W / 2, W * 0.75);
  bg.addColorStop(0, "#1d2a4f");
  bg.addColorStop(1, "#0a0b1c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, W);
  // stars
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  for (let i = 0; i < 90; i++) {
    const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * W;
    const y = (Math.cos(i * 37.3) * 0.5 + 0.5) * W;
    ctx.beginPath();
    ctx.arc(x, y, (i % 3) + 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // avatar
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("width", "600");
  clone.setAttribute("height", "720");
  clone.querySelectorAll(".codi-float,.codi-blink").forEach((el) => el.removeAttribute("class"));
  const xml = new XMLSerializer().serializeToString(clone);
  const svgUrl = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = await loadImage(svgUrl);
    ctx.drawImage(img, (W - 600) / 2, 220, 600, 720);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }

  // title
  await document.fonts?.ready;
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(200,210,255,0.75)";
  ctx.font = "600 30px Inter, system-ui, sans-serif";
  ctx.fillText("MY CODI", W / 2, 96);
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(46,242,255,0.6)";
  ctx.shadowBlur = 24;
  let fontSize = 76;
  const label = (name || "Unnamed").toUpperCase();
  do {
    ctx.font = `900 ${fontSize}px Orbitron, Inter, system-ui, sans-serif`;
    fontSize -= 4;
  } while (ctx.measureText(label).width > W - 120 && fontSize > 30);
  ctx.fillText(label, W / 2, 180);
  ctx.shadowBlur = 0;

  // footer
  if (logoUrl) {
    try {
      const logo = await loadImage(logoUrl);
      const lw = 190;
      const lh = (logo.height / logo.width) * lw || 40;
      ctx.globalAlpha = 0.9;
      ctx.drawImage(logo, (W - lw) / 2, W - 40 - lh, lw, lh);
      ctx.globalAlpha = 1;
    } catch {
      /* logo optional */
    }
  }

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG export failed"))), "image/png"),
  );
}
