// Browser persistence (see tech-debt issue #7: localStorage only, no backend).
const KEY = 'dentalcare-mvp-v1';
const empty = () => ({ patients: [], appointments: [], treatments: [] });

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const data = JSON.parse(raw);
    return { ...empty(), ...data };
  } catch {
    return empty();
  }
}

export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable (private mode) – app keeps working in memory */
  }
}

export function reset() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  return empty();
}
