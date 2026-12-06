import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiGet, apiSend, apiSendForm, mediaPath } from "../api";
import ConfirmDialog from "../components/ConfirmDialog";
import PersonAvatar from "../components/PersonAvatar";
import PersonDialog from "../components/PersonDialog";
import PhotoCard from "../components/PhotoCard";
import PhotoViewer from "../components/PhotoViewer";
import { useLang } from "../i18n/useLang";
import "./PersonProfilePage.css";

const MAX_POSTS = 4;

const BANNERS = [
  "#3a2f8f, #7b4bb0 50%, #ff9a62",
  "#1f3a8f, #4a64c9 50%, #7fb6e6",
  "#7b2f6f, #a04a9c 50%, #ff7ab0",
  "#6a3b2a, #d9a066 50%, #ffd9a8",
  "#1f5a6a, #5fd1b8 50%, #7fb6e6",
  "#7a2a3a, #ff6a3a 50%, #ffd9a8",
];

const TEXT = {
  ar: {
    postsTitle: "من ذكرياتنا",
    addPhotos: "إضافة صور",
    uploading: "جارٍ الرفع...",
    noPosts: "لم تُضف صور لهذا البروفايل بعد.",
    tooMany: "يمكن إضافة {n} صور فقط (الحد الأقصى 4).",
    uploadError: "تعذّر رفع الصور. حاول مرة أخرى.",
    remove: "حذف الصورة",
    removeTitle: "حذف الصورة",
    removeMessage: "هل تريد حذف هذه الصورة من البروفايل؟",
    removeError: "تعذّر حذف الصورة.",
    tagged: "صور ظهر فيها",
    close: "إغلاق",
  },
  en: {
    postsTitle: "Our memories",
    addPhotos: "Add photos",
    uploading: "Uploading...",
    noPosts: "No photos have been added to this profile yet.",
    tooMany: "You can add only {n} more photos (max 4).",
    uploadError: "Could not upload the photos. Try again.",
    remove: "Remove photo",
    removeTitle: "Remove photo",
    removeMessage: "Remove this photo from the profile?",
    removeError: "Could not remove the photo.",
    tagged: "Appears in",
    close: "Close",
  },
};

