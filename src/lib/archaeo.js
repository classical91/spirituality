// Links from Sacred Pathways back to Archaeo, the archaeology explorer.
// Archaeo's entries link here with a label, a one-sentence reason and a
// source; src/data/archaeoLinks.js (generated in the Archaeo repo) holds the
// same connections from this side, so every link works in both directions.
//
// Set VITE_ARCHAEO_URL at build time to Archaeo's address. Without it the
// "In Archaeo" panels are hidden rather than pointing somewhere wrong.
import { ARCHAEO_LINKS } from '../data/archaeoLinks.js';

/** A usable http(s) base URL ending in "/", or '' when the value is unusable. */
export function normalizeBase(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  try {
    const url = new URL(text);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    return url.href.endsWith('/') ? url.href : `${url.href}/`;
  } catch {
    return '';
  }
}

export const ARCHAEO_URL = normalizeBase(import.meta.env?.VITE_ARCHAEO_URL);

/** The Archaeo page for one entry, e.g. …/peoples/?p=noah. */
export function archaeoEntryUrl(entryId, base = ARCHAEO_URL) {
  if (!base || !entryId) return null;
  return new URL(`peoples/?p=${encodeURIComponent(entryId)}`, base).href;
}

/** Archaeo entries that link to one Sacred Moral Atlas article, with their URLs. */
export function archaeoLinksFor(articleId, base = ARCHAEO_URL) {
  if (!base) return [];
  return (ARCHAEO_LINKS[articleId] || []).map((link) => ({ ...link, href: archaeoEntryUrl(link.entry, base) }));
}

// Sacred Moral Atlas sections (not demonology articles) that also show an
// "In Archaeo" block. Archaeo may only link back from these or from
// demonology article ids; src/data/__tests__/archaeoLinks.test.js checks it.
export const ARCHAEO_SECTION_PANELS = ['angels'];
