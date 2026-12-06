import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiGet, mediaPath } from "../api";
import { formatDate } from "../format";
import { useLang } from "../i18n/useLang";
import "./BookReaderPage.css";

const LAYOUTS = {
  1: [{ right: "15%", top: "18%", width: "70%", rotate: -2 }],
  2: [
    { right: "8%", top: "5%", width: "56%", rotate: 3 },
    { left: "8%", top: "50%", width: "56%", rotate: -3 },
  ],
  3: [
    { right: "6%", top: "4%", width: "42%", rotate: 3 },
    { left: "6%", top: "32%", width: "42%", rotate: -4 },
    { right: "20%", top: "62%", width: "42%", rotate: -2 },
  ],
};

function splitStory(story, firstMax, restMax) {
  const words = (story || "").split(/\s+/).filter(Boolean);
  const chunks = [];
  let current = "";
  let limit = firstMax;
  words.forEach((word) => {
    if (current && `${current} ${word}`.length > limit) {
      chunks.push(current);
      current = word;
      limit = restMax;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  });
  if (current) chunks.push(current);
  return chunks;
}

function captionOf(photo) {
  if (photo.caption) return photo.caption;
  const first = (photo.comments || [])[0];
  return first ? `${first.author}: ${first.text}` : "";
}

function Polaroid({ photo, place }) {
  const style = {
    top: place.top,
    width: place.width,
    transform: `rotate(${place.rotate}deg)`,
  };
  if (place.right) style.right = place.right;
  if (place.left) style.left = place.left;

  return (
    <figure className="bk-polaroid" style={style}>
      {photo ? (
        <img src={mediaPath(photo.image)} alt="" />
      ) : (
        <span className="bk-nocover">📖</span>
      )}
      {photo && <figcaption>{captionOf(photo)}</figcaption>}
    </figure>
  );
}

export default function BookReaderPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, lang } = useLang();
  const [book, setBook] = useState(null);
  const [failed, setFailed] = useState(false);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    let cancelled = false;
    apiGet(`/api/books/${id}/`)
      .then((data) => {
        if (!cancelled) setBook(data);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  function dateRange(chapter) {
    if (!chapter.start_date && !chapter.end_date) return "";
    if (
      chapter.start_date &&
      chapter.end_date &&
      chapter.start_date !== chapter.end_date
    ) {
      return `${formatDate(chapter.start_date, lang)} – ${formatDate(chapter.end_date, lang)}`;
    }
    return formatDate(chapter.start_date || chapter.end_date, lang);
  }

  const pages = [];
  if (book) {
    pages.push({ type: "cover" });
    book.chapters.forEach((chapter, chapterIndex) => {
      const chunks = splitStory(chapter.story, 400, 560);
      const textPages = chunks.length > 0 ? chunks : [""];
      textPages.forEach((text, part) => {
        pages.push({
          type: "chapter",
          chapter,
          number: chapterIndex + 1,
          text,
          first: part === 0,
        });
      });
      for (let i = 0; i < chapter.photos.length; i += 3) {
        pages.push({ type: "photos", photos: chapter.photos.slice(i, i + 3) });
      }
    });
  }

  const total = pages.length;
  const hasPrev = current > 0;
  const hasNext = current < total - 1;

  useEffect(() => {
    function onKey(event) {
      const forward = lang === "ar" ? "ArrowLeft" : "ArrowRight";
      const backward = lang === "ar" ? "ArrowRight" : "ArrowLeft";
      if (event.key === forward) {
        setCurrent((value) => Math.min(value + 1, Math.max(total - 1, 0)));
      } else if (event.key === backward) {
        setCurrent((value) => Math.max(value - 1, 0));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lang, total]);

  if (failed) {
    return <p className="page-message error">{t("loadError")}</p>;
  }
  if (!book) {
    return <p className="page-message">{t("loading")}</p>;
  }

  const prevGlyph = lang === "ar" ? "›" : "‹";
  const nextGlyph = lang === "ar" ? "‹" : "›";

  function renderPage(page, index) {
    const className =
      index === current ? "bk-page current" : "bk-page";

    if (page.type === "cover") {
      return (
        <div key={index} className={className}>
          <div className="bk-cover">
            <div className="bk-small">{t("appName")}</div>
            <h1 className="bk-cover-title">{book.title}</h1>
            {book.subtitle && (
              <div className="bk-cover-sub">{book.subtitle}</div>
            )}
          </div>
          <Polaroid
            photo={book.cover}
            place={{ right: "20%", top: "42%", width: "60%", rotate: -4 }}
          />
        </div>
      );
    }

    if (page.type === "chapter") {
      const range = dateRange(page.chapter);
      return (
        <div key={index} className={className}>
          <div className="bk-chapter">
            {page.first ? (
              <>
                <div className="bk-label">
                  {t("bookChapter")} {page.number}
                  {range ? ` · ${range}` : ""}
                </div>
                <h2 className="bk-chapter-title">{page.chapter.title}</h2>
              </>
            ) : (
              <div className="bk-label">{page.chapter.title} …</div>
            )}
            {page.text && <p className="bk-text">{page.text}</p>}
          </div>
          <div className="bk-number">{index}</div>
        </div>
      );
    }

    const places = LAYOUTS[page.photos.length];
    return (
      <div key={index} className={className}>
        {page.photos.map((photo, photoIndex) => (
          <Polaroid key={photo.id} photo={photo} place={places[photoIndex]} />
        ))}
        <div className="bk-number">{index}</div>
      </div>
    );
  }

  return (
    <section className="bk-reader">
      <div className="bk-toolbar">
        <button
          type="button"
          className="bk-link"
          onClick={() => navigate("/book")}
        >
          {t("bookBack")}
        </button>

        <div className="bk-nav">
          <button
            type="button"
            onClick={() => setCurrent((value) => value - 1)}
            disabled={!hasPrev}
            aria-label={t("previous")}
          >
            {prevGlyph}
          </button>
          <span>
            {current + 1} / {total}
          </span>
          <button
            type="button"
            onClick={() => setCurrent((value) => value + 1)}
            disabled={!hasNext}
            aria-label={t("next")}
          >
            {nextGlyph}
          </button>
        </div>

        <button
          type="button"
          className="upload-btn"
          onClick={() => window.print()}
        >
          {t("bookSavePdf")}
        </button>
      </div>

      {book.chapters.length === 0 && (
        <p className="page-message">{t("bookEmpty")}</p>
      )}

      <div className="bk-pages">{pages.map(renderPage)}</div>

      <p className="bk-hint">{t("bookPrintHint")}</p>
    </section>
  );
}