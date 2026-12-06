import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiGet, mediaPath } from "../api";
import AlbumDialog from "../components/AlbumDialog";
import { useLang } from "../i18n/useLang";
import "./AlbumsPage.css";

const NEW_ALBUM_LABEL = { ar: "ألبوم جديد", en: "New album" };

export default function AlbumsPage() {
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const [albums, setAlbums] = useState(null);
  const [failed, setFailed] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiGet("/api/albums/")
      .then((data) => {
        if (!cancelled) setAlbums(data);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function formatDate(value) {
    if (!value) return "";
    const locale = lang === "ar" ? "ar-u-nu-latn" : "en-GB";
    return new Date(value).toLocaleDateString(locale, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  function albumCreated(result) {
    setShowDialog(false);
    const created = result && result.data ? result.data : result;
    if (created && created.id) {
      navigate(`/albums/${created.id}`);
    } else {
      setReloadKey((key) => key + 1);
    }
  }

  return (
    <section>
      <div className="page-head">
        <h2>{t("albumsTitle")}</h2>
        <button
          type="button"
          className="upload-btn"
          onClick={() => setShowDialog(true)}
        >
          + {NEW_ALBUM_LABEL[lang] || NEW_ALBUM_LABEL.ar}
        </button>
      </div>

      {failed && <p className="page-message error">{t("loadError")}</p>}
      {!failed && albums === null && (
        <p className="page-message">{t("loading")}</p>
      )}
      {albums && albums.length === 0 && (
        <p className="page-message">{t("noAlbums")}</p>
      )}

      {albums && albums.length > 0 && (
        <div className="albums-grid">
          {albums.map((album) => (
            <Link
              key={album.id}
              to={`/albums/${album.id}`}
              className="album-card"
            >
              <div className="album-cover">
                {album.cover ? (
                  <img src={mediaPath(album.cover)} alt={album.name} />
                ) : (
                  t("noCover")
                )}
              </div>
              <div className="album-info">
                <h3 className="album-name">{album.name}</h3>
                {album.event_date && (
                  <p className="album-date">{formatDate(album.event_date)}</p>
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
            </Link>
          ))}
        </div>
      )}

      {showDialog && (
        <AlbumDialog
          onClose={() => setShowDialog(false)}
          onCreated={albumCreated}
        />
      )}
    </section>
  );
}