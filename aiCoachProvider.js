/**
 * ASCEND — AI COACH PROVIDER
 * A swappable interface between the chat UI and whatever is actually
 * generating replies. Production default: a backend service that calls
 * the Gemini API (GeminiBackendCoachProvider) — the client never holds a
 * Gemini API key. If that backend is unreachable or unconfigured, the
 * HybridCoachProvider automatically and seamlessly falls back to the
 * local rule-based fitness engine (aiCoachChatEngine.js) so the player
 * always gets a real, useful answer. The chat UI only ever calls
 * getActiveCoachProvider().getReply(message, context) — none of this
 * requires any UI changes.
 */

import { generateCoachReply } from '../engines/aiCoachChatEngine.js';

/** Base interface. Every provider must implement getReply(message, context). */
export class CoachProvider {
  // eslint-disable-next-line no-unused-vars
  async getReply(message, context) {
    throw new Error('CoachProvider.getReply must be implemented by a subclass.');
  }
}

/**
 * The built-in offline workout coach — a real, deterministic fitness
 * expert system grounded in the player's actual profile, workout,
 * nutrition and history data. Never a stand-in: it's the production
 * coach whenever the Gemini backend is unavailable, unconfigured, or
 * the player isn't signed in.
 */
export class RuleBasedCoachProvider extends CoachProvider {
  async getReply(message) {
    return generateCoachReply(message);
  }
}

/**
 * Integration point for a generic remote LLM chat API (OpenAI, Claude,
 * a custom model, ...). Inactive by default. To enable, set
 * window.ASCEND_LLM_CONFIG = { endpoint, apiKey, model } and adapt the
 * request/response mapping below to your provider's chat completion API.
 */
export class RemoteLlmCoachProvider extends CoachProvider {
  constructor(config) {
    super();
    this.config = config;
  }

  async getReply(message, context) {
    const { endpoint, apiKey, model } = this.config;
    if (!endpoint) {
      throw new Error('RemoteLlmCoachProvider requires window.ASCEND_LLM_CONFIG.endpoint to be set.');
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({ model, message, context }),
    });

    if (!response.ok) {
      throw new Error(`RemoteLlmCoachProvider request failed: ${response.status}`);
    }

    const data = await response.json();
    return data.reply;
  }
}

/**
 * Production AI Coach provider: talks to YOUR backend, which in turn
 * calls the Gemini API using a key that lives only on the server. The
 * player never enters or sees an API key. The backend is expected to:
 *   1. Verify the forwarded Google ID token's signature (proving who the
 *      player is) — this client cannot securely verify its own token.
 *   2. Call the Gemini API with the message + context, using its own
 *      server-side Gemini API key.
 *   3. Return { reply: string }.
 * Configure via window.ASCEND_BACKEND_CONFIG = { endpoint, apiKey? }.
 * Inactive (never called) until that's set.
 */
export class GeminiBackendCoachProvider extends CoachProvider {
  constructor(config) {
    super();
    this.config = config;
  }

  async getReply(message, context) {
    const { endpoint, apiKey } = this.config;
    if (!endpoint) {
      throw new Error('GeminiBackendCoachProvider requires window.ASCEND_BACKEND_CONFIG.endpoint to be set.');
    }

    const response = await fetch(`${endpoint.replace(/\/$/, '')}/coach/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        message,
        context,
        idToken: context?.googleIdToken || null,
      }),
    });

    if (!response.ok) {
      throw new Error(`AI Coach backend request failed: ${response.status}`);
    }

    const data = await response.json();
    if (!data || typeof data.reply !== 'string' || !data.reply.trim()) {
      throw new Error('AI Coach backend returned an unexpected or empty response.');
    }
    return data.reply;
  }
}

/**
 * Wraps a primary provider (e.g. the Gemini backend) with an automatic,
 * seamless fallback to a secondary provider (the offline coach) whenever
 * the primary throws or times out. The chat UI never sees the failure —
 * it just gets a real reply either way.
 */
export class HybridCoachProvider extends CoachProvider {
  constructor(primary, fallback, timeoutMs = 12000) {
    super();
    this.primary = primary;
    this.fallback = fallback;
    this.timeoutMs = timeoutMs;
  }

  async getReply(message, context) {
    try {
      const timeout = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('AI Coach backend timed out')), this.timeoutMs);
      });
      return await Promise.race([this.primary.getReply(message, context), timeout]);
    } catch (err) {
      console.warn('[ASCEND] AI Coach backend unavailable — switching to the built-in offline coach.', err);
      return this.fallback.getReply(message, context);
    }
  }
}

/**
 * Resolves the active provider:
 *  - Gemini backend configured -> Hybrid(Gemini backend, offline coach)
 *    so any backend outage falls back automatically and seamlessly.
 *  - Otherwise -> the offline coach directly.
 */
export function getActiveCoachProvider() {
  const offlineCoach = new RuleBasedCoachProvider();

  if (typeof window !== 'undefined' && window.ASCEND_BACKEND_CONFIG?.endpoint) {
    const geminiBackend = new GeminiBackendCoachProvider(window.ASCEND_BACKEND_CONFIG);
    return new HybridCoachProvider(geminiBackend, offlineCoach);
  }

  return offlineCoach;
}
