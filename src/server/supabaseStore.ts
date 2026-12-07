import type { Request, Response, NextFunction } from 'express';
import type { RoomState, GuildData, MarketListing, ServerAnnouncement } from '../game/types';
import type { PersistedWorld } from './worldStore';

const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/$/, '');
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

export function isSupabasePersistenceConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
}

function requireConfiguration(res: Response): boolean {
  if (isSupabasePersistenceConfigured()) return true;
  res.status(503).json({
    ok: false,
    code: 'SUPABASE_NOT_CONFIGURED',
    message: 'Supabase server credentials are not configured.',
  });
  return false;
}

export async function requireSupabaseUser(req: Request, res: Response, next: NextFunction) {
  if (!requireConfiguration(res)) return;
  const authorization = req.header('authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ ok: false, code: 'AUTH_REQUIRED' });
    return;
  }

  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: `Bearer ${match[1]}`,
      },
    });
    if (!response.ok) {
      res.status(401).json({ ok: false, code: 'INVALID_SESSION' });
      return;
    }
    const user = await response.json() as { id?: string; email?: string };
    if (!user.id) {
      res.status(401).json({ ok: false, code: 'INVALID_SESSION' });
      return;
    }
    res.locals.supabaseUserId = user.id;
    res.locals.supabaseUserEmail = typeof user.email === 'string' ? user.email.trim().toLowerCase() : '';
    res.locals.isMayor = res.locals.supabaseUserEmail === (process.env.GM_EMAIL || 'ffsmilepay53@gmail.com').trim().toLowerCase();
    next();
  } catch (error) {
    console.error('Supabase auth verification failed:', error);
    res.status(502).json({ ok: false, code: 'AUTH_PROVIDER_UNAVAILABLE' });
  }
}

