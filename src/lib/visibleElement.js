// ReferenceTable renders every row twice — a table row for wide screens and a
// card for phones, one of them hidden by CSS. Scroll targets need whichever
// one is actually on screen.

/** The rendered element for a row id: `<id>` (table) or `<id>-m` (card). */
export function visibleRowElement(domId) {
  if (typeof document === 'undefined') return null;
  const candidates = [document.getElementById(domId), document.getElementById(`${domId}-m`)];
  return candidates.find((el) => el && el.getClientRects().length > 0) || null;
}
