/**
 * FarmAI — Full React Frontend
 * Purity Kerubo & Boaz Argut
 *
 * Connects to the FastAPI backend at BACKEND_URL.
 * Real-time alerts via WebSocket /alerts/ws.
 * Usage: drop FarmAIApp.jsx into src/, import in index.jsx
 */

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Droplets, Activity, Bell, ClipboardList, Cpu, Wifi,
  TrendingUp, ShieldCheck, Zap, ChevronRight, Menu, X,
  BarChart2, Thermometer, Wind, AlertTriangle, CheckCircle,
  RefreshCw, LogIn, Eye, EyeOff, LayoutDashboard, LogOut,
  Leaf, Upload, Gauge, Server, FileText, Settings,
} from "lucide-react";

// ─────────────────────────────────────────────
// CONFIG
// ─────────────────────────────────────────────
const BACKEND_URL  = import.meta?.env?.VITE_API_URL || "http://localhost:8000";
const WS_URL       = BACKEND_URL.replace(/^http/, "ws");
const DEFAULT_DEV  = "esp32_field_01";

// Hero images — high-res tomato / plant photos from Unsplash
const IMAGES = {
  hero:   "https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=1920&q=85",
  hero2:  "https://images.unsplash.com/photo-1566842600175-97dca489844f?auto=format&fit=crop&w=1920&q=85",
  leaf:   "https://images.unsplash.com/photo-1603048588665-791ca8aea617?auto=format&fit=crop&w=800&q=80",
  plant:  "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=800&q=80",
  farm:   "https://images.unsplash.com/photo-1500651230702-0e2d8a49d4ad?auto=format&fit=crop&w=1600&q=80",
  soil:   "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=600&q=80",
};

const C = {
  dark:  "#164A41",
  mid:   "#4D774E",
  light: "#9DC88D",
  amber: "#F1B24A",
  white: "#FFFFFF",
  ink:   "#0D2B26",
  mist:  "#E8F5E2",
};

// ─────────────────────────────────────────────
// API SERVICE LAYER
// ─────────────────────────────────────────────
class ApiService {
  constructor() { this.token = localStorage.getItem("farmAI_token"); }

  headers(extra = {}) {
    const h = { "Content-Type": "application/json", ...extra };
    if (this.token) h["Authorization"] = `Bearer ${this.token}`;
    return h;
  }

  async req(path, opts = {}) {
    const res = await fetch(`${BACKEND_URL}${path}`, {
      headers: this.headers(), ...opts,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `HTTP ${res.status}`);
    }
    return res.json();
  }

  // Auth
  async login(username, password) {
    const body = new URLSearchParams({ username, password });
    const res = await fetch(`${BACKEND_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!res.ok) throw new Error("Invalid credentials");
    const data = await res.json();
    this.token = data.access_token;
    localStorage.setItem("farmAI_token", this.token);
    return data;
  }

  logout() {
    this.token = null;
    localStorage.removeItem("farmAI_token");
  }

  me()                            { return this.req("/auth/me"); }

  // Dashboard & Analytics
  dashboard()                     { return this.req("/analytics/dashboard"); }
  summary(dev, hours = 24)        { return this.req(`/analytics/summary/${dev}?hours=${hours}`); }
  timeseries(dev, hours = 24)     { return this.req(`/analytics/timeseries/${dev}?hours=${hours}`); }
  readings(dev, limit = 50)       { return this.req(`/analytics/readings/${dev}?limit=${limit}`); }

  // Alerts
  alerts(unread = false, limit = 30) {
    return this.req(`/alerts/?unread_only=${unread}&limit=${limit}`);
  }
  markRead(id)    { return this.req(`/alerts/${id}/read`, { method: "PATCH" }); }
  markAllRead()   { return this.req(`/alerts/read-all`, { method: "PATCH" }); }

  // Recommendations
  recommendations(dev, limit = 20) {
    return this.req(`/advisory/recommendations/${dev}?limit=${limit}`);
  }
  applyRec(id) {
    return this.req(`/advisory/recommendations/${id}/apply`, { method: "PATCH" });
  }

  // Irrigation
  setValve(device_id, action) {
    return this.req("/irrigation/valve", {
      method: "POST",
      body: JSON.stringify({ device_id, valve_id: "valve_1", action, opened_by: "dashboard" }),
    });
  }
  valveState(dev)    { return this.req(`/irrigation/valve/${dev}`); }
  schedules(dev)     { return this.req(`/irrigation/schedule/${dev}`); }

  // Reports
  generateReport(dev, type = "daily") {
    return this.req(`/reports/generate/${dev}?report_type=${type}`, { method: "POST" });
  }
  reports(dev)       { return this.req(`/reports/${dev}`); }

  // Disease detection
  async detectDisease(deviceId, file) {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${BACKEND_URL}/advisory/disease/${deviceId}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}` },
      body: form,
    });
    if (!res.ok) throw new Error("Detection failed");
    return res.json();
  }

  // Health
  health() { return this.req("/health"); }
}

const api = new ApiService();

// ─────────────────────────────────────────────
// CUSTOM HOOKS
// ─────────────────────────────────────────────
function useApi(fn, deps = [], interval = null) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const fetch_ = useCallback(async () => {
    try {
      setError(null);
      const d = await fn();
      setData(d);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    fetch_();
    if (interval) {
      const id = setInterval(fetch_, interval);
      return () => clearInterval(id);
    }
  }, [fetch_, interval]);

  return { data, loading, error, refetch: fetch_ };
}

function useWebSocket(onMessage) {
  const wsRef  = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    function connect() {
      try {
        const ws = new WebSocket(`${WS_URL}/alerts/ws`);
        wsRef.current = ws;
        ws.onopen    = () => setConnected(true);
        ws.onclose   = () => { setConnected(false); setTimeout(connect, 4000); };
        ws.onerror   = () => ws.close();
        ws.onmessage = e => {
          try { onMessage(JSON.parse(e.data)); } catch (_) {}
        };
      } catch (_) {}
    }
    connect();
    return () => wsRef.current?.close();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return connected;
}

