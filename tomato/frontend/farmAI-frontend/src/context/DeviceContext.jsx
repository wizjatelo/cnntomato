import { createContext, useContext, useState } from 'react'

const DEVICES = [
  { id: 'esp32_field_01',   label: 'ESP32 · Field 01'     },
  { id: 'esp32_field_02',   label: 'ESP32 · Field 02'     },
  { id: 'esp32_greenhouse', label: 'ESP32 · Greenhouse'   },
]

const DEFAULT = import.meta.env.VITE_DEFAULT_DEVICE ?? 'esp32_field_01'

const DeviceContext = createContext(null)

export function DeviceProvider({ children }) {
  const [deviceId, setDeviceId] = useState(DEFAULT)

  return (
    <DeviceContext.Provider value={{ deviceId, setDeviceId, DEVICES }}>
      {children}
    </DeviceContext.Provider>
  )
}

export function useDevice() {
  const ctx = useContext(DeviceContext)
  if (!ctx) throw new Error('useDevice must be inside <DeviceProvider>')
  return ctx
}
