/**
 * Express API routes for the Socratic Binary Search Tutor.
 * Session state is held solely in server memory (Map keyed by random UUID).
 * Clients cannot inject or mutate counters, labels, or run status.
 */

import crypto from 'node:crypto';
import { Router } from 'express';
import { createTutorService } from './gemini.js';
import {
  EngineError,
  MAX_INPUT_LENGTH,
  applyTurn,
  createSessionState,
  normalizeLanguage,
  resetSessionState,
  sanitizeScratchpad,
  toClientSession,
  validateInputText,
} from './tutorEngine.js';

const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const MAX_SESSIONS = 2000;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidSessionId(id) {
  return typeof id === 'string' && UUID_REGEX.test(id);
}

function pruneSessions(sessions, now = Date.now()) {
  for (const [id, session] of sessions.entries()) {
    if (now - session.updatedAt > SESSION_TTL_MS) {
      sessions.delete(id);
    }
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
}

export function createApiRouter(options = {}) {
  const router = Router();
  const sessions = options.sessions ?? new Map();
  const inFlight = new Set();
  const tutorService = options.tutorService ?? createTutorService();

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  router.post('/session', (req, res) => {
    pruneSessions(sessions);
    const id = crypto.randomUUID();
    const language = normalizeLanguage(req.body?.language);
    const session = createSessionState(id, Date.now(), language);
    sessions.set(id, session);
    res.status(201).json({ session: toClientSession(session) });
  });

  router.get('/session/:sessionId', (req, res) => {
    const { sessionId } = req.params;
    if (!isValidSessionId(sessionId)) {
      return res.status(400).json({ error: 'Invalid session identifier.' });
    }
    const session = sessions.get(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found.' });
    }
    return res.json({ session: toClientSession(session) });
  });

  router.post('/session/:sessionId/turn', async (req, res, next) => {
    const { sessionId } = req.params;
    if (!isValidSessionId(sessionId)) {
      return res.status(400).json({ error: 'Invalid session identifier.' });
    }

    const session = sessions.get(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found.' });
    }

    if (session.status === 'ended') {
      return res.status(409).json({
        error: 'This run has already ended. Start a new run to try again.',
        code: 'RUN_ENDED',
      });
    }

    if (inFlight.has(sessionId)) {
      return res.status(409).json({
        error: 'A submission is already being evaluated. Please wait.',
        code: 'TURN_IN_PROGRESS',
      });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const rawAction = body.action === 'show_solution' ? 'show_solution' : 'submit';

    if (
      body.action !== undefined &&
      body.action !== 'submit' &&
      body.action !== 'show_solution'
    ) {
      return res.status(400).json({ error: 'Invalid turn action.' });
    }

    let messageText = '';
    try {
      messageText = rawAction === 'show_solution' ? '' : validateInputText(body.message);
    } catch (err) {
      if (err instanceof EngineError) {
        return res.status(err.statusCode).json({
          error:
            err.code === 'INPUT_TOO_LONG'
              ? `Answer must be ${MAX_INPUT_LENGTH} characters or fewer.`
              : 'Invalid submission format.',
          code: err.code,
        });
      }
      return next(err);
    }

    const scratchpad = sanitizeScratchpad(body.scratchpad);
    const requestedLanguage =
      body.language !== undefined
        ? normalizeLanguage(body.language)
        : normalizeLanguage(session.language);

    inFlight.add(sessionId);
    try {
      // Re-fetch to guarantee freshest state before evaluating
      const current = sessions.get(sessionId);
      if (!current || current.status === 'ended') {
        return res.status(409).json({
          error: 'This run has already ended. Start a new run to try again.',
          code: 'RUN_ENDED',
        });
      }

      const result = await tutorService.evaluateTurn({
        session: current,
        inputText: messageText,
        requestAction: rawAction,
        scratchpad,
        language: requestedLanguage,
      });

      const applied = applyTurn(current, {
        inputText: messageText,
        requestAction: rawAction,
        decision: result.decision,
        evaluation: result.evaluation,
        tutorMessage: result.tutorMessage,
        gapExplanation: result.gapExplanation,
        mode: result.mode,
        fallbackReason: result.fallbackReason,
        scratchpad,
        language: requestedLanguage,
      });

      sessions.set(sessionId, applied.session);

      return res.json({
        session: toClientSession(applied.session),
        turn: {
          number: applied.decision.turnNumber,
          action: applied.decision.action,
          badge: applied.decision.badge,
          mode: result.mode,
          language: requestedLanguage,
          fallbackReason: result.mode === 'fallback' ? 'Fallback mode active' : null,
        },
      });
    } catch (err) {
      if (err instanceof EngineError) {
        return res.status(err.statusCode).json({ error: err.message, code: err.code });
      }
      return next(err);
    } finally {
      inFlight.delete(sessionId);
    }
  });

  router.post('/session/:sessionId/reset', (req, res) => {
    const { sessionId } = req.params;
    if (!isValidSessionId(sessionId)) {
      return res.status(400).json({ error: 'Invalid session identifier.' });
    }
    const prev = sessions.get(sessionId);
    const language =
      req.body?.language !== undefined
        ? normalizeLanguage(req.body.language)
        : normalizeLanguage(prev?.language);
    sessions.delete(sessionId);
    pruneSessions(sessions);
    const newId = crypto.randomUUID();
    const fresh = resetSessionState(newId, Date.now(), language);
    sessions.set(newId, fresh);
    return res.json({ session: toClientSession(fresh) });
  });

  return router;
}
