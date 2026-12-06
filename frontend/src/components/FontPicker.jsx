import { useState } from "react";
import { applyFont, FONTS, getSavedFontId } from "../fonts";
import { useLang } from "../i18n/useLang";
import "./FontPicker.css";

export default function FontPicker() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(getSavedFontId);

  function choose(id) {
    applyFont(id);
    setCurrent(id);
    setOpen(false);
  }

  return (
    <div className="font-picker">
      <button
        type="button"
        className="lang-btn"
        onClick={() => setOpen((value) => !value)}
        aria-label={t("fontLabel")}
        title={t("fontLabel")}
        aria-expanded={open}
      >
        Aa
      </button>

      {open && (
        <ul className="font-menu">
          {FONTS.map((font) => (
            <li key={font.id}>
              <button
                type="button"
                className={font.id === current ? "font-option active" : "font-option"}
                style={{ fontFamily: font.family }}
                onClick={() => choose(font.id)}
              >
                <span className="font-sample">{t("fontSample")}</span>
                <span className="font-name">{font.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}