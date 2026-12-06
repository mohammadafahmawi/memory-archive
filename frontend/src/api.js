const TOKEN_KEY = "token";

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
  }
}

export async function apiPost(path, body) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
  }

  if (!response.ok || !payload?.success) {
      const error = new Error(payload?.message || "Request failed");
      error.errors = payload?.errors || {};
      error.status = response.status;
      throw error;
  }
  return payload.data;
}

export async function apiGet(path) {
  const token = getToken();
  const response = await fetch(path, {
    headers: token ? { Authorization: `Token ${token}` } : {},
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
  }

  if (!response.ok || !payload?.success) {
    const error = new Error(
      payload?.message || payload?.detail || "Request failed " + response.status,
    );
    error.status = response.status;
    error.errors = payload?.errors || {};
    throw error;
  }
  return payload.data;
}

export function mediaPath(url) {
  if (!url) return "";
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}

export async function apiSend(method, path, body) {
  const token = getToken();
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Token ${token}`;

  const response = await fetch(path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
  }

  if (!response.ok || !payload?.success) {
    const error = new Error(
      payload?.message || payload?.detail || "Request failed " + response.status,
    );
    error.status = response.status;
    error.errors = payload?.errors || {};
    throw error;
  }
  return payload.data;
}

export function uploadToAlbum(albumId, file, onProgress) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("files", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/albums/${albumId}/upload/`);

    const token = getToken();
    if (token) xhr.setRequestHeader("Authorization", `Token ${token}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error("Upload failed " + xhr.status));
    };
    xhr.onerror = () => reject(new Error("Network error"));

    xhr.send(form);
  });
}
export async function apiSendForm(method, path, formData) {
  const token = getToken();
  const headers = {};
  if (token) headers.Authorization = `Token ${token}`;

  const response = await fetch(path, {
    method,
    headers,
    body: formData,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
  }

  if (!response.ok || !payload?.success) {
    const error = new Error(
      payload?.message || payload?.detail || "Request failed " + response.status,
    );
    error.status = response.status;
    error.errors = payload?.errors || {};
    throw error;
  }
  return payload.data;
}