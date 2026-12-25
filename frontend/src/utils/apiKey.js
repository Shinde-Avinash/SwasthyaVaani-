const STORAGE_KEY = "swasthyavaani_sarvam_api_key";

export function getSavedSarvamKey() {
  try {
    return (localStorage.getItem(STORAGE_KEY) || "").trim();
  } catch {
    return "";
  }
}

export function saveSarvamKey(key) {
  try {
    const trimmed = (key || "").trim();
    if (trimmed) {
      localStorage.setItem(STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearSarvamKey() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getSarvamHeaders(extra = {}) {
  const key = getSavedSarvamKey();
  if (!key) return { ...extra };
  return {
    ...extra,
    "X-Sarvam-Api-Key": key,
  };
}
