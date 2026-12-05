import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearStaticSessionsForTests,
  createStaticSession,
  resetStaticSession,
  submitStaticTurn,
} from '../client/src/staticEngine.js';
import {
  __resetApiModeForTests,
  createSession,
  resetSession,
  submitTurn,
} from '../client/src/api.js';

afterEach(() => {
  clearStaticSessionsForTests();
  __resetApiModeForTests();
  vi.restoreAllMocks();
});

describe('staticEngine & GitHub Pages fallback', () => {
  it('runs a full 3-turn tutoring session in browser-local mode with leak-free hints and 409 lock', () => {
    const { session: created } = createStaticSession('en');
    expect(created.status).toBe('active');
    expect(created.runtimeMode).toBe('static');
    expect(created.solution).toBeNull();

    // Turn 1: wrong linear search attempt -> explicit Wrong answer + Hint 1, no spoilers
    const t1 = submitStaticTurn(created.id, {
      message: 'I checked linearly 3, 8, 12, 17 one by one',
      language: 'en',
    });
    expect(t1.turn.action).toBe('hint_1');
    expect(t1.session.hintsUsed).toBe(1);
    expect(t1.session.status).toBe('active');
    expect(t1.session.solution).toBeNull();
    expect(t1.session.messages.at(-1).text).toMatch(/^Wrong answer\./i);

    // Turn 2: complete correct trace -> Developing + solution + 5 commonMistakes
    const t2 = submitStaticTurn(created.id, {
      message:
        'Step 1: low=0, high=8, mid=4 (23<31), low=5. Step 2: low=5, high=8, mid=6 (38>31), high=5. Step 3: low=5, high=5, mid=5 (31==31). Found at index 5 after 3 inspections.',
      language: 'en',
    });
    expect(t2.session.status).toBe('ended');
    expect(t2.session.label).toBe('Developing');
    expect(t2.session.solution?.finalIndex).toBe(5);
    expect(t2.session.solution?.commonMistakes).toHaveLength(5);
    expect(t2.session.messages.at(-1).text).toMatch(/^Right answer!/i);

    // Further turn rejected with 409 RUN_ENDED
    expect(() =>
      submitStaticTurn(created.id, { message: 'one more try', language: 'en' })
    ).toThrow(/already ended/i);

    // Reset produces a clean active Hinglish run
    const { session: fresh } = resetStaticSession(created.id, 'hinglish');
    expect(fresh.status).toBe('active');
    expect(fresh.turnsUsed).toBe(0);
    expect(fresh.language).toBe('hinglish');
  });

  it('auto-switches api.js to staticEngine when GitHub Pages returns HTTP 404 HTML for /api/session', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('<!doctype html><html><body>404 Not Found</body></html>', {
        status: 404,
        headers: { 'content-type': 'text/html' },
      })
    );

    const { session } = await createSession('hinglish');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(session.runtimeMode).toBe('static');
    expect(session.status).toBe('active');

    const turn = await submitTurn(session.id, {
      message: 'low=1 high=9 so 1-based answer is 6',
      language: 'hinglish',
    });
    expect(turn.session.messages.at(-1).text).toMatch(/^Galat answer/i);
    // Subsequent calls go straight to staticEngine without redundant failing network requests
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const reset = await resetSession(session.id, 'en');
    expect(reset.session.turnsUsed).toBe(0);
    expect(reset.session.runtimeMode).toBe('static');
  });
});
