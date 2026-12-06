import { useEffect, useState } from "react";
import { apiGet, apiSend, mediaPath } from "../api";
import CaseDialog from "../components/CaseDialog";
import ConfirmDialog from "../components/ConfirmDialog";
import { useLang } from "../i18n/useLang";
import "./CourtPage.css";

function Avatar({ person }) {
  if (!person) return null;
  if (person.avatar) {
    return <img className="court-avatar" src={mediaPath(person.avatar)} alt="" />;
  }
  return (
    <span className="court-avatar court-avatar-letter">
      {person.name.charAt(0)}
    </span>
  );
}

export default function CourtPage() {
  const { t } = useLang();
  const [cases, setCases] = useState([]);
  const [people, setPeople] = useState([]);
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [voteBusy, setVoteBusy] = useState(false);
  const [voteError, setVoteError] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [caseToDelete, setCaseToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const peopleById = Object.fromEntries(people.map((p) => [p.id, p]));

  useEffect(() => {
    apiGet("/api/people/")
      .then((data) => setPeople(Array.isArray(data) ? data : []))
      .catch(() => {});
    apiGet("/api/auth/me/")
      .then((data) => setMe(data && data.user ? data.user : data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiGet("/api/cases/")
      .then((data) => {
        if (cancelled) return;
        setCases(Array.isArray(data) ? data : []);
        setLoading(false);
        setFailed(false);
      })
      .catch(() => {
        if (cancelled) return;
        setFailed(true);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const openCases = cases
    .filter((item) => item.status === "open")
    .sort(
      (a, b) =>
        new Date(a.voting_ends_at || 0) - new Date(b.voting_ends_at || 0),
    );
  const closedCases = cases.filter((item) => item.status !== "open");

  const featured =
    cases.find((item) => item.id === selectedId) ||
    openCases[0] ||
    closedCases[0] ||
    null;
  const featuredId = featured ? featured.id : null;

  useEffect(() => {
    if (featuredId === null) return undefined;
    let cancelled = false;
    apiGet(`/api/cases/${featuredId}/`)
      .then((data) => {
        if (!cancelled) setDetail({ id: featuredId, data });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [featuredId, reloadKey]);

  useEffect(() => {
    if (!featured || featured.status !== "open" || !featured.voting_ends_at) {
      return;
    }
    if (new Date(featured.voting_ends_at).getTime() <= now) {
      setReloadKey((key) => key + 1);
    }
  }, [now, featured]);

  const current =
    featured && detail && detail.id === featured.id
      ? { ...featured, ...detail.data }
      : featured;

  function timeLeft(endsAt) {
    if (!endsAt) return null;
    const ms = new Date(endsAt).getTime() - now;
    if (ms <= 0) return null;
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    if (hours === 0 && minutes < 1) return t("courtEndingSoon");
    if (hours === 0) return `${minutes} ${t("courtMinutes")}`;
    return `${hours} ${t("courtHours")} ${minutes} ${t("courtMinutes")}`;
  }

  function canManage(item) {
    if (!me) return true;
    if (me.is_staff) return true;
    if (me.id !== undefined && item.filed_by !== undefined) {
      return me.id === item.filed_by;
    }
    return true;
  }

  async function vote(choice) {
    if (!current || voteBusy) return;
    setVoteBusy(true);
    setVoteError("");
    try {
      await apiSend("POST", `/api/cases/${current.id}/vote/`, { choice });
      setReloadKey((key) => key + 1);
    } catch (err) {
      const message = (err && err.message) || "";
      if (/accused/i.test(message)) setVoteError(t("courtAccusedCannotVote"));
      else if (/ended/i.test(message)) setVoteError(t("courtVotingEnded"));
      else setVoteError(t("courtVoteError"));
    } finally {
      setVoteBusy(false);
    }
  }

  function caseSaved(saved) {
    setShowDialog(false);
    setSelectedId(saved.id);
    setReloadKey((key) => key + 1);
  }

  function askDelete(item) {
    setDeleteError("");
    setCaseToDelete(item);
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError("");
    try {
      await apiSend("DELETE", `/api/cases/${caseToDelete.id}/delete/`);
      setCaseToDelete(null);
      setSelectedId(null);
      setDetail(null);
      setReloadKey((key) => key + 1);
    } catch {
      setDeleteError(t("deleteCaseError"));
    } finally {
      setDeleting(false);
    }
  }

  function select(id) {
    setSelectedId(id);
    setVoteError("");
  }

  function verdictLabel(item) {
    if (item.verdict === "guilty") return t("courtGuilty");
    if (item.verdict === "innocent") return t("courtInnocent");
    return t("courtTie");
  }

  function verdictClass(item) {
    if (item.verdict === "guilty") return "court-stamp";
    if (item.verdict === "innocent") return "court-stamp innocent";
    return "court-stamp tie";
  }

  function listItem(item) {
    const accused = peopleById[item.accused];
    const left = item.status === "open" ? timeLeft(item.voting_ends_at) : null;
    return (
      <button
        key={item.id}
        type="button"
        className={
          item.id === featuredId ? "court-item selected" : "court-item"
        }
        onClick={() => select(item.id)}
      >
        <span className="court-item-main">
          <span className="court-item-title">{item.title}</span>
          <span className="court-item-sub">
            <Avatar person={accused} />
            {accused ? accused.name : ""}
            {left && <span className="court-timer">⏳ {left}</span>}
          </span>
        </span>
        {item.status !== "open" && (
          <span className={verdictClass(item)}>{verdictLabel(item)}</span>
        )}
      </button>
    );
  }

  const others = openCases.filter((item) => item.id !== featuredId);
  const closedOthers = closedCases.filter((item) => item.id !== featuredId);
  const currentAccused = current ? peopleById[current.accused] : null;
  const isOpen = current && current.status === "open";
  const guilty = current ? current.guilty_votes : 0;
  const innocent = current ? current.innocent_votes : 0;
  const myVote = current ? current.my_vote : null;

  return (
    <section className="court-page">
      <div className="court-head">
        <h2>{t("courtTitle")}</h2>
        <button
          type="button"
          className="upload-btn"
          onClick={() => setShowDialog(true)}
        >
          + {t("newCase")}
        </button>
      </div>

      {failed && <p className="page-message error">{t("loadError")}</p>}
      {loading && <p className="page-message">{t("loading")}</p>}
      {!loading && !failed && cases.length === 0 && (
        <p className="page-message">{t("courtNoCases")}</p>
      )}

      {current && (
        <div className="court-featured">
          <div className="court-featured-top">
            <h3 className="court-title">{current.title}</h3>
            {!isOpen && (
              <span className={verdictClass(current)}>
                {verdictLabel(current)}
              </span>
            )}
          </div>

          <div className="court-meta">
            {currentAccused && (
              <span className="court-who">
                <Avatar person={currentAccused} />
                {t("courtAccusedLabel")} {currentAccused.name}
              </span>
            )}
            {isOpen && timeLeft(current.voting_ends_at) && (
              <span className="court-timer">
                ⏳ {t("courtTimeLeft")} {timeLeft(current.voting_ends_at)}
              </span>
            )}
          </div>

          {current.description && (
            <p className="court-text">{current.description}</p>
          )}
          {current.sentence && (
            <p className="court-text">
              <b>{t("caseSentence")}:</b> {current.sentence}
            </p>
          )}

          <div className="court-scale">
            <div
              className={
                guilty > innocent ? "court-pan guilty lead" : "court-pan guilty"
              }
            >
              <span>{t("courtGuilty")}</span>
              <b>{guilty}</b>
            </div>
            <div className="court-balance" aria-hidden="true">
              ⚖️
            </div>
            <div
              className={
                innocent > guilty
                  ? "court-pan innocent lead"
                  : "court-pan innocent"
              }
            >
              <span>{t("courtInnocent")}</span>
              <b>{innocent}</b>
            </div>
          </div>

          {isOpen && (
            <div className="court-vote">
              <button
                type="button"
                className={myVote === "guilty" ? "guilty on" : "guilty"}
                onClick={() => vote("guilty")}
                disabled={voteBusy}
              >
                {t("courtGuilty")}
              </button>
              <button
                type="button"
                className={myVote === "innocent" ? "innocent on" : "innocent"}
                onClick={() => vote("innocent")}
                disabled={voteBusy}
              >
                {t("courtInnocent")}
              </button>
            </div>
          )}
          {voteError && <p className="page-message error">{voteError}</p>}

          {canManage(current) && (
            <div className="court-actions">
              <button
                type="button"
                className="danger"
                onClick={() => askDelete(current)}
              >
                {t("deleteCase")}
              </button>
            </div>
          )}
        </div>
      )}

      {others.length > 0 && (
        <>
          <h3 className="court-section">{t("courtOtherOpen")}</h3>
          <div className="court-list">{others.map(listItem)}</div>
        </>
      )}

      {closedOthers.length > 0 && (
        <>
          <h3 className="court-section">{t("courtClosedCases")}</h3>
          <div className="court-list">{closedOthers.map(listItem)}</div>
        </>
      )}

      {showDialog && (
        <CaseDialog
          people={people}
          onClose={() => setShowDialog(false)}
          onSaved={caseSaved}
        />
      )}

      {caseToDelete && (
        <ConfirmDialog
          title={t("deleteCaseTitle")}
          message={t("deleteCaseMessage").replace("{title}", caseToDelete.title)}
          confirmLabel={deleting ? t("deleting") : t("delete")}
          cancelLabel={t("cancel")}
          busy={deleting}
          error={deleteError}
          onConfirm={confirmDelete}
          onCancel={() => setCaseToDelete(null)}
        />
      )}
    </section>
  );
}