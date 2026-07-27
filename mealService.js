/**
 * ASCEND — MEAL SERVICE
 * Loads /data/meals.json once and caches it in memory, mirroring
 * exerciseService's pattern.
 */

let _mealCache = null;
let _mealLoadingPromise = null;

async function loadMeals() {
  if (_mealCache) return _mealCache;
  if (_mealLoadingPromise) return _mealLoadingPromise;

  _mealLoadingPromise = fetch('./data/meals.json')
    .then((res) => {
      if (!res.ok) throw new Error(`Failed to load meal database: ${res.status}`);
      return res.json();
    })
    .then((json) => {
      _mealCache = json.meals;
      return _mealCache;
    })
    .catch((err) => {
      console.error('[ASCEND] mealService load failed', err);
      _mealCache = [];
      return _mealCache;
    });

  return _mealLoadingPromise;
}

export const mealService = {
  async getAll() {
    return loadMeals();
  },
  async getById(id) {
    const all = await loadMeals();
    return all.find((m) => m.id === id) || null;
  },
  async byType(mealType) {
    const all = await loadMeals();
    return all.filter((m) => m.mealType === mealType);
  },
};
