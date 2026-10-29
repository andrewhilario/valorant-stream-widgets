import { describe, expect, it } from "vitest";
import type { MatchSummary } from "@/lib/matches";
import { cumulativeMp, mpForLevel } from "@/lib/mastery";
import { LEVEL_EVERY_MS, QUIET_MS, addMatches, countedList, fixStartLevel, isLevel, isTracked, lastMatchEnd, loadSession, planLevelSync, saveSession, sessionKey, withAdjustment, type Session, type StartPoint } from "./session";
import { detectMasteryReaction } from "./reactions";
import { calculateMatchMp, computeMasteryState, toMasteryMatches } from "./useMasteryData";

const MIN = 60_000;
const OPENED = Date.parse("2026-10-05T12:00:00Z");
const JETT = { id: "jett-id", name: "Jett" };
const REYNA = { id: "reyna-id", name: "Reyna" };
const tracked = { agentId: "jett-id", agentName: "Jett" };

/** A match that ENDED `endedMinutesFromOpen` minutes after the overlay opened (negative: before), lasting `length` minutes. */
function match(id: string, endedMinutesFromOpen: number, { length = 30, won = true, agent = JETT }: { length?: number; won?: boolean | null; agent?: typeof JETT } = {}): MatchSummary {
  const endedAt = OPENED + endedMinutesFromOpen * MIN;
  return { id, startedAt: endedAt - length * MIN, lengthMs: length * MIN, agent, won, kills: null, deaths: null };
}

const fresh = (): Session => ({ openedAt: OPENED, matches: {}, adjustMp: 0 });

/** A stand-in for localStorage. */
function memoryStore(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return { data, getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) };
}

const start: StartPoint = { riotId: "Tester#1234", region: "na", platform: "pc", agentId: "jett-id", agentName: "Jett", currentLevel: 3, mpIntoLevel: 500 };

describe("which matches get added", () => {
  it("ignores matches that finished before the overlay was opened, even if they are listed late", () => {
    const { session, added } = addMatches(fresh(), [match("old1", -90), match("old2", -2), match("old3", -0.5)], tracked);
    expect(added).toBe(0);
    expect(countedList(session)).toEqual([]);
  });

  it("adds a match that finishes after the overlay was opened", () => {
    const { session, added } = addMatches(fresh(), [match("new1", 1.5, { length: 32 })], tracked);
    expect(added).toBe(1);
    expect(countedList(session)).toEqual([{ id: "new1", endedAt: OPENED + 1.5 * MIN, lengthMs: 32 * MIN, won: true }]);
  });

  it("adds the match that was still being played when the overlay opened", () => {
    // It started 20 minutes before the overlay opened and ended 12 minutes after.
    const { added } = addMatches(fresh(), [match("midgame", 12, { length: 32 })], tracked);
    expect(added).toBe(1);
  });

  it("counts a match once, however many times it is listed", () => {
    let s = fresh();
    for (let i = 0; i < 5; i++) s = addMatches(s, [match("a", 5)], tracked).session;
    expect(countedList(s)).toHaveLength(1);
    const again = addMatches(s, [match("a", 5)], tracked);
    expect(again.added).toBe(0);
    expect(again.session).toBe(s);
  });

  it("only counts the agent being tracked", () => {
    const { session } = addMatches(fresh(), [match("a", 5), match("b", 40, { agent: REYNA })], tracked);
    expect(countedList(session).map((m) => m.id)).toEqual(["a"]);
  });

  it("finds the agent by name when no agent id is set, and counts everything when neither is set", () => {
    const matches = [match("a", 5), match("b", 40, { agent: REYNA })];
    expect(addMatches(fresh(), matches, { agentId: "", agentName: "reyna" }).added).toBe(1);
    expect(addMatches(fresh(), matches, { agentId: "", agentName: "" }).added).toBe(2);
    expect(isTracked(match("x", 1), { agentId: "other-id", agentName: "Jett" })).toBe(false);
  });

  it("skips a match with no start time, since there is no telling whether it is new", () => {
    const noStart: MatchSummary = { ...match("a", 5), startedAt: null };
    expect(addMatches(fresh(), [noStart], tracked).added).toBe(0);
  });

  it("counts a match whose result is unknown as a loss (it still earned the base MP)", () => {
    const { session } = addMatches(fresh(), [match("a", 5, { won: null })], tracked);
    expect(countedList(session)[0].won).toBe(false);
  });
});

