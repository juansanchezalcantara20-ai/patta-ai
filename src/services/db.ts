import { openDB, type IDBPDatabase } from 'idb';
import { SCHEMA_VERSION, type ExercisePlan, type IntakeProfile, type Session } from '@/types';

/** All data lives in the browser (IndexedDB). Nothing is uploaded anywhere. */
const DB_NAME = 'remotion-ai';
let dbp: Promise<IDBPDatabase> | null = null;
const db = () => (dbp ??= openDB(DB_NAME, 1, {
  upgrade(d) {
    const s = d.createObjectStore('sessions', { keyPath: 'id' });
    s.createIndex('createdAt', 'createdAt');
    s.createIndex('exerciseId', 'exerciseId');
    d.createObjectStore('videos');
    d.createObjectStore('kv');
  },
}));

export const saveSession = async (s: Session) => { await (await db()).put('sessions', s); };
export const getSession = async (id: string): Promise<Session | undefined> => (await db()).get('sessions', id);
export const listSessions = async (): Promise<Session[]> =>
  ((await (await db()).getAll('sessions')) as Session[]).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
export async function deleteSession(id: string) { const d = await db(); await d.delete('sessions', id); await d.delete('videos', id); }

/** Videos are stored ONLY after explicit opt-in (Settings → keep videos, or per session). */
export const saveVideo = async (sessionId: string, blob: Blob) => { await (await db()).put('videos', blob, sessionId); };
export const getVideo = async (sessionId: string): Promise<Blob | undefined> => (await db()).get('videos', sessionId);
export const deleteVideo = async (sessionId: string) => { await (await db()).delete('videos', sessionId); };

export const EMPTY_PLAN: ExercisePlan = { schemaVersion: SCHEMA_VERSION, professionalConfirmed: false, professionalName: '', updatedAt: '', items: [] };
export const getPlan = async (): Promise<ExercisePlan> => ((await (await db()).get('kv', 'plan')) as ExercisePlan | undefined) ?? EMPTY_PLAN;
export const savePlan = async (p: ExercisePlan) => { await (await db()).put('kv', { ...p, updatedAt: new Date().toISOString() }, 'plan'); };

export const EMPTY_INTAKE: IntakeProfile = { schemaVersion: SCHEMA_VERSION, updatedAt: '', injuryDate: null, side: 'right', evaluatedByProfessional: false, inTherapy: false, therapySessions: null, weightBearing: 'partial', painNow: null, redFlags: [] };
export const getIntake = async (): Promise<IntakeProfile | null> => ((await (await db()).get('kv', 'intake')) as IntakeProfile | undefined) ?? null;
export const saveIntake = async (p: IntakeProfile) => { await (await db()).put('kv', { ...p, updatedAt: new Date().toISOString() }, 'intake'); };

/** Irreversibly removes every locally stored record, video and preference. */
export async function wipeAll() {
  const d = await db();
  await Promise.all([d.clear('sessions'), d.clear('videos'), d.clear('kv')]);
  localStorage.clear();
}

export async function importSessions(raw: unknown): Promise<{ imported: number; skipped: number }> {
  const arr = Array.isArray(raw) ? raw : (raw as { sessions?: unknown[] })?.sessions;
  if (!Array.isArray(arr)) throw new Error('invalid_file');
  let imported = 0, skipped = 0;
  for (const s of arr as Partial<Session>[]) {
    if (s && typeof s.id === 'string' && typeof s.exerciseId === 'string' && typeof s.createdAt === 'string' && s.schemaVersion === SCHEMA_VERSION && s.metrics) {
      await saveSession({ ...(s as Session), hasVideo: false }); imported++;
    } else skipped++;
  }
  return { imported, skipped };
}
