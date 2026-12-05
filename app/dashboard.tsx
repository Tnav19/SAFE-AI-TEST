"use client";

import { useState } from "react";
import { findIncrease, shiftDate, summarize, type cleanUsage } from "@/lib/usage";

const numbers = new Intl.NumberFormat("en-US");
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const dates = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const shortDate = (date: string) => date ? dates.format(new Date(date)) : "—";
const percent = (value: number | null) => value === null ? "—" : value.toFixed(2) + "%";

export default function Dashboard({ data }: { data: ReturnType<typeof cleanUsage> }) {
  const [service, setService] = useState("");
  const [search, setSearch] = useState("");
  const [start, setStart] = useState(data.firstDate);
  const [end, setEnd] = useState(data.lastDate);
  const selected = data.services.filter((name) => (!service || name === service) && name.includes(search.trim().toLowerCase()));
  const rows = data.rows.filter((row) => selected.includes(row.service) && row.date >= start && row.date <= end);
  const totals = summarize(rows);
  const alert = findIncrease(rows, start, end);
  const services = selected.map((name) => {
    const records = rows.filter((row) => row.service === name);
    const latency = records.flatMap((row) => row.p95_ms === null ? [] : [row.p95_ms]);
    return {
      name, region: [...new Set(records.map((row) => row.region))].join(", "),
      count: records.length, peak: latency.length ? Math.max(...latency) : null, ...summarize(records),
    };
  }).filter((item) => item.count).sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1));
  const days: { date: string; requests: number | null }[] = [];
  if (rows.length) {
    for (let date = start; date <= end; date = shiftDate(date, 1)) {
      const daily = rows.filter((row) => row.date === date);
      days.push({ date, requests: daily.length ? summarize(daily).requests : null });
    }
  }
  const max = Math.max(1, ...days.map((day) => day.requests ?? 0));
  const ticks = days.filter((_, i) => i === 0 || i === days.length - 1 || (i % Math.ceil(days.length / 5) === 0 && i < days.length - 2));

  function reset() {
    setService("");
    setSearch("");
    setStart(data.firstDate);
    setEnd(data.lastDate);
  }

  return <>
    <header className="top"><div className="shell top-inner">
      <div className="brand"><span className="mark" aria-hidden="true">⌁</span> Ops Desk</div>
      <span className="snapshot"><i /> Usage snapshot · {shortDate(data.lastDate)}, {data.lastDate.slice(0, 4)}</span>
    </div></header>
    <main className="shell">
      <div className="intro">
        <div><h1>Service overview</h1><p>Monitor traffic, reliability, and spend across your services.</p></div>
        <span className="period">{shortDate(start)} – {shortDate(end)}, {end.slice(0, 4)}</span>
      </div>

      <section className="filters" aria-label="Filters">
        <label>Service<select value={service} onChange={(event) => setService(event.target.value)}>
          <option value="">All services</option>
          {data.services.map((name) => <option key={name}>{name}</option>)}
        </select></label>
        <label>From<input type="date" min={data.firstDate} max={end} value={start} onChange={(event) => {
          if (event.target.validity.valid && event.target.value) setStart(event.target.value);
        }} /></label>
        <label>Through<input type="date" min={start} max={data.lastDate} value={end} onChange={(event) => {
          if (event.target.validity.valid && event.target.value) setEnd(event.target.value);
        }} /></label>
        <label className="search">Search<input type="search" placeholder="Search services" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <button type="button" onClick={reset}>Reset</button>
      </section>

      <section className="metrics" aria-label="Usage metrics">
        <article><h2>Total requests</h2><strong>{rows.length ? numbers.format(totals.requests) : "—"}</strong><p>{services.length} {services.length === 1 ? "service" : "services"} in view</p></article>
        <article><h2>Error rate</h2><strong>{percent(totals.rate)}</strong><p>{numbers.format(totals.errors)} failed requests</p></article>
        <article><h2>Recorded spend</h2><strong>{totals.cost === null ? "—" : currency.format(totals.cost)}</strong><p>{totals.missingCosts ? `${totals.missingCosts} cost reading excluded${totals.missingCosts === 1 ? "" : "s"}` : "USD across selected services"}</p></article>
      </section>

      {alert && <aside className="alert" aria-label="Reliability alert">
        <span aria-hidden="true" className="alert-icon">↗</span>
        <div><strong>{alert.service} error rate is rising</strong><p>{percent(alert.previous)} → {percent(alert.current)} (+{alert.change.toFixed(2)} percentage points), latest 7 days versus the prior 7.</p></div>
        {!service && <button type="button" onClick={() => setService(alert.service)}>View service</button>}
      </aside>}

      <section className="panel chart">
        <div className="section-head"><div><h2>Request volume</h2><p>Daily requests across the selected services</p></div><span className="legend"><i /> Requests</span></div>
        {days.length ? <div className="plot">
          <div className="axis" aria-hidden="true">{[max, max / 2, 0].map((value) => <span key={value}>{value ? Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(value) : "0"}</span>)}</div>
          <div className="plot-body">
            <div className="bars" role="list" aria-label="Daily request counts">
              {days.map((day) => {
                const label = shortDate(day.date) + ": " + (day.requests === null ? "No data" : numbers.format(day.requests) + " requests");
                return <div className="bar-slot" key={day.date} role="listitem" aria-label={label} title={label}>
                  <div className="bar" style={{height: day.requests === null ? 0 : Math.max(1, day.requests / max * 100) + "%"}} />
                </div>;
              })}
            </div>
            <div className="ticks" aria-hidden="true">{ticks.map((day) => <span key={day.date}>{shortDate(day.date)}</span>)}</div>
          </div>
        </div> : <p className="empty">No data matches these filters.</p>}
      </section>

      <section className="panel">
        <div className="section-head"><div><h2>Service breakdown</h2><p>Highest error rate first · Peak p95 uses the highest recorded daily reading</p></div><span className="count">{services.length} {services.length === 1 ? "service" : "services"}</span></div>
        <div className="table-wrap"><table>
          <thead><tr><th scope="col">Service</th><th scope="col">Region</th><th scope="col">Requests</th><th scope="col">Error rate</th><th scope="col">Peak p95</th><th scope="col">Recorded spend</th></tr></thead>
          <tbody>{services.map((item) => <tr key={item.name}>
            <th scope="row"><button className="service-link" onClick={() => setService(item.name)}>{item.name}</button></th>
            <td>{item.region}</td><td>{numbers.format(item.requests)}</td><td><span className={item.name === alert?.service ? "rate rising" : "rate"}>{percent(item.rate)}</span></td>
            <td>{item.peak === null ? "—" : numbers.format(item.peak) + " ms"}</td><td>{item.cost === null ? "—" : currency.format(item.cost)}{item.missingCosts > 0 && <small> · partial</small>}</td>
          </tr>)}</tbody>
        </table></div>
        {!services.length && <p className="empty">No services match these filters.</p>}
      </section>

      <details className="quality"><summary>Data quality notes</summary><p>Across the full snapshot, {data.quality.duplicates} duplicate row was removed, {data.quality.normalizedNames} service name was standardized, {data.quality.missingLatency} missing latency readings were skipped in peak p95, and {data.quality.excludedCosts} negative cost reading was excluded from spend.</p></details>
    </main>
  </>;
}