describe("a long stream", () => {
  it("keeps every match counted when HenrikDev's list of ten moves on (the total never goes down)", () => {
    // Twelve matches finish one after another; each look at HenrikDev shows only the latest ten.
    const all = Array.from({ length: 12 }, (_, i) => match(`m${i + 1}`, 35 * (i + 1)));
    let s = fresh();
    let previousTotal = 0;
    for (let seen = 1; seen <= all.length; seen++) {
      const listed = all.slice(Math.max(0, seen - 10), seen).reverse(); // the ten most recent so far
      s = addMatches(s, listed, tracked).session;
      const total = toMasteryMatches(s, 0).reduce((sum, m) => sum + m.mpEarned, 0);
      expect(total).toBeGreaterThanOrEqual(previousTotal);
      previousTotal = total;
    }
    expect(countedList(s)).toHaveLength(12);
  });
});

describe("remembering a count", () => {
  it("keeps the total across a reload and does not add anything twice", () => {
    const store = memoryStore();
    const key = sessionKey(start);

    const first = loadSession(store, key, OPENED);
    expect(first.openedAt).toBe(OPENED);
    const withMatch = addMatches(first, [match("a", 5)], tracked).session;
    saveSession(store, key, withMatch);

    // The page is reloaded a while later: same start point, so the same count comes back, with its original opening time.
    const reloaded = loadSession(store, key, OPENED + 30 * MIN);
    expect(reloaded.openedAt).toBe(OPENED);
    expect(countedList(reloaded).map((m) => m.id)).toEqual(["a"]);
    expect(addMatches(reloaded, [match("a", 5)], tracked).added).toBe(0);
  });

  it("starts a new count when the starting numbers, the agent or the account change", () => {
    const base = sessionKey(start);
    expect(sessionKey({ ...start, mpIntoLevel: 600 })).not.toBe(base);
    expect(sessionKey({ ...start, currentLevel: 4 })).not.toBe(base);
    expect(sessionKey({ ...start, agentId: "reyna-id", agentName: "Reyna" })).not.toBe(base);
    expect(sessionKey({ ...start, riotId: "Someone#9999" })).not.toBe(base);
    expect(sessionKey({ ...start, region: "eu" })).not.toBe(base);
    // Spelling of the Riot ID doesn't matter.
    expect(sessionKey({ ...start, riotId: "  tester#1234 " })).toBe(base);
  });

  it("is not affected by the target level or the bonus, which are not part of the starting point", () => {
    // They are not fields of StartPoint at all, so they cannot move the key; this documents the intent.
    expect(Object.keys(start)).not.toContain("targetLevel");
    expect(Object.keys(start)).not.toContain("bonusPct");
    expect(Object.keys(start)).not.toContain("apiKey");
  });

  it("never puts the API key in the storage key or the saved count", () => {
    const store = memoryStore();
    const key = sessionKey(start);
    saveSession(store, key, addMatches(loadSession(store, key, OPENED), [match("a", 5)], tracked).session);
    expect(key).not.toMatch(/HDEV/i);
    expect(JSON.stringify(store.data)).not.toMatch(/HDEV/i);
  });

  it("starts fresh when what is stored is broken, and when there is no storage at all", () => {
    expect(loadSession(memoryStore({ [sessionKey(start)]: "not json" }), sessionKey(start), OPENED).openedAt).toBe(OPENED);
    expect(loadSession(memoryStore({ [sessionKey(start)]: JSON.stringify({ openedAt: "x" }) }), sessionKey(start), OPENED).matches).toEqual({});
    expect(loadSession(null, sessionKey(start), OPENED)).toEqual({ openedAt: OPENED, matches: {}, adjustMp: 0 });
    const broken = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } };
    expect(loadSession(broken, sessionKey(start), OPENED).openedAt).toBe(OPENED);
    expect(() => saveSession(broken, sessionKey(start), fresh())).not.toThrow();
  });

  it("drops bad entries from a stored count but keeps the good ones", () => {
    const key = sessionKey(start);
    const stored = {
      openedAt: OPENED,
      matches: { good: { endedAt: OPENED + MIN, lengthMs: 30 * MIN, won: true }, bad: { endedAt: "x" }, worse: 5 },
    };
    expect(countedList(loadSession(memoryStore({ [key]: JSON.stringify(stored) }), key, OPENED)).map((m) => m.id)).toEqual(["good"]);
  });
});

describe("the MP a counted match is worth", () => {
  it("is worked out when shown, so changing the bonus changes it", () => {
    const { session } = addMatches(fresh(), [match("a", 5, { length: 30, won: true })], tracked);
    const [plain] = toMasteryMatches(session, 0);
    const [boosted] = toMasteryMatches(session, 10);
    expect(plain.mpEarned).toBe(calculateMatchMp(30 * MIN, true, 0));
    expect(boosted.mpEarned).toBe(calculateMatchMp(30 * MIN, true, 10));
    expect(boosted.mpEarned).toBeGreaterThan(plain.mpEarned);
    expect(plain.durationMinutes).toBe(30);
  });
});

