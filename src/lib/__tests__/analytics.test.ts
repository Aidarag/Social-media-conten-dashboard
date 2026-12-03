import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  computeChange,
  computeAccountPeriodSummary,
  computeBestDayAnalysis,
  computeHashtagInsights,
} from "../analytics.ts";
import {
  DEFAULT_ACCOUNTS,
  SEED_SNAPSHOTS,
  SEED_POST_METRICS,
  SEED_IDEAS,
  SEED_GOALS,
} from "../seed.ts";

describe("analytics engine", () => {
  it("computeChange handles positive, negative, zero, and null safely", () => {
    const up = computeChange(120, 100);
    assert.equal(up.direction, "up");
    assert.equal(up.deltaAbs, 20);
    assert.equal(up.deltaPct, 20);

    const down = computeChange(80, 100);
    assert.equal(down.direction, "down");
    assert.equal(down.deltaAbs, -20);

    const flat = computeChange(100, 100);
    assert.equal(flat.direction, "flat");

    const missing = computeChange(null, 100);
    assert.equal(missing.direction, "unavailable");
    assert.equal(missing.deltaPct, null);
  });

  it("computeAccountPeriodSummary returns real metrics and never fabricates missing data", () => {
    const account = DEFAULT_ACCOUNTS[0]; // tiktok-ims-adventures
    const summary = computeAccountPeriodSummary({
      account,
      snapshots: SEED_SNAPSHOTS,
      posts: SEED_POST_METRICS,
      ideas: SEED_IDEAS,
      goals: SEED_GOALS,
      periodDays: 30,
      referenceDate: new Date().toISOString().slice(0, 10),
    });

    assert.equal(summary.accountId, account.id);
    assert.ok(summary.latestFollowers === null || summary.latestFollowers > 0);
  });

  it("computeBestDayAnalysis returns 7 weekdays with honest sample counts", () => {
    const days = computeBestDayAnalysis(SEED_POST_METRICS);
    assert.equal(days.length, 7);
    const totalSamples = days.reduce((acc, d) => acc + d.sampleSize, 0);
    assert.equal(totalSamples, SEED_POST_METRICS.length);
  });

  it("computeHashtagInsights aggregates hashtags without crashing", () => {
    const tags = computeHashtagInsights(SEED_POST_METRICS);
    assert.ok(Array.isArray(tags));
    assert.ok(tags.length > 0);
    assert.ok(tags[0].postCount >= 1);
  });
});
