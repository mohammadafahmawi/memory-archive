import { useEffect, useState } from "react";
import { apiGet, apiSend, mediaPath } from "../api";
import ConfirmDialog from "../components/ConfirmDialog";
import MemoryDialog from "../components/MemoryDialog";
import PhotoViewer from "../components/PhotoViewer";
import { formatDate } from "../format";
import { useLang } from "../i18n/useLang";
import "./MemoriesPage.css";

export default function MemoriesPage() {
  const { t, lang } = useLang();
  const [memories, setMemories] = useState([]);
  const [people, setPeople] = useState([]);
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [memPhotos, setMemPhotos] = useState(null);
  const [viewerIndex, setViewerIndex] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    apiGet("/api/people/")
      .then((data) => setPeople(Array.isArray(data) ? data : []))
      .catch(() => {});
    apiGet("/api/auth/me/")
      .then((data) => setMe(data && data.user ? data.user : data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiGet("/api/memories/")
      .then((data) => {
        if (cancelled) return;
        setMemories(Array.isArray(data) ? data : []);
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

  useEffect(() => {
    if (openId === null) return undefined;
    let cancelled = false;
    apiGet(`/api/memories/${openId}/`)
      .then((data) => {
        if (cancelled) return;
        setMemPhotos({
          memoryId: openId,
          photos: Array.isArray(data.photos) ? data.photos : [],
        });
      })
      .catch(() => {
        if (!cancelled) setMemPhotos({ memoryId: openId, photos: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [openId, reloadKey]);

  const openPhotos =
    memPhotos && memPhotos.memoryId === openId ? memPhotos.photos : null;
  const peopleById = Object.fromEntries(people.map((p) => [p.id, p]));

  function canManage(memory) {
    if (!me) return true;
    if (me.is_staff) return true;
    if (me.id !== undefined && memory.created_by !== undefined) {
      return me.id === memory.created_by;
    }
    return true;
  }

  function dateRange(memory) {
    if (!memory.start_date && !memory.end_date) return "";
    if (memory.start_date && memory.end_date && memory.start_date !== memory.end_date) {
      return `${formatDate(memory.start_date, lang)} – ${formatDate(memory.end_date, lang)}`;
    }
    return formatDate(memory.start_date || memory.end_date, lang);
  }

  function updatePhoto(id, patch) {
    setMemPhotos((previous) =>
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
    setMemPhotos((previous) =>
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

  function memorySaved(saved) {
    setDialog(null);
    setOpenId(saved.id);
    setReloadKey((key) => key + 1);
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError("");
    try {
      await apiSend("DELETE", `/api/memories/${toDelete.id}/delete/`);
      setToDelete(null);
      setOpenId(null);
      setReloadKey((key) => key + 1);
    } catch {
      setDeleteError(t("deleteMemoryError"));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="mem-page">
      <div className="mem-head">
        <h2>{t("memoriesTitle")}</h2>
        <button
          type="button"
          className="upload-btn"
          onClick={() => setDialog({ memory: null })}
        >
          + {t("newMemory")}
        </button>
      </div>

      {failed && <p className="page-message error">{t("loadError")}</p>}
      {loading && <p className="page-message">{t("loading")}</p>}
      {!loading && !failed && memories.length === 0 && (
        <p className="page-message">{t("noMemories")}</p>
      )}

      <div className="mem-list">
        {memories.map((memory) => {
          const isOpen = openId === memory.id;
          const range = dateRange(memory);
          return (
            <article
              key={memory.id}
              className={isOpen ? "mem-row open" : "mem-row"}
            >
              <div className={`mem-mosaic count-${memory.previews.length}`}>
                {memory.previews.length === 0 && (
                  <span className="mem-empty">📷</span>
                )}
                {memory.previews.map((url) => (
                  <img key={url} src={mediaPath(url)} alt="" />
                ))}
              </div>

              <div className="mem-body">
                <button
                  type="button"
                  className="mem-main"
                  onClick={() => setOpenId(isOpen ? null : memory.id)}
                >
                  <span className="mem-title">{memory.title}</span>
                  {range && <span className="mem-date">{range}</span>}
                  {memory.story && (
                    <span className={isOpen ? "mem-story full" : "mem-story"}>
                      {memory.story}
                    </span>
                  )}
                </button>

                <div className="mem-foot">
                  <span className="mem-count">
                    {memory.photo_count} {t("memoryPhotosCount")}
                  </span>
                  {memory.created_by_name && (
                    <span className="mem-by">
                      {t("memoryAddedBy")} {memory.created_by_name}
                    </span>
                  )}
                </div>

                {isOpen && memory.photo_count > 0 && (
                  <div className="mem-photos">
                    {openPhotos === null && (
                      <p className="page-message">{t("loading")}</p>
                    )}
                    {openPhotos &&
                      openPhotos.map((photo, photoIndex) => {
                        const src = photo.thumbnail || photo.image;
                        return (
                          <button
                            key={photo.id}
                            type="button"
                            className="mem-photo"
                            onClick={() => setViewerIndex(photoIndex)}
                          >
                            {src ? (
                              <img src={mediaPath(src)} alt="" />
                            ) : (
                              <span className="mem-video">▶</span>
                            )}
                          </button>
                        );
                      })}
                  </div>
                )}

                {isOpen && canManage(memory) && (
                  <div className="mem-actions">
                    <button type="button" onClick={() => setDialog({ memory })}>
                      {t("edit")}
                    </button>
                    <button
                      type="button"
                      className="danger"
                      onClick={() => {
                        setDeleteError("");
                        setToDelete(memory);
                      }}
                    >
                      {t("deleteMemory")}
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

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
        <MemoryDialog
          memory={dialog.memory}
          onClose={() => setDialog(null)}
          onSaved={memorySaved}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title={t("deleteMemoryTitle")}
          message={t("deleteMemoryMessage").replace("{title}", toDelete.title)}
          confirmLabel={deleting ? t("deleting") : t("delete")}
          cancelLabel={t("cancel")}
          busy={deleting}
          error={deleteError}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </section>
  );
}