describe("reading the Act Level from the account", () => {
  it("only accepts a whole number inside the levels there are", () => {
    for (const ok of [0, 1, 7, 30]) expect(isLevel(ok)).toBe(true);
    for (const bad of [-1, 31, 2.5, NaN, Infinity, "7", null, undefined]) expect(isLevel(bad)).toBe(false);
  });

  it("fixes the starting level from the first reading, before any match is counted, and never changes it", () => {
    const first = fixStartLevel(fresh(), 7);
    expect(first?.startLevel).toBe(7);
    expect(fixStartLevel(first!, 8)).toBeNull(); // frozen: a later reading is for correcting, not for starting again
    expect(fixStartLevel(fresh(), 31)).toBeNull();
    expect(fixStartLevel(fresh(), 2.5)).toBeNull();
    // after a match was counted, the account level already includes it: starting from it would count the match twice
    const counted = addMatches(fresh(), [match("a", 5)], tracked).session;
    expect(fixStartLevel(counted, 7)).toBeNull();
  });

  it("knows when the last counted match ended", () => {
    expect(lastMatchEnd(fresh())).toBeNull();
    const s = addMatches(fresh(), [match("a", 5), match("b", 50), match("c", 20)], tracked).session;
    expect(lastMatchEnd(s)).toBe(OPENED + 50 * MIN);
  });

  describe("when the account level replaces the estimate", () => {
    const check = (over: Partial<Parameters<typeof planLevelSync>[1]> = {}) => ({ reading: 8, estimatedLevel: 7, estimatedTotalMp: cumulativeMp(7) + 1000, now: OPENED + 10 * MIN, ...over });

    it("lands on the start of the account level when the account is ahead (the estimate missed MP)", () => {
      const plan = planLevelSync(fresh(), check());
      expect(plan).toEqual({ adjustBy: cumulativeMp(8) - (cumulativeMp(7) + 1000) });
      expect(plan!.adjustBy).toBeGreaterThan(0);
    });

    it("lands on the start of the account level when the account is behind (the estimate counted too much)", () => {
      const plan = planLevelSync(fresh(), check({ reading: 6, estimatedLevel: 7, estimatedTotalMp: cumulativeMp(7) + 200 }));
      expect(plan).toEqual({ adjustBy: cumulativeMp(6) - (cumulativeMp(7) + 200) });
      expect(plan!.adjustBy).toBeLessThan(0);
    });

    it("does nothing when the two agree", () => {
      expect(planLevelSync(fresh(), check({ reading: 7 }))).toBeNull();
    });

    it("does not believe the account until QUIET_MS after the last counted match (it may not include that match yet)", () => {
      const s = addMatches(fresh(), [match("a", 10)], tracked).session; // ended 10 minutes after opening
      const end = OPENED + 10 * MIN;
      expect(planLevelSync(s, check({ now: end + 1 * MIN }))).toBeNull();
      expect(planLevelSync(s, check({ now: end + QUIET_MS - 1 }))).toBeNull();
      expect(planLevelSync(s, check({ now: end + QUIET_MS }))).not.toBeNull();
    });

    it("believes it at once when no match has been counted yet", () => {
      expect(planLevelSync(fresh(), check({ now: OPENED + 1 }))).not.toBeNull();
    });

    it("ignores a reading that is not a level", () => {
      expect(planLevelSync(fresh(), check({ reading: -3 }))).toBeNull();
      expect(planLevelSync(fresh(), check({ reading: NaN }))).toBeNull();
    });

    it("adds up corrections and leaves the matches alone", () => {
      const counted = addMatches(fresh(), [match("a", 5)], tracked).session;
      const once = withAdjustment(counted, 500);
      expect(withAdjustment(once, -200).adjustMp).toBe(300);
      expect(once.matches).toBe(counted.matches);
    });
  });

  it("is read about every three minutes, and believed five minutes after a match", () => {
    expect(LEVEL_EVERY_MS).toBe(3 * MIN);
    expect(QUIET_MS).toBe(5 * MIN);
  });

  it("remembers the starting level and the correction across a reload, and drops a stored level that makes no sense", () => {
    const store = memoryStore();
    const key = sessionKey({ ...start, autoLevel: true });
    const kept = withAdjustment({ ...fresh(), startLevel: 7 }, -321);
    saveSession(store, key, kept);
    const back = loadSession(store, key, OPENED + 99 * MIN);
    expect(back).toMatchObject({ openedAt: OPENED, startLevel: 7, adjustMp: -321 });
    for (const startLevel of [99, -1, 2.5, "7", null]) {
      const stored = JSON.stringify({ openedAt: OPENED, matches: {}, startLevel, adjustMp: "x" });
      const loaded = loadSession(memoryStore({ [key]: stored }), key, OPENED);
      expect(loaded.startLevel).toBeUndefined();
      expect(loaded.adjustMp).toBe(0);
    }
    // a count saved before this existed has neither, and still loads
    const old = JSON.stringify({ openedAt: OPENED, matches: {} });
    expect(loadSession(memoryStore({ [key]: old }), key, OPENED)).toEqual({ openedAt: OPENED, matches: {}, adjustMp: 0 });
  });

  it("ignores the typed level in the storage key while reading it from the account, but not the MP, the agent or the account", () => {
    const auto = sessionKey({ ...start, autoLevel: true });
    expect(sessionKey({ ...start, autoLevel: true, currentLevel: 9 })).toBe(auto);
    expect(sessionKey({ ...start, autoLevel: true, mpIntoLevel: 600 })).not.toBe(auto);
    expect(sessionKey({ ...start, autoLevel: true, agentId: "reyna-id", agentName: "Reyna" })).not.toBe(auto);
    expect(auto).not.toBe(sessionKey(start));
    expect(sessionKey({ ...start, autoLevel: false })).toBe(sessionKey(start));
  });
});

