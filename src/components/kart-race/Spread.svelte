<script>
  import { fmt, median, ticks } from './stats.js'

  let { series, lap = $bindable() } = $props()

  let width = $state(358)
  const row = 40
  const left = 64
  const right = 60
  const top = 20

  // Opening lap left out, as in the lap time chart.
  const rows = $derived(series.filter((s) => s.shown))
  const all = $derived(rows.flatMap((s) => s.values.slice(1)))
  const xt = $derived(ticks(Math.min(...all), Math.max(...all), 4))
  const x = $derived((v) => left + ((v - xt[0]) / (xt.at(-1) - xt[0])) * (width - left - right))
  const bottom = $derived(top + rows.length * row)

  function point(e) {
    const box = e.currentTarget.getBoundingClientRect()
    const s = rows[Math.floor((e.clientY - box.top - top) / row)]
    if (!s) return
    const px = e.clientX - box.left
    let best = Infinity
    s.values.forEach((v, i) => {
      const d = Math.abs(x(v) - px)
      if (i > 0 && d < best) [best, lap] = [d, i + 1]
    })
  }
</script>

<section>
  <h2>Consistency</h2>
  <p class="note">Each dot is one lap, in seconds. The upright line is the median. Lap {lap} is enlarged.</p>
  <div bind:clientWidth={width}>
    <!-- Pointer shortcut only: the same lap can be chosen by keyboard on the line charts. -->
    <svg height={bottom + 24} viewBox="0 0 {width} {bottom + 24}" role="img" aria-label="Spread of lap times for each driver" onpointerdown={point} onpointermove={point}>
      <text x={width} y="12" text-anchor="end">Median</text>
      {#each xt as t (t)}
        <line x1={x(t)} x2={x(t)} y1={top} y2={bottom} stroke="var(--grid)" />
        <text x={x(t)} y={bottom + 18} text-anchor="middle">{+t.toFixed(2)}</text>
      {/each}
      {#each rows as s, r (s.name)}
        {@const cy = top + row * (r + 0.5)}
        {@const mid = median(s.values.slice(1))}
        <text class="strong" x="0" y={cy + 5}>{s.name}</text>
        {#each s.values as v, i}
          {#if i > 0 && i !== lap - 1}<circle cx={x(v)} {cy} r="4" fill={s.color} fill-opacity="0.45" />{/if}
        {/each}
        {#if lap > 1 && s.values[lap - 1] != null}
          <circle cx={x(s.values[lap - 1])} {cy} r="7" fill={s.color} stroke="var(--surface)" stroke-width="2" />
        {/if}
        <line x1={x(mid)} x2={x(mid)} y1={cy - 12} y2={cy + 12} stroke="var(--ink)" stroke-width="2" />
        <text class="strong" x={width} y={cy + 5} text-anchor="end">{fmt(mid)}</text>
      {/each}
    </svg>
  </div>
</section>

<style>
  svg { margin-top: 12px; }
  .strong { font-size: 14px; fill: var(--ink); }
</style>
