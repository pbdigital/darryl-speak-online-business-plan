"use client";

import { useState, useCallback } from "react";
import { Download, Check, Monitor, Smartphone, Sparkles } from "lucide-react";
import { CURRENT_PLAN_YEAR } from "@/lib/constants";

type StarStyle = "outline" | "filled" | null;

const WALLPAPER_OPTIONS: { id: number; src: string; alt: string; stars: StarStyle }[] = [
  { id: 1, src: "/images/wallpapers/wallpaper-1.png", alt: "Dark navy with star outline", stars: "outline" },
  { id: 2, src: "/images/wallpapers/wallpaper-2.png", alt: "Navy gradient with stars", stars: "filled" },
  { id: 3, src: "/images/wallpapers/wallpaper-3.png", alt: "Navy with circle pattern", stars: null },
  { id: 4, src: "/images/wallpapers/wallpaper-4.png", alt: "Blue with top star", stars: "outline" },
  { id: 5, src: "/images/wallpapers/wallpaper-5.png", alt: "Medium blue with large star", stars: "filled" },
  { id: 6, src: "/images/wallpapers/wallpaper-6.png", alt: "Light blue gradient", stars: null },
];

type WallpaperFormat = "phone" | "desktop";

interface MantraWallpaperProps {
  mantra: string;
}

// Phone wallpaper dimensions (iPhone 14 Pro Max ratio)
const PHONE = { width: 1170, height: 2532 };
// Desktop wallpaper dimensions (16:9, sharp on most laptop and desktop screens)
const DESKTOP = { width: 2560, height: 1440 };
const LOGO_SRC = "/dds-logo-white.png";

// Where the desktop sparkles sit, as fractions of the width and height; size is a fraction of the height.
const DESKTOP_STARS = [
  { x: 0.1, y: 0.27, size: 0.11 },
  { x: 0.9, y: 0.73, size: 0.13 },
];
const STAR_FILL = "#a9c3dc";
const STAR_STROKE = "rgba(255, 255, 255, 0.75)";
// A four-pointed sparkle drawn in a -1..1 box, shared by the preview and the download.
const SPARKLE_PATH = "M0,-1 Q0.1,-0.1 1,0 Q0.1,0.1 0,1 Q-0.1,0.1 -1,0 Q-0.1,-0.1 0,-1 Z";

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });

/** Splits the mantra into lines that fit, shrinking the type until the longest word fits too. */
function layoutMantra(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number
): { lines: string[]; fontSize: number } {
  const words = text.toUpperCase().split(/\s+/).filter(Boolean);
  let fontSize = startSize;
  const setFont = () => (ctx.font = `900 italic ${fontSize}px system-ui, -apple-system, sans-serif`);
  setFont();
  while (fontSize > 24 && words.some((word) => ctx.measureText(word).width > maxWidth)) {
    fontSize -= 4;
    setFont();
  }

  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return { lines, fontSize };
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  style: Exclude<StarStyle, null>
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(radius, radius);
  const path = new Path2D(SPARKLE_PATH);
  if (style === "filled") {
    ctx.fillStyle = STAR_FILL;
    ctx.fill(path);
  } else {
    ctx.strokeStyle = STAR_STROKE;
    ctx.lineWidth = 3 / radius;
    ctx.stroke(path);
  }
  ctx.restore();
}

