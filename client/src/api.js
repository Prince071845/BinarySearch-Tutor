/**
 * Client-side HTTP helper for the Socratic Binary Search Tutor API.
 * - Uses the Express /api backend whenever available (all Gemini calls stay strictly server-side).
 * - Automatically detects static hosting (e.g. GitHub Pages where /api returns 404/405/HTML)
 *   and switches to the pure in-browser rule-based fallback engine so the site never fails to load.
 * - Supports optional VITE_API_BASE_URL for pairing a GitHub Pages frontend with a hosted backend.
 */

import {
  createStaticSession,
  fetchStaticSession,
  resetStaticSession,
  submitStaticTurn,
} from './staticEngine.js';

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  Accept: 'application/json',
};

const API_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL
    ? String(import.meta.env.VITE_API_BASE_URL).replace(/\/+$/, '')
    : '');

let staticModeActive = false;

function buildUrl(path) {
  return `${API_BASE}${path}`;
}

function isStaticHostResponse(res, contentType) {
  if (res.status === 404 || res.status === 405 || res.status === 501) {
    return true;
  }
  if (contentType && !contentType.toLowerCase().includes('application/json')) {
    return true;
  }
  return false;
}

async function parseJsonResponse(res) {
  let payload = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const err = new Error(
      payload?.error || 'Unable to complete that request. Please try again.'
    );
    err.status = res.status;
    err.code = payload?.code || 'REQUEST_FAILED';
    throw err;
  }

  return payload;
}

export async function createSession(language = 'en') {
  if (staticModeActive) {
    return createStaticSession(language);
  }
  try {
    const res = await fetch(buildUrl('/api/session'), {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ language }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (isStaticHostResponse(res, contentType)) {
      staticModeActive = true;
      return createStaticSession(language);
    }
    return await parseJsonResponse(res);
  } catch (err) {
    // Only fall back on network/static-host errors when no server responded with a structured API error
    if (!err || typeof err.status !== 'number') {
      staticModeActive = true;
      return createStaticSession(language);
    }
    throw err;
  }
}

export async function fetchSession(sessionId) {
  if (staticModeActive || String(sessionId).startsWith('static-')) {
    return fetchStaticSession(sessionId);
  }
  const res = await fetch(buildUrl(`/api/session/${encodeURIComponent(sessionId)}`), {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  return parseJsonResponse(res);
}

export async function submitTurn(
  sessionId,
  { message = '', action = 'submit', scratchpad = null, language = 'en' }
) {
  if (staticModeActive || String(sessionId).startsWith('static-')) {
    return submitStaticTurn(sessionId, { message, action, scratchpad, language });
  }
  const res = await fetch(buildUrl(`/api/session/${encodeURIComponent(sessionId)}/turn`), {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({
      message,
      action,
      scratchpad,
      language,
    }),
  });
  return parseJsonResponse(res);
}

export async function resetSession(sessionId, language = 'en') {
  if (staticModeActive || String(sessionId).startsWith('static-')) {
    return resetStaticSession(sessionId, language);
  }
  const res = await fetch(buildUrl(`/api/session/${encodeURIComponent(sessionId)}/reset`), {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ language }),
  });
  return parseJsonResponse(res);
}

export function __resetApiModeForTests() {
  staticModeActive = false;
}