// ─────────────────────────────────────────────
// GLOBAL CSS
// ─────────────────────────────────────────────
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=Outfit:wght@300;400;500;600;700&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html { scroll-behavior: smooth; }
  body { overflow-x: hidden; background: #0D2B26; }

  @keyframes fadeUp   { from{opacity:0;transform:translateY(28px)} to{opacity:1;transform:translateY(0)} }
  @keyframes fadeIn   { from{opacity:0} to{opacity:1} }
  @keyframes float    { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-12px)} }
  @keyframes pulse    { 0%,100%{opacity:1} 50%{opacity:.4} }
  @keyframes scanY    { 0%{transform:translateY(0)} 100%{transform:translateY(180px)} }
  @keyframes spin     { to{transform:rotate(360deg)} }
  @keyframes slideIn  { from{transform:translateX(120px);opacity:0} to{transform:translateX(0);opacity:1} }
  @keyframes barGrow  { from{width:0} to{width:var(--target)} }

  .fu { animation: fadeUp .7s ease both; }
  .fi { animation: fadeIn 1s ease both; }
  .float { animation: float 5s ease-in-out infinite; }
  .spin  { animation: spin 1s linear infinite; }
  .pulse-dot { animation: pulse 2s ease-in-out infinite; }
  .slide-in  { animation: slideIn .4s ease both; }

  ::-webkit-scrollbar { width: 6px; }
  ::-webkit-scrollbar-track { background: #0D2B26; }
  ::-webkit-scrollbar-thumb { background: #4D774E; border-radius: 3px; }

  .nav-link {
    color: rgba(255,255,255,.65); text-decoration: none; font-size: 14px;
    font-weight: 500; transition: color .2s; font-family:'Outfit',sans-serif;
    cursor: pointer;
  }
  .nav-link:hover, .nav-link.active { color: #F1B24A; }

  .btn-primary {
    background: #F1B24A; color: #164A41; border: none; cursor: pointer;
    font-family:'Outfit',sans-serif; font-weight: 700; font-size: 15px;
    padding: 13px 30px; border-radius: 50px;
    transition: transform .2s, box-shadow .2s;
    display: inline-flex; align-items: center; gap: 8px;
  }
  .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 12px 30px rgba(241,178,74,.4); }
  .btn-primary:disabled { opacity: .5; cursor: not-allowed; transform: none; }

  .btn-outline {
    background: transparent; color: #fff; border: 1.5px solid rgba(255,255,255,.3);
    cursor: pointer; font-family:'Outfit',sans-serif; font-weight: 500;
    font-size: 14px; padding: 11px 24px; border-radius: 50px;
    transition: border-color .2s, background .2s;
    display: inline-flex; align-items: center; gap: 8px;
  }
  .btn-outline:hover { border-color: #F1B24A; color: #F1B24A; }

  .btn-ghost {
    background: rgba(255,255,255,.06); color: rgba(255,255,255,.7);
    border: 1px solid rgba(255,255,255,.1); cursor: pointer;
    font-family:'Outfit',sans-serif; font-weight: 500; font-size: 13px;
    padding: 9px 18px; border-radius: 10px; transition: all .2s;
    display: inline-flex; align-items: center; gap: 7px;
  }
  .btn-ghost:hover { background: rgba(255,255,255,.1); color: #fff; }

  .card {
    background: rgba(255,255,255,.04); border: 1px solid rgba(157,200,141,.13);
    border-radius: 18px; padding: 24px;
    transition: border-color .25s, transform .25s;
  }
  .card:hover { border-color: rgba(241,178,74,.35); transform: translateY(-3px); }

  .input {
    width: 100%; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.12);
    color: #fff; font-family:'Outfit',sans-serif; font-size: 14px;
    padding: 13px 16px; border-radius: 12px; outline: none;
    transition: border-color .2s;
  }
  .input:focus { border-color: #F1B24A; }
  .input::placeholder { color: rgba(255,255,255,.3); }

  .tag {
    display: inline-flex; align-items: center; gap: 5px;
    background: rgba(157,200,141,.1); border: 1px solid rgba(157,200,141,.25);
    color: #9DC88D; font-size: 11px; font-weight: 700; letter-spacing:.08em;
    padding: 5px 12px; border-radius: 50px; text-transform: uppercase;
    font-family:'Outfit',sans-serif;
  }

  .sidebar-item {
    display: flex; align-items: center; gap: 12px; padding: 11px 16px;
    border-radius: 12px; cursor: pointer; transition: all .2s;
    color: rgba(255,255,255,.55); font-family:'Outfit',sans-serif;
    font-size: 14px; font-weight: 500; border: none; background: none; width: 100%;
  }
  .sidebar-item:hover { background: rgba(255,255,255,.06); color: #fff; }
  .sidebar-item.active { background: rgba(241,178,74,.12); color: #F1B24A; border: 1px solid rgba(241,178,74,.2); }

  .alert-badge {
    font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 50px;
    font-family:'Outfit',sans-serif;
  }
  .scroll-indicator { width:24px; height:40px; border:2px solid rgba(255,255,255,.3); border-radius:12px; position:relative; }
  .scroll-dot { width:4px; height:7px; background:#F1B24A; border-radius:2px; position:absolute; top:5px; left:50%; transform:translateX(-50%); animation:scanY 1.5s ease-in-out infinite; }

  .feature-card {
    background: rgba(255,255,255,.03); border: 1px solid rgba(157,200,141,.12);
    border-radius: 20px; padding: 32px 28px;
    transition: transform .3s, background .3s, border-color .3s; cursor: pointer;
  }
  .feature-card:hover { transform:translateY(-6px); background:rgba(255,255,255,.07); border-color:rgba(241,178,74,.35); }

  .sensor-bar { height:5px; border-radius:3px; transition:width 1s ease; }

  .tab-btn {
    font-family:'Outfit',sans-serif; font-size:13px; font-weight:600;
    padding:8px 18px; border-radius:10px; border:none; cursor:pointer;
    transition:all .2s;
  }
  .tab-btn.active { background:#F1B24A; color:#164A41; }
  .tab-btn:not(.active) { background:transparent; color:rgba(255,255,255,.45); }
  .tab-btn:not(.active):hover { color:rgba(255,255,255,.8); }

  .ws-badge { display:inline-flex; align-items:center; gap:5px; font-size:11px; font-weight:600; }
`;

// ─────────────────────────────────────────────
// TINY UI HELPERS
// ─────────────────────────────────────────────
function Spinner({ size = 18 }) {
  return <RefreshCw size={size} className="spin" color="#9DC88D" />;
}

function SectionLabel({ children }) {
  return (
    <div className="tag" style={{ marginBottom: 16 }}>
      <span style={{ width:6,height:6,borderRadius:"50%",background:"#9DC88D",display:"inline-block" }} />
      {children}
    </div>
  );
}

function SeverityBadge({ severity }) {
  const map = { critical:["#f87171","rgba(248,113,113,.15)"], warning:["#F1B24A","rgba(241,178,74,.15)"], info:["#7dd3fc","rgba(125,211,252,.12)"] };
  const [col, bg] = map[severity] || map.info;
  return (
    <span className="alert-badge" style={{ background:bg, color:col, border:`1px solid ${col}30` }}>
      {severity}
    </span>
  );
}

function GaugeBar({ value, max, color }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div style={{ height:5, background:"rgba(255,255,255,.08)", borderRadius:3, overflow:"hidden" }}>
      <div className="sensor-bar" style={{ width:`${pct}%`, background:color }} />
    </div>
  );
}

function EmptyState({ icon: Icon, text }) {
  return (
    <div style={{ textAlign:"center", padding:"40px 20px", color:"rgba(255,255,255,.3)" }}>
      <Icon size={32} style={{ margin:"0 auto 12px", opacity:.4 }} />
      <div style={{ fontFamily:"'Outfit',sans-serif", fontSize:14 }}>{text}</div>
    </div>
  );
}

// ─────────────────────────────────────────────
// LOGIN SCREEN
// ─────────────────────────────────────────────
function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw,   setShowPw]   = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState(null);

  async function handle(e) {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      await api.login(username, password);
      const me = await api.me();
      onLogin(me);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center",
      background:`linear-gradient(135deg, ${C.ink} 0%, ${C.dark} 100%)`,
      backgroundImage:`url('${IMAGES.farm}')`, backgroundSize:"cover", backgroundPosition:"center",
    }}>
      <div style={{ position:"absolute", inset:0, background:"rgba(13,43,38,.88)", backdropFilter:"blur(2px)" }} />
      <div style={{ position:"relative", zIndex:1, width:"100%", maxWidth:420, padding:"0 20px" }}>
        <div style={{ background:"rgba(255,255,255,.05)", border:"1px solid rgba(157,200,141,.2)",
          borderRadius:24, padding:"40px 36px", backdropFilter:"blur(20px)" }}>
          <div style={{ textAlign:"center", marginBottom:32 }}>
            <div style={{ width:56,height:56,borderRadius:18, background:`linear-gradient(135deg,${C.mid},${C.dark})`,
              border:`2px solid ${C.amber}30`, display:"flex",alignItems:"center",justifyContent:"center",
              margin:"0 auto 16px" }}>
              <Droplets size={26} color={C.amber} />
            </div>
            <h1 style={{ fontFamily:"'Playfair Display',serif", fontSize:28, fontWeight:900, marginBottom:6 }}>
              Farm<span style={{ color:C.amber }}>AI</span>
            </h1>
            <p style={{ fontFamily:"'Outfit',sans-serif", fontSize:13, color:"rgba(255,255,255,.4)" }}>
              Sign in to your dashboard
            </p>
          </div>

          {error && (
            <div style={{ background:"rgba(248,113,113,.1)", border:"1px solid rgba(248,113,113,.3)",
              borderRadius:10, padding:"11px 14px", marginBottom:20,
              fontFamily:"'Outfit',sans-serif", fontSize:13, color:"#f87171" }}>
              {error}
            </div>
          )}

          <form onSubmit={handle}>
            <div style={{ marginBottom:14 }}>
              <label style={{ fontFamily:"'Outfit',sans-serif", fontSize:12, color:"rgba(255,255,255,.4)",
                display:"block", marginBottom:6, fontWeight:600, letterSpacing:".05em" }}>USERNAME</label>
              <input className="input" value={username} onChange={e=>setUsername(e.target.value)}
                placeholder="admin" required />
            </div>
            <div style={{ marginBottom:24 }}>
              <label style={{ fontFamily:"'Outfit',sans-serif", fontSize:12, color:"rgba(255,255,255,.4)",
                display:"block", marginBottom:6, fontWeight:600, letterSpacing:".05em" }}>PASSWORD</label>
              <div style={{ position:"relative" }}>
                <input className="input" type={showPw?"text":"password"} value={password}
                  onChange={e=>setPassword(e.target.value)} placeholder="••••••••" required
                  style={{ paddingRight:44 }} />
                <button type="button" onClick={()=>setShowPw(!showPw)}
                  style={{ position:"absolute",right:14,top:"50%",transform:"translateY(-50%)",
                    background:"none",border:"none",cursor:"pointer",color:"rgba(255,255,255,.4)" }}>
                  {showPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>
            </div>
            <button type="submit" className="btn-primary" disabled={loading}
              style={{ width:"100%", justifyContent:"center", fontSize:15, padding:"14px" }}>
              {loading ? <Spinner size={16}/> : <><LogIn size={16}/>Sign in</>}
            </button>
          </form>

          <p style={{ fontFamily:"'Outfit',sans-serif", fontSize:12, color:"rgba(255,255,255,.25)",
            textAlign:"center", marginTop:20 }}>
            No account? Register via <code style={{ color:C.light }}>POST /auth/register</code>
          </p>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// DASHBOARD PANEL COMPONENTS
// ─────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="card" style={{ padding:"22px 24px" }}>
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14 }}>
        <div style={{ width:42,height:42,borderRadius:12, background:`${color}18`,
          border:`1px solid ${color}28`, display:"flex",alignItems:"center",justifyContent:"center" }}>
          <Icon size={20} color={color} />
        </div>
        {sub && <span style={{ fontFamily:"'Outfit',sans-serif",fontSize:11,color:"rgba(255,255,255,.35)",
          background:"rgba(255,255,255,.05)",padding:"3px 10px",borderRadius:50 }}>{sub}</span>}
      </div>
      <div style={{ fontFamily:"'Playfair Display',serif",fontSize:30,fontWeight:900,color:C.white,marginBottom:4 }}>
        {value ?? "—"}
      </div>
      <div style={{ fontFamily:"'Outfit',sans-serif",fontSize:13,color:"rgba(255,255,255,.4)",fontWeight:500 }}>
        {label}
      </div>
    </div>
  );
}

function SensorRow({ label, value, unit, max, color, icon: Icon }) {
  return (
    <div style={{ background:"rgba(255,255,255,.04)", border:"1px solid rgba(157,200,141,.12)",
      borderRadius:12, padding:"16px 18px", marginBottom:10 }}>
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10 }}>
        <div style={{ display:"flex",alignItems:"center",gap:8 }}>
          <Icon size={15} color={color} />
          <span style={{ fontFamily:"'Outfit',sans-serif",fontSize:13,color:"rgba(255,255,255,.5)",fontWeight:500 }}>
            {label}
          </span>
        </div>
        <span style={{ fontFamily:"'Outfit',sans-serif",fontSize:17,fontWeight:700,color }}>
          {value !== undefined ? value : "—"}
          <span style={{ fontSize:11,color:"rgba(255,255,255,.35)",marginLeft:3 }}>{unit}</span>
        </span>
      </div>
      <GaugeBar value={value || 0} max={max} color={color} />
    </div>
  );
}

function DashboardPanel({ deviceId }) {
  const { data: dash,    loading: dl }  = useApi(() => api.dashboard(),             [], 10000);
  const { data: summary, loading: sl }  = useApi(() => api.summary(deviceId),       [deviceId], 15000);
  const { data: alertList, refetch: refA } = useApi(() => api.alerts(false, 20),    [], 8000);
  const { data: recs,    loading: rl }  = useApi(() => api.recommendations(deviceId), [deviceId], 20000);
  const { data: valve,   refetch: refV } = useApi(() => api.valveState(deviceId),   [deviceId], 8000);

  const [valveLoading, setVL] = useState(false);
  const [toastMsg,     setToast] = useState(null);

  const showToast = msg => { setToast(msg); setTimeout(()=>setToast(null), 3000); };

  async function toggleValve() {
    if (!valve) return;
    const action = valve.status === "open" ? "closed" : "open";
    setVL(true);
    try {
      await api.setValve(deviceId, action);
      showToast(`Valve ${action} command sent`);
      refV();
    } catch(e) { showToast("Error: " + e.message); }
    finally { setVL(false); }
  }

  const latest = dash?.latest_readings?.[0];
  const valveOpen = valve?.status === "open";

  return (
    <div style={{ padding:"24px 0" }}>
      {/* Toast */}
      {toastMsg && (
        <div className="slide-in" style={{ position:"fixed",top:80,right:24,zIndex:999,
          background:"rgba(22,74,65,.95)", border:"1px solid rgba(157,200,141,.3)",
          borderRadius:12, padding:"13px 20px", fontFamily:"'Outfit',sans-serif",
          fontSize:14, color:"#fff", backdropFilter:"blur(12px)",
          display:"flex",alignItems:"center",gap:10, boxShadow:"0 8px 32px rgba(0,0,0,.4)" }}>
          <CheckCircle size={16} color="#9DC88D" />{toastMsg}
        </div>
      )}

      {/* Stat cards */}
      <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:16,marginBottom:24 }}>
        <StatCard icon={Server}  label="Active devices"  value={dash?.active_devices}  color={C.light} sub={`of ${dash?.total_devices||0} total`} />
        <StatCard icon={Bell}    label="Unread alerts"   value={dash?.unread_alerts}   color="#f87171" />
        <StatCard icon={Droplets} label="Valves open"    value={dash?.open_valves}     color={C.amber} />
        <StatCard icon={Activity} label="Avg moisture"   value={summary?.avg_moisture ? `${summary.avg_moisture}%` : null} color={C.light} sub="24 h" />
        <StatCard icon={Gauge}   label="Avg pH"          value={summary?.avg_ph}       color={C.amber} sub="24 h" />
        <StatCard icon={TrendingUp} label="Irrigation events" value={summary?.irrigation_events} color="#7dd3fc" sub="24 h" />
      </div>

      {/* Main 2-col grid */}
      <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:20 }}>
        {/* Sensor readings */}
        <div className="card">
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18 }}>
            <h3 style={{ fontFamily:"'Playfair Display',serif",fontSize:18,fontWeight:700 }}>Live sensors</h3>
            <span className="pulse-dot" style={{ width:8,height:8,borderRadius:"50%",background:"#86efac",display:"block" }} />
          </div>
          {sl ? <Spinner /> : latest ? (
            <>
              <SensorRow label="Soil moisture" value={latest.soil_moisture} unit="%" max={100} color={C.light} icon={Droplets}/>
              <SensorRow label="pH level"      value={latest.ph_level}      unit=""  max={14}  color={C.amber} icon={Gauge}/>
              {latest.temperature && <SensorRow label="Temperature" value={latest.temperature} unit="°C" max={50} color="#7dd3fc" icon={Thermometer}/>}
              {latest.humidity    && <SensorRow label="Humidity"    value={latest.humidity}    unit="%" max={100} color="#c4b5fd" icon={Wind}/>}
            </>
          ) : <EmptyState icon={Activity} text="No readings yet for this device" />}

          {/* Valve control */}
          <div style={{ marginTop:18, padding:"16px 18px",
            background: valveOpen ? "rgba(134,239,172,.08)" : "rgba(255,255,255,.04)",
            border: `1px solid ${valveOpen?"rgba(134,239,172,.25)":"rgba(255,255,255,.08)"}`,
            borderRadius:12, display:"flex",justifyContent:"space-between",alignItems:"center" }}>
            <div>
              <div style={{ fontFamily:"'Outfit',sans-serif",fontSize:13,color:"rgba(255,255,255,.5)",marginBottom:3 }}>
                Valve status
              </div>
              <div style={{ fontFamily:"'Outfit',sans-serif",fontSize:15,fontWeight:700,
                color: valveOpen ? "#86efac" : "rgba(255,255,255,.5)" }}>
                {valve ? (valveOpen ? "Open" : "Closed") : "—"}
              </div>
            </div>
            <button className="btn-primary" onClick={toggleValve} disabled={valveLoading||!valve}
              style={{ padding:"9px 20px",fontSize:13,
                background: valveOpen ? "#f87171" : C.amber,
                color: valveOpen ? "#fff" : C.dark }}>
              {valveLoading ? <Spinner size={14}/> : valveOpen ? "Close" : "Open"}
            </button>
          </div>
        </div>

        {/* Alerts */}
        <div className="card">
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18 }}>
            <h3 style={{ fontFamily:"'Playfair Display',serif",fontSize:18,fontWeight:700 }}>Recent alerts</h3>
            <button className="btn-ghost" style={{ fontSize:12,padding:"6px 12px" }}
              onClick={()=>api.markAllRead().then(refA)}>
              Mark all read
            </button>
          </div>
          {!alertList ? <Spinner /> : alertList.length === 0 ?
            <EmptyState icon={Bell} text="No alerts yet" /> :
            <div style={{ maxHeight:360, overflowY:"auto" }}>
              {alertList.map(a => (
                <div key={a.id} onClick={()=>api.markRead(a.id).then(refA)}
                  style={{ display:"flex",gap:12,padding:"12px 14px",borderRadius:11,marginBottom:8,
                    background: a.is_read ? "rgba(255,255,255,.02)" : "rgba(255,255,255,.06)",
                    border:`1px solid rgba(255,255,255,.06)`, cursor:"pointer",
                    transition:"background .2s" }}>
                  <div style={{ paddingTop:3, flexShrink:0 }}>
                    {a.severity==="critical" ? <AlertTriangle size={15} color="#f87171"/> :
                     a.severity==="warning"  ? <AlertTriangle size={15} color="#F1B24A"/> :
                                               <Bell size={15} color="#7dd3fc"/>}
                  </div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontFamily:"'Outfit',sans-serif",fontSize:13,fontWeight:600,
                      color:"rgba(255,255,255,.85)",marginBottom:4 }}>{a.title}</div>
                    <div style={{ fontFamily:"'Outfit',sans-serif",fontSize:12,
                      color:"rgba(255,255,255,.4)",lineHeight:1.5 }}>{a.message}</div>
                    <div style={{ marginTop:6,display:"flex",gap:8,alignItems:"center" }}>
                      <SeverityBadge severity={a.severity} />
                      <span style={{ fontFamily:"'Outfit',sans-serif",fontSize:11,color:"rgba(255,255,255,.25)" }}>
                        {new Date(a.created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          }
        </div>

        {/* Recommendations */}
        <div className="card" style={{ gridColumn:"1/-1" }}>
          <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18 }}>
            <h3 style={{ fontFamily:"'Playfair Display',serif",fontSize:18,fontWeight:700 }}>AI recommendations</h3>
            <div className="tag">Advisory engine</div>
          </div>
          {rl ? <Spinner /> : !recs?.length ?
            <EmptyState icon={ClipboardList} text="No recommendations generated yet. Trigger an analysis." /> :
            <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:12 }}>
              {recs.map(r => (
                <div key={r.id} style={{ background:"rgba(255,255,255,.04)", border:`1px solid rgba(255,255,255,.08)`,
                  borderRadius:12, padding:"16px 18px" }}>
                  <div style={{ display:"flex",justifyContent:"space-between",marginBottom:8,alignItems:"flex-start",gap:8 }}>
                    <span style={{ fontFamily:"'Outfit',sans-serif",fontSize:14,fontWeight:600,
                      color:"rgba(255,255,255,.85)",lineHeight:1.4 }}>{r.title}</span>
                    {r.confidence && (
                      <span style={{ fontFamily:"'Outfit',sans-serif",fontSize:12,fontWeight:700,
                        color: r.confidence>0.8?C.light:C.amber, flexShrink:0,
                        background:"rgba(255,255,255,.05)",padding:"2px 8px",borderRadius:50 }}>
                        {Math.round(r.confidence*100)}%
                      </span>
                    )}
                  </div>
                  {r.detail && <p style={{ fontFamily:"'Outfit',sans-serif",fontSize:12,
                    color:"rgba(255,255,255,.4)",lineHeight:1.6,marginBottom:12 }}>{r.detail}</p>}
                  <div style={{ display:"flex",gap:8,alignItems:"center" }}>
                    <span style={{ fontFamily:"'Outfit',sans-serif",fontSize:11,
                      color:r.category==="irrigation"?C.light:r.category==="ph"?C.amber:"#c4b5fd",
                      background:"rgba(255,255,255,.05)",padding:"2px 10px",borderRadius:50,fontWeight:600 }}>
                      {r.category}
                    </span>
                    {!r.is_applied && (
                      <button className="btn-ghost" style={{ fontSize:11,padding:"4px 12px" }}
                        onClick={()=>api.applyRec(r.id)}>
                        Mark applied
                      </button>
                    )}
                    {r.is_applied && <span style={{ fontFamily:"'Outfit',sans-serif",fontSize:11,color:"#86efac" }}>✓ Applied</span>}
                  </div>
                </div>
              ))}
            </div>
          }
        </div>
      </div>
    </div>
  );
}

function ReportsPanel({ deviceId }) {
  const { data: reps, loading, refetch } = useApi(() => api.reports(deviceId), [deviceId]);
  const [generating, setGen] = useState(false);
  const [repType, setRepType] = useState("daily");

  async function gen() {
    setGen(true);
    try { await api.generateReport(deviceId, repType); refetch(); }
    catch(e) { alert(e.message); }
    finally { setGen(false); }
  }

  return (
    <div style={{ padding:"24px 0" }}>
      <div style={{ display:"flex",gap:12,marginBottom:24,flexWrap:"wrap",alignItems:"center" }}>
        <div style={{ display:"flex",gap:6 }}>
          {["daily","weekly","monthly"].map(t=>(
            <button key={t} className={`tab-btn ${repType===t?"active":""}`}
              onClick={()=>setRepType(t)} style={{ textTransform:"capitalize" }}>{t}</button>
          ))}
        </div>
        <button className="btn-primary" onClick={gen} disabled={generating} style={{ padding:"9px 20px",fontSize:13 }}>
          {generating ? <Spinner size={14}/> : <><FileText size={14}/>Generate report</>}
        </button>
      </div>
      {loading ? <Spinner /> : !reps?.length ? <EmptyState icon={FileText} text="No reports yet. Generate one above." /> :
        <div style={{ display:"flex",flexDirection:"column",gap:12 }}>
          {reps.map(r=>(
            <div key={r.id} className="card" style={{ padding:"20px 24px" }}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8 }}>
                <div style={{ fontFamily:"'Playfair Display',serif",fontSize:17,fontWeight:700 }}>
                  {r.report_type?.charAt(0).toUpperCase()+r.report_type?.slice(1)} Report
                </div>
                <span style={{ fontFamily:"'Outfit',sans-serif",fontSize:12,color:"rgba(255,255,255,.35)" }}>
                  {new Date(r.created_at).toLocaleDateString()}
                </span>
              </div>
              <p style={{ fontFamily:"'Outfit',sans-serif",fontSize:13,color:"rgba(255,255,255,.5)",lineHeight:1.7 }}>
                {r.summary}
              </p>
            </div>
          ))}
        </div>
      }
    </div>
  );
}

function DiseasePanel({ deviceId }) {
  const [file,    setFile]    = useState(null);
  const [preview, setPreview] = useState(null);
  const [result,  setResult]  = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);

  function onFile(e) {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f); setResult(null);
    setPreview(URL.createObjectURL(f));
  }

  async function detect() {
    if (!file) return;
    setLoading(true); setError(null);
    try {
      const res = await api.detectDisease(deviceId, file);
      setResult(res);
    } catch(e) { setError(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div style={{ padding:"24px 0", maxWidth:640 }}>
      <h2 style={{ fontFamily:"'Playfair Display',serif",fontSize:24,fontWeight:700,marginBottom:8 }}>
        Disease detection
      </h2>
      <p style={{ fontFamily:"'Outfit',sans-serif",fontSize:14,color:"rgba(255,255,255,.45)",marginBottom:24,lineHeight:1.7 }}>
        Upload a leaf photo — the CNN classifier detects 10 disease classes and the advisory engine generates treatment recommendations.
      </p>

      <label style={{ display:"block", border:"2px dashed rgba(157,200,141,.25)", borderRadius:18,
        padding:"40px 24px", textAlign:"center", cursor:"pointer",
        background:"rgba(255,255,255,.03)", transition:"border-color .2s",
        marginBottom:20 }}
        onMouseEnter={e=>e.currentTarget.style.borderColor="rgba(241,178,74,.4)"}
        onMouseLeave={e=>e.currentTarget.style.borderColor="rgba(157,200,141,.25)"}>
        <input type="file" accept="image/*" onChange={onFile} style={{ display:"none" }} />
        {preview ? (
          <img src={preview} alt="Leaf" style={{ maxHeight:220,borderRadius:12,objectFit:"cover" }} />
        ) : (
          <>
            <Leaf size={36} color={C.light} style={{ margin:"0 auto 12px",opacity:.6 }} />
            <div style={{ fontFamily:"'Outfit',sans-serif",fontSize:14,color:"rgba(255,255,255,.4)" }}>
              Click to upload a leaf photo<br/>
              <span style={{ fontSize:12,color:"rgba(255,255,255,.25)" }}>JPG, PNG, WEBP up to 10 MB</span>
            </div>
          </>
        )}
      </label>

      {file && (
        <button className="btn-primary" onClick={detect} disabled={loading}
          style={{ width:"100%",justifyContent:"center",fontSize:15,padding:"14px" }}>
          {loading ? <><Spinner size={16}/>Analysing…</> : <><Cpu size={16}/>Run disease detection</>}
        </button>
      )}

      {error && <div style={{ marginTop:16,background:"rgba(248,113,113,.1)",
        border:"1px solid rgba(248,113,113,.3)",borderRadius:10,padding:"12px 16px",
        fontFamily:"'Outfit',sans-serif",fontSize:13,color:"#f87171" }}>{error}</div>}

      {result && (
        <div className="card" style={{ marginTop:20 }}>
          <div style={{ display:"flex",justifyContent:"space-between",marginBottom:16 }}>
            <h3 style={{ fontFamily:"'Playfair Display',serif",fontSize:18,fontWeight:700 }}>Result</h3>
            <SeverityBadge severity={result.prediction.uncertain?"warning":"info"} />
          </div>
          <div style={{ fontFamily:"'Outfit',sans-serif",fontSize:20,fontWeight:700,marginBottom:6,
            color: result.prediction.predicted_class?.includes("healthy") ? "#86efac" : "#f87171" }}>
            {result.prediction.predicted_class?.replace(/_/g," ")}
          </div>
          <div style={{ display:"flex",alignItems:"center",gap:8,marginBottom:16 }}>
            <div style={{ flex:1,height:6,background:"rgba(255,255,255,.08)",borderRadius:3 }}>
              <div style={{ height:"100%",borderRadius:3,
                width:`${result.prediction.confidence}%`,
                background: result.prediction.confidence>80 ? C.light : C.amber }} />
            </div>
            <span style={{ fontFamily:"'Outfit',sans-serif",fontSize:14,fontWeight:700,color:C.amber,flexShrink:0 }}>
              {result.prediction.confidence?.toFixed(1)}%
            </span>
          </div>
          <p style={{ fontFamily:"'Outfit',sans-serif",fontSize:13,color:"rgba(255,255,255,.4)",lineHeight:1.7 }}>
            {result.message}
          </p>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// APP SHELL (sidebar + content)
// ─────────────────────────────────────────────
const NAV = [
  { key:"dashboard", icon:LayoutDashboard, label:"Dashboard"  },
  { key:"alerts",    icon:Bell,            label:"Alerts"     },
  { key:"reports",   icon:FileText,        label:"Reports"    },
  { key:"disease",   icon:Leaf,            label:"Disease AI" },
  { key:"settings",  icon:Settings,        label:"Settings"   },
];

function AppShell({ user, onLogout }) {
  const [page,     setPage]     = useState("dashboard");
  const [sideOpen, setSideOpen] = useState(true);
  const [wsAlerts, setWsAlerts] = useState([]);
  const [device,   setDevice]   = useState(DEFAULT_DEV);

  const wsConnected = useWebSocket(msg => {
    if (msg.type === "new_alert") {
      setWsAlerts(a => [msg, ...a].slice(0, 5));
    }
  });

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:C.ink }}>
      {/* Sidebar */}
      <aside style={{ width: sideOpen ? 220 : 68, flexShrink:0,
        background:`linear-gradient(180deg, ${C.dark}cc, ${C.ink} 100%)`,
        borderRight:"1px solid rgba(157,200,141,.1)",
        display:"flex",flexDirection:"column",
        transition:"width .25s", overflow:"hidden", padding:"0 10px" }}>
        {/* Logo */}
        <div style={{ height:70,display:"flex",alignItems:"center",gap:10,padding:"0 6px",
          borderBottom:"1px solid rgba(255,255,255,.06)",marginBottom:12 }}>
          <div style={{ width:36,height:36,borderRadius:11,flexShrink:0,
            background:`linear-gradient(135deg,${C.mid},${C.dark})`,
            border:`1.5px solid ${C.amber}30`,
            display:"flex",alignItems:"center",justifyContent:"center" }}>
            <Droplets size={18} color={C.amber}/>
          </div>
          {sideOpen && <span style={{ fontFamily:"'Playfair Display',serif",fontSize:19,fontWeight:900,whiteSpace:"nowrap" }}>
            Farm<span style={{color:C.amber}}>AI</span>
          </span>}
        </div>

        {/* Nav */}
        <nav style={{ flex:1 }}>
          {NAV.map(n=>(
            <button key={n.key} className={`sidebar-item ${page===n.key?"active":""}`}
              onClick={()=>setPage(n.key)} title={n.label}>
              <n.icon size={18} style={{ flexShrink:0 }}/>
              {sideOpen && <span>{n.label}</span>}
              {sideOpen && n.key==="alerts" && wsAlerts.length>0 && (
                <span style={{ marginLeft:"auto",background:"#f87171",color:"#fff",
                  fontSize:10,fontWeight:700,padding:"1px 6px",borderRadius:50 }}>
                  {wsAlerts.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* WS status + logout */}
        <div style={{ borderTop:"1px solid rgba(255,255,255,.06)",padding:"12px 6px" }}>
          {sideOpen && (
            <div className="ws-badge" style={{ color: wsConnected?"#86efac":"rgba(255,255,255,.3)",
              fontFamily:"'Outfit',sans-serif", marginBottom:10, paddingLeft:6 }}>
              <span className="pulse-dot" style={{ width:7,height:7,borderRadius:"50%",
                background:wsConnected?"#86efac":"rgba(255,255,255,.2)",display:"inline-block" }}/>
              {wsConnected ? "Live" : "Offline"}
            </div>
          )}
          <button className="sidebar-item" onClick={()=>{api.logout();onLogout();}} title="Sign out">
            <LogOut size={18} style={{flexShrink:0}}/>
            {sideOpen && "Sign out"}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ flex:1, overflow:"auto" }}>
        {/* Topbar */}
        <div style={{ height:70,borderBottom:"1px solid rgba(157,200,141,.08)",
          display:"flex",alignItems:"center",justifyContent:"space-between",
          padding:"0 28px",position:"sticky",top:0,zIndex:10,
          background:"rgba(13,43,38,.92)",backdropFilter:"blur(16px)" }}>
          <div style={{ display:"flex",alignItems:"center",gap:14 }}>
            <button onClick={()=>setSideOpen(!sideOpen)} className="btn-ghost" style={{ padding:"8px 10px" }}>
              <Menu size={18}/>
            </button>
            <div>
              <div style={{ fontFamily:"'Playfair Display',serif",fontSize:18,fontWeight:700 }}>
                {NAV.find(n=>n.key===page)?.label}
              </div>
              <div style={{ fontFamily:"'Outfit',sans-serif",fontSize:12,color:"rgba(255,255,255,.35)" }}>
                Device: {device}
              </div>
            </div>
          </div>
          <div style={{ display:"flex",alignItems:"center",gap:12 }}>
            <select value={device} onChange={e=>setDevice(e.target.value)}
              style={{ background:"rgba(255,255,255,.06)",border:"1px solid rgba(255,255,255,.1)",
                color:"#fff",fontFamily:"'Outfit',sans-serif",fontSize:13,
                padding:"8px 14px",borderRadius:10,outline:"none",cursor:"pointer" }}>
              <option value="esp32_field_01">ESP32 Field 01</option>
              <option value="esp32_field_02">ESP32 Field 02</option>
              <option value="esp32_greenhouse">Greenhouse</option>
            </select>
            <div style={{ display:"flex",alignItems:"center",gap:8,
              background:"rgba(255,255,255,.05)",border:"1px solid rgba(255,255,255,.08)",
              borderRadius:50,padding:"6px 14px" }}>
              <div style={{ width:28,height:28,borderRadius:"50%",
                background:`linear-gradient(135deg,${C.mid},${C.dark})`,
                display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700 }}>
                {user?.username?.[0]?.toUpperCase()}
              </div>
              <span style={{ fontFamily:"'Outfit',sans-serif",fontSize:13,fontWeight:500 }}>
                {user?.username}
              </span>
            </div>
          </div>
        </div>

        {/* Page content */}
        <div style={{ padding:"0 28px 40px" }}>
          {page==="dashboard" && <DashboardPanel deviceId={device}/>}
          {page==="alerts"    && <AlertsFullPage deviceId={device}/>}
          {page==="reports"   && <ReportsPanel   deviceId={device}/>}
          {page==="disease"   && <DiseasePanel   deviceId={device}/>}
          {page==="settings"  && <SettingsPanel  deviceId={device}/>}
        </div>
      </main>
    </div>
  );
}

function AlertsFullPage({ deviceId }) {
  const [filter, setFilter] = useState("all");
  const { data, loading, refetch } = useApi(
    () => api.alerts(filter==="unread", 50), [filter, deviceId], 8000
  );
  return (
    <div style={{ padding:"24px 0" }}>
      <div style={{ display:"flex",gap:8,marginBottom:20 }}>
        {["all","unread"].map(f=>(
          <button key={f} className={`tab-btn ${filter===f?"active":""}`}
            onClick={()=>setFilter(f)} style={{ textTransform:"capitalize" }}>{f}</button>
        ))}
        <button className="btn-ghost" style={{ marginLeft:"auto" }}
          onClick={()=>api.markAllRead().then(refetch)}>
          Mark all read
        </button>
      </div>
      {loading ? <Spinner/> : !data?.length ?
        <EmptyState icon={Bell} text="All clear — no alerts." /> :
        <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
          {data.map(a=>(
            <div key={a.id} className="card" style={{ padding:"16px 20px",
              opacity:a.is_read?0.6:1, cursor:"pointer" }}
              onClick={()=>api.markRead(a.id).then(refetch)}>
              <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6 }}>
                <div style={{ fontFamily:"'Outfit',sans-serif",fontSize:15,fontWeight:600 }}>{a.title}</div>
                <div style={{ display:"flex",gap:8,alignItems:"center",flexShrink:0,marginLeft:12 }}>
                  <SeverityBadge severity={a.severity}/>
                  {!a.is_read && <span style={{ width:7,height:7,borderRadius:"50%",background:"#f87171",display:"block" }}/>}
                </div>
              </div>
              <p style={{ fontFamily:"'Outfit',sans-serif",fontSize:13,color:"rgba(255,255,255,.45)",lineHeight:1.6,marginBottom:8 }}>
                {a.message}
              </p>
              <div style={{ fontFamily:"'Outfit',sans-serif",fontSize:11,color:"rgba(255,255,255,.25)" }}>
                {new Date(a.created_at).toLocaleString()} · {a.device_id}
              </div>
            </div>
          ))}
        </div>
      }
    </div>
  );
}

function SettingsPanel({ deviceId }) {
  return (
    <div style={{ padding:"24px 0", maxWidth:500 }}>
      <h2 style={{ fontFamily:"'Playfair Display',serif",fontSize:24,fontWeight:700,marginBottom:20 }}>Settings</h2>
      <div className="card" style={{ marginBottom:16 }}>
        <div style={{ fontFamily:"'Outfit',sans-serif",fontSize:13,fontWeight:600,color:"rgba(255,255,255,.4)",
          letterSpacing:".07em",textTransform:"uppercase",marginBottom:12 }}>Backend connection</div>
        <div style={{ fontFamily:"'Outfit',sans-serif",fontSize:14,color:C.light,marginBottom:4 }}>
          {BACKEND_URL}
        </div>
        <div style={{ fontFamily:"'Outfit',sans-serif",fontSize:12,color:"rgba(255,255,255,.35)" }}>
          Set VITE_API_URL in .env to change
        </div>
      </div>
      <div className="card">
        <div style={{ fontFamily:"'Outfit',sans-serif",fontSize:13,fontWeight:600,color:"rgba(255,255,255,.4)",
          letterSpacing:".07em",textTransform:"uppercase",marginBottom:12 }}>Trigger analysis</div>
        <p style={{ fontFamily:"'Outfit',sans-serif",fontSize:13,color:"rgba(255,255,255,.45)",marginBottom:14,lineHeight:1.7 }}>
          Manually run the AI advisory engine against the latest sensor reading for device <code style={{color:C.amber}}>{deviceId}</code>.
        </p>
        <button className="btn-primary" style={{ fontSize:13,padding:"10px 22px" }}
          onClick={()=>fetch(`${BACKEND_URL}/advisory/analyse/${deviceId}`,{
            method:"POST",headers:{Authorization:`Bearer ${api.token}`}
          }).then(()=>alert("Analysis triggered!")).catch(e=>alert(e.message))}>
          <Cpu size={15}/>Trigger advisory analysis
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// LANDING PAGE
// ─────────────────────────────────────────────
function LandingPage({ onSignIn }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(()=>{
    const fn=()=>setScrolled(window.scrollY>50);
    window.addEventListener("scroll",fn);
    return ()=>window.removeEventListener("scroll",fn);
  },[]);

  return (
    <div style={{ background:C.ink, color:C.white, fontFamily:"'Outfit',sans-serif" }}>

      {/* NAV */}
      <nav style={{ position:"fixed",top:0,left:0,right:0,zIndex:100,
        background: scrolled?"rgba(13,43,38,.93)":"transparent",
        backdropFilter: scrolled?"blur(20px)":"none",
        borderBottom: scrolled?"1px solid rgba(157,200,141,.1)":"1px solid transparent",
        transition:"all .3s", padding:"0 6%" }}>
        <div style={{ maxWidth:1200,margin:"0 auto",height:68,display:"flex",alignItems:"center",justifyContent:"space-between" }}>
          <div style={{ display:"flex",alignItems:"center",gap:10 }}>
            <div style={{ width:34,height:34,borderRadius:10,
              background:`linear-gradient(135deg,${C.mid},${C.dark})`,
              border:`1.5px solid ${C.amber}35`,
              display:"flex",alignItems:"center",justifyContent:"center" }}>
              <Droplets size={17} color={C.amber}/>
            </div>
            <span style={{ fontFamily:"'Playfair Display',serif",fontSize:20,fontWeight:900 }}>
              Farm<span style={{color:C.amber}}>AI</span>
            </span>
          </div>
          <div style={{ display:"flex",alignItems:"center",gap:32 }}>
            {["Features","How it works","Dashboard","Disease AI"].map(l=>(
              <a key={l} href="#" className="nav-link">{l}</a>
            ))}
          </div>
          <button className="btn-primary" onClick={onSignIn} style={{ fontSize:14,padding:"10px 24px" }}>
            <LogIn size={15}/>Open dashboard
          </button>
        </div>
      </nav>

      {/* HERO */}
      <section style={{ minHeight:"100vh",position:"relative",display:"flex",alignItems:"center",overflow:"hidden" }}>
        <div style={{ position:"absolute",inset:0,
          backgroundImage:`url('${IMAGES.hero}')`,
          backgroundSize:"cover",backgroundPosition:"center 40%",
          filter:"brightness(.3) saturate(1.3)" }}/>
        <div style={{ position:"absolute",inset:0,
          background:`linear-gradient(130deg,${C.ink}f0 40%,${C.dark}80 70%,transparent 100%)` }}/>
        <div className="float" style={{ position:"absolute",right:"5%",top:"10%",
          width:480,height:480,borderRadius:"50%",
          background:`radial-gradient(circle,${C.mid}18 0%,transparent 70%)`,
          border:`1px solid ${C.light}12`, pointerEvents:"none" }}/>

        <div style={{ position:"relative",zIndex:2,maxWidth:1200,margin:"0 auto",
          padding:"120px 6% 80px",width:"100%" }}>
          <div style={{ maxWidth:680 }}>
            <div className="fu" style={{ animationDelay:".1s",marginBottom:22 }}>
              <SectionLabel>ESP32 · FastAPI · TensorFlow</SectionLabel>
            </div>
            <h1 className="fu" style={{ fontFamily:"'Playfair Display',serif",
              fontSize:"clamp(44px,6.5vw,86px)",fontWeight:900,lineHeight:1.03,
              letterSpacing:"-.025em",animationDelay:".2s",marginBottom:28 }}>
              Grow smarter,<br/>
              <em style={{color:C.amber,fontStyle:"italic"}}>waste less</em><br/>water.
            </h1>
            <p className="fu" style={{ fontSize:18,color:"rgba(255,255,255,.58)",lineHeight:1.8,
              maxWidth:520,animationDelay:".35s",marginBottom:44 }}>
              Real-time soil monitoring meets AI-powered irrigation control. FarmAI connects your
              ESP32 sensors to a FastAPI backend that keeps your crops thriving — automatically.
            </p>
            <div className="fu" style={{ display:"flex",gap:14,flexWrap:"wrap",animationDelay:".5s" }}>
              <button className="btn-primary" onClick={onSignIn} style={{ fontSize:16,padding:"15px 34px" }}>
                Open dashboard <ChevronRight size={17}/>
              </button>
              <button className="btn-outline" style={{ fontSize:15,padding:"14px 28px" }}>
                View on GitHub
              </button>
            </div>
          </div>
        </div>

        {/* Floating sensor badges */}
        <div style={{ position:"absolute",right:"5%",bottom:"18%",zIndex:2,
          display:"flex",flexDirection:"column",gap:10 }}>
          {[
            {label:"Soil moisture",val:"68%",   color:C.light},
            {label:"pH level",    val:"6.4",    color:C.amber},
            {label:"Status",      val:"Auto",   color:"#86efac"},
          ].map(s=>(
            <div key={s.label} className="fi" style={{ animationDelay:".7s",
              background:"rgba(13,43,38,.8)",border:`1px solid ${s.color}30`,
              backdropFilter:"blur(12px)",borderRadius:12,padding:"10px 16px",
              display:"flex",alignItems:"center",gap:12,minWidth:180 }}>
              <span className="pulse-dot" style={{ width:8,height:8,borderRadius:"50%",
                background:s.color,display:"block",flexShrink:0 }}/>
              <span style={{ fontSize:12,color:"rgba(255,255,255,.45)",fontWeight:500 }}>{s.label}</span>
              <span style={{ fontSize:15,fontWeight:700,color:s.color,marginLeft:"auto" }}>{s.val}</span>
            </div>
          ))}
        </div>

        <div style={{ position:"absolute",bottom:32,left:"50%",transform:"translateX(-50%)",zIndex:3 }}>
          <div className="scroll-indicator"><div className="scroll-dot"/></div>
        </div>
      </section>

      {/* STATS */}
      <section style={{ background:C.dark,borderTop:`1px solid ${C.mid}25`,
        borderBottom:`1px solid ${C.mid}25`,padding:"32px 6%" }}>
        <div style={{ maxWidth:1200,margin:"0 auto",display:"grid",
          gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:20 }}>
          {[
            {icon:Droplets,  num:"94%",   label:"Water saved"},
            {icon:Zap,       num:"< 2s",  label:"Alert latency"},
            {icon:Leaf,      num:"10+",   label:"Disease classes"},
            {icon:Activity,  num:"24/7",  label:"Live monitoring"},
          ].map(s=>(
            <div key={s.label} style={{ textAlign:"center",padding:"8px 0" }}>
              <s.icon size={20} color={C.amber} style={{ margin:"0 auto 8px" }}/>
              <div style={{ fontFamily:"'Playfair Display',serif",fontSize:30,fontWeight:900 }}>{s.num}</div>
              <div style={{ fontSize:13,color:"rgba(255,255,255,.4)",fontWeight:500,marginTop:3 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES GRID */}
      <section style={{ padding:"96px 6%",background:C.ink }}>
        <div style={{ maxWidth:1200,margin:"0 auto" }}>
          <div style={{ textAlign:"center",marginBottom:60 }}>
            <SectionLabel>Platform features</SectionLabel>
            <h2 style={{ fontFamily:"'Playfair Display',serif",fontSize:"clamp(30px,4vw,50px)",
              fontWeight:900,marginTop:10,marginBottom:14 }}>Everything your farm needs</h2>
            <p style={{ fontSize:16,color:"rgba(255,255,255,.45)",maxWidth:480,margin:"0 auto",lineHeight:1.7 }}>
              From raw sensor data to AI-powered decisions — all in one cohesive platform.
            </p>
          </div>
          <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:20 }}>
            {[
              {icon:Activity,     color:C.light, title:"Real-time monitoring",   desc:"Live soil moisture, pH, temperature and humidity from ESP32 — sub-second refresh with time-series analytics."},
              {icon:Cpu,          color:C.amber, title:"AI advisory engine",     desc:"Rule-based + CNN analysis triggers automated irrigation, crop disease detection, and agronomist-grade recommendations."},
              {icon:Bell,         color:"#f87171",title:"Alerts & notifications",desc:"Critical thresholds trigger WebSocket dashboard alerts, SMTP email, and Twilio SMS with configurable severity levels."},
              {icon:ClipboardList,color:"#7dd3fc",title:"Reports & analytics",   desc:"Daily, weekly, and monthly summaries with aggregated moisture, pH, and irrigation event data — CSV & JSON ready."},
              {icon:Wifi,         color:C.light, title:"Edge device control",    desc:"Open or close valves remotely. ESP32 polls for commands every 10 s. Full cron-schedule support for automation."},
              {icon:ShieldCheck,  color:C.amber, title:"Secure by default",      desc:"JWT auth, bcrypt passwords, CORS-controlled endpoints. SQLite for dev, swap to PostgreSQL with one env variable."},
            ].map((f,i)=>(
              <div key={f.title} className="feature-card" style={{ animationDelay:`${i*.1}s` }}>
                <div style={{ width:52,height:52,borderRadius:14,background:`${f.color}15`,
                  border:`1px solid ${f.color}28`,display:"flex",alignItems:"center",
                  justifyContent:"center",marginBottom:20 }}>
                  <f.icon size={23} color={f.color}/>
                </div>
                <h3 style={{ fontFamily:"'Playfair Display',serif",fontSize:19,fontWeight:700,
                  marginBottom:10 }}>{f.title}</h3>
                <p style={{ fontSize:14,color:"rgba(255,255,255,.48)",lineHeight:1.75 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HERO IMAGE 2 + CTA */}
      <section style={{ position:"relative",minHeight:500,overflow:"hidden",
        display:"flex",alignItems:"center" }}>
        <div style={{ position:"absolute",inset:0,
          backgroundImage:`url('${IMAGES.hero2}')`,
          backgroundSize:"cover",backgroundPosition:"center",
          filter:"brightness(.25) saturate(1.4)" }}/>
        <div style={{ position:"absolute",inset:0,
          background:`linear-gradient(90deg,${C.ink}f0 50%,transparent 100%)` }}/>
        <div style={{ position:"relative",zIndex:2,maxWidth:1200,margin:"0 auto",
          padding:"80px 6%",width:"100%" }}>
          <div style={{ maxWidth:560 }}>
            <SectionLabel>Open dashboard</SectionLabel>
            <h2 style={{ fontFamily:"'Playfair Display',serif",
              fontSize:"clamp(28px,4vw,52px)",fontWeight:900,margin:"16px 0 18px",lineHeight:1.1 }}>
              Ready to irrigate<br/>smarter?
            </h2>
            <p style={{ fontSize:16,color:"rgba(255,255,255,.5)",lineHeight:1.8,marginBottom:36 }}>
              Spin up the FastAPI backend, connect your ESP32, and open the dashboard in one minute.
            </p>
            <button className="btn-primary" onClick={onSignIn}
              style={{ fontSize:16,padding:"16px 36px" }}>
              Get started <ChevronRight size={18}/>
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ background:C.ink,borderTop:"1px solid rgba(157,200,141,.08)",padding:"48px 6%" }}>
        <div style={{ maxWidth:1200,margin:"0 auto",display:"grid",
          gridTemplateColumns:"2fr 1fr 1fr 1fr",gap:40 }}>
          <div>
            <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:14 }}>
              <div style={{ width:30,height:30,borderRadius:8,
                background:`linear-gradient(135deg,${C.mid},${C.dark})`,
                border:`1px solid ${C.light}25`,
                display:"flex",alignItems:"center",justifyContent:"center" }}>
                <Droplets size={15} color={C.amber}/>
              </div>
              <span style={{ fontFamily:"'Playfair Display',serif",fontSize:17,fontWeight:700 }}>
                Farm<span style={{color:C.amber}}>AI</span>
              </span>
            </div>
            <p style={{ fontSize:13,color:"rgba(255,255,255,.3)",lineHeight:1.7,maxWidth:220 }}>
              Precision irrigation powered by ESP32, FastAPI, and TensorFlow CNN.
            </p>
          </div>
          {[
            {title:"Product",    links:["Dashboard","Monitoring","AI Engine","Alerts"]},
            {title:"Developers", links:["API docs","predict.py","Backend","GitHub"]},
            {title:"Company",    links:["About","Blog","Contact","Privacy"]},
          ].map(col=>(
            <div key={col.title}>
              <div style={{ fontSize:11,fontWeight:700,color:"rgba(255,255,255,.25)",
                letterSpacing:".1em",textTransform:"uppercase",marginBottom:14 }}>{col.title}</div>
              {col.links.map(l=>(
                <a key={l} href="#" style={{ display:"block",color:"rgba(255,255,255,.4)",
                  fontSize:14,textDecoration:"none",marginBottom:9,transition:"color .2s" }}
                  onMouseEnter={e=>e.target.style.color=C.amber}
                  onMouseLeave={e=>e.target.style.color="rgba(255,255,255,.4)"}>{l}</a>
              ))}
            </div>
          ))}
        </div>
        <div style={{ maxWidth:1200,margin:"32px auto 0",paddingTop:20,
          borderTop:"1px solid rgba(255,255,255,.05)",
          display:"flex",justifyContent:"space-between",alignItems:"center" }}>
          <span style={{ fontSize:12,color:"rgba(255,255,255,.2)" }}>
            © 2025 FarmAI · Purity Kerubo & Boaz Argut
          </span>
          <span style={{ fontSize:11,color:"rgba(255,255,255,.15)" }}>
            FastAPI · TensorFlow · ESP32 · React
          </span>
        </div>
      </footer>
    </div>
  );
}

// ─────────────────────────────────────────────
// ROOT
// ─────────────────────────────────────────────
export default function FarmAIApp() {
  const [view, setView] = useState("landing");  // landing | login | app
  const [user, setUser] = useState(null);

  // Check for existing token on load
  useEffect(()=>{
    if (api.token) {
      api.me().then(me=>{ setUser(me); setView("app"); }).catch(()=>api.logout());
    }
  },[]);

  return (
    <>
      <style>{CSS}</style>
      {view==="landing" && (
        <LandingPage onSignIn={()=>setView("login")}/>
      )}
      {view==="login" && (
        <LoginScreen onLogin={me=>{ setUser(me); setView("app"); }}/>
      )}
      {view==="app" && user && (
        <AppShell user={user} onLogout={()=>{ setUser(null); setView("landing"); }}/>
      )}
    </>
  );
}