describe("the estimate with the account level (everything together, without a browser)", () => {
  const typedMp = 1200;
  const startFor = (level: number) => ({ agentId: "jett-id", agentName: "Jett", currentLevel: level, mpIntoLevel: typedMp, targetLevel: 10, bonusPct: 0 });

  it("starts from the account level with the MP that was typed, whatever level was typed", () => {
    const fixed = fixStartLevel(fresh(), 7)!;
    const state = computeMasteryState(startFor(fixed.startLevel!), [], fixed.adjustMp);
    expect([state.currentLevel, state.mpIntoCurrentLevel]).toEqual([7, typedMp]);
    expect(state.totalMp).toBe(cumulativeMp(7) + typedMp);
  });

  it("follows a correction up: the level jumps to the account one with 0 MP into it, and later matches build on that", () => {
    let s = fixStartLevel(fresh(), 7)!;
    s = addMatches(s, [match("a", 10, { length: 35 })], tracked).session;
    const list = toMasteryMatches(s, 0);
    const before = computeMasteryState(startFor(7), list, s.adjustMp);
    // 6 minutes after that match the account says one level more than the estimate
    const plan = planLevelSync(s, { reading: before.currentLevel + 1, estimatedLevel: before.currentLevel, estimatedTotalMp: before.totalMp, now: OPENED + 16 * MIN });
    expect(plan).not.toBeNull();
    s = withAdjustment(s, plan!.adjustBy);
    const synced = computeMasteryState(startFor(7), list, s.adjustMp);
    expect(synced.currentLevel).toBe(before.currentLevel + 1);
    expect(synced.mpIntoCurrentLevel).toBe(0);
    expect(synced.sessionMp).toBe(before.sessionMp); // the session numbers themselves are not touched
    expect(synced.matches).toHaveLength(1);
    // the next match is added on top of the corrected total
    s = addMatches(s, [match("b", 60, { length: 30 })], tracked).session;
    const later = computeMasteryState(startFor(7), toMasteryMatches(s, 0), s.adjustMp);
    expect(later.totalMp).toBe(cumulativeMp(before.currentLevel + 1) + later.sessionMp - before.sessionMp);
    expect(later.totalMp).toBeGreaterThan(synced.totalMp);
  });

  it("follows a correction down, and the total never goes below 0", () => {
    const state = computeMasteryState(startFor(7), [], -cumulativeMp(7) - typedMp - 5000);
    expect(state.totalMp).toBe(0);
    expect(state.currentLevel).toBe(0);
    const lower = computeMasteryState(startFor(7), [], cumulativeMp(6) - (cumulativeMp(7) + typedMp));
    expect([lower.currentLevel, lower.mpIntoCurrentLevel]).toEqual([6, 0]);
  });

  it("changes nothing without a correction, so a count that was never corrected is exactly as before", () => {
    const base = computeMasteryState(startFor(7), []);
    expect(computeMasteryState(startFor(7), [], 0)).toEqual(base);
    expect(base.mpForNextLevel).toBe(mpForLevel(8));
  });

  it("a correction by itself plays no reaction (no new match), so the level just changes quietly", () => {
    const before = computeMasteryState(startFor(7), []);
    const after = computeMasteryState(startFor(7), [], cumulativeMp(8) - before.totalMp);
    expect(after.currentLevel).toBe(before.currentLevel + 1);
    expect(detectMasteryReaction(before, after)).toBeNull();
  });
});
