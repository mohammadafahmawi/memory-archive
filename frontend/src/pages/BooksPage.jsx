import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiGet, apiSend, mediaPath } from "../api";
import BookDialog from "../components/BookDialog";
import ConfirmDialog from "../components/ConfirmDialog";
import { useLang } from "../i18n/useLang";
import "./BooksPage.css";

export default function BooksPage() {
  const { t } = useLang();
  const navigate = useNavigate();
  const [books, setBooks] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [showDialog, setShowDialog] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    apiGet("/api/photos/")
      .then((data) => setPhotos(Array.isArray(data) ? data : []))
      .catch(() => {});
    apiGet("/api/auth/me/")
      .then((data) => setMe(data && data.user ? data.user : data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiGet("/api/books/")
      .then((data) => {
        if (cancelled) return;
        setBooks(Array.isArray(data) ? data : []);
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

  const photosById = Object.fromEntries(photos.map((p) => [p.id, p]));

  function canManage(book) {
    if (!me) return true;
    if (me.is_staff) return true;
    if (me.id !== undefined && book.created_by !== undefined) {
      return me.id === book.created_by;
    }
    return true;
  }

  function bookCreated(saved) {
    setShowDialog(false);
    navigate(`/book/${saved.id}`);
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError("");
    try {
      await apiSend("DELETE", `/api/books/${toDelete.id}/delete/`);
      setToDelete(null);
      setReloadKey((key) => key + 1);
    } catch {
      setDeleteError(t("deleteBookError"));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="books-page">
      <div className="books-head">
        <h2>{t("booksTitle")}</h2>
        <button
          type="button"
          className="upload-btn"
          onClick={() => setShowDialog(true)}
        >
          + {t("newBook")}
        </button>
      </div>

      {failed && <p className="page-message error">{t("loadError")}</p>}
      {loading && <p className="page-message">{t("loading")}</p>}
      {!loading && !failed && books.length === 0 && (
        <p className="page-message">{t("noBooks")}</p>
      )}

      <div className="books-grid">
        {books.map((book) => {
          const cover = photosById[book.cover_photo];
          const src = cover ? cover.thumbnail || cover.image : null;
          return (
            <article key={book.id} className="book-card">
              <button
                type="button"
                className="book-open"
                onClick={() => navigate(`/book/${book.id}`)}
              >
                <span className="book-polaroid">
                  {src ? (
                    <img src={mediaPath(src)} alt="" />
                  ) : (
                    <span className="book-nocover">📖</span>
                  )}
                </span>
                <span className="book-title">{book.title}</span>
                {book.subtitle && (
                  <span className="book-subtitle">{book.subtitle}</span>
                )}
              </button>

              {canManage(book) && (
                <button
                  type="button"
                  className="book-delete"
                  onClick={() => {
                    setDeleteError("");
                    setToDelete(book);
                  }}
                >
                  {t("deleteBook")}
                </button>
              )}
            </article>
          );
        })}
      </div>

      {showDialog && (
        <BookDialog
          onClose={() => setShowDialog(false)}
          onSaved={bookCreated}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title={t("deleteBookTitle")}
          message={t("deleteBookMessage").replace("{title}", toDelete.title)}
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