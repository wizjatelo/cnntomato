/**
 * GaugeBar — animated horizontal progress bar for sensor values.
 */
export default function GaugeBar({ value = 0, max = 100, color = '#9DC88D', height = 5 }) {
  const pct = Math.min(Math.max((value / max) * 100, 0), 100)
  return (
    <div style={{ height, background: 'rgba(255,255,255,.08)', borderRadius: height, overflow: 'hidden' }}>
      <div style={{
        height: '100%', width: `${pct}%`,
        background: color, borderRadius: height,
        transition: 'width 1s ease',
      }} />
    </div>
  )
}
