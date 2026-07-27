/**
 * ASCEND — EXERCISE SERVICE
 * Loads /data/exercises.json once, caches it in memory for the session,
 * and exposes filtering helpers used by the Workout Engine.
 */

let _cache = null;
let _loadingPromise = null;

async function load() {
  if (_cache) return _cache;
  if (_loadingPromise) return _loadingPromise;

  _loadingPromise = fetch('./data/exercises.json')
    .then((res) => {
      if (!res.ok) throw new Error(`Failed to load exercise database: ${res.status}`);
      return res.json();
    })
    .then((json) => {
      _cache = json.exercises;
      return _cache;
    })
    .catch((err) => {
      console.error('[ASCEND] exerciseService load failed', err);
      _cache = [];
      return _cache;
    });

  return _loadingPromise;
}

export const exerciseService = {
  async getAll() {
    return load();
  },

  async getById(id) {
    const all = await load();
    return all.find((ex) => ex.id === id) || null;
  },

  async filter({ location, category, difficulty } = {}) {
    const all = await load();
    return all.filter((ex) => {
      if (location && !ex.location.includes(location) && !ex.location.includes('both')) return false;
      if (category && ex.category !== category) return false;
      if (difficulty && ex.difficulty !== difficulty) return false;
      return true;
    });
  },
};
