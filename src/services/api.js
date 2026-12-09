const ANALYZE_TIMEOUT_MS = 65000;
const HEALTH_TIMEOUT_MS = 8000;

export class ApiError extends Error {
  constructor(message, { status = 500, code = 'API_ERROR' } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new ApiError('Request timed out while waiting for the server.', {
        status: 504,
        code: 'REQUEST_TIMEOUT',
      });
    }
    throw new ApiError(
      'Unable to reach the CodeSaathi AI backend server. Ensure the Node.js API server is running.',
      { status: 0, code: 'NETWORK_ERROR' }
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchApiHealth() {
  const res = await fetchWithTimeout('/api/health', { method: 'GET' }, HEALTH_TIMEOUT_MS);
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    throw new ApiError(data?.error?.message || 'Health check failed.', {
      status: res.status,
      code: data?.error?.code || 'HEALTH_CHECK_FAILED',
    });
  }
  return data;
}

export async function analyzeCode({ code, language }) {
  const res = await fetchWithTimeout(
    '/api/analyze',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ code, language }),
    },
    ANALYZE_TIMEOUT_MS
  );

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(
      data?.error?.message || `Analysis failed with HTTP status ${res.status}.`,
      {
        status: res.status,
        code: data?.error?.code || 'ANALYSIS_FAILED',
      }
    );
  }

  return data;
}
