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
      credentials: 'include',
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

async function parseJsonResponse(res, fallbackMessage) {
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(
      data?.error?.message || `${fallbackMessage} (HTTP ${res.status}).`,
      {
        status: res.status,
        code: data?.error?.code || 'API_ERROR',
      }
    );
  }
  return data;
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language }),
    },
    ANALYZE_TIMEOUT_MS
  );
  return parseJsonResponse(res, 'Analysis failed');
}

export function analyzeImageWithProgress({ file, prompt = '', onProgress }) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('image', file);
    if (prompt.trim()) {
      formData.append('prompt', prompt.trim());
    }

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/analyze-image', true);
    xhr.withCredentials = true;
    xhr.timeout = ANALYZE_TIMEOUT_MS;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        data = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && data) {
        if (typeof onProgress === 'function') onProgress(100);
        resolve(data);
      } else {
        reject(
          new ApiError(
            data?.error?.message || `Screenshot analysis failed (HTTP ${xhr.status}).`,
            {
              status: xhr.status,
              code: data?.error?.code || 'IMAGE_ANALYSIS_FAILED',
            }
          )
        );
      }
    };

    xhr.onerror = () => {
      reject(
        new ApiError('Network error while uploading screenshot.', {
          status: 0,
          code: 'NETWORK_ERROR',
        })
      );
    };

    xhr.ontimeout = () => {
      reject(
        new ApiError('Screenshot analysis timed out. Please try a clearer or smaller image.', {
          status: 504,
          code: 'REQUEST_TIMEOUT',
        })
      );
    };

    xhr.send(formData);
  });
}

export async function analyzeImageFollowup(payload) {
  const res = await fetchWithTimeout(
    '/api/analyze-image/followup',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    ANALYZE_TIMEOUT_MS
  );
  return parseJsonResponse(res, 'Follow-up failed');
}

export async function uploadCodeFile(file) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetchWithTimeout(
    '/api/upload-code',
    {
      method: 'POST',
      body: formData,
    },
    20000
  );
  return parseJsonResponse(res, 'Code file upload failed');
}

// Auth API
export async function fetchAuthProviders() {
  const res = await fetchWithTimeout('/api/auth/providers', { method: 'GET' }, HEALTH_TIMEOUT_MS);
  return parseJsonResponse(res, 'Failed to check auth providers');
}

export async function fetchCurrentUser() {
  const res = await fetchWithTimeout('/api/auth/me', { method: 'GET' }, HEALTH_TIMEOUT_MS);
  return parseJsonResponse(res, 'Failed to fetch current user');
}

export async function registerAccount(payload) {
  const res = await fetchWithTimeout('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res, 'Registration failed');
}

export async function loginAccount(payload) {
  const res = await fetchWithTimeout('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res, 'Sign in failed');
}

export async function logoutAccount() {
  const res = await fetchWithTimeout('/api/auth/logout', { method: 'POST' });
  return parseJsonResponse(res, 'Logout failed');
}

export async function requestPasswordReset(email) {
  const res = await fetchWithTimeout('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  return parseJsonResponse(res, 'Password reset request failed');
}

export async function resetPassword(payload) {
  const res = await fetchWithTimeout('/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res, 'Password reset failed');
}

// Assistant Chat API
export async function sendAssistantChat({ message, language, conversationId, history, image }) {
  const formData = new FormData();
  if (message) formData.append('message', message);
  if (language) formData.append('language', language);
  if (conversationId) formData.append('conversationId', conversationId);
  if (Array.isArray(history) && history.length > 0) {
    formData.append('history', JSON.stringify(history));
  }
  if (image) {
    formData.append('image', image);
  }

  const res = await fetchWithTimeout(
    '/api/assistant/chat',
    {
      method: 'POST',
      body: formData,
    },
    ANALYZE_TIMEOUT_MS
  );
  return parseJsonResponse(res, 'Assistant response failed');
}

export async function fetchAssistantConversations() {
  const res = await fetchWithTimeout('/api/assistant/conversations', { method: 'GET' });
  return parseJsonResponse(res, 'Failed to load chat history');
}

export async function fetchAssistantConversation(id) {
  const res = await fetchWithTimeout(`/api/assistant/conversations/${encodeURIComponent(id)}`, {
    method: 'GET',
  });
  return parseJsonResponse(res, 'Failed to load conversation');
}

export async function deleteAssistantConversation(id) {
  const res = await fetchWithTimeout(`/api/assistant/conversations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return parseJsonResponse(res, 'Failed to delete conversation');
}

// Dashboard & Saved Code API
export async function fetchDashboardData() {
  const res = await fetchWithTimeout('/api/user/dashboard', { method: 'GET' });
  return parseJsonResponse(res, 'Failed to load dashboard');
}

export async function updateProfile(payload) {
  const res = await fetchWithTimeout('/api/user/profile', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res, 'Failed to update profile');
}

export async function fetchHistoryItem(id) {
  const res = await fetchWithTimeout(`/api/user/history/${encodeURIComponent(id)}`, {
    method: 'GET',
  });
  return parseJsonResponse(res, 'Failed to load analysis item');
}

export async function deleteHistoryItem(id) {
  const res = await fetchWithTimeout(`/api/user/history/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return parseJsonResponse(res, 'Failed to delete history item');
}

export async function clearAllHistory() {
  const res = await fetchWithTimeout('/api/user/history', { method: 'DELETE' });
  return parseJsonResponse(res, 'Failed to clear history');
}

export async function saveCodeSnippet(payload) {
  const res = await fetchWithTimeout('/api/user/saved-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res, 'Failed to save snippet');
}

export async function deleteSavedSnippet(id) {
  const res = await fetchWithTimeout(`/api/user/saved-code/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return parseJsonResponse(res, 'Failed to delete saved snippet');
}
