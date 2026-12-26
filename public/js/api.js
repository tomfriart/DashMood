export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function request(path, method = 'GET', body) {
  const isFile = body instanceof Blob;
  const response = await fetch(path, {
    method,
    cache: 'no-store',
    headers: { 'X-Requested-With': 'fetch', ...(body && !isFile ? { 'Content-Type': 'application/json' } : {}) },
    body: body === undefined ? undefined : isFile ? body : JSON.stringify(body),
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, json.error || `HTTP ${response.status}`);
  return json;
}

export const api = {
  load: () => request('api/data'),
  save: (data, revision) => request('api/data', 'PUT', { data, revision }),
  login: password => request('api/login', 'POST', { password }),
  logout: () => request('api/logout', 'POST'),
  changePassword: (current, next) => request('api/password', 'POST', { current, next }),
  images: () => request('api/images'),
  upload: (name, file) => request(`api/images/${encodeURIComponent(name)}`, 'PUT', file),
  deleteImage: name => request(`api/images/${encodeURIComponent(name)}`, 'DELETE'),
  status: id => request(`api/status/${id}`),
};
