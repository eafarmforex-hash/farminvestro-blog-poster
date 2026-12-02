import { test, expect } from "vitest";
import { pickSlot, LANGS, TOPICS } from "./rotation.js";

test("non-post day returns null", () => {
  expect(pickSlot(new Date("2026-11-24T10:00:00Z"))).toBeNull(); // Tue
  expect(pickSlot(new Date("2026-11-28T10:00:00Z"))).toBeNull(); // Sat
});

test("Mon/Wed/Fri give slots 0/1/2 in same week", () => {
  const mon = pickSlot(new Date("2026-11-23T10:00:00Z"))!; // Mon
  const wed = pickSlot(new Date("2026-11-25T10:00:00Z"))!;
  const fri = pickSlot(new Date("2026-11-27T10:00:00Z"))!;
  expect([mon.postIndex, wed.postIndex, fri.postIndex]).toEqual([
    mon.postIndex,
    mon.postIndex + 1,
    mon.postIndex + 2,
  ]);
  expect(LANGS).toHaveLength(9);
  expect(LANGS).toContain("th");
  expect(mon.lang).toBe(LANGS[mon.postIndex % 9]);
  expect(mon.topic).toBe(TOPICS[mon.postIndex % TOPICS.length]);
});

test("same day deterministic", () => {
  const a = pickSlot(new Date("2026-11-25T01:00:00Z"))!;
  const b = pickSlot(new Date("2026-11-25T23:00:00Z"))!;
  expect(a).toEqual(b);
});
