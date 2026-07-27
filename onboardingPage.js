/**
 * ASCEND — ONBOARDING PAGE
 * Multi-step wizard that builds the Player Profile (PART 3B — ONBOARDING)
 * and explains the core game systems before first entry.
 *
 * Architecture: a data-driven step registry. Each step declares how to
 * render its content and how to validate/collect its value into `draft`.
 * The wizard shell (header, progress, footer) is generic and shared.
 */

import { h, delay } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { createButton } from '../components/Button.js';
import { showToast } from '../components/Toast.js';
import { soundService } from '../services/soundService.js';
import { hapticService } from '../services/hapticService.js';
import { icon } from '../utils/icons.js';
import {
  validateName, validateAge, validateHeight, validateWeight, validateTime,
} from '../utils/validators.js';
import {
  FITNESS_GOALS, EXPERIENCE_LEVELS, WORKOUT_LOCATIONS, ACTIVITY_LEVELS, GENDERS,
} from '../utils/config.js';
import { generateId } from '../engines/idGenerator.js';

/** Renders a grid of single-select choice cards. Returns the container element. */
function renderChoiceGrid(options, selectedKey, onSelect, columns = 2) {
  const grid = h('div', { class: 'choice-grid' });
  grid.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;

  options.forEach((opt) => {
    const card = h('button', {
      type: 'button',
      class: 'choice',
      'aria-pressed': String(opt.key === selectedKey),
      onClick: () => {
        soundService.click();
        hapticService.tap();
        grid.querySelectorAll('.choice').forEach((c) => c.setAttribute('aria-pressed', 'false'));
        card.setAttribute('aria-pressed', 'true');
        onSelect(opt.key);
      },
    }, [
      h('div', { class: 'choice__title' }, opt.label),
      opt.desc ? h('div', { class: 'choice__desc' }, opt.desc) : null,
    ]);
    grid.appendChild(card);
  });

  return grid;
}

/**
 * Renders a grid of multi-select choice cards. Any number of cards may be
 * toggled independently; selected cards show the premium glow/border plus
 * a check-icon badge. onChange fires with the full array of selected keys.
 */
function renderMultiChoiceGrid(options, selectedKeys, onChange, columns = 2) {
  const grid = h('div', { class: 'choice-grid' });
  grid.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;
  const selected = new Set(selectedKeys || []);

  options.forEach((opt) => {
    const card = h('button', {
      type: 'button',
      class: 'choice choice--multi',
      'aria-pressed': String(selected.has(opt.key)),
      onClick: () => {
        soundService.click();
        hapticService.tap();
        if (selected.has(opt.key)) {
          selected.delete(opt.key);
          card.setAttribute('aria-pressed', 'false');
        } else {
          selected.add(opt.key);
          card.setAttribute('aria-pressed', 'true');
        }
        onChange(Array.from(selected));
      },
    }, [
      h('span', { class: 'choice__check' }, [icon('check')]),
      h('div', { class: 'choice__title' }, opt.label),
      opt.desc ? h('div', { class: 'choice__desc' }, opt.desc) : null,
    ]);
    grid.appendChild(card);
  });

  return grid;
}

/** Renders a numeric +/- stepper with an optional unit toggle. */
function renderStepper({ value, min, max, step = 1, unit, onChange }) {
  const valueEl = h('div', { class: 'stepper__value' }, String(value));
  let current = value;

  const set = (v) => {
    current = Math.max(min, Math.min(max, v));
    valueEl.textContent = String(current);
    valueEl.classList.remove('anim-pulse-once');
    void valueEl.offsetWidth;
    valueEl.classList.add('anim-pulse-once');
    onChange(current);
  };

  const decBtn = h('button', {
    type: 'button', class: 'stepper__btn', 'aria-label': 'Decrease',
    onClick: () => { soundService.click(); hapticService.tap(); set(current - step); },
  }, '−');

  const incBtn = h('button', {
    type: 'button', class: 'stepper__btn', 'aria-label': 'Increase',
    onClick: () => { soundService.click(); hapticService.tap(); set(current + step); },
  }, '+');

  const wrap = h('div', { class: 'stack stack--tight', style: 'align-items:center;' }, [
    h('div', { class: 'stepper' }, [decBtn, valueEl, incBtn]),
    unit ? h('div', { class: 'stepper__unit' }, unit) : null,
  ]);

  return wrap;
}

