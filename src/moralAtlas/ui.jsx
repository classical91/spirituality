// Small presentational pieces shared by the Sacred Moral Atlas and its tables.
import { SOURCE_TYPES } from "../data/moralAtlasSources";

const PILL_TONES = {
  default: "border-white/10 bg-white/5 text-slate-200",
  gold: "border-amber-300/30 bg-amber-300/10 text-amber-100",
  red: "border-red-400/30 bg-red-500/10 text-red-100",
  blue: "border-sky-400/30 bg-sky-500/10 text-sky-100",
  cyan: "border-cyan-400/30 bg-cyan-500/10 text-cyan-100",
  green: "border-emerald-400/30 bg-emerald-500/10 text-emerald-100",
  violet: "border-violet-400/30 bg-violet-500/10 text-violet-100",
};

export function Pill({ children, tone = "default", title }) {
  return (
    <span title={title} className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${PILL_TONES[tone] ?? PILL_TONES.default}`}>
      {children}
    </span>
  );
}

export function EmptyResults({ children }) {
  return (
    <p className="rounded-2xl border border-dashed border-white/[0.14] bg-white/[0.03] p-5 text-sm text-[#a89ec4]">
      {children ?? "No entries match your search or filters. Try fewer or different words, or clear the filters."}
    </p>
  );
}

// The kinds of source an entry rests on (scripture, later tradition, …), as
// small labelled badges. Hovering one gives the type's description.
export function SourceBadges({ sources, size = "sm" }) {
  if (!sources?.length) return null;
  const sizing = size === "xs" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-0.5 text-[11px]";
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      {sources.map((id) => {
        const type = SOURCE_TYPES[id];
        return (
          <span
            key={id}
            title={type?.description}
            className={`inline-flex rounded-full border font-semibold tracking-wide ${sizing} ${PILL_TONES[type?.tone] ?? PILL_TONES.default}`}
          >
            {type?.label ?? id}
          </span>
        );
      })}
    </span>
  );
}
