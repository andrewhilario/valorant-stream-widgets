// Which matches the Mastery overlay adds to your numbers, and how it remembers them.
//
// You type your Act Level and the MP the game shows, then open the overlay. From then on it adds every match that FINISHES after
// that moment, on the agent you picked. It keeps what it has counted in the storage of the browser that runs it, so:
//   - a reload (OBS restarting the page) doesn't lose your total or add anything twice;
//   - HenrikDev only lists your last ten matches, and a match dropping off that list doesn't take its MP with it;
//   - games you played before opening the overlay are not counted again (the numbers you typed already include them).
// Typing different starting numbers (or choosing another agent or account) starts a new count.
//
// With "Read my Act Level from my account" the level comes from HenrikDev's Mastery lookup instead of from what was typed (it gives levels, never
// MP, so the MP is still typed, and it means MP into whatever level the account says). Two things are remembered for that, and both are decided
// here, as plain functions, so they can be tested without a browser or a key:
//   - the STARTING level, read once before any match is counted and then frozen: counting matches on top of a level that already includes
//     them (after a reload, say) would add them twice;
//   - a CORRECTION in MP, made when the account's level still disagrees with the estimate a few minutes after the last match (HenrikDev needs
//     a little time to include a match, so a lookup taken sooner is not believed). The level is then set to the account's, with 0 MP into it,
//     because the lookup cannot say how far through the level you are.

import { cumulativeMp } from "@/lib/mastery";
import type { MatchSummary } from "@/lib/matches";

/** One match that was added: when it ended, how long it ran, whether you won. The MP is worked out from these when shown. */
export type CountedMatch = { id: string; endedAt: number; lengthMs: number; won: boolean };

export type Session = {
  /** When the overlay was first opened for this starting point (ms since the epoch). Only matches that end after it count. */
  openedAt: number;
  matches: Record<string, CountedMatch>;
  /** The Act Level the count started from, once it was read from the account (and only then): frozen, so that it never includes counted matches. */
  startLevel?: number;
  /** MP added to (or taken from) the estimate when the account's level disagreed with it for good. 0 when it never did. */
  adjustMp: number;
};

/** What the starting point is made of. The API key is deliberately not here: it never goes near storage. */
export type StartPoint = {
  riotId: string;
  region: string;
  platform: string;
  agentId: string;
  agentName: string;
  currentLevel: number;
  mpIntoLevel: number;
  /** The level is read from the account: the typed level then plays no part, so changing it does not start a new count. */
  autoLevel?: boolean;
};

export type Tracked = { agentId: string; agentName: string };

type Store = Pick<Storage, "getItem" | "setItem">;

const PREFIX = "tally:mastery:v1:";
const MAX_LEVEL = 30;
/** More than a few dozen matches in one count would be a very long grind; the oldest are forgotten past this. */
const KEEP = 200;

/** A short, stable fingerprint of a string (not a secret and not cryptographic: it only names a storage entry). */
function fingerprint(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/** The storage entry for a starting point. Changing any part of it (level, MP, agent, account) means a new count. */
export function sessionKey(start: StartPoint): string {
  const agent = start.agentId.trim() || start.agentName.trim().toLowerCase();
  const parts = [start.riotId.trim().toLowerCase(), start.region, start.platform, agent, start.autoLevel ? "auto" : start.currentLevel, start.mpIntoLevel];
  return PREFIX + fingerprint(parts.join("|"));
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Reads a saved count, or starts a new one at `now`. A missing, broken or unreadable store just means a new count. */
export function loadSession(store: Store | null, key: string, now: number): Session {
  try {
    const raw = store?.getItem(key);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isRecord(parsed) && finite(parsed.openedAt) && isRecord(parsed.matches)) {
        const matches: Record<string, CountedMatch> = {};
        for (const [id, value] of Object.entries(parsed.matches)) {
          if (isRecord(value) && finite(value.endedAt) && finite(value.lengthMs) && typeof value.won === "boolean") {
            matches[id] = { id, endedAt: value.endedAt, lengthMs: value.lengthMs, won: value.won };
          }
        }
        const level = parsed.startLevel;
        return {
          openedAt: parsed.openedAt,
          matches,
          ...(finite(level) && Number.isInteger(level) && level >= 0 && level <= MAX_LEVEL ? { startLevel: level } : {}),
          adjustMp: finite(parsed.adjustMp) ? Math.round(parsed.adjustMp) : 0,
        };
      }
    }
  } catch {
    // fall through to a fresh count
  }
  const fresh: Session = { openedAt: now, matches: {}, adjustMp: 0 };
  saveSession(store, key, fresh);
  return fresh;
}

