import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiGet, apiSend } from "../api";
import ConfirmDialog from "../components/ConfirmDialog";
import PhotoCard from "../components/PhotoCard";
import PhotoViewer from "../components/PhotoViewer";
import UploadDialog from "../components/UploadDialog";
import { useLang } from "../i18n/useLang";
import "./AlbumPage.css";

const FILTERS = ["all", "image", "video"];

const FILTER_LABELS = {
  ar: {
    all: "الكل",
    image: "صور فقط",
    video: "فيديوهات فقط",
    empty: "لا توجد عناصر من هذا النوع في هذا الألبوم.",
  },
  en: {
    all: "All",
    image: "Photos only",
    video: "Videos only",
    empty: "There are no items of this type in this album.",
  },
};

export default function AlbumPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, lang } = useLang();
  const [album, setAlbum] = useState(null);
  const [peopleById, setPeopleById] = useState({});
  const [failed, setFailed] = useState(false);
  const [openIndex, setOpenIndex] = useState(null);
  const [showUpload, setShowUpload] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      apiGet(`/api/albums/${id}/`),
      apiGet("/api/people/").catch(() => []),
    ])
      .then(([albumData, people]) => {
        if (cancelled) return;
        const map = {};
        if (Array.isArray(people)) {
          people.forEach((person) => {
            map[person.id] = person;
          });
        }
        setPeopleById(map);
        setAlbum(albumData);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  const labels = FILTER_LABELS[lang] || FILTER_LABELS.ar;
  const allPhotos = album ? album.photos : [];
  const visiblePhotos =
    filter === "all"
      ? allPhotos
      : allPhotos.filter((photo) => photo.media_type === filter);
  const counts = {
    all: allPhotos.length,
    image: allPhotos.filter((photo) => photo.media_type !== "video").length,
    video: allPhotos.filter((photo) => photo.media_type === "video").length,
  };

  function changeFilter(value) {
    setFilter(value);
    setOpenIndex(null);
  }

  function updatePhoto(photoId, patch) {
    setAlbum((previous) => ({
      ...previous,
      photos: previous.photos.map((photo) =>
        photo.id === photoId ? { ...photo, ...patch } : photo,
      ),
    }));
  }

  function closeUpload(uploadedCount) {
    setShowUpload(false);
    if (uploadedCount > 0) setReloadKey((key) => key + 1);
  }

  function removePhoto(photoId) {
    const remaining = visiblePhotos.length - 1;
    setAlbum((previous) => {
      const removed = previous.photos.find((photo) => photo.id === photoId);
      const isVideo = removed && removed.media_type === "video";
      return {
        ...previous,
        photos: previous.photos.filter((photo) => photo.id !== photoId),
        photo_count: previous.photo_count - (removed && !isVideo ? 1 : 0),
        video_count: previous.video_count - (isVideo ? 1 : 0),
      };
    });
    setOpenIndex((current) =>
      remaining <= 0 ? null : Math.min(current, remaining - 1),
    );
  }

  function askDelete() {
    setDeleteError("");
    setShowDelete(true);
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError("");
    try {
      await apiSend("DELETE", `/api/albums/${id}/delete/`);
      navigate("/albums");
    } catch {
      setDeleteError(t("deleteAlbumError"));
      setDeleting(false);
    }
  }

  return (
    <section>
      <Link to="/albums" className="back-link">
        {t("back")}
      </Link>

      {failed && <p className="page-message error">{t("loadError")}</p>}
      {!failed && !album && <p className="page-message">{t("loading")}</p>}

      {album && (
        <>
          <div className="page-head album-page-head">
            <div className="album-head">
              <h2>{album.name}</h2>
              {album.description && (
                <p className="album-description">{album.description}</p>
              )}
              <div className="album-counts">
                <span>
                  {t("photosLabel")} {album.photo_count}
                </span>
                <span>
                  {t("videosLabel")} {album.video_count}
                </span>
              </div>
            </div>
            <div className="album-actions">
              <button
                type="button"
                className="upload-btn"
                onClick={() => setShowUpload(true)}
              >
                + {t("upload")}
              </button>
              <button
                type="button"
                className="upload-btn ghost album-delete-btn"
                onClick={askDelete}
              >
                {t("deleteAlbum")}
              </button>
            </div>
          </div>

          {allPhotos.length > 0 && (
            <div className="album-filter" role="group">
              {FILTERS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={filter === value ? "album-chip active" : "album-chip"}
                  onClick={() => changeFilter(value)}
                >
                  {labels[value]}
                  <span className="album-chip-count">{counts[value]}</span>
                </button>
              ))}
            </div>
          )}

          {allPhotos.length === 0 ? (
            <p className="page-message">{t("emptyAlbum")}</p>
          ) : visiblePhotos.length === 0 ? (
            <p className="page-message">{labels.empty}</p>
          ) : (
            <div className="photos-grid">
              {visiblePhotos.map((photo, index) => (
                <PhotoCard
                  key={photo.id}
                  photo={photo}
                  peopleById={peopleById}
                  onOpen={() => setOpenIndex(index)}
                />
              ))}
            </div>
          )}

          {openIndex !== null && visiblePhotos[openIndex] && (
            <PhotoViewer
              photos={visiblePhotos}
              index={openIndex}
              peopleById={peopleById}
              onClose={() => setOpenIndex(null)}
              onIndexChange={setOpenIndex}
              onPhotoUpdate={updatePhoto}
              onPhotoDelete={removePhoto}
            />
          )}

          {showUpload && (
            <UploadDialog albumId={album.id} onClose={closeUpload} />
          )}

          {showDelete && (
            <ConfirmDialog
              title={t("deleteAlbumTitle")}
              message={t("deleteAlbumMessage")
                .replace("{name}", album.name)
                .replace("{count}", String(album.photos.length))}
              confirmLabel={deleting ? t("deleting") : t("delete")}
              cancelLabel={t("cancel")}
              busy={deleting}
              error={deleteError}
              onConfirm={confirmDelete}
              onCancel={() => setShowDelete(false)}
            />
          )}
        </>
      )}
    </section>
  );
}