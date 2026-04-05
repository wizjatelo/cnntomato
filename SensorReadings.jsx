import { Droplets, Thermometer, Wind } from 'lucide-react'
import { COLORS } from '@/styles/theme'
import GaugeBar from '@/components/ui/GaugeBar'
import Spinner from '@/components/ui/Spinner'
import EmptyState from '@/components/ui/EmptyState'

function SensorRow({ icon: Icon, label, value, unit, max, color }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,.03)', border: '1px solid rgba(157,200,141,.1)',
      borderRadius: 12, padding: '14px 16px', marginBottom: 10,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Icon size={15} color={color} />
          <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: 13, color: 'rgba(255,255,255,.5)', fontWeight: 500 }}>
            {label}
          </span>
        </div>
        <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: 18, fontWeight: 700, color }}>
          {value !== undefined && value !== null ? value : '—'}
          <span style={{ fontSize: 11, color: 'rgba(255,255,255,.3)', marginLeft: 3 }}>{unit}</span>
        </span>
      </div>
      <GaugeBar value={value || 0} max={max} color={color} />
    </div>
  )
}

/** Gauge-like circle for pH */
function PhCircle({ value }) {
  const color = value < 5.5 ? COLORS.danger : value > 7.5 ? '#f87171' : COLORS.amber
  const label = value < 5.5 ? 'Acidic' : value > 7.5 ? 'Alkaline' : 'Optimal'
  return (
    <div style={{
      background: 'rgba(255,255,255,.03)', border: '1px solid rgba(157,200,141,.1)',
      borderRadius: 12, padding: '14px 16px', marginBottom: 10,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ width: 15, height: 15, borderRadius: '50%', background: color, opacity: .8 }} />
        <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: 13, color: 'rgba(255,255,255,.5)', fontWeight: 500 }}>
          pH level
        </span>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 18, fontWeight: 700, color }}>
          {value ?? '—'}
        </div>
        <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 11, color: 'rgba(255,255,255,.35)' }}>
          {label}
        </div>
      </div>
    </div>
  )
}

export default function SensorReadings({ latest, loading }) {
  if (loading) return <Spinner style={{ margin: '20px auto', display: 'block' }} />
  if (!latest) return <EmptyState title="No readings yet" description="Waiting for ESP32 to post sensor data." />

  return (
    <>
      <SensorRow icon={Droplets} label="Soil moisture" value={latest.soil_moisture}
        unit="%" max={100} color={COLORS.light} />
      <PhCircle value={latest.ph_level} />
      {latest.temperature != null && (
        <SensorRow icon={Thermometer} label="Temperature" value={latest.temperature}
          unit="°C" max={60} color={COLORS.info} />
      )}
      {latest.humidity != null && (
        <SensorRow icon={Wind} label="Humidity" value={latest.humidity}
          unit="%" max={100} color="#c4b5fd" />
      )}
      <p style={{
        fontFamily: "'Outfit', sans-serif", fontSize: 11, color: 'rgba(255,255,255,.25)',
        marginTop: 8, textAlign: 'right',
      }}>
        Last updated: {new Date(latest.timestamp).toLocaleTimeString()}
      </p>
    </>
  )
}
