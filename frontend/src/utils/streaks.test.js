import test from "node:test";
import assert from "node:assert/strict";
import { getStreakStats } from "./streaks.js";

function daysAgo(daysAgo) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString();
}

test("getStreakStats counts consecutive current days and avoids duplicate-day inflation", () => {
  const stats = getStreakStats([
    { createdAt: daysAgo(0) },
    { createdAt: daysAgo(0) },
    { createdAt: daysAgo(1) },
    { createdAt: daysAgo(3) },
  ]);

  assert.equal(stats.current, 2);
  assert.equal(stats.longest, 2);
  assert.equal(stats.totalDays, 3);
  assert.equal(stats.week.length, 7);
});

test("getStreakStats expires a current streak after two inactive days", () => {
  const stats = getStreakStats([{ createdAt: daysAgo(3) }]);

  assert.equal(stats.current, 0);
  assert.equal(stats.longest, 1);
});
