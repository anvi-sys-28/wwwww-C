const SENSITIVE_HEADERS = [
  'cookie',
  'set-cookie',
  'authorization',
  'proxy-authorization',
  'x-csrf-token',
  'x-xsrf-token',
  'token',
  'auth-token',
  'bearer',
  'session-token',
  'jwt'
];

function isDomainAllowed(urlStr, domainAllowlist = []) {
  if (!domainAllowlist || domainAllowlist.length === 0) return true;
  try {
    const parsed = new URL(urlStr);
    const hostname = parsed.hostname.toLowerCase();
    return domainAllowlist.some(allowed => {
      const a = allowed.toLowerCase().trim();
      return hostname === a || hostname.endsWith('.' + a);
    });
  } catch {
    return false;
  }
}

function sanitizeHeaders(headers = {}) {
  const sanitized = {};
  for (const [key, val] of Object.entries(headers)) {
    const lowerKey = key.toLowerCase();
    if (SENSITIVE_HEADERS.includes(lowerKey)) {
      sanitized[key] = '[REDACTED]';
    } else {
      sanitized[key] = val;
    }
  }
  return sanitized;
}

function extractPermittedMetadata(requestData, domainAllowlist = []) {
  if (!isDomainAllowed(requestData.url, domainAllowlist)) {
    return null;
  }

  return {
    requestId: requestData.requestId,
    url: requestData.url,
    method: requestData.method || 'GET',
    resourceType: requestData.type || requestData.resourceType || 'Other',
    status: requestData.status || null,
    statusText: requestData.statusText || null,
    contentType: requestData.contentType || null,
    timestamp: requestData.timestamp || new Date().toISOString(),
    durationMs: requestData.durationMs || null,
    sizeBytes: requestData.sizeBytes || null,
    headers: sanitizeHeaders(requestData.headers || {}),
    isWebSocket: Boolean(requestData.isWebSocket),
    isAuthorizedFeed: requestData.url.includes('/api/feed') || requestData.url.includes('/feed')
  };
}

module.exports = {
  isDomainAllowed,
  sanitizeHeaders,
  extractPermittedMetadata
};
