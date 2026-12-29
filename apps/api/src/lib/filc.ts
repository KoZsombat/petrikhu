const FILC_API_URL = (
  process.env.FILC_API_URL ?? "https://filc.petrik.hu/api"
).replace(/\/+$/, "");

const CACHE_TTL_MS = 10 * 60 * 1000;

export const FILC_TIMEOUT_MS = 1_000;
export const FILC_FAILURE_BACKOFF_MS = 30_000;

type Room = { type_id: string | null };
type RoomType = { id: string; name: string };

interface FilcRoomCounts {
  classrooms: number;
  labs: number;
}

type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

interface FilcClientOptions {
  fetchImpl?: FetchLike;
  now?: () => number;
  apiUrl?: string;
  timeoutMs?: number;
  cacheTtlMs?: number;
  backoffMs?: number;
}

const countByType = (rooms: Room[], types: RoomType[]): FilcRoomCounts => {
  const idsByName = new Map(
    types.map((type) => [type.name.trim().toLowerCase(), type.id]),
  );
  const classroomType = idsByName.get("tanterem");
  const labType = idsByName.get("laboratórium");

  return {
    classrooms: classroomType
      ? rooms.filter((room) => room.type_id === classroomType).length
      : 0,
    labs: labType ? rooms.filter((room) => room.type_id === labType).length : 0,
  };
};

export const createFilcRoomCounts = (options: FilcClientOptions = {}) => {
  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? Date.now;
  const apiUrl = (options.apiUrl ?? FILC_API_URL).replace(/\/+$/, "");
  const timeoutMs = Math.min(options.timeoutMs ?? FILC_TIMEOUT_MS, FILC_TIMEOUT_MS);
  const cacheTtlMs = options.cacheTtlMs ?? CACHE_TTL_MS;
  const backoffMs = options.backoffMs ?? FILC_FAILURE_BACKOFF_MS;

  let cache: { counts: FilcRoomCounts; fetchedAt: number } | null = null;
  let inFlight: Promise<FilcRoomCounts | null> | null = null;
  let backoffUntil = 0;

  const list = async <T>(procedure: string): Promise<T[]> => {
    const response = await fetchImpl(`${apiUrl}/rpc/${procedure}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      throw new Error(`filc ${procedure}: ${response.status}`);
    }

    const body = (await response.json()) as { json?: { items?: T[] } };
    return body.json?.items ?? [];
  };

  const refresh = async (): Promise<FilcRoomCounts | null> => {
    try {
      const [rooms, types] = await Promise.all([
        list<Room>("navigator/classrooms/list"),
        list<RoomType>("navigator/classroomTypes/list"),
      ]);
      const counts = countByType(rooms, types);
      cache = { counts, fetchedAt: now() };
      backoffUntil = 0;
      return counts;
    } catch {
      backoffUntil = now() + backoffMs;
      return cache?.counts ?? null;
    }
  };

  return async (): Promise<FilcRoomCounts | null> => {
    const current = now();
    if (cache && current - cache.fetchedAt < cacheTtlMs) {
      return cache.counts;
    }
    if (current < backoffUntil) {
      return cache?.counts ?? null;
    }
    if (!inFlight) {
      inFlight = refresh().finally(() => {
        inFlight = null;
      });
    }
    return inFlight;
  };
};

export const getFilcRoomCounts = createFilcRoomCounts();
