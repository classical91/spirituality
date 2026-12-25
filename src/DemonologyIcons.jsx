// One line-icon per Demonology Atlas category, so every article in a category
// carries the same quiet mark. 24×24, stroked in the current text colour.
const PATHS = {
  Foundations: ['M12 6v14', 'M12 6C10 4.5 7 4 3 4v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2z'],
  Biblical: ['M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M4 19a2 2 0 0 1 2-2h13', 'M12 6v8', 'M9.5 8.5h5'],
  'Jewish & Second Temple': ['M12 21v-8', 'M8 21h8', 'M4 5v3a8 5 0 0 0 16 0V5', 'M8 5v2.500a4 3 0 0 0 8 0V5', 'M12 5v8'],
  'Seven Deadly Sins': ['M12 3v18', 'M7 21h10', 'M4 7h16', 'M5 7l-3 7a3 3 0 0 0 6 0z', 'M19 7l-3 7a3 3 0 0 0 6 0z'],
  Solomonic: ['M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M11 12l9-9', 'M16 7l3 3'],
  Hierarchies: ['M3 18h18', 'M3 7l4 4 5-7 5 7 4-4-2 8H5z'],
  'Sigils & Seals': ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 3l7.8 13.500H4.200z'],
  Gnostic: ['M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  'Ancient Gods': ['M3 9l9-6 9 6z', 'M6 9v9', 'M10 9v9', 'M14 9v9', 'M18 9v9', 'M3 21h18'],
  Mesopotamian: ['M3 20h18', 'M5 20v-5h14v5', 'M8 15v-5h8v5', 'M10.5 10V5h3v5'],
  Islamic: ['M19 15.500A8.5 8.5 0 1 1 11 3.500a7 7 0 0 0 8 12z'],
  'South Asian & Buddhist': ['M12 20c-4-2-5-8 0-15 5 7 4 13 0 15z', 'M12 20c-5 1-9-2-9.5-8 3 0 5 1 6.3 3', 'M12 20c5 1 9-2 9.5-8-3 0-5 1-6.3 3'],
  'East & Southeast Asian': ['M3 5c5 2 13 2 18 0', 'M5 10h14', 'M7.5 6.300V21', 'M16.5 6.300V21'],
  Comparative: ['M9 5a7 7 0 1 0 0 14A7 7 0 0 0 9 5z', 'M15 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z'],
  Psychology: ['M8 21v-4H6a2 2 0 0 1-2-2v-2l-1.5-1L4 9a8 8 0 1 1 13 6.200V21', 'M9 9a3 3 0 1 1 3 3v2'],
};

export function CategoryIcon({ category, className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {(PATHS[category] || PATHS.Foundations).map((d) => <path key={d} d={d} />)}
    </svg>
  );
}
