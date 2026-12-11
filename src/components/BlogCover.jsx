import {
  Database,
  Handshake,
  Radar,
  Rocket,
  Sparkles,
  Target,
  Users,
} from "lucide-react";

// One icon per article; anything not listed gets the sparkles icon.
const ICONS = {
  "30-day-outbound-pilot": Rocket,
  "ai-outbound-vs-hiring-sdr": Users,
  "b2b-buying-signals": Radar,
  "fix-crm-before-automation": Database,
  "proprietary-deal-flow-vs-brokers": Target,
  "relationship-capital": Handshake,
  "ai-lower-middle-market-ma": Sparkles,
};

// Each topic has its own colours, all from the site palette.
const THEMES = {
  Outbound: {
    bg: "bg-black",
    dots: "rgba(255,255,255,0.12)",
    glow: "bg-blue-500/35",
    ring: "border-white/10",
    tile: "bg-blue-500 text-white",
    label: "text-white/60",
  },
  "CRM & RevOps": {
    bg: "bg-blue-600",
    dots: "rgba(255,255,255,0.16)",
    glow: "bg-white/25",
    ring: "border-white/15",
    tile: "bg-white text-blue-600",
    label: "text-white/75",
  },
  default: {
    bg: "bg-[#ebe3d6]",
    dots: "rgba(0,0,0,0.10)",
    glow: "bg-blue-400/25",
    ring: "border-black/10",
    tile: "bg-black text-white",
    label: "text-black/50",
  },
};

/* Branded cover art for a blog post, drawn in code so it loads instantly
   and always matches the site. Fills its parent, which must be positioned. */
export default function BlogCover({ post, size = "md" }) {
  const theme = THEMES[post.category] || THEMES.default;
  const Icon = ICONS[post.slug] || Sparkles;
  const large = size === "lg";

  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 overflow-hidden ${theme.bg}`}
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, ${theme.dots} 1px, transparent 0)`,
          backgroundSize: "22px 22px",
        }}
      />

      <div
        className={`absolute -right-16 -top-16 h-64 w-64 rounded-full blur-3xl ${theme.glow}`}
      />

      {/* Concentric rings behind the icon */}
      <div className="absolute inset-0 flex items-center justify-center transition-transform duration-700 group-hover:scale-105">
        {[1, 2, 3].map((n) => (
          <span
            key={n}
            className={`absolute rounded-full border ${theme.ring}`}
            style={{
              width: `${(large ? 7 : 5.5) * n}rem`,
              height: `${(large ? 7 : 5.5) * n}rem`,
            }}
          />
        ))}

        <span
          className={`relative flex items-center justify-center rounded-3xl shadow-2xl shadow-black/20 ${theme.tile} ${
            large ? "h-24 w-24" : "h-16 w-16 rounded-2xl"
          }`}
        >
          <Icon size={large ? 40 : 28} strokeWidth={1.75} />
        </span>
      </div>

      <span
        className={`absolute left-5 top-5 text-[11px] font-semibold uppercase tracking-[0.2em] ${theme.label}`}
      >
        Velcor.ai · {post.category}
      </span>
    </div>
  );
}
