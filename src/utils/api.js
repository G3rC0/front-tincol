export const BASE_URL =
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:3000'

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('colmena_token')
  const multipart = options.body instanceof FormData

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      ...(!multipart && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  })

  if (!response.ok) {
    const data = await response.json().catch(() => ({}))

    const message = Array.isArray(data.message)
      ? data.message.join('. ')
      : data.message

    throw new Error(message || `Error HTTP ${response.status}`)
  }

  if (response.status === 204) return null

  return response.json()
}

export const api = {
  get: (endpoint) =>
    request(endpoint, { method: 'GET' }),

  post: (endpoint, body) =>
    request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  put: (endpoint, body) =>
    request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  patch: (endpoint, body) =>
    request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  delete: (endpoint) =>
    request(endpoint, { method: 'DELETE' }),

  upload: (endpoint, archivo) => {
    const form = new FormData()
    form.append('archivo', archivo)

    return request(endpoint, {
      method: 'POST',
      body: form,
    })
  },
}

export function archivoUrl(url) {
  if (!url) return ''
  return url.startsWith('/') ? `${BASE_URL}${url}` : url
}