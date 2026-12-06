import { useEffect, useState } from "react";
import { apiGet, apiSend, mediaPath } from "../api";
import { formatDate } from "../format";
import { useLang } from "../i18n/useLang";
import ConfirmDialog from "./ConfirmDialog";
import "./PhotoViewer.css";

export default function PhotoViewer({
  photos,
  index,
  peopleById,
  onClose,
  onIndexChange,
  onPhotoUpdate,
  onPhotoDelete,
}) {
  const { t, lang } = useLang();
  const photo = photos[index];
  const isVideo = photo.media_type === "video";

  const [detail, setDetail] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [me, setMe] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [editBusy, setEditBusy] = useState(false);
  const [commentToDelete, setCommentToDelete] = useState(null);
  const [commentDeleting, setCommentDeleting] = useState(false);
  const [commentDeleteError, setCommentDeleteError] = useState("");
  const [menuId, setMenuId] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [termPickerOpen, setTermPickerOpen] = useState(false);
  const [allTerms, setAllTerms] = useState([]);

  const hasPrev = index > 0;
  const hasNext = index < photos.length - 1;
  const comments = detail && detail.photoId === photo.id ? detail.comments : null;
  const dialogOpen = showDelete || commentToDelete !== null;
  const availablePeople = Object.values(peopleById).filter(
    (person) => !photo.people.includes(person.id),
  );
  const photoTerms = photo.terms || [];
  const availableTerms = allTerms.filter(
    (term) => !photoTerms.some((linked) => linked.id === term.id),
  );

  function go(step) {
    const target = index + step;
    if (target < 0 || target >= photos.length) return;
    setError("");
    setText("");
    setEditingId(null);
    setMenuId(null);
    setPickerOpen(false);
    setTermPickerOpen(false);
    onIndexChange(target);
  }

  useEffect(() => {
    function onKey(event) {
      if (dialogOpen) return;
      const tag = event.target && event.target.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA";
      if (typing && event.key !== "Escape") return;
      if (event.key === "Escape") {
        if (pickerOpen || termPickerOpen) {
          setPickerOpen(false);
          setTermPickerOpen(false);
          return;
        }
        if (menuId !== null) {
          setMenuId(null);
          return;
        }
        if (editingId !== null) {
          setEditingId(null);
          return;
        }
        onClose();
        return;
      }
      const forward = lang === "ar" ? "ArrowLeft" : "ArrowRight";
      const backward = lang === "ar" ? "ArrowRight" : "ArrowLeft";
      if (event.key === forward) go(1);
      else if (event.key === backward) go(-1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    apiGet("/api/auth/me/")
      .then((data) => setMe(data && data.user ? data.user : data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    apiGet("/api/terms/")
      .then((data) => setAllTerms(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (menuId === null && !pickerOpen && !termPickerOpen) return undefined;
    function close() {
      setMenuId(null);
      setPickerOpen(false);
      setTermPickerOpen(false);
    }
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [menuId, pickerOpen, termPickerOpen]);

  useEffect(() => {
    let cancelled = false;
    apiGet(`/api/photos/${photo.id}/`)
      .then((data) => {
        if (!cancelled) {
          setDetail({ photoId: photo.id, comments: data.comments || [] });
        }
      })
      .catch(() => {
        if (!cancelled) setDetail({ photoId: photo.id, comments: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [photo.id]);

  function canManage(comment) {
    if (!me) return true;
    if (me.is_staff) return true;
    if (me.id !== undefined && comment.author !== undefined) {
      return me.id === comment.author;
    }
    if (me.username) return me.username === comment.author_name;
    return true;
  }

  async function toggleStar() {
    setError("");
    try {
      const data = await apiSend("POST", `/api/photos/${photo.id}/star/`);
      onPhotoUpdate(photo.id, {
        starred_by_me: data.starred,
        star_count: data.star_count,
      });
    } catch {
      setError(t("starError"));
    }
  }

  async function saveTags(ids) {
    setError("");
    try {
      const data = await apiSend("POST", `/api/photos/${photo.id}/people/`, {
        people: ids,
      });
      onPhotoUpdate(photo.id, { people: data.people });
    } catch {
      setError(t("tagError"));
    }
  }

  async function saveTerms(ids) {
    setError("");
    try {
      const data = await apiSend("POST", `/api/photos/${photo.id}/terms/`, {
        terms: ids,
      });
      onPhotoUpdate(photo.id, { terms: data.terms });
    } catch {
      setError(t("termLinkError"));
    }
  }

  async function submitComment(event) {
    event.preventDefault();
    const value = text.trim();
    if (!value || busy) return;
    setBusy(true);
    setError("");
    try {
      const created = await apiSend("POST", "/api/comments/create/", {
        photo: photo.id,
        text: value,
      });
      setDetail((previous) =>
        previous && previous.photoId === photo.id
          ? { ...previous, comments: [...previous.comments, created] }
          : previous,
      );
      setText("");
    } catch {
      setError(t("commentError"));
    } finally {
      setBusy(false);
    }
  }

  function startEdit(comment) {
    setError("");
    setEditingId(comment.id);
    setEditText(comment.text);
  }

  async function saveEdit(event) {
    event.preventDefault();
    const value = editText.trim();
    if (!value || editBusy) return;
    setEditBusy(true);
    setError("");
    try {
      const updated = await apiSend(
        "PATCH",
        `/api/comments/${editingId}/update/`,
        { text: value },
      );
      setDetail((previous) =>
        previous
          ? {
              ...previous,
              comments: previous.comments.map((comment) =>
                comment.id === editingId ? { ...comment, ...updated } : comment,
              ),
            }
          : previous,
      );
      setEditingId(null);
    } catch {
      setError(t("editCommentError"));
    } finally {
      setEditBusy(false);
    }
  }

  function askDeleteComment(comment) {
    setCommentDeleteError("");
    setCommentToDelete(comment.id);
  }

  async function confirmDeleteComment() {
    setCommentDeleting(true);
    setCommentDeleteError("");
    try {
      await apiSend("DELETE", `/api/comments/${commentToDelete}/delete/`);
      const removedId = commentToDelete;
      setDetail((previous) =>
        previous
          ? {
              ...previous,
              comments: previous.comments.filter(
                (comment) => comment.id !== removedId,
              ),
            }
          : previous,
      );
      setCommentToDelete(null);
    } catch {
      setCommentDeleteError(t("deleteCommentError"));
    } finally {
      setCommentDeleting(false);
    }
  }

  function askDelete() {
    setDeleteError("");
    setShowDelete(true);
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError("");
    try {
      await apiSend("DELETE", `/api/photos/${photo.id}/delete/`);
      setShowDelete(false);
      setDeleting(false);
      onPhotoDelete(photo.id);
    } catch {
      setDeleteError(t("deletePhotoError"));
      setDeleting(false);
    }
  }

  const title = photo.caption || (isVideo ? t("mediaVideo") : t("mediaPhoto"));
  const prevGlyph = lang === "ar" ? "›" : "‹";
  const nextGlyph = lang === "ar" ? "‹" : "›";

  return (
    <div className="viewer" role="dialog" aria-modal="true">
      <aside className="viewer-panel">
        <h3 className="viewer-title">{title}</h3>
        <p className="viewer-date">
          {formatDate(photo.taken_at || photo.created_at, lang)}
        </p>

        <button
          type="button"
          className={photo.starred_by_me ? "viewer-star on" : "viewer-star"}
          onClick={toggleStar}
        >
          ★ {t("star")} · {photo.star_count}
        </button>

        <div className="viewer-section">{t("peopleTitle")}</div>
        <div className="viewer-people">
          {photo.people.map((id) => (
            <span key={id} className="viewer-chip tagged">
              {peopleById[id]?.name || "?"}
              <button
                type="button"
                className="chip-remove"
                aria-label={t("removeTag")}
                title={t("removeTag")}
                onClick={() =>
                  saveTags(photo.people.filter((personId) => personId !== id))
                }
              >
                ✕
              </button>
            </span>
          ))}

          <div className="tag-wrap">
            <button
              type="button"
              className="tag-add"
              onClick={(event) => {
                event.stopPropagation();
                setTermPickerOpen(false);
                setPickerOpen((open) => !open);
              }}
            >
              + {t("tagPerson")}
            </button>
            {pickerOpen && (
              <div
                className="tag-picker"
                onClick={(event) => event.stopPropagation()}
              >
                {availablePeople.length === 0 && (
                  <p className="tag-empty">{t("noPeopleToTag")}</p>
                )}
                {availablePeople.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => saveTags([...photo.people, person.id])}
                  >
                    {person.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="viewer-section">{t("linkedTerms")}</div>
        <div className="viewer-people">
          {photoTerms.map((term) => (
            <span key={term.id} className="viewer-chip tagged">
              {term.word}
              <button
                type="button"
                className="chip-remove"
                aria-label={t("removeLink")}
                title={t("removeLink")}
                onClick={() =>
                  saveTerms(
                    photoTerms
                      .filter((linked) => linked.id !== term.id)
                      .map((linked) => linked.id),
                  )
                }
              >
                ✕
              </button>
            </span>
          ))}

          <div className="tag-wrap">
            <button
              type="button"
              className="tag-add"
              onClick={(event) => {
                event.stopPropagation();
                setPickerOpen(false);
                setTermPickerOpen((open) => !open);
              }}
            >
              + {t("linkTerm")}
            </button>
            {termPickerOpen && (
              <div
                className="tag-picker"
                onClick={(event) => event.stopPropagation()}
              >
                {availableTerms.length === 0 && (
                  <p className="tag-empty">{t("noTermsToLink")}</p>
                )}
                {availableTerms.map((term) => (
                  <button
                    key={term.id}
                    type="button"
                    onClick={() =>
                      saveTerms([...photoTerms.map((linked) => linked.id), term.id])
                    }
                  >
                    {term.word}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="viewer-section">{t("commentsTitle")}</div>
        {comments === null && <p className="viewer-empty">{t("loading")}</p>}
        {comments && comments.length === 0 && (
          <p className="viewer-empty">{t("noComments")}</p>
        )}
        {comments && comments.length > 0 && (
          <ul className="viewer-comments">
            {comments.map((comment) => (
              <li key={comment.id} className="viewer-comment">
                <b>{comment.author_name}</b>
                {editingId === comment.id ? (
                  <form className="viewer-edit-form" onSubmit={saveEdit}>
                    <input
                      className="viewer-input"
                      value={editText}
                      onChange={(event) => setEditText(event.target.value)}
                      autoFocus
                    />
                    <div className="viewer-comment-actions">
                      <button type="submit" disabled={editBusy}>
                        {t("save")}
                      </button>
                      <button type="button" onClick={() => setEditingId(null)}>
                        {t("cancel")}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    {comment.text}
                    {canManage(comment) && (
                      <>
                        <button
                          type="button"
                          className="comment-menu-btn"
                          aria-label={t("edit")}
                          onClick={(event) => {
                            event.stopPropagation();
                            setMenuId(menuId === comment.id ? null : comment.id);
                          }}
                        >
                          ⋯
                        </button>
                        {menuId === comment.id && (
                          <div className="comment-menu">
                            <button
                              type="button"
                              onClick={() => startEdit(comment)}
                            >
                              {t("edit")}
                            </button>
                            <button
                              type="button"
                              className="danger"
                              onClick={() => askDeleteComment(comment)}
                            >
                              {t("delete")}
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
        )}

        {error && <p className="viewer-error">{error}</p>}

        <form className="viewer-form" onSubmit={submitComment}>
          <input
            className="viewer-input"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={t("commentPlaceholder")}
          />
          <button className="viewer-send" type="submit" disabled={busy}>
            {t("send")}
          </button>
        </form>

        <button type="button" className="viewer-delete" onClick={askDelete}>
          {t("deletePhoto")}
        </button>
      </aside>

      <div className="viewer-stage">
        <button type="button" className="viewer-close" onClick={onClose}>
          {t("close")}
        </button>
        <div className="viewer-counter">
          {index + 1} / {photos.length}
        </div>

        <button
          type="button"
          className="viewer-nav prev"
          onClick={() => go(-1)}
          disabled={!hasPrev}
          aria-label={t("previous")}
        >
          {prevGlyph}
        </button>
        <button
          type="button"
          className="viewer-nav next"
          onClick={() => go(1)}
          disabled={!hasNext}
          aria-label={t("next")}
        >
          {nextGlyph}
        </button>

        {isVideo ? (
          <video key={photo.id} src={mediaPath(photo.video)} controls playsInline />
        ) : (
          <img key={photo.id} src={mediaPath(photo.image)} alt={title} />
        )}
      </div>

      {showDelete && (
        <ConfirmDialog
          title={t("deletePhotoTitle")}
          message={t("deletePhotoMessage")}
          confirmLabel={deleting ? t("deleting") : t("delete")}
          cancelLabel={t("cancel")}
          busy={deleting}
          error={deleteError}
          onConfirm={confirmDelete}
          onCancel={() => setShowDelete(false)}
        />
      )}

      {commentToDelete !== null && (
        <ConfirmDialog
          title={t("deleteCommentTitle")}
          message={t("deleteCommentMessage")}
          confirmLabel={commentDeleting ? t("deleting") : t("delete")}
          cancelLabel={t("cancel")}
          busy={commentDeleting}
          error={commentDeleteError}
          onConfirm={confirmDeleteComment}
          onCancel={() => setCommentToDelete(null)}
        />
      )}
    </div>
  );
}