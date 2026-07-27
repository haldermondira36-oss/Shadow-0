/**
 * ASCEND — JOURNAL SCREEN
 * PART_3A page list — JOURNAL. Private, local-only entries with mood
 * tags; each save awards standard Journal XP via journalEngine.
 */

import { h } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { addJournalEntry, getJournalEntries, getMoods } from '../engines/journalEngine.js';
import { createTopBar } from '../components/TopBar.js';
import { createButton } from '../components/Button.js';
import { showToast } from '../components/Toast.js';
import { soundService } from '../services/soundService.js';
import { icon } from '../utils/icons.js';

const MOOD_EMOJI = { great: '😄', good: '🙂', okay: '😐', low: '😕', rough: '😣' };

export async function renderJournal(container) {
  const profile = appState.profile;
  let entries = await getJournalEntries();
  let selectedMood = 'okay';

  const textarea = h('textarea', { placeholder: "What's on your mind today?" });
  const moodRow = h('div', { class: 'mood-row' });
  const entriesList = h('div', { class: 'stack stack--tight', style: 'margin-top:var(--space-l);' });

  const moodButtons = getMoods().map((mood) => {
    const btn = h('button', {
      class: 'mood-btn',
      'aria-pressed': String(mood === selectedMood),
      onClick: () => {
        soundService.click();
        selectedMood = mood;
        moodButtons.forEach((b) => b.setAttribute('aria-pressed', 'false'));
        btn.setAttribute('aria-pressed', 'true');
      },
    }, MOOD_EMOJI[mood]);
    moodRow.appendChild(btn);
    return btn;
  });

  function paintEntries() {
    entriesList.innerHTML = '';
    if (entries.length === 0) {
      entriesList.appendChild(h('div', { class: 'empty-state card' }, [
        icon('book', 'empty-state__icon'),
        h('div', { class: 'concept-card__title' }, 'No entries yet'),
        h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-body-s);' }, 'Your first entry is just a few words away.'),
      ]));
      return;
    }
    entries.forEach((entry) => {
      entriesList.appendChild(h('div', { class: 'card journal-entry' }, [
        h('div', { class: 'journal-entry__meta' }, [
          h('span', {}, `${MOOD_EMOJI[entry.mood] || ''} ${new Date(entry.createdAt).toLocaleDateString()}`),
          h('span', {}, new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })),
        ]),
        h('div', { class: 'journal-entry__text' }, entry.text),
      ]));
    });
  }
  paintEntries();

  const el = h('div', { class: 'page page--with-nav' }, [
    h('div', { class: 'row row--gap-s' }, [
      h('button', { class: 'onboarding__back', 'aria-label': 'Back', onClick: () => router.navigate('/dashboard') }, [icon('chevronLeft')]),
      h('div', { style: 'flex:1;' }, [createTopBar(profile, { title: 'Journal' })]),
    ]),

    h('div', { class: 'card journal-composer', style: 'margin-top:var(--space-m);' }, [
      textarea,
      moodRow,
      h('div', { style: 'margin-top:var(--space-s);' }, [
        createButton({
          label: 'Save Entry', variant: 'primary', block: true,
          onClick: async () => {
            if (!textarea.value.trim()) {
              showToast('Write something first.', 'warning');
              return;
            }
            await addJournalEntry(textarea.value, selectedMood);
            soundService.missionCompleted();
            showToast('Entry saved.', 'success');
            textarea.value = '';
            entries = await getJournalEntries();
            paintEntries();
          },
        }),
      ]),
    ]),

    entriesList,
  ]);

  container.appendChild(el);
}
