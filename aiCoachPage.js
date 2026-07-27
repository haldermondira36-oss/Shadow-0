/**
 * ASCEND — AI COACH (CHAT)
 * A real, continuous fitness-coaching conversation. The UI only talks to
 * the provider abstraction (services/aiCoachProvider.js), which today
 * runs the local rule-based fitness engine and can later be swapped for
 * a real LLM without any changes here.
 */

import { h, delay } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import {
  getConversation, addMessage, getWelcomeMessage, SUGGESTED_QUESTIONS,
} from '../engines/aiCoachChatEngine.js';
import { getActiveCoachProvider } from '../services/aiCoachProvider.js';
import { googleAuthService } from '../services/googleAuthService.js';
import { createTopBar } from '../components/TopBar.js';
import { soundService } from '../services/soundService.js';
import { hapticService } from '../services/hapticService.js';
import { icon } from '../utils/icons.js';

function buildContextSummary(profile) {
  // Compact, real summary handed to whichever provider is active — the
  // local engine ignores it (it queries live state directly); the Gemini
  // backend provider uses it (plus the Google ID token, when signed in)
  // for personalization and to identify the account server-side.
  return {
    name: profile.name,
    level: profile.level,
    rank: profile.currentRank,
    goal: profile.goal,
    goals: profile.goals,
    experienceLevel: profile.experienceLevel,
    workoutLocation: profile.workoutLocation,
    streak: profile.currentStreak,
    disciplineScore: profile.disciplineScore,
    recoveryScore: profile.recoveryScore,
    googleLinked: profile.googleLinked,
    googleIdToken: profile.googleLinked ? googleAuthService.getIdToken() : null,
  };
}

export async function renderAiCoach(container) {
  const profile = appState.profile;
  const provider = getActiveCoachProvider();

  const messagesEl = h('div', { class: 'chat-messages', role: 'log', 'aria-live': 'polite' });
  const suggestionsEl = h('div', { class: 'chat-suggestions' });
  const inputEl = h('input', {
    class: 'chat-input-bar__field',
    type: 'text',
    placeholder: 'Ask about workouts, form, nutrition…',
    autocomplete: 'off',
  });

  function scrollToBottom() {
    requestAnimationFrame(() => { messagesEl.scrollTop = messagesEl.scrollHeight; });
  }

  function renderBubble(role, text) {
    const bubble = h('div', { class: `chat-bubble-row chat-bubble-row--${role}` }, [
      h('div', { class: `chat-bubble chat-bubble--${role}` }, text),
    ]);
    messagesEl.appendChild(bubble);
    scrollToBottom();
    return bubble;
  }

  function renderTyping() {
    const row = h('div', { class: 'chat-bubble-row chat-bubble-row--assistant' }, [
      h('div', { class: 'chat-bubble chat-bubble--assistant chat-typing' }, [
        h('span', {}), h('span', {}), h('span', {}),
      ]),
    ]);
    messagesEl.appendChild(row);
    scrollToBottom();
    return row;
  }

  function renderSuggestions() {
    suggestionsEl.innerHTML = '';
    SUGGESTED_QUESTIONS.forEach((q) => {
      suggestionsEl.appendChild(h('button', {
        class: 'chat-suggestion-chip',
        onClick: () => sendMessage(q),
      }, q));
    });
  }

  async function sendMessage(text) {
    const trimmed = text.trim();
    if (!trimmed) return;

    soundService.click();
    hapticService.tap();
    inputEl.value = '';
    sendBtn.disabled = true;

    renderBubble('user', trimmed);
    await addMessage('user', trimmed);

    const typingRow = renderTyping();
    try {
      const reply = await provider.getReply(trimmed, buildContextSummary(appState.profile));
      typingRow.remove();
      renderBubble('assistant', reply);
      await addMessage('assistant', reply);
      soundService.notification();
    } catch (err) {
      typingRow.remove();
      renderBubble('assistant', 'I hit a problem generating that reply. Try asking again in a moment.');
      console.error('[ASCEND] AI Coach reply failed', err);
    }
  }

  const sendBtn = h('button', {
    class: 'chat-send-btn', 'aria-label': 'Send message', disabled: true,
    onClick: () => sendMessage(inputEl.value),
  }, [icon('send')]);

  inputEl.addEventListener('input', () => { sendBtn.disabled = inputEl.value.trim().length === 0; });
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !sendBtn.disabled) sendMessage(inputEl.value);
  });

  const el = h('div', { class: 'page chat-page' }, [
    h('div', { class: 'chat-header' }, [
      h('div', { class: 'row row--gap-s' }, [
        h('button', { class: 'onboarding__back', 'aria-label': 'Back', onClick: () => router.navigate('/dashboard') }, [icon('chevronLeft')]),
        h('div', { style: 'flex:1;' }, [createTopBar(profile, { title: 'AI Coach' })]),
      ]),
    ]),

    messagesEl,
    suggestionsEl,

    h('div', { class: 'chat-input-bar' }, [
      h('button', { class: 'chat-icon-btn', 'aria-label': 'Voice input (not yet available)', disabled: true, title: 'Voice input — coming in a future update' }, [icon('mic')]),
      h('button', { class: 'chat-icon-btn', 'aria-label': 'Image input (not yet available)', disabled: true, title: 'Image input — coming in a future update' }, [icon('image')]),
      inputEl,
      sendBtn,
    ]),
  ]);

  container.appendChild(el);

  // Load prior conversation (the coach "remembers" past sessions) or seed
  // a real, personalized welcome message on first visit.
  const history = await getConversation();
  if (history.length === 0) {
    const welcome = getWelcomeMessage(profile);
    renderBubble('assistant', welcome);
    await addMessage('assistant', welcome);
  } else {
    history.forEach((msg) => renderBubble(msg.role, msg.text));
  }
  renderSuggestions();
  scrollToBottom();
  await delay(50);
  inputEl.focus({ preventScroll: true });
}
