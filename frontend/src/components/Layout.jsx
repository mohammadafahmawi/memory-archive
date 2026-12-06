import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { apiGet } from "../api";
import { useLang } from "../i18n/useLang";
import "./Layout.css";
import FontPicker from "./FontPicker";

const LINKS = [
  { to: "/people", key: "navPeople" },
  { to: "/albums", key: "navAlbums" },
  { to: "/photos", key: "navPhotos" },
  { to: "/memories", key: "navMemories" },
  { to: "/dictionary", key: "navDictionary" },
  { to: "/court", key: "navCourt" },
  { to: "/stats", key: "navStats" },
  { to: "/book", key: "navBook" },
      { to: "/ask", key: "navAsk" },
];

const TABS = ["/people", "/albums", "/photos"];
const MORE = ["/memories", "/dictionary", "/court", "/stats", "/book", "/ask"];

const MY_PROFILE = { ar: "بروفايلي", en: "My profile" };

function linkFor(to) {
  return LINKS.find((link) => link.to === to);
}

export default function Layout({ onLogout }) {
  const { t, lang, toggleLang } = useLang();
  const [moreOpen, setMoreOpen] = useState(false);
  const [personId, setPersonId] = useState(null);

  useEffect(() => {
    apiGet("/api/auth/me/")
      .then((data) => {
        const user = data && data.user ? data.user : data;
        setPersonId(user && user.person_id ? user.person_id : null);
      })
      .catch(() => {});
  }, []);

  const myProfileLabel = MY_PROFILE[lang] || MY_PROFILE.ar;
  const myProfilePath = personId ? `/people/${personId}` : null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <h1 className="topbar-title">{t("appName")}</h1>

        <nav className="topbar-links">
          {myProfilePath && (
            <NavLink
              to={myProfilePath}
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              {myProfileLabel}
            </NavLink>
          )}
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/people"}
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              {t(link.key)}
            </NavLink>
          ))}
        </nav>

        <div className="topbar-actions">
          <FontPicker />
          <button
            type="button"
            className="lang-btn"
            onClick={toggleLang}
            aria-label={t("switchTo")}
            title={t("switchTo")}
          >
            {lang === "ar" ? "EN" : "ع"}
          </button>
          <button
            type="button"
            className="topbar-btn hide-mobile"
            onClick={onLogout}
          >
            {t("logout")}
          </button>
        </div>
      </header>

      <main className="page-content">
        <Outlet />
      </main>

      {moreOpen && (
        <div className="more-sheet">
          {myProfilePath && (
            <NavLink
              to={myProfilePath}
              className="nav-link"
              onClick={() => setMoreOpen(false)}
            >
              {myProfileLabel}
            </NavLink>
          )}
          {MORE.map((to) => (
            <NavLink
              key={to}
              to={to}
              className="nav-link"
              onClick={() => setMoreOpen(false)}
            >
              {t(linkFor(to).key)}
            </NavLink>
          ))}
          <button type="button" onClick={onLogout}>
            {t("logout")}
          </button>
        </div>
      )}

      <nav className="bottom-tabs">
        {TABS.map((to) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/people"}
            onClick={() => setMoreOpen(false)}
            className={({ isActive }) =>
              isActive ? "tab-item active" : "tab-item"
            }
          >
            <span className="tab-dot" />
            {t(linkFor(to).key)}
          </NavLink>
        ))}
        <button
          type="button"
          className="tab-item"
          onClick={() => setMoreOpen((open) => !open)}
        >
          <span className="tab-dot" />
          {t("navMore")}
        </button>
      </nav>
    </div>
  );
}