export function buildSteps() {
  return [
    {
      id: 'name',
      eyebrow: 'PLAYER IDENTITY',
      question: 'What should we call you?',
      hint: 'This is how the System will address you.',
      render(draft, onValidChange) {
        const input = h('input', {
          class: 'field__control',
          type: 'text',
          placeholder: 'Your name',
          value: draft.name || '',
          maxlength: '30',
          autocomplete: 'given-name',
          onInput: (e) => {
            draft.name = e.target.value;
            const err = validateName(draft.name);
            error.textContent = draft.name ? (err || '') : '';
            onValidChange(!err);
          },
        });
        const error = h('div', { class: 'field__error' });
        onValidChange(!validateName(draft.name));
        return h('div', { class: 'field' }, [input, error]);
      },
    },
    {
      id: 'age',
      eyebrow: 'PLAYER IDENTITY',
      question: 'How old are you?',
      hint: 'Used to personalize workout intensity and recovery.',
      render(draft, onValidChange) {
        draft.age = draft.age || 25;
        onValidChange(!validateAge(draft.age));
        return renderStepper({
          value: draft.age, min: 13, max: 100, unit: 'years old',
          onChange: (v) => { draft.age = v; onValidChange(!validateAge(v)); },
        });
      },
    },
    {
      id: 'gender',
      eyebrow: 'PLAYER IDENTITY',
      question: 'What is your gender?',
      hint: 'Helps tailor calorie and recovery estimates.',
      render(draft, onValidChange) {
        onValidChange(Boolean(draft.gender));
        return renderChoiceGrid(GENDERS, draft.gender, (key) => {
          draft.gender = key;
          onValidChange(true);
        });
      },
    },
    {
      id: 'height',
      eyebrow: 'BODY METRICS',
      question: "What's your height?",
      hint: 'Used to calculate training benchmarks.',
      render(draft, onValidChange) {
        draft.height = draft.height || 170;
        draft.heightUnit = draft.heightUnit || 'cm';
        onValidChange(!validateHeight(draft.height, draft.heightUnit));
        return renderStepper({
          value: draft.height, min: 100, max: 250, unit: 'centimeters',
          onChange: (v) => { draft.height = v; onValidChange(!validateHeight(v, draft.heightUnit)); },
        });
      },
    },
    {
      id: 'weight',
      eyebrow: 'BODY METRICS',
      question: "What's your weight?",
      hint: 'Used to estimate calories and set safe progression.',
      render(draft, onValidChange) {
        draft.weight = draft.weight || 70;
        draft.weightUnit = draft.weightUnit || 'kg';
        onValidChange(!validateWeight(draft.weight, draft.weightUnit));
        return renderStepper({
          value: draft.weight, min: 30, max: 300, unit: 'kilograms',
          onChange: (v) => { draft.weight = v; onValidChange(!validateWeight(v, draft.weightUnit)); },
        });
      },
    },
    {
      id: 'goal',
      eyebrow: 'MISSION BRIEFING',
      question: 'What are your goals?',
      hint: 'Select all that apply — your mission system will be built around these.',
      render(draft, onValidChange) {
        if (!draft.goals || draft.goals.length === 0) {
          draft.goals = draft.goal ? [draft.goal] : [];
        }
        onValidChange(draft.goals.length > 0);
        return renderMultiChoiceGrid(FITNESS_GOALS, draft.goals, (keys) => {
          draft.goals = keys;
          draft.goal = keys[0] || null; // primary goal — drives Workout/Nutrition Engine calculations unchanged
          onValidChange(keys.length > 0);
        });
      },
    },
    {
      id: 'experienceLevel',
      eyebrow: 'MISSION BRIEFING',
      question: "What's your training experience?",
      hint: 'The System will scale difficulty to match you.',
      render(draft, onValidChange) {
        onValidChange(Boolean(draft.experienceLevel));
        return renderChoiceGrid(EXPERIENCE_LEVELS, draft.experienceLevel, (key) => {
          draft.experienceLevel = key;
          onValidChange(true);
        }, 1);
      },
    },
    {
      id: 'workoutLocation',
      eyebrow: 'MISSION BRIEFING',
      question: 'Where will you train?',
      hint: 'Select every environment you have access to.',
      render(draft, onValidChange) {
        if (!draft.workoutLocations || draft.workoutLocations.length === 0) {
          if (draft.workoutLocation === 'both') draft.workoutLocations = ['home', 'gym'];
          else if (draft.workoutLocation) draft.workoutLocations = [draft.workoutLocation];
          else draft.workoutLocations = [];
        }
        onValidChange(draft.workoutLocations.length > 0);
        const options = WORKOUT_LOCATIONS.filter((loc) => loc.key !== 'both');
        return renderMultiChoiceGrid(options, draft.workoutLocations, (keys) => {
          draft.workoutLocations = keys;
          draft.workoutLocation = keys.length > 1 ? 'both' : (keys[0] || null); // Workout Engine already understands 'both'
          onValidChange(keys.length > 0);
        }, 1);
      },
    },
    {
      id: 'activityLevel',
      eyebrow: 'MISSION BRIEFING',
      question: 'How active is your daily life?',
      hint: 'Outside of training — work, walking, daily movement.',
      render(draft, onValidChange) {
        onValidChange(Boolean(draft.activityLevel));
        return renderChoiceGrid(ACTIVITY_LEVELS, draft.activityLevel, (key) => {
          draft.activityLevel = key;
          onValidChange(true);
        });
      },
    },
    {
      id: 'wakeTime',
      eyebrow: 'DAILY ROUTINE',
      question: 'When do you wake up?',
      hint: 'Your first mission of the day will be scheduled here.',
      render(draft, onValidChange) {
        draft.wakeTime = draft.wakeTime || '06:30';
        onValidChange(!validateTime(draft.wakeTime));
        const input = h('input', {
          class: 'field__control', type: 'time', value: draft.wakeTime,
          style: 'text-align:center; font-family:var(--font-display); font-size:1.6rem;',
          onInput: (e) => { draft.wakeTime = e.target.value; onValidChange(!validateTime(draft.wakeTime)); },
        });
        return h('div', { class: 'field' }, [input]);
      },
    },
    {
      id: 'sleepTime',
      eyebrow: 'DAILY ROUTINE',
      question: 'When do you go to sleep?',
      hint: 'The System will protect this window for recovery.',
      render(draft, onValidChange) {
        draft.sleepTime = draft.sleepTime || '22:30';
        onValidChange(!validateTime(draft.sleepTime));
        const input = h('input', {
          class: 'field__control', type: 'time', value: draft.sleepTime,
          style: 'text-align:center; font-family:var(--font-display); font-size:1.6rem;',
          onInput: (e) => { draft.sleepTime = e.target.value; onValidChange(!validateTime(draft.sleepTime)); },
        });
        return h('div', { class: 'field' }, [input]);
      },
    },
    {
      id: 'notifications',
      eyebrow: 'SYSTEM ACCESS',
      question: 'Allow mission notifications?',
      hint: 'The System will remind you at the right moments. You can change this anytime in Settings.',
      render(draft, onValidChange) {
        onValidChange(true);
        const status = h('div', { class: 'text-secondary', style: 'text-align:center;margin-top:var(--space-m);' },
          draft.notificationsRequested ? 'Permission requested.' : 'Not yet requested.');

        const allowBtn = createButton({
          label: 'Enable Notifications',
          variant: 'primary',
          block: true,
          onClick: async () => {
            draft.notificationsRequested = true;
            if ('Notification' in window) {
              try {
                const permission = await Notification.requestPermission();
                draft.notificationsGranted = permission === 'granted';
              } catch (err) {
                draft.notificationsGranted = false;
              }
            }
            status.textContent = draft.notificationsGranted ? 'Enabled — good.' : 'Permission not granted.';
          },
        });

        const skipBtn = createButton({
          label: 'Not now',
          variant: 'ghost',
          block: true,
          onClick: () => { draft.notificationsRequested = true; draft.notificationsGranted = false; status.textContent = 'Skipped — you can enable this later.'; },
        });

        return h('div', { class: 'stack' }, [allowBtn, skipBtn, status]);
      },
    },
    {
      id: 'explain',
      eyebrow: 'HOW ASCEND WORKS',
      question: 'Your life is now a game.',
      hint: '',
      render(draft, onValidChange) {
        onValidChange(true);
        const concepts = [
          { i: 'bolt', t: 'XP & Levels', d: 'Every real action — workouts, water, sleep, study — earns XP that levels you up.' },
          { i: 'trophy', t: 'Ranks', d: 'Progress from E-Rank to ASCEND as your total growth increases.' },
          { i: 'target', t: 'Quests', d: 'Daily and weekly quests turn your routine into structured missions.' },
          { i: 'star', t: 'Rewards', d: 'Coins, titles, themes and achievements unlock as you stay consistent.' },
        ];
        return h('div', { class: 'stack' }, concepts.map((c) => h('div', { class: 'card concept-card' }, [
          icon(c.i, 'concept-card__icon'),
          h('div', {}, [
            h('div', { class: 'concept-card__title' }, c.t),
            h('div', { class: 'concept-card__desc' }, c.d),
          ]),
        ])));
      },
    },
  ];
}

