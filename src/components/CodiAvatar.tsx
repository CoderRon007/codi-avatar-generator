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
/* Codi: the pixel-art community astronaut                                   */
/* Drawn on a 44x48 cell grid. bodyColor = suit, trimColor = visor frame and  */
/* accents. Expressions render as pixel glyphs on the helmet screen.          */
/* ------------------------------------------------------------------------- */

const NEON = "#2ef2ff";
const CELL = 8;
const GRID_W = 42; // visible width; the drawing starts at cell 3
const GRID_H = 48;
export const CODI_VIEWBOX = { w: GRID_W * CELL, h: GRID_H * CELL };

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

function luminance(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return 1;
  const n = parseInt(m[1], 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

// 3x5 pixel font for helmet expressions
const FONT: Record<string, string[]> = {
  ">": ["X..", ".X.", "..X", ".X.", "X.."],
  "<": ["..X", ".X.", "X..", ".X.", "..X"],
  "-": ["...", "...", "XXX", "...", "..."],
  _: ["...", "...", "...", "...", "XXX"],
  ":": ["...", ".X.", "...", ".X.", "..."],
  ")": ["X..", ".X.", ".X.", ".X.", "X.."],
  "(": ["..X", ".X.", ".X.", ".X.", "..X"],
  "^": ["...", ".X.", "X.X", "...", "..."],
  o: ["...", "XXX", "X.X", "XXX", "..."],
  "0": ["XXX", "X.X", "X.X", "X.X", "XXX"],
  ".": ["...", "...", "...", "...", ".X."],
  p: ["XX.", "X.X", "XX.", "X..", "X.."],
  " ": ["...", "...", "...", "...", "..."],
};

function glyphCells(text: string): Array<[number, number]> {
  const chars = [...text.toLowerCase()].slice(0, 3);
  const width = chars.length * 4 - 1;
  const ox = 11 + Math.floor((14 - width) / 2);
  const oy = 7;
  const cells: Array<[number, number]> = [];
  chars.forEach((ch, i) => {
    const g = FONT[ch] ?? FONT[" "];
    g.forEach((row, y) =>
      [...row].forEach((px, x) => {
        if (px === "X") cells.push([ox + i * 4 + x, oy + y]);
      }),
    );
  });
  return cells;
}

type R = [x: number, y: number, w: number, h: number];

export type CodiAvatarProps = {
  codi: Codi;
  cape?: Cape;
  helmet?: Helmet;
  size?: number;
  /** Disable float animation (used for export). */
  still?: boolean;
  className?: string;
};

export const CodiAvatar = forwardRef<SVGSVGElement, CodiAvatarProps>(function CodiAvatar(
  { codi, cape = null, helmet = null, size = 280, still = false, className = "" },
  ref,
) {
  const uid = useId().replace(/:/g, "");
  const id = (s: string) => `${s}-${uid}`;
  const dark = luminance(codi.bodyColor) < 0.35;
  const W = codi.bodyColor; // suit
  const S = shade(W, dark ? 0.18 : -0.16); // suit shade (neck, legs, edges)
  const T = codi.trimColor; // visor frame, accents
  const L = shade(T, 0.45); // light trim (cuffs, glyphs)
  const neon = helmet === "neon";
  const glyph = neon ? NEON : L;
  const frame = neon ? NEON : T;
  const capeA = cape === "champion" ? "#e44ccf" : "#f2b84b";
  const capeB = cape === "champion" ? "#8a3cff" : "#c9861a";

  const px = (r: R, fill: string, key?: string | number, extra?: Record<string, unknown>) => (
    <rect key={key} x={r[0] * CELL} y={r[1] * CELL} width={r[2] * CELL} height={r[3] * CELL} fill={fill} {...extra} />
  );
  const many = (rs: R[], fill: string, prefix: string) => rs.map((r, i) => px(r, fill, `${prefix}${i}`));

  // chest panel: 3x3 colored pixels
  const chest: Array<[number, number, string]> = [
    [15, 23, L], [17, 23, T], [19, 23, "#1f8a83"],
    [15, 25, "#2e4a7a"], [17, 25, shade(T, 0.65)], [19, 25, "#8fe3ee"],
    [15, 27, "#8fe3ee"], [17, 27, "#1f8a83"], [19, 27, T],
  ];

  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`${3 * CELL} 0 ${CODI_VIEWBOX.w} ${CODI_VIEWBOX.h}`}
      width={size}
      height={(size * CODI_VIEWBOX.h) / CODI_VIEWBOX.w}
      role="img"
      aria-label={`${codi.name || "Codi"} avatar`}
      className={`block mx-auto ${className}`}
      shapeRendering="crispEdges"
    >
      <defs>
        <radialGradient id={id("aura")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff5ccf" stopOpacity="0.5" />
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
          <rect width="30" height="20" />
        </clipPath>
      </defs>

      {/* ground shadow */}
      <ellipse cx={21 * CELL} cy={45.5 * CELL} rx={15 * CELL} ry={1.2 * CELL} fill="#000" opacity="0.35" shapeRendering="auto" />

      <g className={still ? "" : "codi-float"}>
        {cape === "champion" && (
          <circle cx={18 * CELL} cy={24 * CELL} r={22 * CELL} fill={`url(#${id("aura")})`} shapeRendering="auto" />
        )}

        {/* cape (behind the suit) */}
        {cape && (
          <g filter={cape === "champion" ? `url(#${id("glow")})` : undefined}>
            {many([[9, 20, 18, 2], [8, 22, 20, 8], [7, 30, 22, 9], [7, 39, 4, 1], [13, 39, 4, 1], [19, 39, 4, 1], [25, 39, 4, 1]], capeA, "ca")}
            {many([[7, 30, 2, 9], [27, 30, 2, 9], [8, 22, 1, 8]], capeB, "cb")}
          </g>
        )}

        {/* flag pole + flag */}
        {px([33, 3, 1, 41], "#d9d9e3", "pole")}
        <g transform={`translate(${34 * CELL} ${3 * CELL}) scale(${(9 * CELL) / 30} ${(6 * CELL) / 20})`}>
          <g clipPath={`url(#${id("flag")})`}>
            <FlagArt flag={codi.flag} />
          </g>
        </g>
        {px([34, 3, 9, 6], "none", "flag-b", { stroke: "#0b0b16", strokeOpacity: 0.35, strokeWidth: 2 })}

        {/* legs + boots */}
        {many([[11, 33, 6, 8], [19, 33, 6, 8]], S, "leg")}
        {many([[12, 36, 4, 1], [20, 36, 4, 1]], W, "knee")}
        {many([[10, 41, 7, 3], [19, 41, 7, 3]], W, "boot")}
        {many([[16, 41, 1, 3], [25, 41, 1, 3]], L, "boot-s")}

        {/* torso */}
        {many([[11, 20, 14, 1], [10, 21, 16, 11], [11, 32, 14, 1]], W, "torso")}
        {many([[10, 21, 1, 11]], S, "torso-s")}
        {chest.map(([x, y, c], i) => px([x, y, 1, 1], c, `chest${i}`))}

        {/* left arm (hanging) */}
        {many([[6, 21, 4, 9], [6, 32, 4, 2]], W, "la")}
        {many([[6, 21, 1, 9]], S, "la-s")}
        {many([[5, 30, 5, 2]], L, "la-c")}

        {/* right arm (raised, holding the flag) */}
        {many([[26, 21, 4, 4], [29, 17, 3, 8]], W, "ra")}
        {many([[29, 17, 1, 8]], S, "ra-s")}
        {many([[28, 15, 5, 2]], L, "ra-c")}
        {many([[30, 12, 5, 3]], W, "fist")}

        {/* neck */}
        {many([[12, 18, 12, 2]], S, "neck")}

        {/* helmet */}
        {many([[6, 8, 2, 5], [28, 8, 2, 5]], S, "ear")}
        {many([[11, 1, 14, 1], [9, 2, 18, 1], [8, 3, 20, 13], [9, 16, 18, 1], [11, 17, 14, 1]], W, "helm")}
        {many([[8, 3, 1, 13], [9, 16, 2, 1]], S, "helm-s")}
        {/* visor frame + screen */}
        <g filter={neon ? `url(#${id("glow")})` : undefined}>{px([10, 4, 16, 11], frame, "frame")}</g>
        {px([11, 5, 14, 9], "#05050c", "screen")}
        <g filter={neon ? `url(#${id("glow")})` : undefined}>
          {glyphCells(codi.expression).map(([x, y], i) => px([x, y, 1, 1], glyph, `g${i}`))}
        </g>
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
  const AW = 640;
  const AH = Math.round((AW * CODI_VIEWBOX.h) / CODI_VIEWBOX.w);
  clone.setAttribute("width", String(AW));
  clone.setAttribute("height", String(AH));
  clone.querySelectorAll(".codi-float,.codi-blink").forEach((el) => el.removeAttribute("class"));
  const xml = new XMLSerializer().serializeToString(clone);
  const svgUrl = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = await loadImage(svgUrl);
    ctx.drawImage(img, (W - AW) / 2, 236, AW, AH);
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
