/**
 * ASCEND — APPLICATION ENTRY POINT
 * Boots the app: hydrates state, applies theme, registers routes and
 * guards, installs the service worker, and starts the router.
 */

import { appState } from './core/state.js';
import { router } from './core/router.js';
import { themeService } from './services/themeService.js';
import { soundService } from './services/soundService.js';
import { hapticService } from './services/hapticService.js';
import { renderSplash } from './pages/splashPage.js';
import { renderActivation } from './pages/activationPage.js';
import { renderSystemInit } from './pages/systemInitPage.js';
import { renderOnboarding } from './pages/onboardingPage.js';
import { renderDashboard } from './pages/dashboardPage.js';
import { renderQuests } from './pages/questsPage.js';
import { renderWorkout } from './pages/workoutPage.js';
import { renderExerciseDetail } from './pages/exerciseDetailPage.js';
import { renderProgress } from './pages/progressPage.js';
import { renderProfile } from './pages/profilePage.js';
import { renderAiCoach } from './pages/aiCoachPage.js';
import { renderReview } from './pages/reviewPage.js';
import { renderAchievements } from './pages/achievementsPage.js';
import { renderSkillTree } from './pages/skillTreePage.js';
import { renderHydration } from './pages/hydrationPage.js';
import { renderNutrition } from './pages/nutritionPage.js';
import { renderMealPlanner } from './pages/mealPlannerPage.js';
import { renderSleep } from './pages/sleepPage.js';
import { renderStudy } from './pages/studyPage.js';
import { renderReading } from './pages/readingPage.js';
import { renderJournal } from './pages/journalPage.js';
import { renderRunning } from './pages/runningPage.js';
import { renderMeditation } from './pages/meditationPage.js';
import { renderInventory } from './pages/inventoryPage.js';
import { renderRankProgress } from './pages/rankProgressPage.js';
import { renderHelp } from './pages/helpPage.js';
import { renderAbout } from './pages/aboutPage.js';
import { showToast } from './components/Toast.js';
import { mountNavBar } from './components/NavBar.js';
import { installLevelUpOverlay } from './components/LevelUpOverlay.js';

async function boot() {
  const root = document.getElementById('view-root');
  router.init(root);

  await appState.hydrate();
  themeService.apply(appState.settings);
  soundService.setEnabled(appState.settings.soundEnabled);
  hapticService.setEnabled(appState.settings.hapticsEnabled);

  // Unlock synthesized audio on first user interaction (autoplay policy).
  const unlockOnce = () => { soundService.unlock(); window.removeEventListener('pointerdown', unlockOnce); };
  window.addEventListener('pointerdown', unlockOnce, { once: true });

  router.register('/splash', renderSplash, { skipTransition: true });
  router.register('/activation', renderActivation);
  router.register('/system-init', renderSystemInit);
  router.register('/onboarding', renderOnboarding);
  router.register('/dashboard', renderDashboard);
  router.register('/quests', renderQuests);
  router.register('/workout', renderWorkout);
  router.register('/exercise', renderExerciseDetail);
  router.register('/progress', renderProgress);
  router.register('/profile', renderProfile);
  router.register('/coach', renderAiCoach);
  router.register('/review', renderReview);
  router.register('/achievements', renderAchievements);
  router.register('/skills', renderSkillTree);
  router.register('/hydration', renderHydration);
  router.register('/nutrition', renderNutrition);
  router.register('/meal-planner', renderMealPlanner);
  router.register('/sleep', renderSleep);
  router.register('/study', renderStudy);
  router.register('/reading', renderReading);
  router.register('/journal', renderJournal);
  router.register('/running', renderRunning);
  router.register('/meditation', renderMeditation);
  router.register('/inventory', renderInventory);
  router.register('/rank', renderRankProgress);
  router.register('/help', renderHelp);
  router.register('/about', renderAbout);
  router.register('/404', renderNotFound);

  // Route guards enforce the correct flow order: splash -> activation ->
  // onboarding -> (daily) system-init -> dashboard. Users cannot skip
  // ahead by editing the URL.
  router.addGuard(async (path) => {
    if (path === '/splash') return null;

    if (!appState.hasActivated()) {
      return path === '/activation' ? null : '/activation';
    }
    if (!appState.isOnboarded()) {
      return path === '/onboarding' ? null : '/onboarding';
    }
    if (path === '/activation' || path === '/onboarding') {
      return '/dashboard';
    }
    if (!appState.isDailyInitDoneToday()) {
      return path === '/system-init' ? null : '/system-init';
    }
    if (path === '/system-init') {
      return '/dashboard';
    }
    return null;
  });

  mountNavBar(document.getElementById('nav-root'));
  installLevelUpOverlay();

  router.start('/splash');
  installGlobalErrorHandling();
}

function renderNotFound(container) {
  container.innerHTML = '';
  const el = document.createElement('div');
  el.className = 'page page--centered';
  el.innerHTML = `
    <div class="empty-state">
      <div class="concept-card__title">Route not found</div>
      <div class="text-secondary">The System could not locate that screen.</div>
    </div>`;
  container.appendChild(el);
}

// Service worker registration lives in index.html as a plain classic
// script (not here) — it's more reliably detected by PWA analysis tools
// and registers independently of the app module graph. See index.html.

function installGlobalErrorHandling() {
  window.addEventListener('error', (event) => {
    console.error('[ASCEND] Uncaught error', event.error || event.message);
    showToast('Something went wrong. The System recovered automatically.', 'danger');
  });

  window.addEventListener('unhandledrejection', (event) => {
    console.error('[ASCEND] Unhandled rejection', event.reason);
  });
}

boot();
