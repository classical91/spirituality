import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState } from "react";
import { prayerThemesCategories } from "./data/prayerThemes";
import {
  commandments,
  demonClassification,
  demons,
  inferno,
  loveDeities,
  prayerData,
  sinMap,
  sins,
  virtues,
  wheelBodySymptoms,
  wheelEmotions,
  wheelMindPatterns,
  wheelSoulIssues,
  wheelSpiritRealities,
  atlasAngels,
  atlasTimeline,
  soulSpiritBodyMap,
} from "./data/moralAtlas";
import { ANGEL_FILTERS } from "./data/angels";
import { SOURCE_TYPES, sourceLabel } from "./data/moralAtlasSources";
import { DataTable, FilterBar, ViewToggle } from "./moralAtlas/DataTable";
import { EmptyResults, Pill, SourceBadges } from "./moralAtlas/ui";
import { demonologyArticleIds } from "./data/demonologyIds";
import { readJSON, writeJSON } from "./lib/storage";
import { archaeoLinksFor } from "./lib/archaeo";
import {
  applyFacetFilters,
  codexSection,
  demonologySection,
  filterByQuery,
  normalizeInitialSection,
  randomArticleId,
  virtueFamilies,
} from "./lib/moralAtlas";

// The two embedded atlases (and the ~300 KB demonology article set behind the
// first) load only when their section is opened.
const DemonologyAtlas = lazy(() => import("./DemonologyAtlas"));
const InfernalCodex = lazy(() => import("./InfernalCodex"));

const tabs = [
  { id: "overview", label: "Overview", icon: "✦" },
  { id: "commandments", label: "10 Commandments", icon: "✥" },
  { id: "virtues", label: "Virtues", icon: "✧" },
  { id: "sins", label: "7 Deadly Sins", icon: "☿" },
  { id: "inferno", label: "Dante Inferno", icon: "◉" },
  { id: "demons", label: "Demon Princes", icon: "♆" },
  { id: "angels", label: "Angelology", icon: "✸" },
  { id: "demonology-atlas", label: "Demonology Atlas", icon: "♆" },
  { id: "infernal-codex", label: "Infernal Codex", icon: "✦" },
  { id: "prayers", label: "Prayer Themes", icon: "✿" },
  { id: "map", label: "Sin Map", icon: "⌁" },
  { id: "timeline", label: "Timeline", icon: "⧗" },
  { id: "wheel", label: "Soul · Spirit · Body", icon: "◈" },
  { id: "love-deities", label: "Love Deities", icon: "♀" },
];

const embeddedAtlasTabs = new Set(["demonology-atlas", "infernal-codex"]);
const SECTION_LINKS = {
  tabIds: new Set(tabs.map((tab) => tab.id)),
  articleIds: new Set(demonologyArticleIds),
};

