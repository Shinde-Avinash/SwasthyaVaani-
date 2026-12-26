const STORAGE_KEY = "swasthyavaani_sarvam_api_key";
const AGENT_STORAGE_KEY = "swasthyavaani_voice_agent_id";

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
    // ignore
  }
}

export function clearSarvamKey() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function getSavedVoiceAgentId() {
  try {
    return (localStorage.getItem(AGENT_STORAGE_KEY) || "").trim();
  } catch {
    return "";
  }
}

export function saveVoiceAgentId(id) {
  try {
    const trimmed = (id || "").trim();
    if (trimmed) {
      localStorage.setItem(AGENT_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(AGENT_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export function getSarvamHeaders(extra = {}) {
  const headers = { ...extra };
  const key = getSavedSarvamKey();
  const agentId = getSavedVoiceAgentId();
  if (key) headers["X-Sarvam-Api-Key"] = key;
  if (agentId) headers["X-Sarvam-Voice-Agent-Id"] = agentId;
  return headers;
}
