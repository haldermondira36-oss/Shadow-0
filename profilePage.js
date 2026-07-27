/**
 * ASCEND — PROFILE SCREEN
 * Player identity plus real, working settings controls (PART 3B —
 * PROFILE SCREEN / SETTINGS).
 */

import { h } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { rankProgress, isRankAtLeast } from '../engines/rankEngine.js';
import { icon } from '../utils/icons.js';
import { openModal } from '../components/Modal.js';
import { showToast } from '../components/Toast.js';
import { storageService } from '../services/storageService.js';
import { themeService } from '../services/themeService.js';
import { soundService } from '../services/soundService.js';
import { hapticService } from '../services/hapticService.js';
import { formatNumber } from '../utils/helpers.js';
import { THEME_UNLOCKS } from '../utils/config.js';
import { googleAuthService } from '../services/googleAuthService.js';
import { syncService } from '../services/syncService.js';

function toggleRow(label, isOn, onToggle) {
  const toggle = h('div', { class: `toggle ${isOn ? 'is-on' : ''}` });
  const row = h('div', {
    class: 'settings-row', role: 'switch', 'aria-checked': String(isOn), tabindex: '0',
    onClick: async () => {
      soundService.click();
      hapticService.tap();
      const next = !toggle.classList.contains('is-on');
      toggle.classList.toggle('is-on', next);
      row.setAttribute('aria-checked', String(next));
      const override = await onToggle(next);
      if (typeof override === 'boolean' && override !== next) {
        toggle.classList.toggle('is-on', override);
        row.setAttribute('aria-checked', String(override));
      }
    },
  }, [h('span', { class: 'settings-row__label' }, label), toggle]);
  return row;
}

export async function renderProfile(container) {
  const profile = appState.profile;
  const settings = appState.settings;
  const { current: rank } = rankProgress(profile);
  const initials = (profile.name || 'P').trim().slice(0, 1).toUpperCase();
  const accountCard = buildAccountCard(profile);

  const el = h('div', { class: 'page page--with-nav' }, [
    h('div', { class: 'row row--between' }, [
      h('div', { class: 'section-title' }, 'Profile'),
      h('button', { class: 'onboarding__back', 'aria-label': 'Close', onClick: () => router.navigate('/dashboard') }, [icon('chevronLeft')]),
    ]),

    h('div', { class: 'profile-hero' }, [
      h('div', { class: 'profile-hero__avatar' }, initials),
      h('div', { style: 'font-family:var(--font-display); font-size:1.4rem; font-weight:700;' }, profile.name),
      h('div', { class: 'badge badge--rank' }, `${rank.label} · LV ${profile.level}`),
    ]),

    h('div', { class: 'grid-2' }, [
      miniStat('XP', formatNumber(profile.xp)),
      miniStat('Coins', formatNumber(profile.coins)),
      miniStat('Streak', formatNumber(profile.currentStreak)),
      miniStat('Discipline', formatNumber(profile.disciplineScore)),
    ]),

    h('div', { class: 'section-header' }, [h('div', { class: 'section-title' }, 'Account')]),
    accountCard,

    h('div', { class: 'section-header' }, [h('div', { class: 'section-title' }, 'Progression')]),
    h('div', { class: 'stack stack--tight' }, [
      dataButton('AI Coach', 'brain', () => router.navigate('/coach')),
      dataButton('Achievements', 'trophy', () => router.navigate('/achievements')),
      dataButton('Skill Tree', 'star', () => router.navigate('/skills')),
      dataButton('Rank Progress', 'trophy', () => router.navigate('/rank')),
      dataButton('Inventory', 'shield', () => router.navigate('/inventory')),
      dataButton('Weekly Review', 'target', () => router.navigate('/review', { period: 'weekly' })),
      dataButton('Monthly Review', 'target', () => router.navigate('/review', { period: 'monthly' })),
    ]),

    h('div', { class: 'section-header' }, [h('div', { class: 'section-title' }, 'Preferences')]),
    h('div', { class: 'card' }, [
      toggleRow('Sound Effects', settings.soundEnabled, async (v) => {
        await appState.updateSettings({ soundEnabled: v });
        soundService.setEnabled(v);
      }),
      toggleRow('Haptic Feedback', settings.hapticsEnabled, async (v) => {
        await appState.updateSettings({ hapticsEnabled: v });
        hapticService.setEnabled(v);
      }),
      toggleRow('High Contrast', settings.highContrast, async (v) => {
        await appState.updateSettings({ highContrast: v });
        themeService.apply(appState.settings);
      }),
      toggleRow('Notifications', settings.notificationsEnabled, async (v) => {
        let granted = v;
        if (v && 'Notification' in window) {
          const permission = await Notification.requestPermission();
          granted = permission === 'granted';
          if (!granted) showToast('Permission was not granted.', 'warning');
        }
        await appState.updateSettings({ notificationsEnabled: granted });
        return granted;
      }),
    ]),

    h('div', { class: 'section-header' }, [h('div', { class: 'section-title' }, 'Theme')]),
    h('div', { class: 'choice-grid' }, THEME_UNLOCKS.map((t) => themeChoice(t.key, t.label, settings.theme, isRankAtLeast(profile, t.requiresRank), t.requiresRank))),

    h('div', { class: 'section-header' }, [h('div', { class: 'section-title' }, 'Data')]),
    h('div', { class: 'stack stack--tight' }, [
      dataButton('Export Backup', 'star', async () => {
        await storageService.downloadBackup();
        showToast('Backup downloaded.', 'success');
      }),
      dataButton('Reset Progress', 'shield', () => {
        openModal({
          title: 'Reset Progress',
          body: 'This permanently deletes your Player Profile, XP, missions and history. This cannot be undone.',
          confirmLabel: 'Reset Everything',
          danger: true,
          onConfirm: async () => {
            await storageService.resetAllProgress();
            showToast('Progress reset.', 'warning');
            router.replace('/onboarding');
          },
        });
      }, true),
    ]),

    h('div', { class: 'section-header' }, [h('div', { class: 'section-title' }, 'Support')]),
    h('div', { class: 'stack stack--tight' }, [
      dataButton('Help', 'target', () => router.navigate('/help')),
      dataButton('About', 'shield', () => router.navigate('/about')),
    ]),
  ]);

  container.appendChild(el);

  if (!profile.googleLinked) {
    await mountGoogleSignIn(accountCard);
  }
}

