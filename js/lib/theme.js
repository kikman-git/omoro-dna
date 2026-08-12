// Neutrals resolved once from tokens.css. SVG presentation attributes accept var()
// unevenly across browsers, and the share canvas can't read custom properties at
// all — so both paths take their colours from here.

const read = (name, fallback) => {
  if (typeof document === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
};

export const theme = {
  paper: read('--paper', '#faf6ec'),
  paperRaised: read('--paper-raised', '#fffdf7'),
  paperSunk: read('--paper-sunk', '#f3eee1'),
  ink: read('--ink', '#23201b'),
  inkSoft: read('--ink-soft', '#5c564c'),
  inkFaint: read('--ink-faint', '#a39c90'),
  hairline: read('--hairline', '#e4ddcb'),
  blush: read('--blush', '#f6d9c4'),
};
