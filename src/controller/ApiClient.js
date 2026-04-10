const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:5000/api'

const jsonHeaders = { 'Content-Type': 'application/json' }

function handleResponse(response) {
  if (!response.ok) {
    return response.json().then(body => {
      throw new Error(body.error || 'Erreur API')
    })
  }
  return response.json()
}

function getAuthHeaders(token) {
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// --- AUTH ---

export async function login(username, password) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ username, password }),
  })
  return handleResponse(res)
}

export async function register(fullName, username, password) {
  const res = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ fullName, username, password }),
  })
  return handleResponse(res)
}

// --- ARTICLES ---

export async function fetchArticles(token) {
  const res = await fetch(`${API_URL}/articles`, {
    headers: { ...jsonHeaders, ...getAuthHeaders(token) },
  })
  return handleResponse(res)
}

export async function fetchMyArticles(token) {
  const res = await fetch(`${API_URL}/articles/mine`, {
    headers: { ...jsonHeaders, ...getAuthHeaders(token) },
  })
  return handleResponse(res)
}

export async function createArticle(token, data) {
  const res = await fetch(`${API_URL}/articles`, {
    method: 'POST',
    headers: { ...jsonHeaders, ...getAuthHeaders(token) },
    body: JSON.stringify(data),
  })
  return handleResponse(res)
}

export async function updateArticle(token, id, data) {
  const res = await fetch(`${API_URL}/articles/${id}`, {
    method: 'PUT',
    headers: { ...jsonHeaders, ...getAuthHeaders(token) },
    body: JSON.stringify(data),
  })
  return handleResponse(res)
}

export async function deleteArticle(token, id) {
  const res = await fetch(`${API_URL}/articles/${id}`, {
    method: 'DELETE',
    headers: { ...jsonHeaders, ...getAuthHeaders(token) },
  })
  return handleResponse(res)
}

export async function addComment(token, articleId, text) {
  const res = await fetch(`${API_URL}/articles/${articleId}/comments`, {
    method: 'POST',
    headers: { ...jsonHeaders, ...getAuthHeaders(token) },
    body: JSON.stringify({ text }),
  })
  return handleResponse(res)
}

// --- AMIS ---

export async function getFriends(token) {
  const res = await fetch(`${API_URL}/friends`, {
    headers: { ...jsonHeaders, ...getAuthHeaders(token) },
  })
  return handleResponse(res)
}

export async function getPendingReceived(token) {
  const res = await fetch(`${API_URL}/friends/pending-received`, {
    headers: { ...jsonHeaders, ...getAuthHeaders(token) },
  })
  return handleResponse(res)
}

export async function getPendingSent(token) {
  const res = await fetch(`${API_URL}/friends/pending-sent`, {
    headers: { ...jsonHeaders, ...getAuthHeaders(token) },
  })
  return handleResponse(res)
}

export async function getBlocked(token) {
  const res = await fetch(`${API_URL}/friends/blocked`, {
    headers: { ...jsonHeaders, ...getAuthHeaders(token) },
  })
  return handleResponse(res)
}

export async function sendFriendRequest(token, username) {
  const res = await fetch(`${API_URL}/friends/request`, {
    method: 'POST',
    headers: { ...jsonHeaders, ...getAuthHeaders(token) },
    body: JSON.stringify({ username }),
  })
  return handleResponse(res)
}

export async function respondFriendRequest(token, friendshipId, accept) {
  const res = await fetch(`${API_URL}/friends/${friendshipId}/respond`, {
    method: 'PUT',
    headers: { ...jsonHeaders, ...getAuthHeaders(token) },
    body: JSON.stringify({ accept }),
  })
  return handleResponse(res)
}

export async function removeFriend(token, friendId) {
  const res = await fetch(`${API_URL}/friends/${friendId}`, {
    method: 'DELETE',
    headers: { ...jsonHeaders, ...getAuthHeaders(token) },
  })
  return handleResponse(res)
}

export async function blockUser(token, userId) {
  const res = await fetch(`${API_URL}/friends/${userId}/block`, {
    method: 'POST',
    headers: { ...jsonHeaders, ...getAuthHeaders(token) },
  })
  return handleResponse(res)
}

export async function unblockUser(token, userId) {
  const res = await fetch(`${API_URL}/friends/${userId}/unblock`, {
    method: 'POST',
    headers: { ...jsonHeaders, ...getAuthHeaders(token) },
  })
  return handleResponse(res)
}

// --- USERS ---

export async function searchUsers(token, q) {
  const res = await fetch(`${API_URL}/users/search?q=${encodeURIComponent(q)}`, {
    headers: { ...jsonHeaders, ...getAuthHeaders(token) },
  })
  return handleResponse(res)
}

export async function getUserById(token, userId) {
  const res = await fetch(`${API_URL}/users/${userId}`, {
    headers: { ...jsonHeaders, ...getAuthHeaders(token) },
  })
  return handleResponse(res)
}