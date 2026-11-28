const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function fetchJson(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  try {
    const res = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });
    if (!res.ok) {
      throw new Error(`HTTP error ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    console.warn(`API call failed [${endpoint}]:`, err.message);
    throw err;
  }
}

export const api = {
  getMatches: () => fetchJson('/matches'),
  getMatchById: (id) => fetchJson(`/matches/${id}`),
  getEvents: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return fetchJson(`/events${q ? `?${q}` : ''}`);
  },
  addComment: (matchId, data) => fetchJson(`/matches/${matchId}/comments`, {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  likeComment: (matchId, commentId) => fetchJson(`/matches/${matchId}/comments/${commentId}/like`, {
    method: 'POST'
  }),
  getSeries: () => fetchJson('/series'),
  getSeriesById: (id) => fetchJson(`/series/${id}`),
  getNews: () => fetchJson('/news')
};