function miniStat(label, value) {
  return h('div', { class: 'card', style: 'text-align:center;' }, [
    h('div', { style: 'font-family:var(--font-display); font-size:1.2rem; font-weight:700;' }, value),
    h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-caption);' }, label),
  ]);
}

function themeChoice(key, label, current, unlocked, requiresRank) {
  const btn = h('button', {
    class: 'choice', 'aria-pressed': String(key === current), disabled: !unlocked,
    onClick: async () => {
      if (!unlocked) {
        showToast(`Unlocks at ${requiresRank}-Rank`, 'warning');
        return;
      }
      soundService.click();
      document.querySelectorAll('[data-theme-choice]').forEach((el) => el.setAttribute('aria-pressed', 'false'));
      await appState.updateSettings({ theme: key });
      themeService.apply(appState.settings);
      btn.setAttribute('aria-pressed', 'true');
    },
    dataset: { themeChoice: key },
  }, [
    h('div', { class: 'choice__title' }, label),
    unlocked ? null : h('div', { class: 'choice__desc' }, `🔒 ${requiresRank}-Rank`),
  ]);
  return btn;
}

function dataButton(label, iconName, onClick, danger = false) {
  return h('button', {
    class: 'card',
    style: `width:100%; display:flex; align-items:center; gap:var(--space-s); text-align:left; ${danger ? 'color:var(--color-danger);' : ''}`,
    onClick,
  }, [icon(iconName), h('span', {}, label)]);
}

// ---------------------------------------------------------------------
// GOOGLE ACCOUNT / SYNC
// ---------------------------------------------------------------------

