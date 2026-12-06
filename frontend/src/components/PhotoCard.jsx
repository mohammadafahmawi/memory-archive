import { useState } from "react";
import { mediaPath } from "../api";
import { formatDate } from "../format";
import { useLang } from "../i18n/useLang";
import "./PhotoCard.css";

const AVATAR_COLORS = ["#ff9a62", "#9b8cff", "#7fb6e6", "#ff7ab0", "#d9a066", "#5be3a0"];

export default function PhotoCard({ photo, peopleById, onOpen }) {
  const { t, lang } = useLang();
  const isVideo = photo.media_type === "video";
  const [thumbFailed, setThumbFailed] = useState(false);
  const thumbUrl = photo.thumbnail && !thumbFailed ? photo.thumbnail : null;

  const title =
    photo.caption || (isVideo ? t("mediaVideo") : t("mediaPhoto"));
  const date = formatDate(photo.taken_at || photo.created_at, lang);
  const people = (photo.people || []).slice(0, 3);

  let media;
  if (isVideo) {
    media = thumbUrl ? (
      <img
        src={mediaPath(thumbUrl)}
        alt={title}
        loading="lazy"
        onError={() => setThumbFailed(true)}
      />
    ) : (
      <video
        src={`${mediaPath(photo.video)}#t=0.1`}
        preload="metadata"
        muted
        playsInline
      />
    );
  } else {
    media = (
      <img
        src={mediaPath(thumbUrl || photo.image)}
        alt={title}
        loading="lazy"
        onError={() => setThumbFailed(true)}
      />
    );
  }

  return (
    <button type="button" className="photo-card" onClick={onOpen}>
      <div className="photo-media">
        {media}
        {isVideo && (
          <>
            <span className="photo-badge">{t("mediaVideo")}</span>
            <span className="photo-play">▶</span>
          </>
        )}
      </div>

      <div className="photo-footer">
        <div className="photo-text">
          <div className="photo-title">{title}</div>
          <div className="photo-date">{date}</div>
        </div>

        <div className="photo-meta">
          {people.length > 0 && (
            <span className="avatars">
              {people.map((id) => {
                const name = peopleById[id]?.name || "?";
                return (
                  <span
                    key={id}
                    className="avatar"
                    title={name}
                    style={{ background: AVATAR_COLORS[id % AVATAR_COLORS.length] }}
                  >
                    {name.charAt(0)}
                  </span>
                );
              })}
            </span>
          )}
          <span className={photo.starred_by_me ? "star-chip on" : "star-chip"}>
            ★ {photo.star_count}
          </span>
        </div>
      </div>
    </button>
  );
}