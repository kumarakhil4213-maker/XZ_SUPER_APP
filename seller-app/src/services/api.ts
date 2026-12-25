const DEFAULT_URL = 'http://127.0.0.1:8010';

export const apiUrl = () =>
  (localStorage.getItem('xz_seller_api') || DEFAULT_URL).replace(/\/+$/, '');

export const token = () => localStorage.getItem('xz_seller_token') || '';

export const saveToken = (value: string) =>
  localStorage.setItem('xz_seller_token', value);

export const clearToken = () =>
  localStorage.removeItem('xz_seller_token');

export async function request(path: string, options: any = {}) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };

  if (options.auth !== false && token()) {
    headers.Authorization = `Bearer ${token()}`;
  }

  let response: Response;
  try {
    response = await fetch(apiUrl() + path, {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    });
  } catch {
    throw new Error('Backend connection nahi hua. API URL check karein.');
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      typeof data.detail === 'string'
        ? data.detail
        : `HTTP ${response.status}`
    );
  }
  return data;
}

// Multipart upload: browser sets Content-Type and boundary automatically.
export async function uploadFile(path: string, formData: FormData) {
  const headers: Record<string, string> = {};
  if (token()) {
    headers.Authorization = `Bearer ${token()}`;
  }

  let response: Response;
  try {
    response = await fetch(apiUrl() + path, {
      method: "POST",
      headers,
      body: formData
    });
  } catch {
    throw new Error("Backend connection nahi hua. API URL check karein.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data.detail === "string" ? data.detail : `HTTP ${response.status}`
    );
  }
  return data;
}
