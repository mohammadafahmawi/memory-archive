import { useEffect, useState } from "react";
import { apiGet } from "../api";
import PhotoCard from "../components/PhotoCard";
import PhotoViewer from "../components/PhotoViewer";
import { useLang } from "../i18n/useLang";
import "./PhotosPage.css";

const EMPTY_FILTERS = {
  search: "",
  album: "",
  person: "",
  mediaType: "",
  dateFrom: "",
  dateTo: "",
};

export default function PhotosPage() {
  const { t } = useLang();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [albums, setAlbums] = useState([]);
  const [people, setPeople] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [openIndex, setOpenIndex] = useState(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const peopleById = {};
  people.forEach((person) => {
    peopleById[person.id] = person;
  });

  useEffect(() => {
    apiGet("/api/albums/")
      .then((data) => setAlbums(Array.isArray(data) ? data : []))
      .catch(() => {});
    apiGet("/api/people/")
      .then((data) => setPeople(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(filters.search), 300);
    return () => clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFailed(false);

    const params = new URLSearchParams();
    const search = debouncedSearch.trim();
    if (search) params.set("search", search);
    if (filters.album) params.set("album", filters.album);
    if (filters.person) params.set("person", filters.person);
    if (filters.mediaType) params.set("media_type", filters.mediaType);
    if (filters.dateFrom) params.set("date_from", filters.dateFrom);
    if (filters.dateTo) params.set("date_to", filters.dateTo);
    const query = params.toString();

    apiGet(`/api/photos/${query ? `?${query}` : ""}`)
      .then((data) => {
        if (cancelled) return;
        setPhotos(Array.isArray(data) ? data : []);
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
  }, [
    debouncedSearch,
    filters.album,
    filters.person,
    filters.mediaType,
    filters.dateFrom,
    filters.dateTo,
  ]);

  function setFilter(name, value) {
    setFilters((previous) => ({ ...previous, [name]: value }));
  }

  function clearFilters() {
    setFilters(EMPTY_FILTERS);
  }

  const activeCount = [
    filters.album,
    filters.person,
    filters.mediaType,
    filters.dateFrom,
    filters.dateTo,
  ].filter(Boolean).length;

  function updatePhoto(photoId, patch) {
    setPhotos((previous) =>
      previous.map((photo) =>
        photo.id === photoId ? { ...photo, ...patch } : photo,
      ),
    );
  }

  function removePhoto(photoId) {
    const remaining = photos.length - 1;
    setPhotos((previous) => previous.filter((photo) => photo.id !== photoId));
    setOpenIndex((current) =>
      remaining <= 0 ? null : Math.min(current, remaining - 1),
    );
  }

  return (
    <section className="photos-page">
      <h2 className="photos-page-title">{t("photosTitle")}</h2>

      <div className="filters">
        <div className="filters-top">
          <input
            id="filter-search"
            className="filter-input filters-search"
            type="search"
            value={filters.search}
            onChange={(event) => setFilter("search", event.target.value)}
            placeholder={t("searchPlaceholder")}
          />
          <button
            type="button"
            className={
              activeCount > 0 ? "filters-toggle active" : "filters-toggle"
            }
            onClick={() => setSheetOpen(true)}
          >
            {t("filtersButton")}
            {activeCount > 0 ? ` (${activeCount})` : ""}
          </button>
        </div>

        {sheetOpen && (
          <div
            className="filters-backdrop"
            onClick={() => setSheetOpen(false)}
          />
        )}

        <div className={sheetOpen ? "filters-fields open" : "filters-fields"}>
          <label className="filter-field" htmlFor="filter-album">
            <span>{t("filterAlbum")}</span>
            <select
              id="filter-album"
              className="filter-input"
              value={filters.album}
              onChange={(event) => setFilter("album", event.target.value)}
            >
              <option value="">{t("allAlbums")}</option>
              {albums.map((album) => (
                <option key={album.id} value={album.id}>
                  {album.name}
                </option>
              ))}
            </select>
          </label>

          <label className="filter-field" htmlFor="filter-person">
            <span>{t("filterPerson")}</span>
            <select
              id="filter-person"
              className="filter-input"
              value={filters.person}
              onChange={(event) => setFilter("person", event.target.value)}
            >
              <option value="">{t("allPeople")}</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          </label>

          <label className="filter-field" htmlFor="filter-type">
            <span>{t("filterType")}</span>
            <select
              id="filter-type"
              className="filter-input"
              value={filters.mediaType}
              onChange={(event) => setFilter("mediaType", event.target.value)}
            >
              <option value="">{t("allTypes")}</option>
              <option value="image">{t("typePhotos")}</option>
              <option value="video">{t("typeVideos")}</option>
            </select>
          </label>

          <label className="filter-field" htmlFor="filter-from">
            <span>{t("dateFrom")}</span>
            <input
              id="filter-from"
              className="filter-input"
              type="date"
              value={filters.dateFrom}
              onChange={(event) => setFilter("dateFrom", event.target.value)}
            />
          </label>

          <label className="filter-field" htmlFor="filter-to">
            <span>{t("dateTo")}</span>
            <input
              id="filter-to"
              className="filter-input"
              type="date"
              value={filters.dateTo}
              onChange={(event) => setFilter("dateTo", event.target.value)}
            />
          </label>

          <div className="filters-actions">
            {activeCount > 0 && (
              <button
                type="button"
                className="filters-clear"
                onClick={clearFilters}
              >
                {t("clearFilters")}
              </button>
            )}
            <button
              type="button"
              className="filters-apply"
              onClick={() => setSheetOpen(false)}
            >
              {t("showResults")}
            </button>
          </div>
        </div>
      </div>

      {!loading && !failed && (
        <p className="photos-count">
          {photos.length} {t("resultsCount")}
        </p>
      )}

      {failed && <p className="page-message error">{t("loadError")}</p>}
      {loading && <p className="page-message">{t("loading")}</p>}
      {!loading && !failed && photos.length === 0 && (
        <p className="page-message">{t("noResults")}</p>
      )}

      {!loading && !failed && photos.length > 0 && (
        <div className="photos-grid">
          {photos.map((photo, index) => (
            <PhotoCard
              key={photo.id}
              photo={photo}
              peopleById={peopleById}
              onOpen={() => setOpenIndex(index)}
            />
          ))}
        </div>
      )}

      {openIndex !== null && photos[openIndex] && (
        <PhotoViewer
          photos={photos}
          index={openIndex}
          peopleById={peopleById}
          onClose={() => setOpenIndex(null)}
          onIndexChange={setOpenIndex}
          onPhotoUpdate={updatePhoto}
          onPhotoDelete={removePhoto}
        />
      )}
    </section>
  );
}