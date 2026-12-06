import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiGet } from "../api";
import PersonAvatar from "../components/PersonAvatar";
import PersonDialog from "../components/PersonDialog";
import { useLang } from "../i18n/useLang";
import "./PeoplePage.css";

export default function PeoplePage() {
  const { t } = useLang();
  const navigate = useNavigate();
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [me, setMe] = useState(null);
  const [showCreate, setShowCreate] = useState(false);

  const canCreate = !(me && me.is_staff === false);

  useEffect(() => {
    apiGet("/api/auth/me/")
      .then((data) => setMe(data && data.user ? data.user : data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiGet("/api/people/")
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : [];
        setPeople([...list].sort((a, b) => a.id - b.id));
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setFailed(true);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function personSaved(saved) {
    setShowCreate(false);
    if (saved && saved.id) navigate(`/people/${saved.id}`);
  }

  return (
    <section className="people-page">
      <div className="people-head">
        <h2>{t("peopleTitle")}</h2>
        {canCreate && (
          <button
            type="button"
            className="upload-btn"
            onClick={() => setShowCreate(true)}
          >
            + {t("newPerson")}
          </button>
        )}
      </div>

      {failed && <p className="page-message error">{t("loadError")}</p>}
      {loading && <p className="page-message">{t("loading")}</p>}
      {!loading && !failed && people.length === 0 && (
        <p className="page-message">{t("noPeople")}</p>
      )}

      {people.length > 0 && (
        <div className="people-grid">
          {people.map((person) => (
            <Link
              key={person.id}
              to={`/people/${person.id}`}
              className="people-card"
            >
              <PersonAvatar person={person} size={96} />
              <span className="people-card-name">{person.name}</span>
              {person.nickname && (
                <span className="people-card-nick">{person.nickname}</span>
              )}
            </Link>
          ))}
        </div>
      )}

      {showCreate && (
        <PersonDialog
          person={null}
          onClose={() => setShowCreate(false)}
          onSaved={personSaved}
        />
      )}
    </section>
  );
}