export default function PersonProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, lang } = useLang();
  const text = TEXT[lang] || TEXT.ar;
  const fileInput = useRef(null);

  const [person, setPerson] = useState(null);
  const [peopleById, setPeopleById] = useState({});
  const [me, setMe] = useState(null);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [openIndex, setOpenIndex] = useState(null);
  const [lightbox, setLightbox] = useState(null);
  const [dialog, setDialog] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [postToRemove, setPostToRemove] = useState(null);
  const [showDelete, setShowDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");

  const isStaff = Boolean(me && me.is_staff);

  useEffect(() => {
    apiGet("/api/auth/me/")
      .then((data) => setMe(data && data.user ? data.user : data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    Promise.all([
      apiGet(`/api/people/${id}/`),
      apiGet("/api/people/").catch(() => []),
    ])
      .then(([data, list]) => {
        if (cancelled) return;
        const map = {};
        if (Array.isArray(list)) {
          list.forEach((item) => {
            map[item.id] = item;
          });
        }
        setPeopleById(map);
        setPerson(data);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  useEffect(() => {
    if (lightbox === null) return undefined;
    function onKey(event) {
      if (event.key === "Escape") setLightbox(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

  function mergePerson(saved) {
    setPerson((previous) => ({ ...previous, ...saved }));
  }

  function updatePhoto(photoId, patch) {
    setPerson((previous) => ({
      ...previous,
      photos: previous.photos.map((photo) =>
        photo.id === photoId ? { ...photo, ...patch } : photo,
      ),
    }));
  }

  function removePhoto(photoId) {
    const remaining = person.photos.length - 1;
    setPerson((previous) => ({
      ...previous,
      photos: previous.photos.filter((photo) => photo.id !== photoId),
    }));
    setOpenIndex((current) =>
      remaining <= 0 ? null : Math.min(current, remaining - 1),
    );
    setReloadKey((key) => key + 1);
  }

  async function onFiles(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (files.length === 0) return;

    const room = MAX_POSTS - person.posts.length;
    if (files.length > room) {
      setNotice(text.tooMany.replace("{n}", String(room)));
      return;
    }

    const form = new FormData();
    files.forEach((file) => form.append("files", file));

    setUploading(true);
    setNotice("");
    try {
      const saved = await apiSendForm(
        "POST",
        `/api/people/${id}/posts/`,
        form,
      );
      if (saved && saved.posts) mergePerson(saved);
      else setReloadKey((key) => key + 1);
    } catch {
      setNotice(text.uploadError);
    } finally {
      setUploading(false);
    }
  }

  async function confirmRemovePost() {
    setBusy(true);
    setDialogError("");
    try {
      const saved = await apiSend(
        "DELETE",
        `/api/people/${id}/posts/${postToRemove.id}/delete/`,
      );
      if (saved && saved.posts) mergePerson(saved);
      else setReloadKey((key) => key + 1);
      setPostToRemove(null);
    } catch {
      setDialogError(text.removeError);
    } finally {
      setBusy(false);
    }
  }

  async function confirmDeletePerson() {
    setBusy(true);
    setDialogError("");
    try {
      await apiSend("DELETE", `/api/people/${id}/delete/`);
      navigate("/people");
    } catch {
      setDialogError(t("deletePersonError"));
      setBusy(false);
    }
  }

  const banner = person
    ? BANNERS[person.id % BANNERS.length]
    : BANNERS[0];
  const posts = person ? person.posts || [] : [];
  const tagged = person ? person.photos || [] : [];

  return (
    <section className="pp-page">
      <Link to="/people" className="back-link">
        {t("back")}
      </Link>

      {failed && <p className="page-message error">{t("loadError")}</p>}
      {!failed && !person && <p className="page-message">{t("loading")}</p>}

      {person && (
        <>
          <div className="pp-card">
            <div
              className="pp-banner"
              style={{ background: `linear-gradient(120deg, ${banner})` }}
            />
            <div className="pp-avatar-wrap">
              <PersonAvatar person={person} size={120} />
            </div>

            <h2 className="pp-name">{person.name}</h2>
            {person.nickname && (
              <div className="pp-nick">
                <span className="pp-title">{person.nickname}</span>
              </div>
            )}

            <div className="pp-chips">
              <span className="pp-chip">
                {person.photo_count} {t("photosLabel")}
              </span>
              <span className="pp-chip">
                ★ {person.star_count} {t("starsLabel")}
              </span>
            </div>

            {isStaff && (
              <div className="pp-actions">
                {posts.length < MAX_POSTS && (
                  <button
                    type="button"
                    className="upload-btn"
                    disabled={uploading}
                    onClick={() => fileInput.current && fileInput.current.click()}
                  >
                    {uploading ? text.uploading : `+ ${text.addPhotos}`}
                  </button>
                )}
                <button
                  type="button"
                  className="upload-btn ghost"
                  onClick={() => setDialog(true)}
                >
                  {t("edit")}
                </button>
                <button
                  type="button"
                  className="upload-btn ghost pp-delete-btn"
                  onClick={() => {
                    setDialogError("");
                    setShowDelete(true);
                  }}
                >
                  {t("delete")}
                </button>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={onFiles}
                />
              </div>
            )}

            {notice && <p className="pp-notice">{notice}</p>}

            <h3 className="pp-section">{text.postsTitle}</h3>
            {posts.length === 0 ? (
              <p className="page-message">{text.noPosts}</p>
            ) : (
              <div className="pp-polaroids">
                {posts.map((post, index) => (
                  <figure className="pp-polaroid" key={post.id}>
                    <button
                      type="button"
                      className="pp-polaroid-btn"
                      onClick={() => setLightbox(index)}
                    >
                      <img src={mediaPath(post.image)} alt="" />
                    </button>
                    {isStaff && (
                      <button
                        type="button"
                        className="pp-remove"
                        title={text.remove}
                        aria-label={text.remove}
                        onClick={() => {
                          setDialogError("");
                          setPostToRemove(post);
                        }}
                      >
                        ×
                      </button>
                    )}
                  </figure>
                ))}
              </div>
            )}
          </div>

          {tagged.length > 0 && (
            <div className="pp-tagged">
              <h3 className="pp-section">{text.tagged}</h3>
              <div className="photos-grid">
                {tagged.map((photo, index) => (
                  <PhotoCard
                    key={photo.id}
                    photo={photo}
                    peopleById={peopleById}
                    onOpen={() => setOpenIndex(index)}
                  />
                ))}
              </div>
            </div>
          )}

          {openIndex !== null && tagged[openIndex] && (
            <PhotoViewer
              photos={tagged}
              index={openIndex}
              peopleById={peopleById}
              onClose={() => setOpenIndex(null)}
              onIndexChange={setOpenIndex}
              onPhotoUpdate={updatePhoto}
              onPhotoDelete={removePhoto}
            />
          )}

          {lightbox !== null && posts[lightbox] && (
            <div className="pp-lightbox" onClick={() => setLightbox(null)}>
              <img src={mediaPath(posts[lightbox].image)} alt="" />
              <button
                type="button"
                className="pp-lightbox-close"
                onClick={() => setLightbox(null)}
              >
                {text.close}
              </button>
            </div>
          )}

          {dialog && (
            <PersonDialog
              person={person}
              onClose={() => setDialog(false)}
              onSaved={(saved) => {
                setDialog(false);
                mergePerson(saved);
              }}
            />
          )}

          {postToRemove && (
            <ConfirmDialog
              title={text.removeTitle}
              message={text.removeMessage}
              confirmLabel={busy ? t("deleting") : t("delete")}
              cancelLabel={t("cancel")}
              busy={busy}
              error={dialogError}
              onConfirm={confirmRemovePost}
              onCancel={() => setPostToRemove(null)}
            />
          )}

          {showDelete && (
            <ConfirmDialog
              title={t("deletePersonTitle")}
              message={t("deletePersonMessage").replace("{name}", person.name)}
              confirmLabel={busy ? t("deleting") : t("delete")}
              cancelLabel={t("cancel")}
              busy={busy}
              error={dialogError}
              onConfirm={confirmDeletePerson}
              onCancel={() => setShowDelete(false)}
            />
          )}
        </>
      )}
    </section>
  );
}