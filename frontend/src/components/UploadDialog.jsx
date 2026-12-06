import { useRef, useState } from "react";
import { uploadToAlbum } from "../api";
import { useLang } from "../i18n/useLang";
import "./UploadDialog.css";

function extension(name) {
  const parts = name.split(".");
  return parts.length > 1 ? parts.pop().slice(0, 4) : "";
}

export default function UploadDialog({ albumId, onClose }) {
  const { t } = useLang();
  const inputRef = useRef(null);
  const nextId = useRef(1);
  const [items, setItems] = useState([]);
  const [running, setRunning] = useState(false);
  const [over, setOver] = useState(false);

  const doneCount = items.filter((item) => item.status === "done").length;
  const finishedCount = items.filter(
    (item) => item.status === "done" || item.status === "failed",
  ).length;
  const started = items.some((item) => item.status !== "pending");
  const allFinished = items.length > 0 && finishedCount === items.length;

  function addFiles(fileList) {
    const added = Array.from(fileList).map((file) => ({
      id: nextId.current++,
      file,
      progress: 0,
      status: "pending",
    }));
    setItems((previous) => [...previous, ...added]);
  }

  function update(id, patch) {
    setItems((previous) =>
      previous.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  async function start() {
    const queue = items.filter((item) => item.status === "pending");
    setRunning(true);
    for (const item of queue) {
      update(item.id, { status: "uploading", progress: 0 });
      try {
        await uploadToAlbum(albumId, item.file, (progress) =>
          update(item.id, { progress }),
        );
        update(item.id, { status: "done", progress: 100 });
      } catch {
        update(item.id, { status: "failed" });
      }
    }
    setRunning(false);
  }

  function close() {
    if (!running) onClose(doneCount);
  }

  function handleDrop(event) {
    event.preventDefault();
    setOver(false);
    if (!running && event.dataTransfer.files.length > 0) {
      addFiles(event.dataTransfer.files);
    }
  }

  function stateLabel(item) {
    if (item.status === "done") return "✓";
    if (item.status === "failed") return t("uploadFailed");
    if (item.status === "uploading") return `${item.progress}%`;
    return "";
  }

  return (
    <div className="upload-overlay" role="dialog" aria-modal="true">
      <div className="upload-dialog">
        <div className="upload-head">
          <h3>{t("uploadTitle")}</h3>
          <button
            type="button"
            className="upload-x"
            onClick={close}
            disabled={running}
            aria-label={t("close")}
          >
            ✕
          </button>
        </div>

        {!started && (
          <div
            className={over ? "upload-drop over" : "upload-drop"}
            onDragOver={(event) => {
              event.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={handleDrop}
          >
            <strong>{t("dropHere")}</strong>
            {t("or")}
            <br />
            <button
              type="button"
              className="upload-btn"
              onClick={() => inputRef.current.click()}
            >
              {t("chooseFiles")}
            </button>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept="image/*,video/*,.heic,.heif"
              hidden
              onChange={(event) => {
                addFiles(event.target.files);
                event.target.value = "";
              }}
            />
          </div>
        )}

        {items.length > 0 && (
          <ul className="upload-list">
            {items.map((item) => (
              <li key={item.id} className="upload-row">
                <span className="upload-kind">{extension(item.file.name)}</span>
                <span className="upload-name" title={item.file.name}>
                  {item.file.name}
                </span>
                <div
                  className={
                    item.status === "done"
                      ? "upload-bar done"
                      : item.status === "failed"
                        ? "upload-bar failed"
                        : "upload-bar"
                  }
                >
                  <span
                    style={{
                      width: `${item.status === "failed" ? 100 : item.progress}%`,
                    }}
                  />
                </div>
                <span
                  className={
                    item.status === "done"
                      ? "upload-state ok"
                      : item.status === "failed"
                        ? "upload-state bad"
                        : "upload-state"
                  }
                >
                  {stateLabel(item)}
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="upload-foot">
          <span>
            {items.length > 0 &&
              `${doneCount} ${t("uploadOf")} ${items.length} ${t("uploadProgress")}`}
          </span>
          <span style={{ display: "flex", gap: 8 }}>
            {allFinished ? (
              <button type="button" className="upload-btn" onClick={close}>
                {t("finish")}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="upload-btn ghost"
                  onClick={close}
                  disabled={running}
                >
                  {t("cancel")}
                </button>
                {items.length > 0 && !started && (
                  <button type="button" className="upload-btn" onClick={start}>
                    {t("uploadStart")}
                  </button>
                )}
              </>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}