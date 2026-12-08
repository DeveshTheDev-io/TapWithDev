import type { AppStatePayload } from '../types';
import { createSeedState } from '../seedData';

const STORAGE_KEY = 'tapwithdev_workspace_v1';

export async function safeParseJson<T = Record<string, unknown>>(
  response: Response
): Promise<{ ok: boolean; status: number; data: T | null; error?: string }> {
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    return {
      ok: false,
      status: response.status,
      data: null,
      error:
        response.status === 404
          ? 'API endpoint not found. Ensure /api serverless functions are deployed.'
          : 'Server returned a non-JSON response. Please check your deployment API configuration.',
    };
  }

  try {
    const data = (await response.json()) as T & { error?: string };
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        data,
        error: data?.error || `Request failed with status ${response.status}.`,
      };
    }
    return { ok: true, status: response.status, data };
  } catch {
    return {
      ok: false,
      status: response.status,
      data: null,
      error: 'Unable to parse server response.',
    };
  }
}

export function loadLocalState(): AppStatePayload | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppStatePayload;
    if (!Array.isArray(parsed.cards) || !Array.isArray(parsed.reviews)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveLocalState(state: AppStatePayload): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or private-browsing storage errors.
  }
}

function mergeById<T extends { id: string }>(primary: T[], secondary: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of secondary) map.set(item.id, item);
  for (const item of primary) map.set(item.id, item);
  return Array.from(map.values());
}

export function hydrateMergedState(serverState: AppStatePayload | null): AppStatePayload {
  const local = loadLocalState();
  if (serverState && local) {
    // Preserve any user-created items stored locally across serverless cold starts.
    return {
      cards: mergeById(local.cards, serverState.cards),
      orders: mergeById(local.orders, serverState.orders),
      reviews: mergeById(local.reviews, serverState.reviews),
      tapEvents: mergeById(local.tapEvents, serverState.tapEvents).slice(0, 500),
    };
  }
  return serverState ?? local ?? createSeedState();
}