function getPrayers(item, type) {
  const key = item.title || item.name || item.circle;
  return prayerData[type]?.[key] || null;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Modal dialog behaviour: focus moves into the dialog when it opens and back to
// whatever opened it when it closes; Escape closes it and Tab stays inside.
// Keys are handled on the dialog itself rather than the window, so with the
// prayer dialog stacked over a detail dialog, Escape closes only the top one.
function useDialog(onClose) {
  const ref = useRef(null);
  useEffect(() => {
    const opener = document.activeElement;
    ref.current?.focus();
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);
  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab" || !ref.current) return;
    const focusable = [...ref.current.querySelectorAll(FOCUSABLE)];
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };
  return [ref, onKeyDown];
}

function PrayerModal({ prayers, title, type, onClose }) {
  const [dialogRef, onDialogKeyDown] = useDialog(onClose);
  const titleId = useId();

  if (!prayers) return null;

  const accentClass =
    type === "virtues" ? "text-emerald-300/70" :
    type === "sins" ? "text-red-400/70" :
    type === "inferno" ? "text-violet-300/70" :
    type === "demons" ? "text-red-400/70" :
    type === "angels" ? "text-cyan-300/70" :
    "text-amber-300/70";

  const borderAccent =
    type === "virtues" ? "border-emerald-400/20 bg-emerald-500/5" :
    type === "sins" ? "border-red-400/20 bg-red-500/5" :
    type === "inferno" ? "border-violet-400/20 bg-violet-500/5" :
    type === "demons" ? "border-red-400/20 bg-red-500/5" :
    type === "angels" ? "border-cyan-400/20 bg-cyan-500/5" :
    "border-amber-300/20 bg-amber-300/5";

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#07090f]/85 px-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onDialogKeyDown}
        className="max-h-[88vh] w-full max-w-xl overflow-auto rounded-[28px] border border-violet-300/20 bg-[#0c0e18] shadow-[0_22px_65px_rgba(0,0,0,0.45)] outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 border-b border-white/10 bg-[#0c0e18]/95 px-6 py-5 backdrop-blur">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className={`text-xs font-bold uppercase tracking-[0.3em] ${accentClass}`}>Prayers</p>
              <h2 id={titleId} className="mt-1 text-xl font-black text-white">{title}</h2>
            </div>
            <button
              className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 hover:bg-white/10"
              onClick={onClose}
            >
              Close
            </button>
          </div>
        </div>
        <div className="space-y-4 p-6">
          {prayers.map((prayer, i) => (
            <div key={i} className={`rounded-2xl border p-5 ${borderAccent}`}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Prayer {i + 1}</p>
              <p className="text-sm leading-7 text-slate-200">{prayer}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AngelDetailBody({ angel }) {
  const a = angel;
  const box = "rounded-2xl border border-white/10 bg-white/[0.03] p-4";
  const label = "mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-slate-400";
  const assoc = a.associations || {};
  const joinMaybe = (v) => (Array.isArray(v) ? v.join(", ") : v);
  return (
    <>
      {a.originalName && (
        <div className={box}>
          <div className={label}>Also known as</div>
          <p className="text-sm leading-7 text-slate-200">{a.originalName}</p>
        </div>
      )}
      {a.role && (
        <div className={box}>
          <div className={label}>Role</div>
          <p className="text-sm leading-7 text-slate-200">{a.role}</p>
        </div>
      )}
      {a.traditions?.length > 0 && (
        <div className={box}>
          <div className={label}>Traditions</div>
          <div className="flex flex-wrap gap-2">{a.traditions.map((t) => <Pill key={t} tone="cyan">{t}</Pill>)}</div>
        </div>
      )}
      {a.summary && (
        <div className={box}>
          <div className={label}>Summary</div>
          <p className="text-sm leading-7 text-slate-200">{a.summary}</p>
        </div>
      )}
      {a.overview && (
        <div className={box}>
          <div className={label}>Overview</div>
          <p className="text-sm leading-7 text-slate-200">{a.overview}</p>
        </div>
      )}
      {a.domains?.length > 0 && (
        <div className={box}>
          <div className={label}>Domains</div>
          <div className="flex flex-wrap gap-2">{a.domains.map((d) => <Pill key={d}>{d}</Pill>)}</div>
        </div>
      )}
      {(assoc.element || assoc.day || assoc.colors || assoc.symbols) && (
        <div className={box}>
          <div className={label}>Associations</div>
          <div className="grid gap-3 sm:grid-cols-2">
            {assoc.element && <div><div className="text-xs text-slate-400">Element</div><p className="text-sm text-slate-200">{joinMaybe(assoc.element)}</p></div>}
            {assoc.day && <div><div className="text-xs text-slate-400">Day</div><p className="text-sm text-slate-200">{joinMaybe(assoc.day)}</p></div>}
            {assoc.colors && <div><div className="text-xs text-slate-400">Colors</div><p className="text-sm text-slate-200">{joinMaybe(assoc.colors)}</p></div>}
            {assoc.symbols && <div><div className="text-xs text-slate-400">Symbols</div><p className="text-sm text-slate-200">{joinMaybe(assoc.symbols)}</p></div>}
          </div>
        </div>
      )}
      {a.texts?.length > 0 && (
        <div className={box}>
          <div className={label}>Texts &amp; sources</div>
          <ul className="list-disc space-y-1 pl-5 text-sm leading-7 text-slate-200">{a.texts.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      )}
      {a.invocation && (
        <div className="rounded-2xl border border-cyan-300/20 bg-cyan-500/10 p-4">
          <div className={label}>Invocation</div>
          <p className="text-sm italic leading-7 text-cyan-50/90">{a.invocation}</p>
        </div>
      )}
      {a.caution && (
        <div className="rounded-2xl border border-amber-300/20 bg-amber-300/10 p-4">
          <div className={label}>Caution</div>
          <p className="text-sm leading-7 text-amber-50/90">{a.caution}</p>
        </div>
      )}
    </>
  );
}

// Fields the detail view shows in its own way (or not at all).
const DETAIL_HIDDEN_KEYS = new Set(["id", "title", "name", "circle", "sources", "basis", "status", "soulIssues", "accent", "symbol"]);

// Where an entry's claims come from: its source types, canonical status for
// angels, and the texts behind it.
function SourceBlock({ item }) {
  if (!item.sources?.length && !item.basis) return null;
  return (
    <div className="rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] p-4">
      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-amber-200/80">Source</div>
      <SourceBadges sources={item.sources} />
      {item.status && <p className="mt-3 text-sm font-semibold text-amber-50">{item.status}</p>}
      {item.basis && <p className="mt-2 text-sm leading-7 text-slate-200">{item.basis}</p>}
    </div>
  );
}

// Rendered only while open, so useDialog's mount/unmount tracks open/close.
function DetailModal({ item, onClose, type, onPray }) {
  const [dialogRef, onDialogKeyDown] = useDialog(onClose);
  const titleId = useId();

  const entries = Object.entries(item).filter(([key]) => !DETAIL_HIDDEN_KEYS.has(key));
  const heading = item.title || item.name || `Circle ${item.circle}`;
  const prayers = getPrayers(item, type);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onDialogKeyDown}
        className="max-h-[86vh] w-full max-w-3xl overflow-auto rounded-[28px] border border-violet-300/20 bg-[#0c0e18] shadow-[0_22px_65px_rgba(0,0,0,0.45)] outline-none"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 border-b border-white/10 bg-[#0c0e18]/95 p-5 backdrop-blur">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Pill tone={type === "demons" ? "red" : type === "angels" ? "cyan" : type === "virtues" ? "green" : type === "inferno" ? "violet" : type === "wheel-spirit" ? "blue" : type === "wheel-body" ? "green" : "gold"}>{type}</Pill>
              <h2 id={titleId} className="mt-3 text-2xl font-bold text-white">{item.circle ? `Circle ${item.circle}: ${heading}` : heading}</h2>
            </div>
            <div className="flex shrink-0 gap-2">
              {prayers && (
                <button
                  className="rounded-full border border-amber-300/30 bg-amber-300/10 px-4 py-2 text-sm font-semibold text-amber-100 transition hover:bg-amber-300/20"
                  onClick={() => onPray(item, type)}
                >
                  ✦ Pray
                </button>
              )}
              <button className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 hover:bg-white/10" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        </div>
        <div className="space-y-4 p-5">
          <SourceBlock item={item} />
          {type === "angels" ? (
            <AngelDetailBody angel={item} />
          ) : (
            entries.map(([key, value]) => (
              <div key={key} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">{key.replace(/([A-Z])/g, " $1")}</div>
                <p className="text-sm leading-7 text-slate-200">{String(value)}</p>
              </div>
            ))
          )}
        </div>
        {prayers && (
          <div className="border-t border-white/10 p-5">
            <button
              className="w-full rounded-2xl border border-amber-300/20 bg-amber-300/5 py-4 text-sm font-semibold text-amber-100 transition hover:bg-amber-300/10"
              onClick={() => onPray(item, type)}
            >
              ✦ Open Prayers for {heading}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ConceptCard({ item, type, onOpen, onPray }) {
  const title = item.title || item.name;
  const subtitle = item.short || item.family || item.sin || item.role || item.category || item.tradition;
  const body = item.summary || item.focus || item.distortion || item.meaning || item.association;
  const tone = type === "virtues" ? "green" : type === "sins" ? "red" : type === "inferno" ? "violet" : type === "demons" ? "red" : type === "angels" ? "cyan" : type === "wheel-spirit" ? "blue" : type === "wheel-body" ? "green" : "gold";
  const prayers = getPrayers(item, type);

  return (
    <div className="group relative h-full rounded-[22px] border border-white/10 bg-white/[0.035] shadow-xl shadow-black/20 transition hover:-translate-y-1 hover:border-violet-300/35 hover:bg-white/[0.06] hover:shadow-[0_18px_44px_rgba(168,85,247,0.12)]">
      <button onClick={() => onOpen(item, type)} className="block w-full p-5 text-left">
        <div className="mb-4 flex items-center justify-between gap-3">
          <Pill tone={tone}>{item.scripture || item.category || item.tag || item.latin || item.opposite || item.sin || (item.circle ? `Circle ${item.circle}` : type)}</Pill>
          <span className="text-xl opacity-60 transition group-hover:opacity-100">↗</span>
        </div>
        <h3 className="text-lg font-bold text-white">{item.circle ? `${item.circle}. ${title}` : title}</h3>
        {subtitle && <p className="mt-1 text-sm text-[#a89ec4]">{subtitle}</p>}
        <p className="mt-4 line-clamp-4 text-sm leading-6 text-[#d4cef0]/85">{body}</p>
        {item.sources?.length > 0 && (
          <div className="mt-4">
            <SourceBadges sources={item.sources} size="xs" />
          </div>
        )}
      </button>
      {prayers && (
        <div className="border-t border-white/[0.06] px-5 pb-4 pt-3">
          <button
            onClick={(e) => { e.stopPropagation(); onPray(item, type); }}
            className="w-full rounded-xl border border-amber-300/20 bg-amber-300/5 py-2 text-xs font-semibold text-amber-200/80 transition hover:bg-amber-300/10 hover:text-amber-100"
          >
            ✦ Pray
          </button>
        </div>
      )}
    </div>
  );
}

function SectionHeader({ eyebrow, title, children }) {
  return (
    <div className="mb-6">
      <div className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-[#a89ec4]">{eyebrow}</div>
      <h2 className="mt-2 text-3xl font-black tracking-[-0.04em] text-white md:text-4xl">{title}</h2>
      {children && <p className="mt-3 max-w-3xl text-sm leading-7 text-[#c8c0e0]">{children}</p>}
    </div>
  );
}

// A table column naming the kinds of source behind each row.
const SOURCE_COLUMN = {
  key: "sources",
  label: "Source",
  value: (r) => (r.sources ?? []).map(sourceLabel),
  render: (r) => <SourceBadges sources={r.sources} size="xs" />,
};

// Column sets for the Table view of each card section. `value` feeds sorting
// and the cell text; `render` overrides the cell's markup.
const TABLE_COLUMNS = {
  commandments: [
    { key: "id", label: "No.", value: (r) => r.id, className: "w-12 text-slate-400" },
    { key: "title", label: "Commandment", value: (r) => r.title, primary: true },
    { key: "scripture", label: "Scripture", value: (r) => r.scripture },
    { key: "virtue", label: "Virtue", value: (r) => r.virtue, className: "text-emerald-100" },
    { key: "linkedSin", label: "Linked sin", value: (r) => r.linkedSin, className: "text-red-100" },
    { key: "plain", label: "In plain words", value: (r) => r.plain, wide: true },
    SOURCE_COLUMN,
  ],
  virtues: [
    { key: "title", label: "Virtue", value: (r) => r.title, primary: true },
    { key: "family", label: "Family", value: (r) => r.family },
    { key: "opposite", label: "Opposes", value: (r) => r.opposite, className: "text-red-100" },
    { key: "summary", label: "Summary", value: (r) => r.summary, wide: true },
    SOURCE_COLUMN,
  ],
  sins: [
    { key: "title", label: "Sin", value: (r) => r.title, primary: true },
    { key: "latin", label: "Latin", value: (r) => r.latin, className: "italic text-slate-400" },
    { key: "antidote", label: "Antidote", value: (r) => r.antidote, className: "text-emerald-100" },
    { key: "commandment", label: "Commandment", value: (r) => r.commandment },
    { key: "demon", label: "Demon (Binsfeld)", value: (r) => r.demon, className: "text-red-100" },
    { key: "watch", label: "Watch for", value: (r) => r.watch, wide: true },
    SOURCE_COLUMN,
  ],
  inferno: [
    { key: "circle", label: "Circle", value: (r) => r.circle, className: "w-16 text-slate-400" },
    { key: "title", label: "Name", value: (r) => r.title, primary: true },
    { key: "category", label: "Category", value: (r) => r.category },
    { key: "meaning", label: "Meaning", value: (r) => r.meaning, wide: true },
    SOURCE_COLUMN,
  ],
  demons: [
    { key: "name", label: "Name", value: (r) => r.name, primary: true },
    { key: "sin", label: "Sin", value: (r) => r.sin, className: "text-red-100" },
    { key: "tradition", label: "Tradition / source", value: (r) => r.tradition },
    { key: "association", label: "Association", value: (r) => r.association, wide: true },
    SOURCE_COLUMN,
  ],
  angels: [
    { key: "name", label: "Name", value: (r) => r.name, primary: true },
    { key: "category", label: "Category", value: (r) => r.category },
    { key: "traditions", label: "Traditions", value: (r) => r.traditions },
    { key: "role", label: "Role", value: (r) => r.role, wide: true },
    { key: "status", label: "Canonical status", value: (r) => r.status, className: "text-amber-100" },
    { key: "texts", label: "Texts & sources", value: (r) => r.texts, wide: true },
    SOURCE_COLUMN,
  ],
};

const TIMELINE_COLUMNS = [
  { key: "period", label: "Period", value: (r) => r.year, csv: (r) => r.period, render: (r) => r.period, className: "whitespace-nowrap text-slate-400" },
  { key: "source", label: "Source", value: (r) => r.source, primary: true },
  { key: "tradition", label: "Tradition", value: (r) => r.tradition },
  { key: "development", label: "Development", value: (r) => r.development, wide: true },
  { ...SOURCE_COLUMN, label: "Source type" },
];

const PRAYER_COLUMNS = [
  { key: "title", label: "Theme", value: (r) => r.title, primary: true },
  { key: "category", label: "Category", value: (r) => r.category },
  { key: "basis", label: "Basis", value: (r) => r.basis },
  { key: "description", label: "Description", value: (r) => r.description, wide: true },
];

// Filters offered on each section. `values(row)` may return a list.
const SOURCE_FACET = { key: "source", label: "Source type", values: (r) => r.sources ?? [], format: sourceLabel };
const FACETS = {
  commandments: [SOURCE_FACET],
  virtues: [{ key: "family", label: "Family", values: (r) => virtueFamilies(r.family) }, SOURCE_FACET],
  sins: [SOURCE_FACET],
  inferno: [SOURCE_FACET],
  demons: [{ key: "sin", label: "Sin", values: (r) => r.sin }, SOURCE_FACET],
  angels: [
    { key: "category", label: "Category", values: (r) => r.category },
    { key: "tradition", label: "Tradition", values: (r) => r.traditions ?? [] },
    { key: "status", label: "Canonical status", values: (r) => r.status },
    SOURCE_FACET,
  ],
  timeline: [{ key: "tradition", label: "Tradition", values: (r) => r.tradition }, SOURCE_FACET],
};

const DEMON_CLASSIFICATION_COLUMNS = [
  { key: "sin", label: "Deadly sin", value: (r) => r.sin, primary: true },
  { key: "latin", label: "Latin", value: (r) => r.latin, className: "italic text-slate-400" },
  { key: "binsfeld", label: "Binsfeld (1589)", value: (r) => r.binsfeld, className: "font-semibold text-red-100" },
  {
    key: "lanterne",
    label: "Lanterne of Light (c.1409)",
    value: (r) => r.lanterne,
    className: "font-semibold text-red-100",
    render: (r) => (
      <>
        {r.lanterne}
        {!r.agree && (
          <span className="ml-2 inline-flex rounded-full border border-amber-300/30 bg-amber-300/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
            differs
          </span>
        )}
      </>
    ),
  },
  { key: "virtue", label: "Antidote virtue", value: (r) => r.virtue, className: "font-semibold text-emerald-100" },
  { key: "dante", label: "Dante's Inferno", value: (r) => r.dante, wide: true },
];

const SIN_MAP_COLUMNS = [
  { key: "sin", label: "Sin", value: (r) => r.sin, primary: true },
  { key: "antidote", label: "Antidote", value: (r) => r.antidote, className: "font-semibold text-emerald-100" },
  { key: "commandment", label: "Commandment watch", value: (r) => r.commandment },
  { key: "dante", label: "Dante layer", value: (r) => r.dante, wide: true },
  { key: "demon", label: "Demonology", value: (r) => r.demon, className: "font-semibold text-red-100" },
  { key: "watch", label: "Watch for", value: (r) => r.watch, wide: true },
];

const SOUL_SPIRIT_BODY_COLUMNS = [
  { key: "soul", label: "Soul issue", value: (r) => r.soul, primary: true },
  { key: "root", label: "Root", value: (r) => r.root, wide: true },
  { key: "spirit", label: "Spirit reality (answer)", value: (r) => r.spirit, className: "font-semibold text-sky-100" },
  { key: "scripture", label: "Key scripture", value: (r) => r.scripture },
  { key: "body", label: "Body manifestations", value: (r) => r.body, className: "text-emerald-100", wide: true },
];

// Card or table, for the sections that list one kind of entry.
function EntryView({ view, items, type, caption, onOpen, onPray }) {
  if (view === "table" && TABLE_COLUMNS[type]) {
    return (
      <DataTable
        caption={caption}
        columns={TABLE_COLUMNS[type]}
        rows={items}
        rowKey={(row) => row.id ?? row.title ?? row.name}
        onRowClick={(row) => onOpen(row, type)}
        exportName={`Sacred Moral Atlas ${caption}`}
      />
    );
  }
  return <GridView items={items} type={type} onOpen={onOpen} onPray={onPray} />;
}

function GridView({ items, type, onOpen, onPray }) {
  if (items.length === 0) return <EmptyResults />;
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {items.map((item, index) => (
        <ConceptCard key={`${type}-${item.title || item.name}-${index}`} item={item} type={type} onOpen={onOpen} onPray={onPray} />
      ))}
    </div>
  );
}

const toneClasses = {
  blue: {
    pill: "text-sky-200 bg-sky-500/15 border border-sky-400/20",
    border: "border-sky-400/15 hover:border-sky-400/35",
    eyebrow: "text-sky-300/80",
    btn: "text-sky-300/60 hover:text-sky-200",
  },
  cyan: {
    pill: "text-cyan-200 bg-cyan-500/15 border border-cyan-400/20",
    border: "border-cyan-400/15 hover:border-cyan-400/35",
    eyebrow: "text-cyan-300/80",
    btn: "text-cyan-300/60 hover:text-cyan-200",
  },
  gold: {
    pill: "text-amber-200 bg-amber-500/15 border border-amber-400/20",
    border: "border-amber-400/15 hover:border-amber-400/35",
    eyebrow: "text-amber-300/80",
    btn: "text-amber-300/60 hover:text-amber-200",
  },
  green: {
    pill: "text-emerald-200 bg-emerald-500/15 border border-emerald-400/20",
    border: "border-emerald-400/15 hover:border-emerald-400/35",
    eyebrow: "text-emerald-300/80",
    btn: "text-emerald-300/60 hover:text-emerald-200",
  },
  violet: {
    pill: "text-violet-200 bg-violet-500/15 border border-violet-400/20",
    border: "border-violet-400/15 hover:border-violet-400/35",
    eyebrow: "text-violet-300/80",
    btn: "text-violet-300/60 hover:text-violet-200",
  },
};

function PrayerThemeCard({ theme, catLabel, tone, onPray }) {
  const tc = toneClasses[tone] || toneClasses.blue;
  const hasPrayers = !!prayerData.themes?.[theme.title];
  return (
    <div className={`flex flex-col rounded-2xl border bg-white/[0.03] p-5 transition-colors ${tc.border}`}>
      <div className={`mb-3 inline-block self-start rounded-full px-2.5 py-1 text-xs font-bold uppercase tracking-[0.15em] ${tc.pill}`}>
        {catLabel}
      </div>
      <h3 className="text-base font-bold text-white">{theme.title}</h3>
      <p className="mt-1.5 flex-1 text-sm leading-6 text-slate-400">{theme.description}</p>
      {hasPrayers && (
        <button
          onClick={() => onPray({ title: theme.title }, "themes")}
          className={`mt-4 self-start text-xs font-semibold uppercase tracking-[0.2em] transition-colors ${tc.btn}`}
        >
          ✦ Open Prayers
        </button>
      )}
    </div>
  );
}

const prayerSelectClass =
  "w-full rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm font-semibold text-white outline-none transition-colors hover:border-white/30 focus:border-violet-300/60 [&>option]:bg-[#0c0e18] [&>optgroup]:bg-[#0c0e18] [&>optgroup]:font-bold";

function PrayersSection({ openPrayer, query, view }) {
  const [categoryId, setCategoryId] = useState("all");

  const themesWithPrayers = useMemo(
    () =>
      prayerThemesCategories.flatMap((cat) =>
        cat.themes.filter((theme) => !!prayerData.themes?.[theme.title])
      ),
    []
  );

  const visibleCategories = (
    categoryId === "all"
      ? prayerThemesCategories
      : prayerThemesCategories.filter((cat) => cat.id === categoryId)
  )
    .map((cat) => ({ ...cat, themes: filterByQuery(cat.themes, query) }))
    .filter((cat) => cat.themes.length > 0);

  const pickRandom = () => {
    if (themesWithPrayers.length === 0) return;
    const pick = themesWithPrayers[Math.floor(Math.random() * themesWithPrayers.length)];
    openPrayer({ title: pick.title }, "themes");
  };

  const openTheme = (title) => {
    if (title) openPrayer({ title }, "themes");
  };

  return (
    <div>
      <SectionHeader eyebrow="Thematic prayer" title="Prayer Themes">
        Prayers organized by spiritual posture, the Beatitudes, the Fruits of the Spirit, life seasons, and formation themes — independent of the Ten Commandments framework. Each card opens three prayers for that theme.
      </SectionHeader>

      <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">Filter by category</span>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className={prayerSelectClass}
          >
            <option value="all">All categories</option>
            {prayerThemesCategories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.label}</option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">Jump to a prayer theme</span>
          <select
            value=""
            onChange={(e) => openTheme(e.target.value)}
            className={prayerSelectClass}
          >
            <option value="">Choose a theme…</option>
            {prayerThemesCategories.map((cat) => {
              const items = cat.themes.filter((theme) => !!prayerData.themes?.[theme.title]);
              if (items.length === 0) return null;
              return (
                <optgroup key={cat.id} label={cat.label}>
                  {items.map((theme) => (
                    <option key={theme.title} value={theme.title}>{theme.title}</option>
                  ))}
                </optgroup>
              );
            })}
          </select>
        </label>

        <button
          onClick={pickRandom}
          className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-white/30 hover:bg-white/10"
        >
          <span className="text-base">⟳</span> Surprise Me
        </button>
      </div>

      {visibleCategories.length === 0 && <EmptyResults />}
      {view === "table" && visibleCategories.length > 0 ? (
        <DataTable
          caption="Prayer themes"
          columns={PRAYER_COLUMNS}
          rows={visibleCategories.flatMap((cat) =>
            cat.themes.map((theme) => ({ ...theme, category: cat.label, basis: cat.eyebrow }))
          )}
          rowKey={(row) => `${row.category}-${row.title}`}
          onRowClick={(row) => openTheme(prayerData.themes?.[row.title] ? row.title : null)}
          exportName="Sacred Moral Atlas prayer themes"
        />
      ) : (
      <div className="space-y-12">
        {visibleCategories.map((cat) => {
          const tc = toneClasses[cat.tone] || toneClasses.blue;
          return (
            <div key={cat.id}>
              <div className={`mb-1 text-xs font-bold uppercase tracking-[0.14em] ${tc.eyebrow}`}>{cat.eyebrow}</div>
              <h3 className="mb-2 text-2xl font-black text-white">{cat.label}</h3>
              <p className="mb-6 max-w-2xl text-sm leading-6 text-slate-400">{cat.description}</p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {cat.themes.map((theme) => (
                  <PrayerThemeCard key={theme.title} theme={theme} catLabel={cat.label} tone={cat.tone} onPray={openPrayer} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
      )}
    </div>
  );
}

// What each source-type badge means.
function SourceKey() {
  return (
    <details className="mb-6 rounded-3xl border border-amber-300/20 bg-amber-300/[0.05] p-5 text-sm leading-7 text-slate-300">
      <summary className="cursor-pointer font-bold text-amber-100">What the source labels mean</summary>
      <dl className="mt-4 grid gap-3 md:grid-cols-2">
        {Object.entries(SOURCE_TYPES).map(([id, type]) => (
          <div key={id}>
            <dt>
              <SourceBadges sources={[id]} />
            </dt>
            <dd className="mt-1 text-[0.82rem] leading-6 text-slate-400">{type.description}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

function EmbeddedLoading({ label }) {
  return (
    <div role="status" aria-live="polite" className="py-16 text-center text-sm font-bold uppercase tracking-[0.12em] text-[#a89ec4]">
      <span aria-hidden="true">✦</span> Opening the {label}…
    </div>
  );
}

function SectionPageContent({
  tabId,
  searchable,
  query,
  view,
  filters,
  onFilterChange,
  onClearFilters,
  openModal,
  openPrayer,
  onEmbeddedNavigate,
  embeddedInitialSection,
  onArticleChange,
  onCodexEntryChange,
  onOpenSection,
}) {
  // Rows of a section after its drop-down filters, and the bar that sets them.
  const facetsFor = (type) => FACETS[type] ?? [];
  const applyFilters = (type, rows) => applyFacetFilters(rows, facetsFor(type), filters);
  const filterBar = (type, rows) => (
    <FilterBar
      facets={facetsFor(type)}
      rows={rows}
      selected={filters}
      onChange={onFilterChange}
      onClear={onClearFilters}
      shownCount={applyFilters(type, rows).length}
    />
  );
  const filteredEntries = (type, caption) => {
    const rows = searchable[type];
    return (
      <>
        <SourceKey />
        {filterBar(type, rows)}
        <EntryView view={view} items={applyFilters(type, rows)} type={type} caption={caption} onOpen={openModal} onPray={openPrayer} />
      </>
    );
  };

  // Comparison-table rows are keyed by sin name; open that sin's full entry.
  const openSinByTitle = (row) => {
    const sin = sins.find((entry) => entry.title === row.sin);
    if (sin) openModal(sin, "sins");
  };

  if (tabId === "commandments") {
    return (
      <div>
        <SectionHeader eyebrow="Bible foundation" title="The 10 Commandments">
          A clean card view for Exodus 20, with each commandment translated into a moral focus, a reflection question, linked virtue, and linked sin pattern.
        </SectionHeader>
        {filteredEntries("commandments", "The 10 Commandments")}
      </div>
    );
  }

  if (tabId === "virtues") {
    return (
      <div>
        <SectionHeader eyebrow="Character formation" title="Virtues as antidotes">
          Includes the seven heavenly virtues plus major cardinal/theological virtues so the app has more depth than only "sin vs punishment."
        </SectionHeader>
        {filteredEntries("virtues", "Virtues")}
      </div>
    );
  }

  if (tabId === "sins") {
    return (
      <div>
        <SectionHeader eyebrow="Distorted desire" title="The 7 Deadly Sins">
          Each sin is framed as a good desire bent out of order. This makes it easier to study psychologically, spiritually, and symbolically.
        </SectionHeader>
        {filteredEntries("sins", "The 7 Deadly Sins")}
      </div>
    );
  }

  if (tabId === "inferno") {
    return (
      <div>
        <SectionHeader eyebrow="Literary layer" title="Dante's Inferno circles">
          Dante's Inferno is not a simple Bible chart. It is medieval Christian poetry with symbolic punishments, moral categories, and a dramatic descent through disordered love.
        </SectionHeader>
        <div className={view === "table" ? "grid gap-4" : "grid gap-4 lg:grid-cols-3"}>
          <div className={`rounded-3xl border border-violet-300/20 bg-violet-500/10 p-5 ${view === "table" ? "" : "lg:col-span-1"}`}>
            <h3 className="text-lg font-bold text-white">Descent logic</h3>
            <p className="mt-3 text-sm leading-7 text-slate-300">Dante moves from less deliberate disorders of appetite into deeper forms of malice: heresy, violence, fraud, and treachery. The bottom is not fire, but frozen betrayal.</p>
          </div>
          <div className={view === "table" ? "" : "lg:col-span-2"}>
            {filteredEntries("inferno", "Dante's Inferno circles")}
          </div>
        </div>
      </div>
    );
  }

  if (tabId === "demons") {
    return (
      <div>
        <SectionHeader eyebrow="Association layer" title="Demonology associations">
          These cards are best treated as historical/literary association maps. Binsfeld's seven-princes scheme maps demons to the seven deadly sins, while other biblical names belong to separate symbolic categories.
        </SectionHeader>
        <div className="mb-6 rounded-3xl border border-red-300/20 bg-red-500/10 p-5 text-sm leading-7 text-red-50/90">
          <strong>Design rule:</strong> Keep "Biblical figure/name," "Dante character," and "later demonology association" as separate labels. That makes the frontend feel trustworthy instead of conspiracy-board messy.
        </div>
        {filteredEntries("demons", "Demonology associations")}

        <div className="mt-10">
          <SectionHeader eyebrow="Classification grid" title="Seven deadly sins → demon princes">
            A comprehensive cross-reference of the seven deadly sins and the demon "prince" assigned to each by the two most influential historical schemes: Peter Binsfeld's <em>Tractatus de confessionibus maleficorum et sagarum</em> (1589) and the earlier Lollard tract the <em>Lanterne of Light</em> (c. 1409–1410). Where the two disagree, the row is marked so you can see the tradition is not a single fixed doctrine.
          </SectionHeader>

          <DataTable
            caption="Seven deadly sins mapped to demon princes by Binsfeld and the Lanterne of Light"
            columns={DEMON_CLASSIFICATION_COLUMNS}
            rows={searchable.demonClassification}
            rowKey={(row) => row.sin}
            onRowClick={openSinByTitle}
            exportName="Sacred Moral Atlas demon princes"
          />

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-3xl border border-emerald-300/20 bg-emerald-500/[0.07] p-5">
              <p className="mb-2 text-sm font-bold text-emerald-100">Where the schemes agree</p>
              <p className="text-sm leading-7 text-slate-300">
                Pride/Lucifer, Greed/Mammon, Lust/Asmodeus, and Wrath/Satan are stable across both traditions — the four most widely attested sin-to-demon pairings.
              </p>
            </div>
            <div className="rounded-3xl border border-amber-300/20 bg-amber-300/[0.07] p-5">
              <p className="mb-2 text-sm font-bold text-amber-100">Where they diverge</p>
              <p className="text-sm leading-7 text-slate-300">
                Envy, Gluttony, and Sloth are assigned differently. Beelzebub shifts between gluttony and envy; Belphegor between sloth and gluttony; and Leviathan (Binsfeld) is replaced by Abaddon for sloth in the Lanterne of Light.
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {demonClassification.filter((row) => !row.agree).map((row) => (
              <div key={row.sin} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm leading-7 text-slate-300">
                <span className="font-semibold text-red-100">{row.sin}:</span> {row.note}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (tabId === "angels") {
    const filteredAngels = applyFilters("angels", searchable.angels);
    const groups = ANGEL_FILTERS.filter((c) => c !== "All")
      .map((cat) => ({ cat, items: filteredAngels.filter((a) => a.category === cat) }))
      .filter((g) => g.items.length > 0);
    return (
      <div>
        <SectionHeader eyebrow="Across traditions" title="Angelology">
          Celestial beings across the world&apos;s traditions — Archangels, the Celestial Hierarchy, Kabbalistic angels, Islamic Malak, Zoroastrian Amesha Spentas, and Apocryphal figures. Where a name, rank, or canonical status differs across traditions, that difference is noted on each card.
        </SectionHeader>
        <div className="mb-6 rounded-3xl border border-cyan-300/20 bg-cyan-500/10 p-5 text-sm leading-7 text-cyan-50/90">
          <strong>Design rule:</strong> These cards present angels as each tradition describes them — not as a single doctrine. Names, ranks, and associations vary widely between Scripture, later Jewish and Christian writings, Islam, Zoroastrianism, and esoteric texts. Treat the esoteric and apocryphal material as tradition, not canon.
        </div>
        <ArchaeoLinks sectionId="angels" />
        <SourceKey />
        {filterBar("angels", searchable.angels)}
        {groups.length === 0 ? (
          <EmptyResults />
        ) : view === "table" ? (
          <EntryView view={view} items={filteredAngels} type="angels" caption="Angelology" onOpen={openModal} onPray={openPrayer} />
        ) : (
          <div className="space-y-8">
            {groups.map(({ cat, items }) => (
              <div key={cat}>
                <div className="mb-3 flex items-center gap-3">
                  <Pill tone="cyan">{cat}</Pill>
                  <span className="text-xs text-slate-400">{items.length} {items.length === 1 ? "being" : "beings"}</span>
                </div>
                <GridView items={items} type="angels" onOpen={openModal} onPray={openPrayer} />
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tabId === "demonology-atlas") {
    return (
      <Suspense fallback={<EmbeddedLoading label="Demonology Atlas" />}>
        <DemonologyAtlas
          embedded
          initialSection={embeddedInitialSection}
          onNavigate={onEmbeddedNavigate}
          onArticleChange={onArticleChange}
        />
      </Suspense>
    );
  }

  if (tabId === "infernal-codex") {
    return (
      <Suspense fallback={<EmbeddedLoading label="Infernal Codex" />}>
        <InfernalCodex
          embedded
          initialEntry={embeddedInitialSection}
          onNavigate={onEmbeddedNavigate}
          onEntryChange={onCodexEntryChange}
        />
      </Suspense>
    );
  }

  if (tabId === "prayers") {
    return <PrayersSection openPrayer={openPrayer} query={query} view={view} />;
  }

  if (tabId === "map") {
    return (
      <div>
        <SectionHeader eyebrow="Comparison mode" title="Sin → virtue → commandment → Dante → demonology">
          This is the page that makes the whole system click. It turns the lists into a relationship map.
        </SectionHeader>
        <DataTable
          caption="Each deadly sin with its antidote, commandment, Dante layer, and demonology association"
          columns={SIN_MAP_COLUMNS}
          rows={searchable.sinMap}
          rowKey={(row) => row.sin}
          onRowClick={openSinByTitle}
          exportName="Sacred Moral Atlas sin map"
        />
      </div>
    );
  }

  if (tabId === "wheel") {
    return (
      <div>
        <SectionHeader eyebrow="Christian counseling framework" title="Soul · Spirit · Body Wheel">
          From <em>Handbook to Happiness</em> (Charles R. Solomon), this wheel diagram maps how unresolved soul patterns — inferiority, guilt, fear — produce body symptoms, and how Spirit realities in Christ directly address each soul disorder.
        </SectionHeader>

        <div className="mb-6 rounded-3xl border border-sky-300/20 bg-sky-500/10 p-5 text-sm leading-7 text-sky-50/90">
          <strong>Source:</strong> Part I of <em>Handbook to Happiness and You — A Spiritual Clinic</em> by Charles R. Solomon. This is a Christian counseling framework for personal reflection and spiritual care, not a medical diagnosis tool. Always consult a qualified physician for physical or mental health concerns.
        </div>

        <div className="mb-8 grid gap-4 lg:grid-cols-3">
          <div className="rounded-3xl border border-amber-300/25 bg-amber-500/10 p-6">
            <Pill tone="gold">Soul · Personality</Pill>
            <h3 className="mt-4 text-2xl font-black text-white">Soul</h3>
            <p className="mt-2 text-sm leading-6 text-slate-300">The inner life of mind, will, and emotions. When the spirit is not anchored in Christ, soul patterns become disordered — producing inferiority, insecurity, guilt, and fear.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {["Inferiority", "Insecurity", "Inadequacy", "Guilt", "Worry & Fears"].map((s) => <Pill key={s} tone="gold">{s}</Pill>)}
            </div>
          </div>
          <div className="rounded-3xl border border-sky-300/25 bg-sky-500/10 p-6">
            <Pill tone="blue">Spirit · Redemption</Pill>
            <h3 className="mt-4 text-2xl font-black text-white">Spirit</h3>
            <p className="mt-2 text-sm leading-6 text-slate-300">The deepest part of the person — the capacity for God-relationship. When yielded to Christ, the spirit becomes the source from which soul and body are renewed.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {["Salvation", "Assurance", "Security", "Acceptance", "Total Commitment"].map((s) => <Pill key={s} tone="blue">{s}</Pill>)}
            </div>
            <p className="mt-3 text-xs text-sky-200/60">Romans 12:1</p>
          </div>
          <div className="rounded-3xl border border-emerald-300/25 bg-emerald-500/10 p-6">
            <Pill tone="green">Body · Psychosomatic</Pill>
            <h3 className="mt-4 text-2xl font-black text-white">Body</h3>
            <p className="mt-2 text-sm leading-6 text-slate-300">The body bears the weight of what the soul cannot process. Unresolved soul pain — guilt, fear, hostility — produces measurable physical symptoms through the stress response.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {["Tension / Migraine", "Insomnia", "Hypertension", "Fatigue", "Palpitations"].map((s) => <Pill key={s} tone="green">{s}</Pill>)}
            </div>
          </div>
        </div>

        <div className="mb-8">
          <div className="mb-4 text-xs font-bold uppercase tracking-[0.14em] text-amber-300/80">Soul · Personality</div>
          <h3 className="mb-4 text-2xl font-black text-white">The 5 Soul Issues</h3>
          <GridView items={searchable.wheelSoulIssues} type="wheel-soul" onOpen={openModal} onPray={openPrayer} />
        </div>

        <div className="mb-8 grid gap-6 md:grid-cols-2">
          <div>
            <div className="mb-4 text-xs font-bold uppercase tracking-[0.14em] text-amber-300/80">Soul · Mind Patterns</div>
            <div className="grid gap-3">
              {searchable.wheelMindPatterns.map((item) => (
                <ConceptCard key={item.title} item={item} type="wheel-mind" onOpen={openModal} onPray={openPrayer} />
              ))}
            </div>
          </div>
          <div>
            <div className="mb-4 text-xs font-bold uppercase tracking-[0.14em] text-amber-300/80">Soul · Emotional Patterns</div>
            <div className="grid gap-3">
              {searchable.wheelEmotions.map((item) => (
                <ConceptCard key={item.title} item={item} type="wheel-emotion" onOpen={openModal} onPray={openPrayer} />
              ))}
              <div className="rounded-2xl border border-amber-300/15 bg-amber-500/5 p-4 text-sm leading-6 text-slate-300">
                <strong className="text-amber-200">Flow patterns:</strong> Unresolved soul issues channel outward as <em>Hostility</em> (toward others) and <em>Frustration</em> (at circumstances) — depicted in the original diagram as arrows pointing back inward to the self.
              </div>
            </div>
          </div>
        </div>

        <div className="mb-8">
          <div className="mb-4 text-xs font-bold uppercase tracking-[0.14em] text-sky-300/80">Spirit · Redemptive Realities</div>
          <h3 className="mb-4 text-2xl font-black text-white">The 5 Spirit Realities</h3>
          <GridView items={searchable.wheelSpirit} type="wheel-spirit" onOpen={openModal} onPray={openPrayer} />
        </div>

        <div className="mb-8">
          <div className="mb-4 text-xs font-bold uppercase tracking-[0.14em] text-emerald-300/80">Body · Psychosomatic Symptoms</div>
          <h3 className="mb-4 text-2xl font-black text-white">Body Manifestations</h3>
          <div className="mb-4 rounded-3xl border border-emerald-300/20 bg-emerald-500/10 p-5 text-sm leading-7 text-emerald-50/90">
            These physical symptoms are recognized psychosomatic patterns — real physiological suffering produced by chronic psychological and spiritual stress. This framework is for spiritual reflection only; all health concerns require qualified medical care.
          </div>
          <GridView items={searchable.wheelBody} type="wheel-body" onOpen={openModal} onPray={openPrayer} />
        </div>

        <div>
          <div className="mb-4 text-xs font-bold uppercase tracking-[0.14em] text-white/60">Integration</div>
          <h3 className="mb-2 text-2xl font-black text-white">Soul → Spirit → Body Map</h3>
          <p className="mb-4 max-w-3xl text-sm leading-6 text-slate-400">
            Each soul issue with its root, the spirit reality that answers it, and the body symptoms the framework links to it. Arthritis (tied to hostility and frustration) and fatigue (tied to soul burden in general) are not linked to a single issue.
          </p>
          <DataTable
            caption="Soul issues with their root, spirit answer, key scripture and linked body symptoms"
            columns={SOUL_SPIRIT_BODY_COLUMNS}
            rows={searchable.soulSpiritBody}
            rowKey={(row) => row.soul}
            onRowClick={(row) => {
              const issue = wheelSoulIssues.find((entry) => entry.title === row.soul);
              if (issue) openModal(issue, "wheel-soul");
            }}
            exportName="Sacred Moral Atlas soul spirit body map"
          />
        </div>
      </div>
    );
  }

  if (tabId === "timeline") {
    const rows = searchable.timeline;
    return (
      <div>
        <SectionHeader eyebrow="Historical development" title="Timeline of the traditions">
          How the ideas in this atlas took shape: from scripture through later interpretation, medieval literature and demonology, to a modern counseling framework. Dates of ancient texts are scholarly estimates and some are widely debated. Select a row to open the section that covers it.
        </SectionHeader>
        <SourceKey />
        {filterBar("timeline", rows)}
        <DataTable
          caption="Timeline of the sources behind the atlas"
          columns={TIMELINE_COLUMNS}
          rows={applyFilters("timeline", rows)}
          rowKey={(row) => row.id}
          onRowClick={(row) => onOpenSection(row.section)}
          exportName="Sacred Moral Atlas timeline"
        />
      </div>
    );
  }

  if (tabId === "love-deities") {
    const visibleDeities = filterByQuery(loveDeities, query);

    return (
      <div>
        <SectionHeader eyebrow="Comparative mythology" title="Love & Lust Deities">
          Divine figures from six world traditions who embody love, desire, beauty, and passion. Each reflects how a culture understood the transformative — and sometimes dangerous — power of attraction and union.
        </SectionHeader>

        {visibleDeities.length === 0 && <EmptyResults />}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visibleDeities.map((d) => (
            <div key={d.name} style={{ borderColor: `${d.accent}30` }} className="rounded-3xl border bg-white/[0.04] p-6">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span style={{ color: d.accent }} className="text-xl font-bold">{d.symbol}</span>
                    <h3 style={{ color: d.accent }} className="text-lg font-black">{d.name}</h3>
                  </div>
                  <div className="mt-1 flex gap-2 text-xs text-slate-400">
                    <span>{d.tradition}</span>
                    {d.roman !== '—' && <><span>·</span><span>Roman: {d.roman}</span></>}
                  </div>
                </div>
              </div>

              <div className="mb-3 flex flex-wrap gap-2">
                {d.domains.map((dom) => (
                  <span key={dom} style={{ color: d.accent, background: `${d.accent}14`, borderColor: `${d.accent}28` }}
                    className="rounded-full border px-3 py-0.5 text-xs font-semibold">{dom}</span>
                ))}
              </div>

              <p className="mb-3 text-sm leading-6 text-slate-300">{d.desc}</p>

              <p style={{ borderLeftColor: `${d.accent}40` }} className="border-l-2 pl-3 text-xs italic leading-5 text-slate-400">{d.note}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}

// Matches the home screen: near-black base, violet/blue/pink glows, and a faint
// 52px grid. The glow layers are fixed so long sections keep them in view.
function PageShell({ children }) {
  return (
    <div className="relative min-h-screen bg-[#07090f] font-[Inter,ui-sans-serif,system-ui,-apple-system,sans-serif] text-[#f1eeff]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background: `
            radial-gradient(circle at 18% 18%, rgba(168,85,247,0.22), transparent 34%),
            radial-gradient(circle at 82% 12%, rgba(87,184,255,0.16), transparent 30%),
            radial-gradient(circle at 50% 92%, rgba(255,114,200,0.13), transparent 32%)
          `,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)",
          backgroundSize: "52px 52px",
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

// The home sidebar's glass panel.
const PANEL =
  "rounded-[28px] border border-violet-300/20 bg-[rgba(12,14,24,0.72)] shadow-[0_22px_65px_rgba(0,0,0,0.24)] backdrop-blur-[18px]";

const TOP_BAR = "sticky top-0 z-40 border-b border-white/[0.08] bg-[#07090f]/75 backdrop-blur-xl";
const PILL_BUTTON =
  "inline-flex items-center gap-2 rounded-full border border-white/[0.14] bg-white/[0.05] px-4 py-2 text-sm font-extrabold text-[#d8ceff] transition hover:border-violet-300/40 hover:bg-white/10";

const RANDOM_BUTTON =
  "inline-flex shrink-0 items-center gap-2 rounded-full border border-amber-300/30 bg-amber-300/10 px-4 py-2 text-sm font-extrabold text-amber-100 transition hover:border-amber-300/60 hover:bg-amber-300/20";

const GRADIENT_TEXT = "bg-[linear-gradient(100deg,#c084fc_0%,#f0abfc_40%,#93c5fd_100%)] bg-clip-text text-transparent";

// Overview tiles double as shortcuts into their section.
const OVERVIEW_TILES = [
  { id: "commandments", num: "10", label: "Commandments", text: "Outer law and inner allegiance", tone: "gold" },
  { id: "virtues", num: "12", label: "Virtues", text: "Antidotes and character formation", tone: "green" },
  { id: "sins", num: "7", label: "Deadly Sins", text: "Distorted desire patterns", tone: "red" },
  { id: "inferno", num: "9", label: "Inferno Circles", text: "Dante's symbolic moral descent", tone: "violet" },
  { id: "demonology-atlas", num: "Atlas", label: "Demonology", text: "Long-form articles and tradition comparison", tone: "red" },
  { id: "infernal-codex", num: "A–Z", label: "Infernal Codex", text: "Searchable entity and concept database", tone: "gold" },
];

const VIEW_STORAGE_KEY = "moral-atlas-view";

function readStoredView() {
  return readJSON(VIEW_STORAGE_KEY, "cards") === "table" ? "table" : "cards";
}

// Archaeo entries that link to this section, shown with the same label,
// reason and source as on the Archaeo side. Hidden without VITE_ARCHAEO_URL.
function ArchaeoLinks({ sectionId }) {
  const links = archaeoLinksFor(sectionId);
  if (!links.length) return null;
  return (
    <section className="mb-6 rounded-3xl border border-white/10 bg-white/5 p-5 text-sm leading-7" aria-label="In Archaeo" data-archaeo-section={sectionId}>
      <h3 className="mb-2 font-semibold text-white/90">In Archaeo</h3>
      <ul className="space-y-3">
        {links.map((link) => (
          <li key={link.entry} data-archaeo-entry={link.entry}>
            <span className="mr-2 rounded-full border border-white/15 px-2 py-0.5 text-xs text-white/70">{link.label}</span>
            <a className="font-semibold text-cyan-200 underline" href={link.href}>{link.title}</a>
            <p className="text-white/75">{link.why}</p>
            <p className="text-xs text-white/55">
              Source:{" "}
              <a className="underline" href={link.source.url} target="_blank" rel="noopener noreferrer">{link.source.label}</a>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function BibleConceptAtlas({ onBack, onNavigate, initialSection }) {
  // Allow deep-linking into a tab. Legacy routes map onto embedded sections.
  const normalizedInitial = normalizeInitialSection(initialSection, SECTION_LINKS);
  // Only used when there is no router (onNavigate) to put the section in the
  // URL; with one, App remounts this component per tab (every Demonology
  // article shares the Demonology Atlas tab, so changing article does not).
  const [subPage, setSubPage] = useState(
    normalizedInitial.tab
  );
  // Article / Codex card to open inside an embedded atlas when there is no
  // router to carry it in the URL.
  const [localChildSection, setLocalChildSection] = useState(normalizedInitial.childSection);
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState(null);
  const [prayerModal, setPrayerModal] = useState(null);
  const [view, setViewState] = useState(readStoredView);
  // Drop-down filter choices for the open section, by facet key. Navigation
  // remounts the atlas (or clears them without a router), so they never leak
  // into another section.
  const [filters, setFilters] = useState({});
  const setFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value || undefined }));
  const clearFilters = () => setFilters({});
  const setView = (next) => {
    setViewState(next);
    writeJSON(VIEW_STORAGE_KEY, next);
  };

  const activeChipRef = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    // Bring the current section's chip into view in the scrollable strip.
    const chip = activeChipRef.current;
    const strip = chip?.parentElement;
    if (chip && strip) {
      strip.scrollLeft = chip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2;
    }
  }, [subPage]);

  useEffect(() => {
    const tab = tabs.find((t) => t.id === subPage);
    if (tab) document.title = `${tab.label} · Sacred Moral Atlas · Sacred Pathways`;
  }, [subPage]);

  const searchable = useMemo(() => {
    const filterItems = (items) => filterByQuery(items, query);
    return {
      commandments: filterItems(commandments),
      virtues: filterItems(virtues),
      sins: filterItems(sins),
      inferno: filterItems(inferno),
      demons: filterItems(demons),
      angels: filterItems(atlasAngels),
      wheelSoulIssues: filterItems(wheelSoulIssues),
      wheelMindPatterns: filterItems(wheelMindPatterns),
      wheelEmotions: filterItems(wheelEmotions),
      wheelSpirit: filterItems(wheelSpiritRealities),
      wheelBody: filterItems(wheelBodySymptoms),
      soulSpiritBody: filterItems(soulSpiritBodyMap),
      timeline: filterItems(atlasTimeline),
      demonClassification: filterItems(demonClassification),
      sinMap: filterItems(sinMap),
    };
  }, [query]);

  const openModal = (item, type) => setModal({ item, type });
  const openPrayer = (item, type) => {
    const prayers = getPrayers(item, type);
    if (!prayers) return;
    const title = item.title || item.name || `Circle ${item.circle}`;
    setPrayerModal({ prayers, title, type });
  };

  // Each section is its own URL (?section=virtues), so it can be bookmarked or
  // shared and the browser's Back/Forward move between sections.
  const navigateTo = (tabId) => {
    if (onNavigate) {
      onNavigate("biblical", { section: tabId });
      return;
    }
    const target = normalizeInitialSection(tabId, SECTION_LINKS);
    setSubPage(target.tab ?? tabId);
    setLocalChildSection(target.childSection);
    setQuery("");
    setFilters({});
  };

  // Cross-links between the embedded atlases: an Atlas article can open its
  // Codex card ({ entry }) and a Codex card its Atlas article ({ section }).
  const navigateEmbedded = (portalId, { section, entry } = {}) => {
    if (portalId === "demonology") {
      navigateTo(section || "demonology-atlas");
      return;
    }
    if (portalId === "infernalcodex") {
      navigateTo(entry ? codexSection(entry) : "infernal-codex");
      return;
    }
    onNavigate?.(portalId);
  };

  // The Demonology Atlas reports each article a visitor opens or closes, and
  // the article goes into the URL (?section=naamah, or ?section=
  // demonology-atlas for the overview) so it can be shared and Back/Forward
  // move between articles. The Atlas handles its own scrolling, so the
  // router is told not to jump to the top.
  const changeDemonologyArticle = (articleId) => {
    if (onNavigate) {
      onNavigate("biblical", { section: demonologySection(articleId), scroll: false });
      return;
    }
    setLocalChildSection(articleId || undefined);
  };

  // The same for the Infernal Codex: the current card is ?section=codex-<id>,
  // or ?section=infernal-codex when none is.
  const changeCodexEntry = (entryId) => {
    if (onNavigate) {
      onNavigate("biblical", { section: entryId ? codexSection(entryId) : "infernal-codex", scroll: false });
      return;
    }
    setLocalChildSection(entryId || undefined);
  };

  // "Random read": open a random long-form Demonology Atlas article, never the
  // one already open.
  const currentArticle =
    subPage === "demonology-atlas" ? (onNavigate ? normalizedInitial.childSection : localChildSection) : null;
  const openRandomRead = () => {
    const id = randomArticleId(demonologyArticleIds, currentArticle);
    if (id) navigateTo(id);
  };
  const randomReadButton = (
    <button
      type="button"
      onClick={openRandomRead}
      title="Open a random article from the Demonology Atlas"
      aria-label="Random read"
      className={`${RANDOM_BUTTON} ml-auto`}
    >
      <span aria-hidden="true">⚄</span>
      <span className="sm:hidden">Random</span>
      <span className="hidden sm:inline">Random read</span>
    </button>
  );

  const goHome = () => {
    if (onNavigate) {
      onNavigate("biblical");
      return;
    }
    setSubPage(null);
    setQuery("");
    setFilters({});
  };

  const modals = (
    <>
      {modal && <DetailModal item={modal.item} type={modal.type} onClose={() => setModal(null)} onPray={openPrayer} />}
      {prayerModal && (
        <PrayerModal
          prayers={prayerModal.prayers}
          title={prayerModal.title}
          type={prayerModal.type}
          onClose={() => setPrayerModal(null)}
        />
      )}
    </>
  );

  // Sub-page view
  if (subPage) {
    const tab = tabs.find((t) => t.id === subPage);
    const showSectionSearch = !embeddedAtlasTabs.has(subPage);
    return (
      <PageShell>
        <div className={TOP_BAR}>
          <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-10">
            <button onClick={goHome} className={`${PILL_BUTTON} shrink-0`}>
              <span aria-hidden="true">←</span>
              <span className="truncate">
                <span className="sm:hidden">Atlas</span>
                <span className="hidden sm:inline">Sacred Moral &amp; Mythic Atlas</span>
              </span>
            </button>
            <span className="min-w-0 truncate text-[0.72rem] font-bold uppercase tracking-[0.12em] text-[#a89ec4]">
              <span aria-hidden="true">{tab.icon}</span> {tab.label}
            </span>
            {randomReadButton}
          </div>
          {/* Every section one tap away, so moving between them doesn't need a
              trip back to the overview. */}
          <nav aria-label="Atlas sections" className="mx-auto max-w-[1440px] px-4 pb-3 sm:px-6 lg:px-10">
            <div className="relative flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {tabs.map((t) => {
                const active = t.id === subPage;
                return (
                  <button
                    key={t.id}
                    ref={active ? activeChipRef : undefined}
                    onClick={() => (t.id === "overview" ? goHome() : navigateTo(t.id))}
                    aria-current={active ? "page" : undefined}
                    className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? "border-violet-300/50 bg-violet-300/15 text-white"
                        : "border-white/10 bg-white/[0.03] text-[#a89ec4] hover:border-violet-300/30 hover:text-white"
                    }`}
                  >
                    <span aria-hidden="true">{t.icon}</span>
                    {t.label}
                  </button>
                );
              })}
            </div>
          </nav>
        </div>

        <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 md:py-8 lg:px-10">
          {/* The page's name for screen readers and the document outline; the
              section's own SectionHeader is the visible title. The embedded
              atlases (Demonology, Infernal Codex) carry their own h1. */}
          {showSectionSearch && <h1 className="sr-only">{tab.label}</h1>}
          {showSectionSearch && (
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3 rounded-full border border-white/[0.14] bg-white/[0.06] py-2 pl-5 pr-2 backdrop-blur-xl focus-within:border-violet-300/50">
              <span aria-hidden="true" className="text-lg text-[#a89ec4]">⌕</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${tab.label.toLowerCase()}…`}
                aria-label={`Search ${tab.label}`}
                className="min-w-0 flex-1 bg-transparent py-2 text-[0.95rem] text-[#f1eeff] outline-none placeholder:text-[#7a7096]"
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  className="rounded-full border border-white/[0.12] bg-white/[0.08] px-4 py-1.5 text-xs font-bold text-[#d8ceff] transition hover:bg-white/[0.14]"
                >
                  Clear
                </button>
              )}
            </div>
            {(TABLE_COLUMNS[subPage] || subPage === "prayers") && <ViewToggle view={view} onChange={setView} />}
            </div>
          )}

          <section className={`${PANEL} p-5 sm:p-6 md:p-8`}>
            <SectionPageContent
              tabId={subPage}
              searchable={searchable}
              query={query}
              view={view}
              openModal={openModal}
              openPrayer={openPrayer}
              onEmbeddedNavigate={navigateEmbedded}
              embeddedInitialSection={onNavigate ? normalizedInitial.childSection : localChildSection}
              onArticleChange={changeDemonologyArticle}
              onCodexEntryChange={changeCodexEntry}
              filters={filters}
              onFilterChange={setFilter}
              onClearFilters={clearFilters}
              onOpenSection={navigateTo}
            />
          </section>
        </main>

        {modals}
      </PageShell>
    );
  }

  // Home / overview view
  return (
    <PageShell>
      {onBack && (
        <div className={TOP_BAR}>
          <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-10">
            <button onClick={onBack} className={PILL_BUTTON}>
              <span aria-hidden="true">←</span> Back to Home
            </button>
            <span className="hidden truncate text-[0.72rem] font-bold uppercase tracking-[0.12em] text-[#a89ec4] sm:inline">
              Sacred Moral &amp; Mythic Atlas
            </span>
            {randomReadButton}
          </div>
        </div>
      )}

      <div className="mx-auto grid w-full max-w-[1440px] gap-6 px-4 py-6 sm:px-6 md:py-10 lg:grid-cols-[minmax(300px,360px)_minmax(0,1fr)] lg:gap-10 lg:px-10">
        <aside className="lg:sticky lg:top-[4.5rem] lg:self-start">
          <div className={`${PANEL} p-5 sm:p-6`}>
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-300/30 bg-[linear-gradient(135deg,rgba(251,191,36,0.32),rgba(168,85,247,0.22))] text-xl text-amber-100"
              >
                ✠
              </span>
              <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-[0.7rem] font-bold tracking-[0.04em] text-amber-100">
                Sacred Traditions Atlas
              </span>
            </div>
            <h1 className="mt-5 text-[2.4rem] font-black leading-[0.92] tracking-[-0.06em] text-white sm:text-[2.75rem]">
              Sacred Moral
              <span className={`block ${GRADIENT_TEXT}`}>&amp; Mythic Atlas</span>
            </h1>
            <p className="mt-4 text-sm leading-6 text-[#c8c0e0]">
              Biblical foundations, virtue ethics, angelology, demonology, Dante's symbolic hell, and mythic codex references.
            </p>

            <div className="mt-6 mb-3 text-[0.72rem] font-bold uppercase tracking-[0.14em] text-[#7a7096]">Sections</div>
            <nav aria-label="Atlas sections" className="grid grid-cols-2 gap-2 lg:grid-cols-1 lg:gap-1">
              {tabs.map((tab) => {
                const active = tab.id === "overview";
                return (
                  <button
                    key={tab.id}
                    onClick={() => !active && navigateTo(tab.id)}
                    aria-current={active ? "page" : undefined}
                    className={`group flex min-w-0 items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left text-[0.82rem] transition lg:px-4 lg:text-sm ${
                      active
                        ? "border-violet-300/40 bg-violet-300/[0.14] text-white"
                        : "border-white/[0.06] bg-white/[0.02] text-[#c8c0e0] hover:border-violet-300/30 hover:bg-white/[0.06] hover:text-white lg:border-transparent lg:bg-transparent"
                    }`}
                  >
                    <span aria-hidden="true" className="w-5 shrink-0 text-center text-base text-[#c4b5fd]">{tab.icon}</span>
                    <span className="min-w-0 font-bold leading-tight">{tab.label}</span>
                    {!active && (
                      <span aria-hidden="true" className="ml-auto hidden text-[#7a7096] transition group-hover:translate-x-0.5 group-hover:text-[#c4b5fd] lg:inline">
                        →
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="mt-5 rounded-[18px] border border-dashed border-white/[0.14] bg-white/[0.03] p-4 text-xs leading-6 text-[#a89ec4]">
              <strong className="text-[#e9e3ff]">Note:</strong> This separates biblical text, Christian moral tradition, Dante's literature, angelology, demonology, and mythic catalogues. The cards are association maps, not official doctrine.
            </div>
          </div>
        </aside>

        <main className="flex min-w-0 flex-col gap-6">
          <section className={`${PANEL} relative overflow-hidden p-6 md:p-10`}>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.16),transparent_65%)]"
            />
            <div className="relative max-w-3xl">
              <div className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-[#a89ec4]">Study Mode · Concept Atlas</div>
              <h2 className="mt-4 text-[2.1rem] font-black leading-[0.98] tracking-[-0.05em] text-white sm:text-5xl md:text-[3.5rem]">
                Moral patterns, spiritual beings &amp;{" "}
                <span className={GRADIENT_TEXT}>mythic associations.</span>
              </h2>
              <p className="mt-5 max-w-2xl text-[0.98rem] leading-8 text-[#d4cef0]/90">
                Use this like an interactive study board: click a card, compare a sin to its antidote virtue, trace commandments into inner patterns, then move into angelology, demonology, Dante, and the codex as symbolic or historical layers.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <Pill tone="gold">Exodus 20</Pill>
                <Pill tone="green">Virtue Ethics</Pill>
                <Pill tone="red">Deadly Sins</Pill>
                <Pill tone="violet">Dante</Pill>
                <Pill tone="cyan">Angelology</Pill>
                <Pill tone="red">Demonology</Pill>
              </div>
              <button type="button" onClick={openRandomRead} className={`${RANDOM_BUTTON} mt-6 px-5 py-2.5`}>
                <span aria-hidden="true">⚄</span> Read a random article
              </button>
            </div>
          </section>

          <section className={`${PANEL} p-6 md:p-8`}>
            <SectionHeader eyebrow="Start here" title="The whole structure at a glance">
              Think of this app as one broad study atlas: commandments show sacred boundaries, virtues show formed character, sins show distorted desire, and the angelology, demonology, Dante, and codex layers show how traditions personify spiritual reality.
            </SectionHeader>
            <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
              {OVERVIEW_TILES.map((tile) => (
                <button
                  key={tile.id}
                  onClick={() => navigateTo(tile.id)}
                  className="group rounded-[22px] border border-white/10 bg-white/[0.035] p-5 text-left transition hover:-translate-y-1 hover:border-violet-300/35 hover:bg-white/[0.06] hover:shadow-[0_18px_44px_rgba(168,85,247,0.12)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <Pill tone={tile.tone}>{tile.label}</Pill>
                    <span aria-hidden="true" className="text-[#7a7096] transition group-hover:translate-x-0.5 group-hover:text-[#c4b5fd]">→</span>
                  </div>
                  <div className="mt-4 text-4xl font-black tracking-[-0.05em] text-white md:text-5xl">{tile.num}</div>
                  <p className="mt-2 text-sm leading-6 text-[#c8c0e0]">{tile.text}</p>
                </button>
              ))}
            </div>

            <div className="mt-6 grid gap-3.5 lg:grid-cols-2">
              <div className="rounded-[22px] border border-white/10 bg-white/[0.035] p-6">
                <div className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-[#a89ec4]">Best user flow</div>
                <ol className="mt-4 space-y-3 text-sm leading-6 text-[#d4cef0]/90">
                  {[
                    "Start with a commandment.",
                    "Open the related sin pattern.",
                    "Compare it to the antidote virtue.",
                    "Optionally view Dante/demonology as symbolic imagination.",
                  ].map((step, i) => (
                    <li key={step} className="flex gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-violet-300/30 bg-violet-300/10 text-xs font-black text-[#c4b5fd]">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="rounded-[22px] border border-white/10 bg-white/[0.035] p-6">
                <div className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-[#a89ec4]">Included reference layers</div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Pill>Scripture lookup</Pill>
                  <Pill>Demonology timeline</Pill>
                  <Pill>Compare traditions</Pill>
                  <Pill>Angelology</Pill>
                  <Pill>Infernal Codex</Pill>
                  <Pill>Prayer Themes</Pill>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>

      {modals}
    </PageShell>
  );
}
