import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cleanUsage, findIncrease, summarize } from "./usage.ts";

const source = JSON.parse(readFileSync(new URL("../public/service-usage.json", import.meta.url), "utf8"));
const data = cleanUsage(source);

test("cleans the snapshot without dropping valid measurements", () => {
  assert.equal(data.rows.length, 240);
  assert.equal(data.services.length, 8);
  assert.deepEqual(data.quality, { duplicates: 1, normalizedNames: 1, missingLatency: 2, excludedCosts: 1 });
  const search = data.rows.find((row) => row.date === "2026-10-09" && row.service === "search");
  assert.equal(search.cost_usd, null);
  assert.equal(search.requests, 273809);
  assert.equal(summarize([search]).cost, null);
});

test("uses total errors over total traffic and requires two complete weeks for alerts", () => {
  assert.equal(summarize([{ requests: 100, errors: 5, cost_usd: 0 }, { requests: 900, errors: 0, cost_usd: 0 }]).rate, 0.5);
  assert.equal(summarize([]).rate, null);
  assert.equal(findIncrease(data.rows, "2026-10-25", data.lastDate), null);
  assert.ok(findIncrease(data.rows, data.firstDate, data.lastDate)?.change >= 0.10);
});
