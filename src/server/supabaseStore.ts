import type { Request, Response, NextFunction } from 'express';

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
    const user = await response.json() as { id?: string };
    if (!user.id) {
      res.status(401).json({ ok: false, code: 'INVALID_SESSION' });
      return;
    }
    res.locals.supabaseUserId = user.id;
    next();
  } catch (error) {
    console.error('Supabase auth verification failed:', error);
    res.status(502).json({ ok: false, code: 'AUTH_PROVIDER_UNAVAILABLE' });
  }
}

async function supabaseRequest(path: string, init: RequestInit = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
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
    res.json({ ok: true, save: rows[0] || null });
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
    await supabaseRequest('player_saves?on_conflict=user_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        user_id: userId,
        save_version: 1,
        save_data: saveData,
      }),
    });
    res.json({ ok: true });
  } catch {
    res.status(502).json({ ok: false, code: 'SAVE_WRITE_FAILED' });
  }
}
