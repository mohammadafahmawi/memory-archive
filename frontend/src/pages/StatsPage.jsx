import { useEffect, useState } from "react";
import { apiGet, mediaPath } from "../api";
import { useLang } from "../i18n/useLang";
import "./StatsPage.css";

function Avatar({ person, name }) {
  if (person && person.avatar) {
    return (
      <img className="stats-avatar" src={mediaPath(person.avatar)} alt="" />
    );
  }
  return <span className="stats-avatar stats-avatar-letter">{name.charAt(0)}</span>;
}

export default function StatsPage() {
  const { t } = useLang();
  const [stats, setStats] = useState(null);
  const [people, setPeople] = useState([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    apiGet("/api/stats/")
      .then((data) => setStats(data))
      .catch(() => setFailed(true));
    apiGet("/api/people/")
      .then((data) => setPeople(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  const peopleById = Object.fromEntries(people.map((p) => [p.id, p]));

  const rows = stats
    ? [...stats.people].sort((a, b) => b.titles.length - a.titles.length)
    : [];

  const totals = stats
    ? [
        [stats.totals.photos, t("statsPhotos")],
        [stats.totals.albums, t("statsAlbums")],
        [stats.totals.people, t("statsPeople")],
        [stats.totals.comments, t("statsComments")],
        [stats.totals.memories, t("statsMemories")],
      ]
    : [];

  return (
    <section className="stats-page">
      <h2>{t("statsTitle")}</h2>

      {failed && <p className="page-message error">{t("loadError")}</p>}
      {!stats && !failed && <p className="page-message">{t("loading")}</p>}

      {stats && (
        <>
          <div className="stats-totals">
            {totals.map(([value, label]) => (
              <div key={label} className="stats-total">
                <b>{value}</b>
                {label}
              </div>
            ))}
          </div>

          {rows.length === 0 && (
            <p className="page-message">{t("statsEmpty")}</p>
          )}

          <div className="stats-cards">
            {rows.map((row) => (
              <article key={row.id} className="stats-card">
                <Avatar person={peopleById[row.id]} name={row.name} />
                <h3>{row.name}</h3>
                <span className="stats-nick">{row.nickname}</span>

                <div className="stats-badges">
                  {row.titles.map((title) => (
                    <span key={title} className="stats-badge">
                      🏆 {title}
                    </span>
                  ))}
                </div>

                <div className="stats-nums">
                  <span>
                    <b>{row.uploads}</b>
                    {t("statUploads")}
                  </span>
                  <span>
                    <b>{row.appearances}</b>
                    {t("statAppearances")}
                  </span>
                  <span>
                    <b>{row.comments}</b>
                    {t("statCommentsCount")}
                  </span>
                </div>

                <div className="stats-extra">
                  <span>
                    {t("statCases")} {row.cases_against}
                  </span>
                  <span>
                    {t("statTerms")} {row.terms_started}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}