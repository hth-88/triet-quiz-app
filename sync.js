const RAW_SUPABASE_URL = "https://cenvgrkcfyauwdlwqcyl.supabase.co/";
const RAW_SUPABASE_ANON_KEY = "sb_publishable_TbAilGGRHZuZ7p3HEeo1Gg_d4ccWgCk";

function sanitizeConfigValue(val) {
  if (!val) return "";
  const trimmed = String(val).trim();
  if (!trimmed || /YOUR_|PLACEHOLDER|EXAMPLE/i.test(trimmed)) return "";
  return trimmed;
}

const SUPABASE_URL = sanitizeConfigValue(RAW_SUPABASE_URL);
const SUPABASE_ANON_KEY = sanitizeConfigValue(RAW_SUPABASE_ANON_KEY);
const SYNC_CODE_KEY = "triet_mln_sync_code_v1";
const SUPABASE_ESM_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

let cachedClient = null;
let clientPromise = null;

export function isConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export function normalizeCode(raw) {
  return String(raw || "").trim().toLowerCase();
}

export function validateCode(raw) {
  const code = normalizeCode(raw);
  if (!code || code.length < 6 || !/^[a-z0-9_-]+$/.test(code)) {
    return {
      valid: false,
      code,
      error: "Mã phòng cần ≥6 ký tự (chỉ a-z, 0-9, _ hoặc -).",
    };
  }
  return { valid: true, code };
}

export function getSavedCode() {
  try {
    return normalizeCode(localStorage.getItem(SYNC_CODE_KEY) || "");
  } catch {
    return "";
  }
}

export function setSavedCode(rawCode) {
  const code = normalizeCode(rawCode);
  try {
    if (code) {
      localStorage.setItem(SYNC_CODE_KEY, code);
    } else {
      localStorage.removeItem(SYNC_CODE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy errors
  }
}

async function getClient() {
  if (!isConfigured()) return null;
  if (cachedClient) return cachedClient;
  if (clientPromise) return clientPromise;

  clientPromise = (async () => {
    try {
      const mod = await import(SUPABASE_ESM_URL);
      if (typeof mod?.createClient !== "function") {
        throw new Error("Supabase createClient unavailable");
      }
      cachedClient = mod.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      });
      return cachedClient;
    } catch (err) {
      clientPromise = null;
      throw err;
    }
  })();

  return clientPromise;
}

export async function fetchRoom(roomId) {
  if (!isConfigured()) {
    return { ok: false, error: new Error("Supabase chưa cấu hình") };
  }
  const check = validateCode(roomId);
  if (!check.valid) {
    return { ok: false, error: new Error(check.error) };
  }

  try {
    const client = await getClient();
    if (!client) {
      return { ok: false, error: new Error("Không thể khởi tạo kết nối Supabase") };
    }
    const { data, error } = await client
      .from("study_rooms")
      .select("*")
      .eq("room_id", check.code)
      .maybeSingle();

    if (error) {
      return { ok: false, error };
    }
    return { ok: true, data: data || null };
  } catch (error) {
    return { ok: false, error };
  }
}

export async function upsertRoom(roomId, { answeredCount, updatedAt, payload }) {
  if (!isConfigured()) {
    return { ok: false, error: new Error("Supabase chưa cấu hình") };
  }
  const check = validateCode(roomId);
  if (!check.valid) {
    return { ok: false, error: new Error(check.error) };
  }

  try {
    const client = await getClient();
    if (!client) {
      return { ok: false, error: new Error("Không thể khởi tạo kết nối Supabase") };
    }
    const row = {
      room_id: check.code,
      version: 1,
      updated_at: Number(updatedAt) || Date.now(),
      answered_count: Math.max(0, Math.floor(Number(answeredCount) || 0)),
      payload: payload && typeof payload === "object" ? payload : {},
    };

    const { error } = await client
      .from("study_rooms")
      .upsert(row, { onConflict: "room_id" });

    if (error) {
      return { ok: false, error };
    }
    return { ok: true };
  } catch (error) {
    return { ok: false, error };
  }
}

window.TrietSync = {
  isConfigured,
  normalizeCode,
  validateCode,
  getSavedCode,
  setSavedCode,
  fetchRoom,
  upsertRoom,
};

window.dispatchEvent(new CustomEvent("triet-sync-ready"));
