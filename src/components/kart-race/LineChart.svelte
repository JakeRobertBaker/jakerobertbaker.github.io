<script>
  import { ticks } from './stats.js'

  // series: [{ name, color, shown, values }] where values[i] belongs to lap i + 1 (null = not drawn)
  let { title, note, series, laps, format, down = false, endLabels = false, lap = $bindable() } = $props()

  let width = $state(358)
  const height = 260
  const m = { t: 8, b: 24, l: 32 }
  const right = $derived(endLabels ? 60 : 8)

  const shown = $derived(series.filter((s) => s.shown))
  const all = $derived(shown.flatMap((s) => s.values.filter((v) => v != null)))
  const yt = $derived(ticks(Math.min(...all), Math.max(...all)))
  const x = $derived((n) => m.l + ((n - 1) / (laps - 1)) * (width - m.l - right))
  const y = $derived((v) => {
    const f = (v - yt[0]) / (yt.at(-1) - yt[0])
    return m.t + (down ? f : 1 - f) * (height - m.t - m.b)
  })
  const path = (values) =>
    values.map((v, i) => (v == null ? '' : `${x(i + 1).toFixed(1)},${y(v).toFixed(1)}`)).filter(Boolean).join(' ')

  const clamp = (n) => Math.max(1, Math.min(laps, n))
  function point(e) {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left
    lap = clamp(Math.round(1 + ((px - m.l) / (width - m.l - right)) * (laps - 1)))
  }
  function key(e) {
    const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]
    if (!d) return
    e.preventDefault()
    lap = clamp(lap + d)
  }
  const value = (s) => (s.values[lap - 1] == null ? '–' : format(s.values[lap - 1]))
</script>

<section>
  <h2>{title}</h2>
  <p class="note">{note}</p>

  <div class="readout">
    <b class="lap">Lap {lap}</b>
    {#each series as s (s.name)}
      <div class:off={!s.shown}>
        <b>{value(s)}</b>
        <span><i style:background={s.color}></i>{s.name}</span>
      </div>
    {/each}
  </div>

  <div bind:clientWidth={width}>
    <svg
      {height}
      viewBox="0 0 {width} {height}"
      role="slider"
      tabindex="0"
      aria-label="{title}: choose a lap"
      aria-valuemin="1"
      aria-valuemax={laps}
      aria-valuenow={lap}
      aria-valuetext="Lap {lap}: {shown.map((s) => `${s.name} ${value(s)}`).join(', ')}"
      onpointerdown={point}
      onpointermove={point}
      onkeydown={key}
    >
      {#each yt as t (t)}
        <line x1={m.l} x2={width - right} y1={y(t)} y2={y(t)} stroke="var(--grid)" />
        <text x={m.l - 8} y={y(t) + 4} text-anchor="end">{+t.toFixed(2)}</text>
      {/each}
      {#each Array.from({ length: Math.floor(laps / 5) }, (_, i) => (i + 1) * 5) as n (n)}
        <text x={x(n)} y={height - 4} text-anchor="middle">{n}</text>
      {/each}
      <line x1={x(lap)} x2={x(lap)} y1={m.t} y2={height - m.b} stroke="var(--ink-2)" />
      {#each shown as s (s.name)}
        {@const last = s.values.length}
        <polyline points={path(s.values)} fill="none" stroke={s.color} stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
        {#if endLabels}
          <text x={x(last) + 10} y={y(s.values[last - 1]) + 4}>{s.name}</text>
        {/if}
        {#if s.values[lap - 1] != null}
          <circle cx={x(lap)} cy={y(s.values[lap - 1])} r="5" fill={s.color} stroke="var(--surface)" stroke-width="2" />
        {/if}
      {/each}
    </svg>
  </div>
</section>

<style>
  .readout {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 2px 4px;
    margin: 12px 0 8px;
    font-size: 15px;
    line-height: 1.3;
    font-variant-numeric: tabular-nums;
  }
  .lap { grid-column: 1 / -1; }
  .readout div { min-width: 0; }
  .readout b { display: block; font-weight: 600; }
  .readout span { display: flex; align-items: center; gap: 4px; font-size: 12px; color: var(--ink-2); }
  .readout i { width: 10px; height: 2px; flex: none; }
  .off { visibility: hidden; }
</style>
