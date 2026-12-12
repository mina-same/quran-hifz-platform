import { Types } from 'mongoose';
import { Masjid, type MasjidGender } from '../models/Masjid.model';
import { Track } from '../models/Track.model';
import { cached } from './cache';

export type ScopeMasjid = { _id: Types.ObjectId; gender: MasjidGender; name: string; deletedAt: Date | null };
export type ScopeTrack = {
  _id: Types.ObjectId; masjid: Types.ObjectId; deletedAt: Date | null;
  title: string; maxStudents: number; teachers: Types.ObjectId[];
};

/**
 * Every masjid and track (archived ones included) in one round trip, through
 * the shared read cache — so any successful write drops it (lib/cache.ts).
 * There are only a few dozen of each. Callers must treat the arrays as
 * read-only: they are shared between requests.
 */
export function getScope(): Promise<{ masajid: ScopeMasjid[]; tracks: ScopeTrack[] }> {
  return cached('scope', async () => {
    const [masajid, tracks] = await Promise.all([
      Masjid.find({}).select('gender name deletedAt').lean(),
      Track.find({}).select('masjid deletedAt title maxStudents teachers').lean(),
    ]);
    return {
      masajid: masajid.map((m) => ({ ...m, deletedAt: m.deletedAt ?? null })) as unknown as ScopeMasjid[],
      tracks: tracks.map((t) => ({ ...t, deletedAt: t.deletedAt ?? null })) as unknown as ScopeTrack[],
    };
  });
}

/** Live (non-archived) tracks whose masjid passes `keepMasjid`. */
export async function liveTracksWhere(keepMasjid: (m: ScopeMasjid) => boolean): Promise<ScopeTrack[]> {
  const { masajid, tracks } = await getScope();
  const ids = new Set(masajid.filter(keepMasjid).map((m) => String(m._id)));
  return tracks.filter((t) => t.deletedAt === null && ids.has(String(t.masjid)));
}