export async function renderOnboarding(container) {
  const draft = { ...appState.profile };
  const steps = buildSteps();
  let index = 0;
  let stepValid = false;

  const progressWrap = h('div', { class: 'onboarding__progress' });
  const stepCount = h('div', { class: 'onboarding__step-count' });
  const backBtn = h('button', { class: 'onboarding__back', 'aria-label': 'Back' }, [icon('chevronLeft')]);
  const eyebrowEl = h('div', { class: 'eyebrow onboarding__eyebrow' });
  const questionEl = h('h2', { class: 'onboarding__question' });
  const hintEl = h('p', { class: 'onboarding__hint' });
  const stepBody = h('div', {});
  const contentEl = h('div', { class: 'onboarding__content' }, [stepBody]);
  const footerEl = h('div', { class: 'onboarding__footer' });

  steps.forEach(() => progressWrap.appendChild(h('div', { class: 'onboarding__progress-seg' })));

  const el = h('div', { class: 'page onboarding' }, [
    h('div', { class: 'onboarding__header' }, [backBtn, progressWrap, stepCount]),
    h('div', { class: 'onboarding__body' }, [eyebrowEl, questionEl, hintEl, contentEl, footerEl]),
  ]);
  container.appendChild(el);

  function updateProgress() {
    progressWrap.querySelectorAll('.onboarding__progress-seg').forEach((seg, i) => {
      seg.classList.toggle('is-complete', i < index);
      seg.classList.toggle('is-current', i === index);
    });
    stepCount.textContent = `${index + 1} / ${steps.length}`;
  }

  async function renderStep() {
    const step = steps[index];
    eyebrowEl.textContent = step.eyebrow;
    questionEl.textContent = step.question;
    hintEl.textContent = step.hint;
    hintEl.style.display = step.hint ? '' : 'none';
    stepBody.innerHTML = '';
    stepValid = false;

    const nextBtn = createButton({
      label: index === steps.length - 1 ? 'Enter ASCEND' : 'Continue',
      variant: 'primary',
      block: true,
      disabled: true,
      onClick: () => handleNext(),
    });

    const content = step.render(draft, (isValid) => {
      stepValid = isValid;
      nextBtn.disabled = !isValid;
    });
    stepBody.appendChild(content);

    footerEl.innerHTML = '';
    footerEl.appendChild(nextBtn);

    backBtn.style.visibility = index === 0 ? 'hidden' : 'visible';
    updateProgress();

    stepBody.parentElement.classList.remove('anim-rise');
    void stepBody.parentElement.offsetWidth;
    stepBody.parentElement.classList.add('anim-rise');
  }

  async function handleNext() {
    if (!stepValid) return;
    soundService.missionAccepted();
    hapticService.tap();

    if (index < steps.length - 1) {
      index += 1;
      await renderStep();
    } else {
      await completeOnboarding(draft);
    }
  }

  backBtn.addEventListener('click', async () => {
    if (index === 0) return;
    soundService.click();
    index -= 1;
    await renderStep();
  });

  await renderStep();
}

async function completeOnboarding(draft) {
  const profile = {
    ...appState.profile,
    ...draft,
    playerId: appState.profile.playerId || generateId('player'),
    registrationDate: appState.profile.registrationDate || new Date().toISOString(),
    onboardingComplete: true,
  };

  await appState.updateProfile(profile);
  soundService.levelUp();
  hapticService.levelUp();
  showToast(`Welcome, ${profile.name}. Your journey begins.`, 'success');
  await delay(200);
  router.replace('/dashboard');
}
