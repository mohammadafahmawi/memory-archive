import { useEffect, useState } from "react";
import { apiGet, apiSend, mediaPath } from "../api";
import ConfirmDialog from "../components/ConfirmDialog";
import PhotoViewer from "../components/PhotoViewer";
import TermDialog from "../components/TermDialog";
import { useLang } from "../i18n/useLang";
import "./DictionaryPage.css";

const ALPHABET = "ابتثجحخدذرزسشصضطظعغفقكلمنهوي";

function letterOf(word) {
  const first = word.trim().charAt(0);
  if ("أإآٱ".includes(first)) return "ا";
  if (first === "ة") return "ه";
  if (first === "ى" || first === "ئ") return "ي";
  if (first === "ؤ") return "و";
  return ALPHABET.includes(first) ? first : "#";
}

function groupTerms(terms) {
  const groups = {};
  terms.forEach((term) => {
    const letter = letterOf(term.word);
    if (!groups[letter]) groups[letter] = [];
    groups[letter].push(term);
  });

  const order = [...ALPHABET, "#"];
  return order
    .filter((letter) => groups[letter])
    .map((letter) => ({
      letter,
      items: groups[letter].sort((a, b) => a.word.localeCompare(b.word, "ar")),
    }));
}

export default function DictionaryPage() {
  const { t } = useLang();
  const [terms, setTerms] = useState([]);
  const [people, setPeople] = useState([]);
  const [me, setMe] = useState(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [termToDelete, setTermToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [termPhotos, setTermPhotos] = useState(null);
  const [viewerIndex, setViewerIndex] = useState(null);

  useEffect(() => {
    apiGet("/api/people/")
      .then((data) => setPeople(Array.isArray(data) ? data : []))
      .catch(() => {});
    apiGet("/api/auth/me/")
      .then((data) => setMe(data && data.user ? data.user : data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFailed(false);

    const query = debouncedSearch.trim();
    const url = query
      ? `/api/terms/?search=${encodeURIComponent(query)}`
      : "/api/terms/";

    apiGet(url)
      .then((data) => {
        if (cancelled) return;
        setTerms(Array.isArray(data) ? data : []);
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
  }, [debouncedSearch, reloadKey]);

  useEffect(() => {
    if (openId === null) return undefined;
    let cancelled = false;
    apiGet(`/api/photos/?term=${openId}`)
      .then((data) => {
        if (cancelled) return;
        setTermPhotos({
          termId: openId,
          photos: Array.isArray(data) ? data : [],
        });
      })
      .catch(() => {
        if (!cancelled) setTermPhotos({ termId: openId, photos: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [openId, reloadKey]);

  const openPhotos =
    termPhotos && termPhotos.termId === openId ? termPhotos.photos : null;
  const peopleById = Object.fromEntries(people.map((p) => [p.id, p]));

  function updatePhoto(id, patch) {
    setTermPhotos((previous) =>
      previous
        ? {
            ...previous,
            photos: previous.photos.map((photo) =>
              photo.id === id ? { ...photo, ...patch } : photo,
            ),
          }
        : previous,
    );
  }

  function removePhoto(id) {
    setTermPhotos((previous) =>
      previous
        ? { ...previous, photos: previous.photos.filter((p) => p.id !== id) }
        : previous,
    );
    setViewerIndex(null);
    setReloadKey((key) => key + 1);
  }

  function closeViewer() {
    setViewerIndex(null);
    setReloadKey((key) => key + 1);
  }

  function canManage(term) {
    if (!me) return true;
    if (me.is_staff) return true;
    if (me.id !== undefined && term.created_by !== undefined) {
      return me.id === term.created_by;
    }
    return true;
  }

  function jumpTo(letter) {
    const section = document.getElementById(`dict-letter-${letter}`);
    if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function termSaved(saved) {
    setDialog(null);
    setOpenId(saved.id);
    setReloadKey((key) => key + 1);
  }

  function askDelete(term) {
    setDeleteError("");
    setTermToDelete(term);
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError("");
    try {
      await apiSend("DELETE", `/api/terms/${termToDelete.id}/delete/`);
      setTermToDelete(null);
      setOpenId(null);
      setReloadKey((key) => key + 1);
    } catch {
      setDeleteError(t("deleteTermError"));
    } finally {
      setDeleting(false);
    }
  }

  const groups = groupTerms(terms);

  return (
    <section className="dict-page">
      <div className="dict-head">
        <h2>{t("dictionaryTitle")}</h2>
        <button
          type="button"
          className="upload-btn"
          onClick={() => setDialog({ term: null })}
        >
          + {t("newTerm")}
        </button>
      </div>

      <input
        id="dict-search"
        className="dict-search"
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder={t("searchTerms")}
      />

      {failed && <p className="page-message error">{t("loadError")}</p>}
      {loading && <p className="page-message">{t("loading")}</p>}
      {!loading && !failed && terms.length === 0 && (
        <p className="page-message">
          {debouncedSearch.trim() ? t("noTermResults") : t("noTerms")}
        </p>
      )}

      {!failed && terms.length > 0 && (
        <div className="dict-body">
          <div className="dict-list">
            {groups.map((group) => (
              <div
                key={group.letter}
                id={`dict-letter-${group.letter}`}
                className="dict-group"
              >
                <h3 className="dict-letter-title">{group.letter}</h3>
                <div className="dict-cards">
                  {group.items.map((term) => (
                    <div
                      key={term.id}
                      className={
                        openId === term.id ? "term-card open" : "term-card"
                      }
                    >
                      <button
                        type="button"
                        className="term-main"
                        onClick={() =>
                          setOpenId(openId === term.id ? null : term.id)
                        }
                      >
                        <span className="term-word">{term.word}</span>
                        <span className="term-meaning">{term.meaning}</span>

                        {openId === term.id && term.origin_story && (
                          <span className="term-story">
                            <b>{t("originStory")}</b>
                            {term.origin_story}
                          </span>
                        )}
                      </button>

                      <div className="term-foot">
                        {term.first_said_by_name && (
                          <span className="term-by">
                            {t("firstSaidBy")} {term.first_said_by_name}
                          </span>
                        )}
                        {term.previews.length > 0 && (
                          <span className="term-previews">
                            {term.previews.map((url) => (
                              <img key={url} src={mediaPath(url)} alt="" />
                            ))}
                            {term.photo_count > term.previews.length && (
                              <span className="term-more">
                                +{term.photo_count - term.previews.length}
                              </span>
                            )}
                          </span>
                        )}
                      </div>

                      {openId === term.id && term.photo_count > 0 && (
                        <div className="term-photos">
                          <b>{t("linkedPhotos")}</b>
                          {openPhotos === null && (
                            <p className="page-message">{t("loading")}</p>
                          )}
                          {openPhotos && (
                            <div className="term-photos-grid">
                              {openPhotos.map((photo, photoIndex) => {
                                const src = photo.thumbnail || photo.image;
                                return (
                                  <button
                                    key={photo.id}
                                    type="button"
                                    className="term-photo"
                                    onClick={() => setViewerIndex(photoIndex)}
                                  >
                                    {src ? (
                                      <img src={mediaPath(src)} alt="" />
                                    ) : (
                                      <span className="term-photo-video">▶</span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {openId === term.id && canManage(term) && (
                        <div className="term-actions">
                          <button
                            type="button"
                            onClick={() => setDialog({ term })}
                          >
                            {t("edit")}
                          </button>
                          <button
                            type="button"
                            className="danger"
                            onClick={() => askDelete(term)}
                          >
                            {t("delete")}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <nav className="dict-letters" aria-label="letters">
            {groups.map((group) => (
              <button
                key={group.letter}
                type="button"
                onClick={() => jumpTo(group.letter)}
              >
                {group.letter}
              </button>
            ))}
          </nav>
        </div>
      )}

      {openPhotos && viewerIndex !== null && openPhotos[viewerIndex] && (
        <PhotoViewer
          photos={openPhotos}
          index={viewerIndex}
          peopleById={peopleById}
          onClose={closeViewer}
          onIndexChange={setViewerIndex}
          onPhotoUpdate={updatePhoto}
          onPhotoDelete={removePhoto}
        />
      )}

      {dialog && (
        <TermDialog
          term={dialog.term}
          people={people}
          onClose={() => setDialog(null)}
          onSaved={termSaved}
        />
      )}

      {termToDelete && (
        <ConfirmDialog
          title={t("deleteTermTitle")}
          message={t("deleteTermMessage").replace("{word}", termToDelete.word)}
          confirmLabel={deleting ? t("deleting") : t("delete")}
          cancelLabel={t("cancel")}
          busy={deleting}
          error={deleteError}
          onConfirm={confirmDelete}
          onCancel={() => setTermToDelete(null)}
        />
      )}
    </section>
  );
}