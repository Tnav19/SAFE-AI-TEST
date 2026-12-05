export type UsageRow = {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number | null;
};

export function cleanUsage(input: UsageRow[]) {
  const rows: UsageRow[] = [];
  const seen = new Set<string>();
  const quality = { duplicates: 0, normalizedNames: 0, missingLatency: 0, excludedCosts: 0 };

  for (const raw of input) {
    const service = raw.service.trim().toLowerCase();
    if (service !== raw.service) quality.normalizedNames++;
    const key = JSON.stringify([raw.date, service, raw.region, raw.requests, raw.errors, raw.p95_ms, raw.cost_usd]);
    if (seen.has(key)) {
      quality.duplicates++;
      continue;
    }
    seen.add(key);
    if (raw.p95_ms === null) quality.missingLatency++;
    const cost = raw.cost_usd !== null && raw.cost_usd >= 0 ? raw.cost_usd : null;
    if (cost === null) quality.excludedCosts++;
    rows.push({ ...raw, service, cost_usd: cost });
  }

  rows.sort((a, b) => a.date.localeCompare(b.date) || a.service.localeCompare(b.service));
  return {
    rows,
    quality,
    services: [...new Set(rows.map((row) => row.service))].sort(),
    firstDate: rows.at(0)?.date ?? "",
    lastDate: rows.at(-1)?.date ?? "",
  };
}

export function summarize(rows: UsageRow[]) {
  let requests = 0, errors = 0, cents = 0, costs = 0, missingCosts = 0;
  for (const row of rows) {
    requests += row.requests;
    errors += row.errors;
    if (row.cost_usd === null) {
      missingCosts++;
    } else {
      costs++;
      cents += Math.round(row.cost_usd * 100);
    }
  }
  return { requests, errors, rate: requests ? 100 * errors / requests : null, cost: costs ? cents / 100 : null, missingCosts };
}

export function shiftDate(date: string, days: number) {
  const day = new Date(date + "T00:00:00Z");
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

export function findIncrease(rows: UsageRow[], start: string, end: string) {
  if (!start || !end || shiftDate(end, -13) < start) return null;
  const weekStart = shiftDate(end, -6);
  const priorStart = shiftDate(end, -13);
  const services = [...new Set(rows.map((row) => row.service))];
  let biggest = null;
  for (const service of services) {
    const recent = rows.filter((row) => row.service === service && row.date >= weekStart && row.date <= end);
    const prior = rows.filter((row) => row.service === service && row.date >= priorStart && row.date < weekStart);
    if (new Set(recent.map((row) => row.date)).size !== 7 || new Set(prior.map((row) => row.date)).size !== 7) continue;
    const current = summarize(recent).rate;
    const previous = summarize(prior).rate;
    if (current === null || previous === null) continue;
    const change = current - previous;
    if (change >= 0.1 && (!biggest || change > biggest.change)) biggest = { service, change, current, previous };
  }
  return biggest;
}
