/**
 * ASCEND — QUEST SCREEN
 * Full view of today's quests (PART 3B — QUEST SCREEN) with working
 * complete/skip actions wired straight into the Quest Engine.
 */

import { h } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { getTodayMissions, completeMission, skipMission, missionCompletionRate } from '../engines/questEngine.js';
import { createMissionCard } from '../components/MissionCard.js';
import { createTopBar } from '../components/TopBar.js';
import { showToast } from '../components/Toast.js';

export async function renderQuests(container) {
  const profile = appState.profile;
  const missions = await getTodayMissions();
  const rate = missionCompletionRate(missions);

  const ring = buildRing(rate);
  const list = h('div', { class: 'mission-list', style: 'margin-top:var(--space-m);' });

  function refreshList() {
    list.innerHTML = '';
    missions.forEach((m) => {
      const card = createMissionCard(m, {
        onComplete: async (mission) => {
          const result = await completeMission(mission.id);
          if (!result.alreadyComplete) {
            showToast(`+${mission.xp} XP earned`, 'success');
          }
          router.replace('/quests');
        },
      });

      card.addEventListener('contextmenu', async (e) => {
        e.preventDefault();
        if (m.status === 'completed') return;
        await skipMission(m.id);
        showToast('Mission skipped', 'warning');
        router.replace('/quests');
      });

      list.appendChild(card);
    });
  }
  refreshList();

  const el = h('div', { class: 'page page--with-nav' }, [
    createTopBar(profile, { title: 'Quests' }),

    h('div', { class: 'card anim-rise', style: 'margin-top:var(--space-m); display:flex; align-items:center; gap:var(--space-m);' }, [
      ring,
      h('div', {}, [
        h('div', { class: 'section-title', style: 'margin-bottom:2px;' }, "Today's Progress"),
        h('div', { class: 'text-secondary', style: 'font-size:var(--fs-body-s);' }, `${missions.filter((m) => m.status === 'completed').length} of ${missions.length} missions complete`),
      ]),
    ]),

    list,
  ]);

  container.appendChild(el);
}

function buildRing(progress) {
  const size = 64;
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - progress);

  const wrap = document.createElement('div');
  wrap.className = 'progress-ring-wrap';
  wrap.innerHTML = `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="${stroke}" />
      <circle class="progress-ring" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#3E7BFA" stroke-width="${stroke}"
        stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${offset}" />
    </svg>
    <div class="progress-ring-wrap__label">${Math.round(progress * 100)}%</div>
  `;
  return wrap;
}
