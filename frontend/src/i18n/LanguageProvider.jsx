import { useEffect, useState } from "react";
import { LanguageContext } from "./LanguageContext";
import { STRINGS } from "./strings";

function readSavedLang() {
  try {
    const saved = localStorage.getItem("lang");
    return saved === "en" ? "en" : "ar";
  } catch {
    return "ar";
  }
}

export default function LanguageProvider({ children }) {
  const [lang, setLang] = useState(readSavedLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    try {
      localStorage.setItem("lang", lang);
    } catch {
    }
  }, [lang]);

  const toggleLang = () => setLang((l) => (l === "ar" ? "en" : "ar"));
  const t = (key) => STRINGS[lang][key] ?? key;

  return (
    <LanguageContext.Provider value={{ lang, t, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}