export function MantraWallpaper({ mantra }: MantraWallpaperProps) {
  const [selectedWallpaper, setSelectedWallpaper] = useState(1);
  const [format, setFormat] = useState<WallpaperFormat>("phone");
  const [isDownloading, setIsDownloading] = useState(false);

  const drawWallpaper = useCallback(
    async (canvas: HTMLCanvasElement): Promise<void> => {
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not get canvas context");

      const option = WALLPAPER_OPTIONS.find((w) => w.id === selectedWallpaper);
      if (!option) throw new Error("No wallpaper selected");

      const size = format === "phone" ? PHONE : DESKTOP;
      canvas.width = size.width;
      canvas.height = size.height;

      const background = await loadImage(option.src);

      if (format === "phone") {
        // The phone backgrounds are drawn for this shape, logo and sparkles included.
        ctx.drawImage(background, 0, 0, size.width, size.height);
      } else {
        // Take a band from the middle of the phone background, clear of its sparkles and logo,
        // then add the sparkles and logo back in desktop positions.
        const bandHeight = (background.width * size.height) / size.width;
        const bandTop = (background.height - bandHeight) / 2;
        ctx.drawImage(background, 0, bandTop, background.width, bandHeight, 0, 0, size.width, size.height);

        if (option.stars) {
          for (const star of DESKTOP_STARS) {
            drawSparkle(ctx, star.x * size.width, star.y * size.height, star.size * size.height, option.stars);
          }
        }

        const logo = await loadImage(LOGO_SRC);
        const logoWidth = 320;
        const logoHeight = (logo.height / logo.width) * logoWidth;
        ctx.drawImage(logo, (size.width - logoWidth) / 2, size.height - 110 - logoHeight, logoWidth, logoHeight);
      }

      if (mantra) {
        const maxWidth = format === "phone" ? size.width - 100 : size.width - 480;
        const { lines, fontSize } = layoutMantra(ctx, mantra, maxWidth, format === "phone" ? 72 : 180);
        const lineHeight = fontSize * 1.2;

        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
        ctx.shadowBlur = 8;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 4;

        const startY = (size.height - lines.length * lineHeight) / 2 + lineHeight / 2;
        lines.forEach((line, index) => {
          ctx.fillText(line, size.width / 2, startY + index * lineHeight);
        });
      }
    },
    [selectedWallpaper, mantra, format]
  );

  const handleDownload = async () => {
    if (isDownloading) return;

    setIsDownloading(true);
    try {
      const canvas = document.createElement("canvas");
      await drawWallpaper(canvas);

      const slug = mantra.toLowerCase().trim().replace(/\s+/g, "-") || "wallpaper";
      const link = document.createElement("a");
      link.download = `my-${CURRENT_PLAN_YEAR}-mantra-${slug}-${format}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (error) {
      console.error("Failed to download wallpaper:", error);
    } finally {
      setIsDownloading(false);
    }
  };

  const selectedOption = WALLPAPER_OPTIONS.find((w) => w.id === selectedWallpaper);

  return (
    <div className="mb-12 overflow-hidden rounded-2xl border border-slate-100 bg-gradient-to-br from-slate-50 to-white p-6 shadow-sm">
      {/* Bonus badge */}
      <div className="mb-4">
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-amber-700">
          <Sparkles className="h-3 w-3" /> Bonus
        </span>
      </div>

      <h4 className="mb-1 text-lg font-bold text-slate-900">Take it with you</h4>
      <p className="mb-5 text-sm text-slate-500">
        Download your mantra as a wallpaper for your phone or your computer to keep it front and center all year.
      </p>

      {/* Phone or desktop */}
      <div role="radiogroup" aria-label="Wallpaper size" className="mb-5 inline-flex rounded-xl bg-slate-100 p-1">
        {(
          [
            { value: "phone", label: "Phone", Icon: Smartphone },
            { value: "desktop", label: "Desktop", Icon: Monitor },
          ] as const
        ).map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={format === value}
            onClick={() => setFormat(value)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-semibold transition-all ${
              format === value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Phone: preview beside the styles. Desktop: the wide preview sits above them. */}
      <div className={`flex flex-col gap-6 ${format === "phone" ? "md:flex-row md:items-start" : ""}`}>
        {/* Preview */}
        <div className="flex-shrink-0">
          {format === "phone" ? (
            <div
              className="relative mx-auto w-[200px] overflow-hidden rounded-[24px] shadow-xl md:w-[220px]"
              style={{ aspectRatio: "9/19.5" }}
            >
              <img
                src={selectedOption?.src}
                alt={selectedOption?.alt}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 flex items-center justify-center px-5">
                <span
                  className="block text-center text-xl font-black uppercase italic leading-tight tracking-wide text-white [overflow-wrap:anywhere]"
                  style={{ textShadow: "0 2px 4px rgba(0,0,0,0.3)" }}
                >
                  {mantra}
                </span>
              </div>
            </div>
          ) : (
            <div className="relative aspect-video w-full max-w-[520px] overflow-hidden rounded-lg shadow-xl ring-4 ring-slate-800">
              {/* The middle band of the phone background, as in the download */}
              <img
                src={selectedOption?.src}
                alt={selectedOption?.alt}
                className="absolute inset-0 h-full w-full object-cover"
              />
              {selectedOption?.stars &&
                DESKTOP_STARS.map((star, i) => (
                  <svg
                    key={i}
                    aria-hidden
                    viewBox="-1 -1 2 2"
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                    style={{
                      left: `${star.x * 100}%`,
                      top: `${star.y * 100}%`,
                      height: `${star.size * 200}%`,
                      aspectRatio: "1",
                    }}
                  >
                    <path
                      d={SPARKLE_PATH}
                      fill={selectedOption.stars === "filled" ? STAR_FILL : "none"}
                      stroke={selectedOption.stars === "outline" ? STAR_STROKE : "none"}
                      strokeWidth={0.04}
                    />
                  </svg>
                ))}
              <img
                src={LOGO_SRC}
                alt=""
                className="absolute bottom-[7.6%] left-1/2 w-[12.5%] -translate-x-1/2"
              />
              <div className="absolute inset-0 flex items-center justify-center px-16">
                <span
                  className="block text-center text-2xl font-black md:text-3xl uppercase italic leading-tight tracking-wide text-white [overflow-wrap:anywhere]"
                  style={{ textShadow: "0 2px 4px rgba(0,0,0,0.3)" }}
                >
                  {mantra}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Selection Panel */}
        <div className="flex-1">
          <h4 className="mb-3 text-sm font-semibold text-slate-700">Choose your style:</h4>

          {/* Wallpaper Thumbnails */}
          <div className={`mb-6 grid grid-cols-6 gap-2 ${format === "desktop" ? "max-w-[360px]" : ""}`}>
            {WALLPAPER_OPTIONS.map((wallpaper) => (
              <button
                key={wallpaper.id}
                type="button"
                aria-label={wallpaper.alt}
                aria-pressed={selectedWallpaper === wallpaper.id}
                onClick={() => setSelectedWallpaper(wallpaper.id)}
                className={`relative aspect-[9/19.5] overflow-hidden rounded-lg transition-all ${
                  selectedWallpaper === wallpaper.id
                    ? "ring-2 ring-blue-500 ring-offset-2"
                    : "opacity-70 hover:opacity-100"
                }`}
              >
                <img
                  src={wallpaper.src}
                  alt=""
                  className="h-full w-full object-cover"
                />
                {selectedWallpaper === wallpaper.id && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Check className="h-4 w-4 text-white drop-shadow-md" />
                  </div>
                )}
              </button>
            ))}
          </div>

          {/* Download Button */}
          <button
            type="button"
            onClick={handleDownload}
            disabled={isDownloading}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#1E293B] to-[#0F172A] px-6 py-3 text-sm font-semibold text-white shadow-lg transition-all hover:shadow-xl disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {isDownloading
              ? "Creating wallpaper..."
              : format === "phone"
                ? "Download Phone Wallpaper"
                : "Download Desktop Wallpaper"}
          </button>

          <p className="mt-3 text-xs text-slate-400">
            {format === "phone"
              ? "Save this as your phone wallpaper to keep your mantra front and center all year."
              : "Save this as your desktop background to see your mantra every time you open your computer."}
          </p>
        </div>
      </div>
    </div>
  );
}