export function saveSession(store: Store | null, key: string, session: Session): void {
  try {
    const kept = Object.values(session.matches)
      .sort((a, b) => b.endedAt - a.endedAt)
      .slice(0, KEEP);
    const matches: Record<string, CountedMatch> = {};
    for (const m of kept) matches[m.id] = m;
    store?.setItem(key, JSON.stringify({ openedAt: session.openedAt, matches, startLevel: session.startLevel, adjustMp: session.adjustMp }));
  } catch {
    // Storage can be full or blocked. The count then lives only as long as the page does.
  }
}

/** Is this match on the agent being tracked? With no agent chosen, every match counts. */
export function isTracked(match: MatchSummary, tracked: Tracked): boolean {
  if (tracked.agentId) return match.agent.id === tracked.agentId;
  if (tracked.agentName) return match.agent.name.toLowerCase() === tracked.agentName.toLowerCase();
  return true;
}

/**
 * Adds the matches from a fresh look at HenrikDev's list that are new and that count. A match counts when it is on the tracked
 * agent, we know when it started, and it ENDED after the overlay was opened (so one that was still being played when the overlay
 * opened counts, and one that finished before it does not, even if HenrikDev lists it a minute late). Matches already counted
 * are left alone. Returns the same object when nothing was added.
 */
export function addMatches(session: Session, summaries: MatchSummary[], tracked: Tracked): { session: Session; added: number } {
  let matches: Record<string, CountedMatch> | null = null;
  let added = 0;
  for (const m of summaries) {
    if (session.matches[m.id] || (matches && matches[m.id])) continue;
    if (!isTracked(m, tracked) || m.startedAt === null) continue;
    const endedAt = m.startedAt + m.lengthMs;
    if (endedAt < session.openedAt) continue;
    matches ??= { ...session.matches };
    // A result the payload did not give counts as a loss: it still earned the base MP, only the win bonus is left out.
    matches[m.id] = { id: m.id, endedAt, lengthMs: m.lengthMs, won: m.won === true };
    added++;
  }
  return matches ? { session: { ...session, matches }, added } : { session, added: 0 };
}

/** The matches of a count, oldest first. */
export function countedList(session: Session): CountedMatch[] {
  return Object.values(session.matches).sort((a, b) => a.endedAt - b.endedAt);
}

// ── the level from the account ──────────────────────────────────────────────────────────────────────────────────────────────────

/** How long after the last counted match ends the account's level is believed over the estimate: HenrikDev takes a little while to include a match. */
export const QUIET_MS = 5 * 60_000;
/** How often the account's level is read while the overlay is open. */
export const LEVEL_EVERY_MS = 3 * 60_000;

/** A level worth believing: a whole number inside the levels there are. */
export const isLevel = (value: unknown): value is number => finite(value) && Number.isInteger(value) && value >= 0 && value <= MAX_LEVEL;

/** When the last counted match ended, or null when none has been counted. */
export function lastMatchEnd(session: Session): number | null {
  const ends = Object.values(session.matches).map((m) => m.endedAt);
  return ends.length ? Math.max(...ends) : null;
}

/**
 * The first reading of the account's level, before any match is counted: it becomes the level the count starts from, and stays that. Returns the
 * new session, or null when there is nothing to do (the level is already fixed, a match was already counted, or the reading is not a level).
 */
export function fixStartLevel(session: Session, reading: number): Session | null {
  if (!isLevel(reading) || session.startLevel !== undefined || Object.keys(session.matches).length > 0) return null;
  return { ...session, startLevel: reading };
}

/**
 * Whether the account's level should replace the estimate now. It should when the two differ and the last counted match ended at least
 * QUIET_MS ago (or none has been counted): a reading taken sooner may simply not include that match yet. Returns the MP to add to the estimate
 * (negative to take away) so that it lands on the start of the account's level, or null to leave the estimate alone.
 */
export function planLevelSync(session: Session, check: { reading: number; estimatedLevel: number; estimatedTotalMp: number; now: number }): { adjustBy: number } | null {
  if (!isLevel(check.reading) || check.reading === check.estimatedLevel) return null;
  const ended = lastMatchEnd(session);
  if (ended !== null && check.now - ended < QUIET_MS) return null;
  const adjustBy = Math.round(cumulativeMp(check.reading) - check.estimatedTotalMp);
  return adjustBy === 0 ? null : { adjustBy };
}

/** The session with a correction added. */
export const withAdjustment = (session: Session, adjustBy: number): Session => ({ ...session, adjustMp: session.adjustMp + adjustBy });