/** Builds the Account card synchronously. Signed-in state renders fully here; signed-out state leaves a slot for the real async Google button. */
function buildAccountCard(profile) {
  if (profile.googleLinked) {
    const avatar = profile.googlePicture
      ? h('img', {
        src: profile.googlePicture,
        referrerpolicy: 'no-referrer',
        style: 'width:44px; height:44px; border-radius:50%; flex:none;',
      })
      : h('div', {
        class: 'profile-hero__avatar',
        style: 'width:44px; height:44px; font-size:1rem; margin-bottom:0;',
      }, (profile.googleName || 'G').trim().slice(0, 1).toUpperCase());

    return h('div', { class: 'card stack stack--tight' }, [
      h('div', { class: 'row row--gap-s' }, [
        avatar,
        h('div', { style: 'flex:1; min-width:0;' }, [
          h('div', { class: 'concept-card__title' }, profile.googleName || 'Google Account'),
          h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-caption);' }, profile.googleEmail || ''),
        ]),
        h('span', { class: 'badge badge--success' }, 'Linked'),
      ]),
      h('div', { class: 'row row--gap-s' }, [
        h('button', {
          class: 'btn btn--secondary btn--sm', style: 'flex:1;',
          onClick: async () => {
            soundService.click();
            const result = await syncService.pushProgress();
            if (result.synced) {
              showToast('Progress synced to your Google account.', 'success');
            } else if (result.reason === 'not_configured') {
              showToast('Cloud sync backend is not configured yet.', 'warning');
            } else {
              showToast('Could not sync right now — progress is still safe locally.', 'warning');
            }
          },
        }, 'Sync Now'),
        h('button', {
          class: 'btn btn--ghost btn--sm', style: 'flex:1;',
          onClick: () => {
            openModal({
              title: 'Unlink Google Account',
              body: 'This removes the Google connection on this device. Your local progress is not deleted.',
              confirmLabel: 'Unlink',
              danger: true,
              onConfirm: async () => {
                googleAuthService.signOut();
                await appState.updateProfile({
                  googleLinked: false, googleId: null, googleEmail: null, googleName: null, googlePicture: null,
                });
                showToast('Google account unlinked.', 'warning');
                router.replace('/profile');
              },
            });
          },
        }, 'Unlink'),
      ]),
    ]);
  }

  if (!googleAuthService.isConfigured()) {
    return h('div', { class: 'card' }, [
      h('div', { class: 'concept-card__title' }, 'Google Sign-In'),
      h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-body-s); margin-top:4px;' },
        'Not configured for this build yet. Your progress stays fully saved on this device either way.'),
    ]);
  }

  return h('div', { class: 'card stack stack--tight', style: 'align-items:center; text-align:center;' }, [
    h('div', { class: 'text-secondary', style: 'font-size:var(--fs-body-s);' }, 'Sign in to sync your progress across devices.'),
    h('div', { class: 'google-signin-slot', style: 'display:flex; justify-content:center; min-height:44px;' }),
  ]);
}

/** Loads and renders the real Google Sign-In button into the account card's slot, or shows an honest fallback if unavailable. */
async function mountGoogleSignIn(accountCard) {
  const slot = accountCard.querySelector('.google-signin-slot');
  if (!slot) return; // already signed in, or not configured — nothing to mount

  try {
    await googleAuthService.renderButton(slot, handleGoogleCredential);
  } catch (err) {
    console.warn('[ASCEND] Google Sign-In unavailable', err);
    slot.textContent = 'Google Sign-In is unavailable right now (check your connection).';
    slot.style.cssText += 'font-size:var(--fs-caption); color:var(--color-text-tertiary);';
  }
}

async function handleGoogleCredential(credential) {
  await appState.updateProfile({
    googleLinked: true,
    googleId: credential.googleId,
    googleEmail: credential.email,
    googleName: credential.name,
    googlePicture: credential.picture,
  });
  soundService.missionCompleted();
  hapticService.success();
  showToast(`Signed in as ${credential.name}.`, 'success');

  const pull = await syncService.pullProgress();
  if (pull.synced && pull.restored) {
    showToast('Progress restored from your Google account.', 'success');
  }

  router.replace('/profile');
}
