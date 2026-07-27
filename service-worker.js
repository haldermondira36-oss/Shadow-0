/**
 * ASCEND — SERVICE WORKER
 * Offline-first PWA caching. Precaches the full app shell on install and
 * serves cache-first for same-origin assets so the app keeps working with
 * zero connectivity (PART 6 — OFFLINE FIRST).
 *
 * Bump CACHE_VERSION on every deployment that changes any cached file.
 */

const CACHE_VERSION = 'ascend-v1.9.0-pwabuilder-compliant';
const RUNTIME_CACHE = 'ascend-runtime';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',

  './styles/tokens.css',
  './styles/base.css',
  './styles/layout.css',
  './styles/components.css',
  './styles/animations.css',
  './styles/shell.css',
  './styles/pages/splash.css',
  './styles/pages/activation.css',
  './styles/pages/systemInit.css',
  './styles/pages/onboarding.css',
  './styles/pages/app.css',

  './scripts/app.js',
  './scripts/core/db.js',
  './scripts/core/eventBus.js',
  './scripts/core/state.js',
  './scripts/core/router.js',

  './scripts/engines/xpEngine.js',
  './scripts/engines/rankEngine.js',
  './scripts/engines/idGenerator.js',
  './scripts/engines/questEngine.js',
  './scripts/engines/streakEngine.js',
  './scripts/engines/workoutEngine.js',
  './scripts/engines/achievementEngine.js',
  './scripts/engines/aiCoachEngine.js',
  './scripts/engines/aiCoachChatEngine.js',
  './scripts/engines/skillEngine.js',
  './scripts/engines/hydrationEngine.js',
  './scripts/engines/nutritionEngine.js',
  './scripts/engines/sleepEngine.js',
  './scripts/engines/focusEngine.js',
  './scripts/engines/journalEngine.js',
  './scripts/engines/runningEngine.js',

  './scripts/services/soundService.js',
  './scripts/services/hapticService.js',
  './scripts/services/themeService.js',
  './scripts/services/storageService.js',
  './scripts/services/exerciseService.js',
  './scripts/services/mealService.js',
  './scripts/services/aiCoachProvider.js',
  './scripts/services/googleAuthService.js',
  './scripts/services/syncService.js',

  './scripts/components/Button.js',
  './scripts/components/Modal.js',
  './scripts/components/Toast.js',
  './scripts/components/ProgressBar.js',
  './scripts/components/NavBar.js',
  './scripts/components/TopBar.js',
  './scripts/components/MissionCard.js',
  './scripts/components/WorkoutCard.js',
  './scripts/components/LevelUpOverlay.js',
  './scripts/components/FocusTimer.js',

  './scripts/utils/config.js',
  './scripts/utils/dom.js',
  './scripts/utils/validators.js',
  './scripts/utils/helpers.js',
  './scripts/utils/icons.js',

  './scripts/pages/splashPage.js',
  './scripts/pages/activationPage.js',
  './scripts/pages/systemInitPage.js',
  './scripts/pages/onboardingPage.js',
  './scripts/pages/dashboardPage.js',
  './scripts/pages/questsPage.js',
  './scripts/pages/workoutPage.js',
  './scripts/pages/exerciseDetailPage.js',
  './scripts/pages/progressPage.js',
  './scripts/pages/profilePage.js',
  './scripts/pages/aiCoachPage.js',
  './scripts/pages/reviewPage.js',
  './scripts/pages/achievementsPage.js',
  './scripts/pages/skillTreePage.js',
  './scripts/pages/hydrationPage.js',
  './scripts/pages/nutritionPage.js',
  './scripts/pages/mealPlannerPage.js',
  './scripts/pages/sleepPage.js',
  './scripts/pages/studyPage.js',
  './scripts/pages/readingPage.js',
  './scripts/pages/journalPage.js',
  './scripts/pages/runningPage.js',
  './scripts/pages/meditationPage.js',
  './scripts/pages/inventoryPage.js',
  './scripts/pages/rankProgressPage.js',
  './scripts/pages/helpPage.js',
  './scripts/pages/aboutPage.js',

  './data/exercises.json',
  './data/meals.json',

  './assets/icons/icon-48.png',
  './assets/icons/icon-48.png',
  './assets/icons/icon-72.png',
  './assets/icons/icon-96.png',
  './assets/icons/icon-128.png',
  './assets/icons/icon-144.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-256.png',
  './assets/icons/icon-384.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-192.png',
  './assets/icons/icon-maskable-512.png',

  './assets/screenshots/dashboard-narrow.png',
  './assets/screenshots/dashboard-wide.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => Promise.all(
        PRECACHE_URLS.map((url) => cache.add(url).catch((err) => {
          // A single missing/failed resource must never abort the whole
          // precache — log it and keep going so the app still gets a
          // working offline shell for everything else.
          console.warn(`[SW] Failed to precache ${url}`, err);
        })),
      ))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_VERSION && key !== RUNTIME_CACHE)
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const isSameOrigin = url.origin === self.location.origin;
  const isFontHost = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';

  if (!isSameOrigin && !isFontHost) return;

  // Navigations (the SPA shell itself): network-first so a returning user
  // with connectivity always gets the newest app shell, falling back to
  // the cached shell the instant they go offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put('./index.html', clone));
          }
          return response;
        })
        .catch(() => caches.match('./index.html')),
    );
    return;
  }

  // Everything else (scripts, styles, data, icons): cache-first, since
  // these are versioned by CACHE_VERSION and safe to serve instantly.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;

      return fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(isFontHost ? RUNTIME_CACHE : CACHE_VERSION)
              .then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => new Response('', { status: 408, statusText: 'Offline' }));
    }),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
