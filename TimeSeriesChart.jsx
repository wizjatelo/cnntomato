import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ReferenceLine,
} from 'recharts'
import { COLORS, FONTS } from '@/styles/theme'
import Spinner from '@/components/ui/Spinner'
import EmptyState from '@/components/ui/EmptyState'
import { Activity } from 'lucide-react'

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'rgba(22,74,65,.97)', border: '1px solid rgba(157,200,141,.25)',
      borderRadius: 10, padding: '10px 14px',
      fontFamily: FONTS.body, fontSize: 13,
      boxShadow: '0 8px 24px rgba(0,0,0,.4)',
    }}>
      <div style={{ color: 'rgba(255,255,255,.4)', marginBottom: 6, fontSize: 11 }}>{label}</div>
      {payload.map(p => (
        <div key={p.dataKey} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 3 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: p.stroke, display: 'inline-block' }} />
          <span style={{ color: 'rgba(255,255,255,.7)' }}>{p.name}:</span>
          <span style={{ fontWeight: 700, color: p.stroke }}>{p.value?.toFixed(1)}</span>
        </div>
      ))}
    </div>
  )
}

export default function TimeSeriesChart({ data, loading, showPh = true, showMoisture = true }) {
  if (loading) return <Spinner style={{ display: 'block', margin: '40px auto' }} />
  if (!data?.length) return <EmptyState icon={Activity} title="No time-series data" description="Send a few sensor readings first." />

  // Format timestamps for X axis
  const formatted = data.map(d => ({
    ...d,
    time: new Date(d.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  }))

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={formatted} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid stroke="rgba(255,255,255,.05)" strokeDasharray="3 3" />
        <XAxis
          dataKey="time"
          tick={{ fill: 'rgba(255,255,255,.3)', fontSize: 11, fontFamily: FONTS.body }}
          axisLine={{ stroke: 'rgba(255,255,255,.08)' }}
          tickLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fill: 'rgba(255,255,255,.3)', fontSize: 11, fontFamily: FONTS.body }}
          axisLine={false} tickLine={false}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend
          wrapperStyle={{ fontFamily: FONTS.body, fontSize: 12, color: 'rgba(255,255,255,.45)', paddingTop: 8 }}
        />

        {/* Optimal moisture zone band */}
        {showMoisture && (
          <>
            <ReferenceLine y={70} stroke={`${COLORS.light}30`} strokeDasharray="4 4" />
            <ReferenceLine y={40} stroke={`${COLORS.light}30`} strokeDasharray="4 4" />
          </>
        )}

        {showMoisture && (
          <Line
            type="monotone" dataKey="soil_moisture" name="Moisture %"
            stroke={COLORS.light} strokeWidth={2.5}
            dot={false} activeDot={{ r: 5, fill: COLORS.light }}
          />
        )}

        {showPh && (
          <Line
            type="monotone" dataKey="ph_level" name="pH"
            stroke={COLORS.amber} strokeWidth={2.5}
            dot={false} activeDot={{ r: 5, fill: COLORS.amber }}
          />
        )}

        {data[0]?.temperature && (
          <Line
            type="monotone" dataKey="temperature" name="Temp °C"
            stroke={COLORS.info} strokeWidth={1.5} strokeDasharray="4 4"
            dot={false} activeDot={{ r: 4, fill: COLORS.info }}
          />
        )}
      </LineChart>
    </ResponsiveContainer>
  )
}
