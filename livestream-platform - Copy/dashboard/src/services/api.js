const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function fetchJson(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`API Error ${response.status}: ${errorBody}`);
  }

  return response.json();
}

export const api = {
  // Monitoring & Overview
  getMonitoringStatus: () => fetchJson('/monitoring/status'),
  getHealth: () => fetchJson('/health'),

  // Matches
  getMatches: () => fetchJson('/matches'),
  getMatchById: (id) => fetchJson(`/matches/${id}`),

  // Events
  getEvents: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return fetchJson(`/events${q ? `?${q}` : ''}`);
  },
  getEventsByMatch: (matchId, params = {}) => {
    const q = new URLSearchParams(params).toString();
    return fetchJson(`/events/${matchId}${q ? `?${q}` : ''}`);
  },

  // Sources
  getSources: () => fetchJson('/sources'),
  createSource: (data) => fetchJson('/sources', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  updateSource: (id, data) => fetchJson(`/sources/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data)
  }),
  deleteSource: (id) => fetchJson(`/sources/${id}`, {
    method: 'DELETE'
  }),

  // Configurations
  getConfigurations: () => fetchJson('/configurations'),
  createConfiguration: (data) => fetchJson('/configurations', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  updateConfiguration: (id, data) => fetchJson(`/configurations/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data)
  }),
  deleteConfiguration: (id) => fetchJson(`/configurations/${id}`, {
    method: 'DELETE'
  })
};
