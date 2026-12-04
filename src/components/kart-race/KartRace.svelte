<script>
  import { fmt, sum } from './stats.js'
  import LineChart from './LineChart.svelte'
  import Spread from './Spread.svelte'

  // One race from src/data/karting/. It never changes after load.
  const { race } = $props()

  const drivers = race.drivers.map((d, i) => ({
    ...d,
    color: `var(--s${i + 1})`,
    best: Math.min(...d.laps),
    // Cut to milliseconds, not rounded, to match the printed sheet
    average: Math.floor((sum(d.laps) / d.laps.length) * 1000) / 1000,
    elapsed: d.laps.map((_, n) => sum(d.laps.slice(0, n + 1))),
  }))
  const winner = drivers[0]
  const laps = winner.laps.length
  const date = new Date(race.date + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

  let shown = $state(drivers.map(() => true))
  let lap = $state(Math.min(...drivers.map((d) => d.laps.length)))

  function toggle(i) {
    // Keep at least one driver on the charts.
    if (shown[i] && shown.filter(Boolean).length === 1) return
    shown[i] = !shown[i]
  }
  const series = (values) => drivers.map((d, i) => ({ name: d.name, color: d.color, shown: shown[i], values: values(d) }))
  const times = $derived(series((d) => d.laps))
  const flying = $derived(series((d) => d.laps.map((t, i) => (i ? t : null))))
  const gaps = $derived(series((d) => d.elapsed.map((t, i) => t - winner.elapsed[i])))

  function behind(d) {
    const n = laps - d.laps.length
    if (n) return `${n} lap${n > 1 ? 's' : ''}`
    return d.gap ? fmt(d.gap) : ''
  }
</script>

<!-- The page title is the h1. not-content opts out of Starlight's prose styles. -->
<div class="race not-content">
  <p class="note">{race.venue}, {date}</p>

  <table class="results">
    <thead>
      <tr><th class="name" colspan="2">Driver</th><th>Laps</th><th>Behind</th><th>Best</th><th>Average</th></tr>
    </thead>
    <tbody>
      {#each drivers as d, i (d.name)}
        <tr><td class="pos">{i + 1}</td><th class="name" scope="row">{d.name}</th><td>{d.laps.length}</td><td>{behind(d)}</td><td>{fmt(d.best)}</td><td>{fmt(d.average)}</td></tr>
      {/each}
    </tbody>
  </table>
  <p class="note">Track record: {fmt(race.trackRecord.time)}, {race.trackRecord.name}</p>

  <div class="filter" role="group" aria-label="Drivers shown">
    {#each drivers as d, i (d.name)}
      <button aria-pressed={shown[i]} onclick={() => toggle(i)}><i style:--c={d.color}></i>{d.name}</button>
    {/each}
  </div>

  <LineChart title="Lap times" note="Seconds per lap. The slow opening lap is left out." series={flying} {laps} format={fmt} bind:lap />
  <LineChart
    title="Gap to {winner.name}"
    note="Seconds behind at the end of each lap, added up from lap times, so it can differ slightly from the official gap."
    series={gaps} {laps} format={(v) => v.toFixed(1)} down endLabels bind:lap
  />
  <Spread series={times} bind:lap />

  <section>
    <h2>Every lap</h2>
    <p class="note">Each driver's best lap is boxed.</p>
    <div class="scroll">
      <table class="laps">
        <thead>
          <tr><th>Lap</th>{#each drivers as d, i}{#if shown[i]}<th>{d.name}</th>{/if}{/each}</tr>
        </thead>
        <tbody>
          {#each { length: laps } as _, n}
            <tr>
              <th scope="row">{n + 1}</th>
              {#each drivers as d, i}{#if shown[i]}<td><span class:best={d.laps[n] === d.best}>{d.laps[n] ? fmt(d.laps[n]) : ''}</span></td>{/if}{/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
</div>

<style>
  /* Follows the site's theme; only the driver colours are the charts' own. */
  .race {
    --surface: var(--sl-color-bg);
    --ink: var(--sl-color-white);
    --ink-2: var(--sl-color-gray-3);
    --grid: var(--sl-color-hairline);
    --s1: #338ced;
    --s2: #e76624;
    --s3: #00a888;
    --s4: #d28e05;
    --s5: #e24d8b;
    max-width: 760px;
    color: var(--ink);
    font: 16px/1.45 system-ui, -apple-system, 'Segoe UI', sans-serif;
  }
  :global([data-theme='light']) .race {
    --s1: #257de0;
    --s2: #f47230;
    --s3: #00b894;
    --s4: #f2a600;
    --s5: #ee7fac;
  }
  /* Shared with the chart components. */
  .race :global(h2) { margin: 0; font-size: 20px; font-style: normal; font-weight: 650; line-height: 1.25; letter-spacing: normal; }
  .race :global(.note) { color: var(--ink-2); font-size: 14px; }
  .race :global(svg) {
    display: block;
    width: 100%;
    fill: var(--ink-2);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
  }
  .race :global(section) { margin-top: 24px; }
  .race :global(section + section) { margin-top: 48px; }

  table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  th, td { text-align: right; font-weight: 400; padding: 0 0 0 6px; white-space: nowrap; }
  thead th { color: var(--ink-2); font-size: 12px; }
  .results { margin: 20px 0 8px; font-size: 14px; }
  .results td, .results tbody th { height: 36px; border-top: 1px solid var(--grid); }
  .results .name { text-align: left; }
  .results tbody .name { font-weight: 600; }
  .results .pos { width: 16px; padding: 0; text-align: left; color: var(--ink-2); }
  .results thead .name { padding-left: 0; }

  .filter {
    position: sticky;
    top: var(--notes-sidebar-offset); /* Below the header or its persistent controls. */
    z-index: 1;
    display: flex;
    gap: 4px;
    margin-top: 24px;
    padding: 4px 0;
    background: var(--surface);
    border-bottom: 1px solid var(--grid);
  }
  button {
    flex: 1 1 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-height: 44px;
    padding: 0 4px;
    border: 0;
    background: none;
    color: var(--ink);
    font: inherit;
    font-size: 14px;
    cursor: pointer;
    touch-action: manipulation;
  }
  button i { width: 12px; height: 12px; border: 2px solid var(--c); border-radius: 3px; background: var(--c); }
  button[aria-pressed='false'] { color: var(--ink-2); }
  button[aria-pressed='false'] i { background: none; }

  /* Fonts vary in width: scroll the table, not the page. The 5px leaves room for .best. */
  .scroll { overflow-x: auto; margin: 12px -5px 0 0; padding-right: 5px; }
  .laps { font-size: 14px; }
  .laps td, .laps tbody th { height: 28px; }
  .laps th:first-child { width: 28px; padding: 0; text-align: left; color: var(--ink-2); }
  .best { padding: 3px 5px; margin-right: -5px; background: var(--ink); color: var(--surface); }
  @media (max-width: 22.5rem) {
    .laps { font-size: 12px; }
    .laps th, .laps td { padding-left: 4px; }
    button { font-size: 12px; gap: 3px; padding: 0 2px; }
  }
</style>
