export const FONTS = [
  { id: "messiri", name: "El Messiri", family: '"El Messiri", sans-serif' },
  { id: "plex", name: "IBM Plex Sans Arabic", family: '"IBM Plex Sans Arabic", sans-serif' },
  { id: "kufi", name: "Noto Kufi Arabic", family: '"Noto Kufi Arabic", sans-serif' },
  { id: "amiri", name: "Amiri", family: '"Amiri", serif' },
  { id: "lalezar", name: "Lalezar", family: '"Lalezar", sans-serif' },
  { id: "ruqaa", name: "Aref Ruqaa", family: '"Aref Ruqaa", serif' },
];

const FONT_KEY = "font";
const DEFAULT_ID = "messiri";

export function getSavedFontId() {
  try {
    const saved = localStorage.getItem(FONT_KEY);
    return FONTS.some((font) => font.id === saved) ? saved : DEFAULT_ID;
  } catch {
    return DEFAULT_ID;
  }
}

export function applyFont(id) {
  const font = FONTS.find((item) => item.id === id) || FONTS[0];
  document.documentElement.style.setProperty("--app-font", font.family);
  try {
    localStorage.setItem(FONT_KEY, font.id);
  } catch {

  }
}