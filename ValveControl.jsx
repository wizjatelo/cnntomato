import { Droplets } from 'lucide-react'
import { useState } from 'react'
import { COLORS } from '@/styles/theme'
import Button from '@/components/ui/Button'
import { useMutation } from '@/hooks/useApi'
import api from '@/services/api'

export default function ValveControl({ valve, deviceId, onChanged, toast }) {
  const isOpen    = valve?.status === 'open'
  const { mutate, loading } = useMutation((action) => api.setValve(deviceId, action))

  async function toggle() {
    const action = isOpen ? 'closed' : 'open'
    try {
      await mutate(action)
      toast?.success(`Valve ${action} — command sent to ESP32`)
      onChanged?.()
    } catch (e) {
      toast?.error(e.message)
    }
  }

  return (
    <div style={{
      marginTop: 16, padding: '16px 18px', borderRadius: 12,
      background: isOpen ? 'rgba(134,239,172,.07)' : 'rgba(255,255,255,.03)',
      border: `1px solid ${isOpen ? 'rgba(134,239,172,.22)' : 'rgba(255,255,255,.07)'}`,
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      transition: 'all .3s',
    }}>
      <div>
        <div style={{
          fontFamily: "'Outfit', sans-serif", fontSize: 12,
          color: 'rgba(255,255,255,.4)', marginBottom: 3, fontWeight: 500,
        }}>Irrigation valve</div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 7,
          fontFamily: "'Outfit', sans-serif", fontSize: 15, fontWeight: 700,
          color: isOpen ? COLORS.success : 'rgba(255,255,255,.45)',
        }}>
          {valve ? (
            <>
              <span className={isOpen ? 'anim-pulse-dot' : ''} style={{
                width: 8, height: 8, borderRadius: '50%',
                background: isOpen ? COLORS.success : 'rgba(255,255,255,.2)',
                display: 'inline-block',
              }} />
              {isOpen ? 'Open — irrigating' : 'Closed'}
            </>
          ) : '—'}
        </div>
        {valve?.opened_by && (
          <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 11, color: 'rgba(255,255,255,.25)', marginTop: 2 }}>
            By: {valve.opened_by}
          </div>
        )}
      </div>

      <Button
        variant="primary"
        size="sm"
        loading={loading}
        disabled={!valve || loading}
        danger={isOpen}
        icon={<Droplets size={14} />}
        onClick={toggle}
        style={{ background: isOpen ? COLORS.danger : COLORS.amber }}
      >
        {isOpen ? 'Close valve' : 'Open valve'}
      </Button>
    </div>
  )
}
