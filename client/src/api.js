/**
 * Client-side HTTP helper for the Socratic Binary Search Tutor API.
 * All Gemini API calls execute exclusively on the Express backend.
 */

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  Accept: 'application/json',
};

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
  const res = await fetch('/api/session', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ language }),
  });
  return parseJsonResponse(res);
}

export async function fetchSession(sessionId) {
  const res = await fetch(`/api/session/${encodeURIComponent(sessionId)}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  return parseJsonResponse(res);
}

export async function submitTurn(
  sessionId,
  { message = '', action = 'submit', scratchpad = null, language = 'en' }
) {
  const res = await fetch(`/api/session/${encodeURIComponent(sessionId)}/turn`, {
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
  const res = await fetch(`/api/session/${encodeURIComponent(sessionId)}/reset`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ language }),
  });
  return parseJsonResponse(res);
}
