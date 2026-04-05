import { useState, useRef, useEffect } from 'react'
import { Leaf, Upload, Cpu, CheckCircle, AlertTriangle, Camera, Play, Square } from 'lucide-react'
import { COLORS, IMAGES } from '@/styles/theme'
import { useDevice } from '@/context/DeviceContext'
import { useMutation } from '@/hooks/useApi'
import api from '@/services/api'
import PageHero from '@/components/ui/PageHero'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'

const SAMPLE_IMAGES = [
  { label: 'Healthy tomato leaf', src: IMAGES.leaf },
  { label: 'Tomato plant',        src: IMAGES.plant },
  { label: 'Field view',          src: IMAGES.tomatoes },
]

// Default ESP32 camera URL - can be configured
const DEFAULT_CAMERA_URL = 'http://192.168.100.172/capture'

export default function DiseasePage({ toast }) {
  const { deviceId } = useDevice()
  const fileRef      = useRef(null)
  const pollInterval = useRef(null)

  const [file,    setFile]    = useState(null)
  const [preview, setPreview] = useState(null)
  const [result,  setResult]  = useState(null)
  const [cameraUrl, setCameraUrl] = useState(DEFAULT_CAMERA_URL)
  const [isAutoCapture, setIsAutoCapture] = useState(false)
  const [autoStatus, setAutoStatus] = useState(null)

  const { mutate, loading, error } = useMutation((f) => api.detectDisease(deviceId, f))
  const { mutate: mutateCamera, loading: loadingCamera, error: errorCamera } = 
    useMutation((url) => api.detectDiseaseFromCamera(deviceId, url))

  // Poll for auto-capture status and results
  useEffect(() => {
    if (isAutoCapture) {
      pollInterval.current = setInterval(async () => {
        try {
          const status = await api.getAutoCaptureStatus(deviceId)
          setAutoStatus(status)
          if (status.latest_result) {
            setResult(status.latest_result)
          }
        } catch (e) {
          console.error('Failed to fetch auto-capture status:', e)
        }
      }, 2000) // Poll every 2 seconds for updates
    } else {
      if (pollInterval.current) {
        clearInterval(pollInterval.current)
        pollInterval.current = null
      }
    }

    return () => {
      if (pollInterval.current) {
        clearInterval(pollInterval.current)
      }
    }
  }, [isAutoCapture, deviceId])

  // Check auto-capture status on mount and when device changes
  useEffect(() => {
    async function checkStatus() {
      try {
        const status = await api.getAutoCaptureStatus(deviceId)
        if (status.is_active) {
          setIsAutoCapture(true)
          setAutoStatus(status)
          if (status.latest_result) {
            setResult(status.latest_result)
          }
        }
      } catch (e) {
        // Auto-capture not active or error
        console.log('Auto-capture not active')
      }
    }
    checkStatus()
  }, [deviceId])

  function onFileChange(e) {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setResult(null)
  }

  function onDrop(e) {
    e.preventDefault()
    const f = e.dataTransfer.files?.[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setResult(null)
  }

  async function detect() {
    if (!file) return
    try {
      const res = await mutate(file)
      setResult(res)
      const isHealthy = res.prediction?.predicted_class?.toLowerCase().includes('healthy')
      isHealthy
        ? toast?.success('Crop appears healthy!')
        : toast?.warning(`Disease detected: ${res.prediction?.predicted_class}`)
    } catch (e) {
      toast?.error(e.message)
    }
  }

  async function captureFromCamera() {
    try {
      setFile(null)
      setPreview(null)
      setResult(null)
      const res = await mutateCamera(cameraUrl)
      setResult(res)
      // Set preview to camera URL for display
      setPreview(cameraUrl)
      const isHealthy = res.prediction?.predicted_class?.toLowerCase().includes('healthy')
      isHealthy
        ? toast?.success('Crop appears healthy!')
        : toast?.warning(`Disease detected: ${res.prediction?.predicted_class}`)
    } catch (e) {
      toast?.error(e.message || 'Failed to capture from camera')
    }
  }

  async function toggleAutoCapture() {
    try {
      if (isAutoCapture) {
        // Stop auto-capture
        await api.stopAutoCapture(deviceId)
        setIsAutoCapture(false)
        setAutoStatus(null)
        toast?.success('Auto-capture stopped')
      } else {
        // Start auto-capture
        await api.startAutoCapture(deviceId, cameraUrl, 10)
        setIsAutoCapture(true)
        setFile(null)
        setPreview(null)
        toast?.success('Auto-capture started - analyzing every 10 seconds')
      }
    } catch (e) {
      toast?.error(e.message || 'Failed to toggle auto-capture')
    }
  }

  const isHealthy = result?.prediction?.predicted_class?.toLowerCase().includes('healthy')
  const conf      = result?.prediction?.confidence
  const cls       = result?.prediction?.predicted_class?.replace(/_/g, ' ')
  const isLoading = loading || loadingCamera
  const currentError = error || errorCamera

  return (
    <div style={{ padding: '28px 0' }}>
      <PageHero
        icon={Leaf}
        title="Disease Detection"
        subtitle="AI-powered plant disease diagnosis using CNN image classification"
        gradient="success"
        backgroundImage={IMAGES.leaf}
      />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, alignItems: 'start' }}>

        {/* LEFT — upload + result */}
        <div>
          <div className="farm-card-flat" style={{ marginBottom: 20 }}>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 700, marginBottom: 8 }}>
              Upload a leaf photo
            </h3>
            <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 13, color: 'rgba(255,255,255,.4)', lineHeight: 1.7, marginBottom: 22 }}>
              The CNN classifier detects 10 plant disease classes. Upload a clear photo of a leaf
              or capture directly from your ESP32 camera.
            </p>

            {/* Camera URL input */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ 
                fontFamily: "'Outfit', sans-serif", 
                fontSize: 12, 
                color: 'rgba(255,255,255,.5)', 
                display: 'block', 
                marginBottom: 6 
              }}>
                ESP32 Camera URL
              </label>
              <input
                type="text"
                value={cameraUrl}
                onChange={(e) => setCameraUrl(e.target.value)}
                placeholder="http://192.168.100.172/capture"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: 'rgba(255,255,255,.05)',
                  border: '1px solid rgba(255,255,255,.1)',
                  borderRadius: 8,
                  color: COLORS.light,
                  fontFamily: "'Outfit', sans-serif",
                  fontSize: 13,
                }}
              />
            </div>

            {/* Camera capture button */}
            <Button 
              full 
              loading={loadingCamera} 
              icon={<Camera size={15} />} 
              onClick={captureFromCamera}
              disabled={isAutoCapture}
              style={{ fontSize: 14, padding: '12px', marginBottom: 12, background: COLORS.primary }}
            >
              {loadingCamera ? 'Capturing…' : 'Capture from ESP32 Camera'}
            </Button>

            {/* Auto-capture toggle */}
            <Button 
              full 
              icon={isAutoCapture ? <Square size={15} /> : <Play size={15} />} 
              onClick={toggleAutoCapture}
              style={{ 
                fontSize: 14, 
                padding: '12px', 
                marginBottom: 16, 
                background: isAutoCapture ? COLORS.danger : COLORS.success 
              }}
            >
              {isAutoCapture ? 'Stop Auto-Capture' : 'Start Auto-Capture (Every 10s)'}
            </Button>

            {isAutoCapture && autoStatus && (
              <div style={{
                background: 'rgba(157,200,141,.08)',
                border: '1px solid rgba(157,200,141,.3)',
                borderRadius: 10,
                padding: '10px 14px',
                marginBottom: 12,
                fontFamily: "'Outfit', sans-serif",
                fontSize: 12,
                color: COLORS.success,
              }}>
                🔄 Auto-capture active • Last update: {autoStatus.latest_result?.timestamp 
                  ? new Date(autoStatus.latest_result.timestamp).toLocaleTimeString() 
                  : 'Waiting...'}
              </div>
            )}

            <div style={{ 
              textAlign: 'center', 
              color: 'rgba(255,255,255,.3)', 
              fontSize: 12, 
              margin: '12px 0',
              fontFamily: "'Outfit', sans-serif"
            }}>
              — OR —
            </div>

            {/* Drop zone */}
            <label
              htmlFor="leaf-upload"
              onDrop={onDrop}
              onDragOver={e => e.preventDefault()}
              style={{
                display: 'block', border: '2px dashed rgba(157,200,141,.25)',
                borderRadius: 16, padding: preview ? 12 : '40px 24px',
                textAlign: 'center', cursor: 'pointer', marginBottom: 16,
                background: 'rgba(255,255,255,.02)',
                transition: 'border-color .2s',
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(241,178,74,.4)'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(157,200,141,.25)'}
            >
              <input
                id="leaf-upload" type="file" accept="image/*"
                ref={fileRef} style={{ display: 'none' }}
                onChange={onFileChange}
              />
              {preview ? (
                <img src={preview} alt="Leaf preview" style={{
                  maxHeight: 240, width: '100%', objectFit: 'cover',
                  borderRadius: 10,
                }} />
              ) : (
                <>
                  <Upload size={32} color={COLORS.light} style={{ margin: '0 auto 12px', opacity: .5 }} />
                  <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 14, color: 'rgba(255,255,255,.4)' }}>
                    Drag & drop or <span style={{ color: COLORS.amber, fontWeight: 600 }}>click to browse</span>
                  </div>
                  <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 12, color: 'rgba(255,255,255,.22)', marginTop: 6 }}>
                    JPG, PNG, WEBP — up to 10 MB
                  </div>
                </>
              )}
            </label>

            {file && (
              <Button full loading={isLoading} icon={<Cpu size={15} />} onClick={detect}
                style={{ fontSize: 15, padding: '13px' }}>
                {isLoading ? 'Analysing…' : 'Run disease detection'}
              </Button>
            )}

            {currentError && (
              <div style={{
                marginTop: 14, background: 'rgba(248,113,113,.08)',
                border: '1px solid rgba(248,113,113,.3)', borderRadius: 10,
                padding: '11px 14px', fontFamily: "'Outfit', sans-serif",
                fontSize: 13, color: '#f87171',
              }}>
                {currentError}
              </div>
            )}
          </div>

          {/* Result card */}
          {result && (
            <div className="farm-card-flat anim-fade-up">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700 }}>Result</h3>
                <Badge type="severity" value={result.prediction?.uncertain ? 'warning' : 'info'} />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                {isHealthy
                  ? <CheckCircle size={24} color={COLORS.success} />
                  : <AlertTriangle size={24} color={COLORS.danger} />
                }
                <div style={{
                  fontFamily: "'Playfair Display', serif", fontSize: 22, fontWeight: 700,
                  color: isHealthy ? COLORS.success : COLORS.danger,
                  textTransform: 'capitalize',
                }}>
                  {cls ?? '—'}
                </div>
              </div>

              {/* Confidence bar */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: 12, color: 'rgba(255,255,255,.4)' }}>
                    Confidence
                  </span>
                  <span style={{ fontFamily: "'Outfit', sans-serif", fontSize: 14, fontWeight: 700,
                    color: conf > 80 ? COLORS.success : conf > 60 ? COLORS.amber : COLORS.danger }}>
                    {conf?.toFixed(1)}%
                  </span>
                </div>
                <div style={{ height: 6, background: 'rgba(255,255,255,.08)', borderRadius: 3 }}>
                  <div style={{
                    height: '100%', borderRadius: 3, transition: 'width 1s ease',
                    width: `${conf}%`,
                    background: conf > 80 ? COLORS.success : conf > 60 ? COLORS.amber : COLORS.danger,
                  }} />
                </div>
              </div>

              {result.prediction?.uncertain && (
                <div style={{
                  background: 'rgba(241,178,74,.08)', border: '1px solid rgba(241,178,74,.2)',
                  borderRadius: 10, padding: '10px 14px', marginBottom: 12,
                  fontFamily: "'Outfit', sans-serif", fontSize: 13, color: COLORS.amber,
                }}>
                  ⚠ Low confidence — manual inspection recommended.
                </div>
              )}

              <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 13, color: 'rgba(255,255,255,.4)', lineHeight: 1.7 }}>
                {result.message}
              </p>

              <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 12, color: 'rgba(255,255,255,.25)', marginTop: 10 }}>
                Recommendations have been saved to the Advisory panel for device <code style={{ color: COLORS.light }}>{deviceId}</code>.
              </p>
            </div>
          )}
        </div>

        {/* RIGHT — info panel */}
        <div>
          <div className="farm-card-flat" style={{ marginBottom: 20 }}>
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, marginBottom: 16 }}>
              Detectable diseases
            </h3>
            {[
              { name: 'Potato — Early blight',             color: COLORS.amber },
              { name: 'Potato — Late blight',              color: COLORS.danger },
              { name: 'Potato — Healthy',                  color: COLORS.success },
              { name: 'Tomato — Bacterial spot',           color: '#f87171' },
              { name: 'Tomato — Early blight',             color: COLORS.amber },
              { name: 'Tomato — Late blight',              color: COLORS.danger },
              { name: 'Tomato — Leaf Mold',                color: '#c4b5fd' },
              { name: 'Tomato — Healthy',                  color: COLORS.success },
              { name: 'Pepper — Bacterial spot',           color: '#f87171' },
              { name: 'Pepper — Healthy',                  color: COLORS.success },
            ].map(d => (
              <div key={d.name} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '9px 0',
                borderBottom: '1px solid rgba(255,255,255,.05)',
                fontFamily: "'Outfit', sans-serif", fontSize: 13, color: 'rgba(255,255,255,.65)',
              }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: d.color, display: 'block', flexShrink: 0 }} />
                {d.name}
              </div>
            ))}
          </div>

          {/* Sample images */}
          <div className="farm-card-flat">
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, fontWeight: 700, marginBottom: 14 }}>
              Sample photos
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {SAMPLE_IMAGES.map(img => (
                <div key={img.label} style={{ borderRadius: 10, overflow: 'hidden', cursor: 'pointer' }}
                  onClick={() => { setPreview(img.src); setFile(null); setResult(null) }}>
                  <img src={img.src} alt={img.label} style={{ width: '100%', height: 90, objectFit: 'cover' }} />
                </div>
              ))}
            </div>
            <p style={{ fontFamily: "'Outfit', sans-serif", fontSize: 11, color: 'rgba(255,255,255,.25)', marginTop: 10 }}>
              Click to preview — then upload your own for actual analysis.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