async function supabaseRequest(path: string, init: RequestInit = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    signal: init.signal ?? AbortSignal.timeout(10_000),
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY!,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY!}`,
      'Content-Type': 'application/json',
      ...init.headers,
    },
  });
  const text = await response.text();
  if (!response.ok) {
    console.error('Supabase database request failed:', response.status, text.slice(0, 500));
    throw new Error(`Supabase database request failed (${response.status})`);
  }
  return text ? JSON.parse(text) as unknown : null;
}

export async function loadPlayerSave(req: Request, res: Response) {
  if (!requireConfiguration(res)) return;
  const userId = String(res.locals.supabaseUserId);
  try {
    const rows = await supabaseRequest(
      `player_saves?user_id=eq.${encodeURIComponent(userId)}&select=save_version,save_data,updated_at&limit=1`,
    ) as Array<{ save_version: number; save_data: Record<string, unknown>; updated_at: string }>;
    if (rows[0]) {
      const walletBalance = await getPlayerWalletBalance(userId);
      const saveData: Record<string, unknown> = { ...rows[0].save_data, gold: walletBalance };
      if (saveData.player && typeof saveData.player === 'object' && !Array.isArray(saveData.player)) {
        saveData.player = { ...(saveData.player as Record<string, unknown>), gold: walletBalance };
      }
      res.json({ ok: true, save: { ...rows[0], save_data: saveData } });
      return;
    }
    res.json({ ok: true, save: null });
  } catch {
    res.status(502).json({ ok: false, code: 'SAVE_LOAD_FAILED' });
  }
}

export async function writePlayerSave(req: Request, res: Response) {
  if (!requireConfiguration(res)) return;
  const userId = String(res.locals.supabaseUserId);
  const saveData = req.body?.saveData;
  if (!saveData || typeof saveData !== 'object' || Array.isArray(saveData)) {
    res.status(400).json({ ok: false, code: 'INVALID_SAVE_DATA' });
    return;
  }
  const encoded = JSON.stringify(saveData);
  if (Buffer.byteLength(encoded, 'utf8') > 256 * 1024) {
    res.status(413).json({ ok: false, code: 'SAVE_TOO_LARGE' });
    return;
  }
  try {
    // Gold in player_saves is never trusted. The dedicated wallet ledger is authoritative.
    const walletBalance = await getPlayerWalletBalance(userId);
    const trustedSaveData: Record<string, unknown> = { ...saveData, gold: walletBalance };
    if (trustedSaveData.player && typeof trustedSaveData.player === 'object' && !Array.isArray(trustedSaveData.player)) {
      trustedSaveData.player = { ...(trustedSaveData.player as Record<string, unknown>), gold: walletBalance };
    }
    await supabaseRequest('player_saves?on_conflict=user_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        user_id: userId,
        save_version: 1,
        save_data: trustedSaveData,
      }),
    });
    res.json({ ok: true });
  } catch {
    res.status(502).json({ ok: false, code: 'SAVE_WRITE_FAILED' });
  }
}


let worldPersistenceQueue: Promise<void> = Promise.resolve();

export async function loadWorldSnapshot(): Promise<Partial<PersistedWorld> | null> {
  if (!isSupabasePersistenceConfigured()) return null;

  const [roomRows, globalRows] = await Promise.all([
    supabaseRequest('world_rooms?select=room_id,room_data&order=room_id.asc') as Promise<Array<{ room_id: string; room_data: RoomState }>>,
    supabaseRequest('world_state?state_key=eq.global&select=state_data&limit=1') as Promise<Array<{ state_data: { guilds?: GuildData[]; market?: MarketListing[]; employmentJobs?: import('../game/types').FarmEmploymentJob[]; announcements?: ServerAnnouncement[] } }>>,
  ]);

  const rooms: Record<string, RoomState> = {};
  for (const row of roomRows || []) {
    if (row?.room_id && row.room_data && Array.isArray(row.room_data.tiles)) {
      rooms[row.room_id] = row.room_data;
    }
  }

  const global = globalRows?.[0]?.state_data;
  if (Object.keys(rooms).length === 0 && !global) return null;

  return {
    rooms,
    guilds: Array.isArray(global?.guilds) ? global.guilds : undefined,
    market: Array.isArray(global?.market) ? global.market : undefined,
    employmentJobs: Array.isArray(global?.employmentJobs) ? global.employmentJobs : undefined,
    announcements: Array.isArray(global?.announcements) ? global.announcements : undefined,
  };
}

export function persistWorldSnapshot(snapshot: PersistedWorld): Promise<void> {
  if (!isSupabasePersistenceConfigured()) return Promise.resolve();

  // Serialize writes so a slower earlier save cannot overwrite a newer snapshot.
  worldPersistenceQueue = worldPersistenceQueue.then(async () => {
    const entries = Object.entries(snapshot.rooms);
    for (let offset = 0; offset < entries.length; offset += 20) {
      const batch = entries.slice(offset, offset + 20).map(([roomId, room]) => ({
        room_id: roomId,
        map_id: room.mapId || 'meadow',
        room_data: room,
        revision: Date.now(),
        updated_at: new Date().toISOString(),
      }));
      await supabaseRequest('world_rooms?on_conflict=room_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(batch),
      });
    }

    await supabaseRequest('world_state?on_conflict=state_key', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        state_key: 'global',
        state_data: { guilds: snapshot.guilds, market: snapshot.market, employmentJobs: snapshot.employmentJobs || [], announcements: snapshot.announcements || [] },
        revision: Date.now(),
        updated_at: new Date().toISOString(),
      }),
    });
  }).catch((error) => {
    console.error('Supabase world persistence failed:', error);
    // Keep the queue usable after a transient failure; a later game mutation retries.
    worldPersistenceQueue = Promise.resolve();
    throw error;
  });

  return worldPersistenceQueue;
}


export async function getPlayerWalletBalance(userId: string): Promise<number> {
  if (!isSupabasePersistenceConfigured()) throw new Error('WALLET_NOT_CONFIGURED');
  const rows = await supabaseRequest('rpc/wallet_get_balance', {
    method: 'POST',
    body: JSON.stringify({ p_user_id: userId }),
  }) as Array<{ balance: number | string }>;
  const balance = Number(rows?.[0]?.balance);
  if (!Number.isSafeInteger(balance) || balance < 0) throw new Error('INVALID_WALLET_BALANCE');
  return balance;
}

export async function applyPlayerWalletDelta(
  userId: string,
  delta: number,
  reason: string,
  reference: string,
): Promise<{ balance: number; replayed: boolean }> {
  if (!isSupabasePersistenceConfigured()) throw new Error('WALLET_NOT_CONFIGURED');
  const rows = await supabaseRequest('rpc/wallet_apply_delta', {
    method: 'POST',
    body: JSON.stringify({
      p_user_id: userId,
      p_delta: delta,
      p_reason: reason,
      p_reference: reference,
    }),
  }) as Array<{ balance: number | string; replayed: boolean }>;
  const balance = Number(rows?.[0]?.balance);
  if (!Number.isSafeInteger(balance) || balance < 0) throw new Error('INVALID_WALLET_BALANCE');
  return { balance, replayed: Boolean(rows?.[0]?.replayed) };
}

export interface VerifiedSupabaseIdentity { id: string; email: string; isMayor: boolean }

export async function verifySupabaseIdentity(accessToken: string): Promise<VerifiedSupabaseIdentity | null> {
  if (!isSupabasePersistenceConfigured() || !accessToken || accessToken.length > 8192) return null;
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: `Bearer ${accessToken}`,
      },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return null;
    const user = await response.json() as { id?: string; email?: string };
    if (typeof user.id !== 'string' || !user.id) return null;
    const email = typeof user.email === 'string' ? user.email.trim().toLowerCase() : '';
    const mayorEmail = (process.env.GM_EMAIL || 'ffsmilepay53@gmail.com').trim().toLowerCase();
    return { id: user.id, email, isMayor: Boolean(email) && email === mayorEmail };
  } catch {
    return null;
  }
}


export async function refreshSupabaseSession(req: Request, res: Response): Promise<void> {
  if (!isSupabasePersistenceConfigured()) {
    res.status(503).json({ ok: false, message: 'ระบบบัญชียังไม่พร้อม' });
    return;
  }
  const refreshToken = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : '';
  if (!refreshToken || refreshToken.length > 8192) {
    res.status(400).json({ ok: false, message: 'Refresh token ไม่ถูกต้อง' });
    return;
  }
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
      signal: AbortSignal.timeout(10_000),
    });
    const payload = await response.json() as Record<string, unknown>;
    if (!response.ok) {
      res.status(response.status >= 500 ? 502 : 401).json({ ok: false, message: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' });
      return;
    }
    res.status(200).json(payload);
  } catch (error) {
    console.error('Supabase session refresh failed:', error);
    res.status(502).json({ ok: false, message: 'ต่ออายุเซสชันไม่สำเร็จ' });
  }
}
