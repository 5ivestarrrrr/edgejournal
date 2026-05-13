import { useState, useEffect, useRef, useMemo } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";

// ─── localStorage helpers ───────────────────────────────────────────────────
const LS = {
  get: (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

// ─── Initial data ────────────────────────────────────────────────────────────
const DEFAULT_MODELS = ["ICT Model", "SMC Breakout", "VWAP Reversion", "Opening Range"];
const DEFAULT_RISK = ["Stop loss placed at structure", "Risk ≤ 1% per trade", "Position sized correctly", "No chasing entries"];
const DEFAULT_CHECKLIST = ["Bias confirmed on HTF", "Killzone active", "Liquidity swept", "Entry at POI", "R:R ≥ 2:1"];

// ─── Icons ───────────────────────────────────────────────────────────────────
const Icon = ({ name, size = 18, style = {} }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" style={style}>
    {name === "dashboard" && <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>}
    {name === "plan" && <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></>}
    {name === "journal" && <><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></>}
    {name === "reflect" && <><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></>}
    {name === "system" && <><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M4.93 4.93a10 10 0 0 0 0 14.14"/></>}
    {name === "chevron-left" && <polyline points="15 18 9 12 15 6"/>}
    {name === "chevron-right" && <polyline points="9 18 15 12 9 6"/>}
    {name === "chevron-down" && <polyline points="6 9 12 15 18 9"/>}
    {name === "chevron-up" && <polyline points="18 15 12 9 6 15"/>}
    {name === "plus" && <><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></>}
    {name === "edit" && <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></>}
    {name === "trash" && <><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></>}
    {name === "x" && <><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></>}
    {name === "expand" && <><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></>}
    {name === "upload" && <><polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/></>}
    {name === "download" && <><polyline points="8 17 12 21 16 17"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.88 18.09A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.29"/></>}
    {name === "image" && <><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></>}
    {name === "user" && <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></>}
    {name === "check" && <polyline points="20 6 9 17 4 12"/>}
    {name === "eye" && <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>}
  </svg>
);

// ─── Lightbox ─────────────────────────────────────────────────────────────────
function Lightbox({ src, onClose }) {
  useEffect(() => {
    const h = e => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  if (!src) return null;
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "#000", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", cursor: "zoom-out" }}>
      <img src={src} style={{ maxWidth: "100vw", maxHeight: "100vh", objectFit: "contain" }} alt="fullscreen" />
      <button onClick={onClose} style={{ position: "absolute", top: 16, right: 16, background: "rgba(255,255,255,0.15)", border: "none", color: "#fff", borderRadius: "50%", width: 40, height: 40, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><Icon name="x" size={20} /></button>
    </div>
  );
}

// ─── Slide Panel ──────────────────────────────────────────────────────────────
function SlidePanel({ open, onClose, title, width = 520, children }) {
  return (
    <>
      {open && <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 100 }} />}
      <div style={{
        position: "fixed", top: 0, right: 0, height: "100vh", width, background: "#111318",
        borderLeft: "1px solid rgba(255,255,255,0.08)", zIndex: 101, overflowY: "auto",
        transform: open ? "translateX(0)" : "translateX(100%)", transition: "transform 0.3s cubic-bezier(.4,0,.2,1)",
        display: "flex", flexDirection: "column"
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 24px", borderBottom: "1px solid rgba(255,255,255,0.08)", flexShrink: 0 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "#fff", fontFamily: "'Roboto Mono', monospace" }}>{title}</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#888", cursor: "pointer", padding: 4 }}><Icon name="x" size={20} /></button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: "24px" }}>{children}</div>
      </div>
    </>
  );
}

// ─── Form helpers ─────────────────────────────────────────────────────────────
const Label = ({ children }) => <div style={{ fontSize: 11, fontWeight: 600, color: "#888", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6, fontFamily: "'Roboto Mono', monospace" }}>{children}</div>;

const Input = ({ style = {}, ...props }) => (
  <input {...props} style={{ width: "100%", background: "#1a1d23", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6, color: "#fff", padding: "9px 12px", fontSize: 13, fontFamily: "'Roboto Mono', monospace", boxSizing: "border-box", outline: "none", ...style }} />
);

const Select = ({ children, style = {}, ...props }) => (
  <select {...props} style={{ width: "100%", background: "#1a1d23", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6, color: "#fff", padding: "9px 12px", fontSize: 13, fontFamily: "'Roboto Mono', monospace", boxSizing: "border-box", outline: "none", ...style }}>
    {children}
  </select>
);

const Textarea = ({ style = {}, ...props }) => (
  <textarea {...props} style={{ width: "100%", background: "#1a1d23", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6, color: "#fff", padding: "9px 12px", fontSize: 13, fontFamily: "'Roboto Mono', monospace", boxSizing: "border-box", outline: "none", resize: "vertical", minHeight: 80, ...style }} />
);

const Btn = ({ children, onClick, variant = "primary", style = {}, ...props }) => {
  const base = {
    primary: { background: "#fff", color: "#000", border: "none" },
    secondary: { background: "transparent", color: "#fff", border: "1px solid rgba(255,255,255,0.2)" },
    danger: { background: "transparent", color: "#ef4444", border: "1px solid #ef4444" },
  }[variant];
  return <button onClick={onClick} {...props} style={{ ...base, padding: "9px 16px", borderRadius: 6, fontSize: 13, fontFamily: "'Roboto Mono', monospace", fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6, ...style }}>{children}</button>;
};

const Field = ({ label, children }) => (
  <div style={{ marginBottom: 18 }}>
    <Label>{label}</Label>
    {children}
  </div>
);

// ─── Image upload helper ──────────────────────────────────────────────────────
function ImageUpload({ value, onChange, label = "Screenshot" }) {
  const ref = useRef();
  const handleFile = e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => onChange(ev.target.result);
    reader.readAsDataURL(file);
  };
  return (
    <Field label={label}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <Btn variant="secondary" onClick={() => ref.current.click()} style={{ flex: 1 }}>
          <Icon name="upload" size={14} /> {value ? "Change Image" : "Upload Image"}
        </Btn>
        {value && <Btn variant="danger" onClick={() => onChange(null)} style={{ padding: "9px 12px" }}><Icon name="x" size={14} /></Btn>}
      </div>
      <input ref={ref} type="file" accept="image/*" style={{ display: "none" }} onChange={handleFile} />
      {value && <img src={value} alt="preview" style={{ marginTop: 8, width: "100%", maxHeight: 160, objectFit: "cover", borderRadius: 6, border: "1px solid rgba(255,255,255,0.1)", cursor: "zoom-in" }} />}
    </Field>
  );
}

// ─── Stat card ────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, color }) => (
  <div style={{ background: "#1a1d23", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: "14px 16px", minWidth: 0 }}>
    <div style={{ fontSize: 10, color: "#888", fontFamily: "'Roboto Mono', monospace", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8 }}>{label}</div>
    <div style={{ fontSize: 20, fontWeight: 700, color: color || "#fff", fontFamily: "'Roboto Mono', monospace" }}>{value}</div>
  </div>
);

// ─── Tag ─────────────────────────────────────────────────────────────────────
const Tag = ({ result }) => {
  const map = { Win: { bg: "rgba(34,197,94,0.15)", color: "#22c55e" }, Loss: { bg: "rgba(239,68,68,0.15)", color: "#ef4444" }, BE: { bg: "rgba(148,163,184,0.15)", color: "#94a3b8" } };
  const s = map[result] || map.BE;
  return <span style={{ background: s.bg, color: s.color, borderRadius: 4, padding: "2px 8px", fontSize: 11, fontFamily: "'Roboto Mono', monospace", fontWeight: 700 }}>{result}</span>;
};

// ─── pnl color helper ─────────────────────────────────────────────────────────
const pnlColor = v => v > 0 ? "#22c55e" : v < 0 ? "#ef4444" : "#94a3b8";
const fmt = (v, prefix = "$") => `${v >= 0 ? "" : "-"}${prefix}${Math.abs(v).toFixed(2)}`;

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
function Dashboard({ trades, accountName, setAccountName }) {
  const [editingName, setEditingName] = useState(false);
  const [nameVal, setNameVal] = useState(accountName);

  const stats = useMemo(() => {
    if (!trades.length) return {};
    const wins = trades.filter(t => t.result === "Win");
    const losses = trades.filter(t => t.result === "Loss");
    const netPnl = trades.reduce((s, t) => s + (parseFloat(t.netPnl) || 0), 0);
    const winPct = trades.length ? (wins.length / trades.length * 100).toFixed(1) : 0;
    const avgWin = wins.length ? wins.reduce((s, t) => s + (parseFloat(t.netPnl) || 0), 0) / wins.length : 0;
    const avgLoss = losses.length ? Math.abs(losses.reduce((s, t) => s + (parseFloat(t.netPnl) || 0), 0) / losses.length) : 0;
    const best = trades.reduce((b, t) => (parseFloat(t.netPnl) || 0) > b ? (parseFloat(t.netPnl) || 0) : b, -Infinity);
    const profitFactor = avgLoss > 0 ? (avgWin * wins.length / (avgLoss * losses.length)).toFixed(2) : "∞";
    const avgRR = trades.filter(t => t.rr).length ? (trades.reduce((s, t) => s + (parseFloat(t.rr) || 0), 0) / trades.filter(t => t.rr).length).toFixed(2) : "N/A";

    // Daily win%
    const byDay = {};
    trades.forEach(t => { if (!byDay[t.date]) byDay[t.date] = 0; byDay[t.date] += parseFloat(t.netPnl) || 0; });
    const days = Object.values(byDay);
    const winDays = days.filter(d => d > 0).length;
    const dailyWinPct = days.length ? (winDays / days.length * 100).toFixed(1) : 0;

    // Streak
    const sorted = [...trades].sort((a, b) => new Date(b.date) - new Date(a.date));
    let streak = 0, streakType = sorted[0]?.result;
    for (const t of sorted) { if (t.result === streakType) streak++; else break; }

    return { netPnl, winPct, dailyWinPct, avgRR, profitFactor, total: trades.length, avgWin, avgLoss, best, streak: `${streak} ${streakType}`, byDay };
  }, [trades]);

  // Equity curve
  const equityData = useMemo(() => {
    const sorted = [...trades].sort((a, b) => new Date(a.date) - new Date(b.date));
    let cum = 0;
    return sorted.map(t => { cum += parseFloat(t.netPnl) || 0; return { date: t.date, equity: parseFloat(cum.toFixed(2)) }; });
  }, [trades]);

  // Calendar heatmap
  const calendarData = useMemo(() => {
    const map = {};
    trades.forEach(t => { if (!map[t.date]) map[t.date] = 0; map[t.date] += parseFloat(t.netPnl) || 0; });
    return map;
  }, [trades]);

  // Pie chart - trade breakdown
  const pieData = useMemo(() => {
    const wins = trades.filter(t => t.result === "Win").length;
    const losses = trades.filter(t => t.result === "Loss").length;
    const be = trades.filter(t => t.result === "BE").length;
    return [{ name: "Win", value: wins }, { name: "Loss", value: losses }, { name: "BE", value: be }].filter(d => d.value > 0);
  }, [trades]);

  // Model performance
  const modelPerf = useMemo(() => {
    const map = {};
    trades.forEach(t => {
      if (!t.model) return;
      if (!map[t.model]) map[t.model] = { trades: 0, wins: 0, pnl: 0 };
      map[t.model].trades++;
      if (t.result === "Win") map[t.model].wins++;
      map[t.model].pnl += parseFloat(t.netPnl) || 0;
    });
    return Object.entries(map).map(([model, d]) => ({ model, ...d, winPct: (d.wins / d.trades * 100).toFixed(0) }));
  }, [trades]);

  // Calendar grid for current month
  const now = new Date();
  const calYear = now.getFullYear(), calMonth = now.getMonth();
  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const monthName = now.toLocaleString("default", { month: "long" });

  const PIE_COLORS = ["#22c55e", "#ef4444", "#94a3b8"];

  return (
    <div style={{ padding: 24, fontFamily: "'Roboto Mono', monospace" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "#fff" }}>Dashboard</h1>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {editingName ? (
            <>
              <input value={nameVal} onChange={e => setNameVal(e.target.value)} style={{ background: "#1a1d23", border: "1px solid rgba(255,255,255,0.2)", borderRadius: 6, color: "#fff", padding: "6px 10px", fontSize: 13, fontFamily: "'Roboto Mono', monospace", outline: "none" }} />
              <Btn onClick={() => { setAccountName(nameVal); setEditingName(false); }}>Save</Btn>
            </>
          ) : (
            <button onClick={() => { setNameVal(accountName); setEditingName(true); }} style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6, color: "#ccc", padding: "6px 12px", fontSize: 13, fontFamily: "'Roboto Mono', monospace", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
              <Icon name="user" size={14} /> {accountName}
            </button>
          )}
        </div>
      </div>

      {/* Stats Row 1 */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12, marginBottom: 12 }}>
        <StatCard label="Net P&L" value={fmt(stats.netPnl || 0)} color={pnlColor(stats.netPnl || 0)} />
        <StatCard label="Trade Win%" value={`${stats.winPct || 0}%`} />
        <StatCard label="Daily Win%" value={`${stats.dailyWinPct || 0}%`} />
        <StatCard label="Avg R:R" value={stats.avgRR || "N/A"} />
        <StatCard label="Profit Factor" value={stats.profitFactor || "N/A"} />
      </div>

      {/* Stats Row 2 */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12, marginBottom: 24 }}>
        <StatCard label="Total Trades" value={stats.total || 0} />
        <StatCard label="Avg Win" value={fmt(stats.avgWin || 0)} color="#22c55e" />
        <StatCard label="Avg Loss" value={fmt(stats.avgLoss || 0)} color="#ef4444" />
        <StatCard label="Best Trade" value={fmt(stats.best === -Infinity ? 0 : (stats.best || 0))} color="#22c55e" />
        <StatCard label="Streak" value={stats.streak || "—"} />
      </div>

      {/* Equity Curve */}
      <div style={{ background: "#1a1d23", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 20, marginBottom: 24 }}>
        <div style={{ fontSize: 12, color: "#888", marginBottom: 16, textTransform: "uppercase", letterSpacing: "0.08em" }}>Equity Curve</div>
        {equityData.length > 0 ? (
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={equityData}>
              <defs>
                <linearGradient id="eq" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" stroke="#444" tick={{ fill: "#666", fontSize: 10, fontFamily: "'Roboto Mono', monospace" }} />
              <YAxis stroke="#444" tick={{ fill: "#666", fontSize: 10, fontFamily: "'Roboto Mono', monospace" }} tickFormatter={v => `$${v}`} />
              <Tooltip contentStyle={{ background: "#1a1d23", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6, fontFamily: "'Roboto Mono', monospace", fontSize: 12 }} labelStyle={{ color: "#888" }} itemStyle={{ color: "#22c55e" }} formatter={v => [`$${v}`, "Equity"]} />
              <Area type="monotone" dataKey="equity" stroke="#22c55e" strokeWidth={2} fill="url(#eq)" />
            </AreaChart>
          </ResponsiveContainer>
        ) : <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", color: "#444", fontSize: 13 }}>No trade data yet</div>}
      </div>

      {/* Monthly Calendar Heatmap */}
      <div style={{ background: "#1a1d23", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 20, marginBottom: 24 }}>
        <div style={{ fontSize: 12, color: "#888", marginBottom: 16, textTransform: "uppercase", letterSpacing: "0.08em" }}>{monthName} {calYear} — Daily P&L</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
          {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d => (
            <div key={d} style={{ textAlign: "center", fontSize: 10, color: "#666", paddingBottom: 6 }}>{d}</div>
          ))}
          {Array.from({ length: firstDay }).map((_, i) => <div key={`e${i}`} />)}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const pnl = calendarData[dateStr];
            const bg = pnl > 0 ? `rgba(34,197,94,${Math.min(0.8, 0.2 + pnl / 500)})` : pnl < 0 ? `rgba(239,68,68,${Math.min(0.8, 0.2 + Math.abs(pnl) / 500)})` : "rgba(255,255,255,0.04)";
            return (
              <div key={day} style={{ background: bg, borderRadius: 4, padding: "8px 4px", textAlign: "center", border: "1px solid rgba(255,255,255,0.05)" }}>
                <div style={{ fontSize: 11, color: pnl !== undefined ? "#fff" : "#555", fontWeight: pnl !== undefined ? 700 : 400 }}>{day}</div>
                {pnl !== undefined && <div style={{ fontSize: 9, color: pnl > 0 ? "#86efac" : "#fca5a5", marginTop: 2 }}>{pnl > 0 ? "+" : ""}{pnl.toFixed(0)}</div>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Pie + Account Summary */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
        <div style={{ background: "#1a1d23", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 20 }}>
          <div style={{ fontSize: 12, color: "#888", marginBottom: 16, textTransform: "uppercase", letterSpacing: "0.08em" }}>Trade Breakdown</div>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "#1a1d23", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6, fontFamily: "'Roboto Mono', monospace", fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <div style={{ height: 180, display: "flex", alignItems: "center", justifyContent: "center", color: "#444", fontSize: 13 }}>No data</div>}
        </div>
        <div style={{ background: "#1a1d23", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 20 }}>
          <div style={{ fontSize: 12, color: "#888", marginBottom: 16, textTransform: "uppercase", letterSpacing: "0.08em" }}>Account Summary</div>
          {[
            { label: "Total Wins", value: trades.filter(t => t.result === "Win").length, color: "#22c55e" },
            { label: "Total Losses", value: trades.filter(t => t.result === "Loss").length, color: "#ef4444" },
            { label: "Breakeven", value: trades.filter(t => t.result === "BE").length, color: "#94a3b8" },
            { label: "Gross Profit", value: fmt(trades.filter(t => parseFloat(t.netPnl) > 0).reduce((s, t) => s + parseFloat(t.netPnl), 0)), color: "#22c55e" },
            { label: "Gross Loss", value: fmt(Math.abs(trades.filter(t => parseFloat(t.netPnl) < 0).reduce((s, t) => s + parseFloat(t.netPnl), 0))), color: "#ef4444" },
          ].map(r => (
            <div key={r.label} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.05)", fontSize: 13 }}>
              <span style={{ color: "#888" }}>{r.label}</span>
              <span style={{ color: r.color || "#fff", fontWeight: 700 }}>{r.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Model Performance */}
      <div style={{ background: "#1a1d23", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 20 }}>
        <div style={{ fontSize: 12, color: "#888", marginBottom: 16, textTransform: "uppercase", letterSpacing: "0.08em" }}>Model Performance</div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, fontFamily: "'Roboto Mono', monospace" }}>
          <thead>
            <tr>{["Model","Trades","Win%","Net P&L"].map(h => <th key={h} style={{ textAlign: "left", padding: "8px 12px", color: "#666", fontWeight: 600, borderBottom: "1px solid rgba(255,255,255,0.08)" }}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {modelPerf.length === 0 ? (
              <tr><td colSpan={4} style={{ padding: "20px 12px", color: "#444", textAlign: "center" }}>No data yet</td></tr>
            ) : modelPerf.map(r => (
              <tr key={r.model}>
                <td style={{ padding: "10px 12px", color: "#fff", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>{r.model}</td>
                <td style={{ padding: "10px 12px", color: "#ccc", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>{r.trades}</td>
                <td style={{ padding: "10px 12px", color: "#ccc", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>{r.winPct}%</td>
                <td style={{ padding: "10px 12px", color: pnlColor(r.pnl), fontWeight: 700, borderBottom: "1px solid rgba(255,255,255,0.04)" }}>{fmt(r.pnl)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── PRE-MARKET PLAN ──────────────────────────────────────────────────────────
function PreMarketPlan({ plans, setPlans, lightbox, setLightbox }) {
  const [panelOpen, setPanelOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [expanded, setExpanded] = useState({});
  const empty = { date: "", bias: "Bullish", events: "", targets: "", gamePlan: "", notes: "", dailyChart: null, intradayChart: null };
  const [form, setForm] = useState(empty);

  const openNew = () => { setForm(empty); setEditing(null); setPanelOpen(true); };
  const openEdit = p => { setForm({ ...p }); setEditing(p.id); setPanelOpen(true); };
  const save = () => {
    if (editing) setPlans(plans.map(p => p.id === editing ? { ...form, id: editing } : p));
    else setPlans([{ ...form, id: uid() }, ...plans]);
    setPanelOpen(false);
  };
  const del = id => setPlans(plans.filter(p => p.id !== id));
  const toggle = id => setExpanded(e => ({ ...e, [id]: !e[id] }));
  const f = k => e => setForm(v => ({ ...v, [k]: e.target?.value ?? e }));

  const BIAS_COLORS = { Bullish: "#22c55e", Bearish: "#ef4444", Neutral: "#94a3b8" };

  return (
    <div style={{ padding: 24, fontFamily: "'Roboto Mono', monospace" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "#fff" }}>Pre-Market Plan</h1>
        <Btn onClick={openNew}><Icon name="plus" size={14} /> New Plan</Btn>
      </div>

      {plans.length === 0 && <div style={{ color: "#444", textAlign: "center", padding: 60, fontSize: 14 }}>No plans yet. Create your first pre-market plan.</div>}

      {plans.map(p => (
        <div key={p.id} style={{ background: "#1a1d23", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, marginBottom: 12, overflow: "hidden" }}>
          <div onClick={() => toggle(p.id)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 18px", cursor: "pointer" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ fontSize: 14, color: "#fff", fontWeight: 600 }}>{p.date || "No date"}</span>
              <span style={{ fontSize: 12, color: BIAS_COLORS[p.bias] || "#94a3b8", fontWeight: 700 }}>{p.bias}</span>
              {p.targets && <span style={{ fontSize: 12, color: "#888", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>↑ {p.targets}</span>}
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button onClick={e => { e.stopPropagation(); openEdit(p); }} style={{ background: "none", border: "none", color: "#888", cursor: "pointer", padding: 4 }}><Icon name="edit" size={15} /></button>
              <button onClick={e => { e.stopPropagation(); del(p.id); }} style={{ background: "none", border: "none", color: "#666", cursor: "pointer", padding: 4 }}><Icon name="trash" size={15} /></button>
              <Icon name={expanded[p.id] ? "chevron-up" : "chevron-down"} size={16} style={{ color: "#666" }} />
            </div>
          </div>
          {expanded[p.id] && (
            <div style={{ padding: "0 18px 18px", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
              {p.events && <div style={{ marginTop: 12 }}><span style={{ color: "#888", fontSize: 11 }}>EVENTS: </span><span style={{ color: "#ccc", fontSize: 13 }}>{p.events}</span></div>}
              {p.gamePlan && <div style={{ marginTop: 8 }}><span style={{ color: "#888", fontSize: 11 }}>GAME PLAN: </span><span style={{ color: "#ccc", fontSize: 13 }}>{p.gamePlan}</span></div>}
              {p.notes && <div style={{ marginTop: 8 }}><span style={{ color: "#888", fontSize: 11 }}>NOTES: </span><span style={{ color: "#ccc", fontSize: 13 }}>{p.notes}</span></div>}
              <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
                {p.dailyChart && <img onClick={() => setLightbox(p.dailyChart)} src={p.dailyChart} alt="Daily" style={{ height: 100, borderRadius: 4, border: "1px solid rgba(255,255,255,0.1)", cursor: "zoom-in", objectFit: "cover" }} />}
                {p.intradayChart && <img onClick={() => setLightbox(p.intradayChart)} src={p.intradayChart} alt="Intraday" style={{ height: 100, borderRadius: 4, border: "1px solid rgba(255,255,255,0.1)", cursor: "zoom-in", objectFit: "cover" }} />}
              </div>
            </div>
          )}
        </div>
      ))}

      <SlidePanel open={panelOpen} onClose={() => setPanelOpen(false)} title={editing ? "Edit Plan" : "New Pre-Market Plan"}>
        <Field label="Date"><Input type="date" value={form.date} onChange={f("date")} /></Field>
        <Field label="Bias">
          <Select value={form.bias} onChange={f("bias")}>
            <option>Bullish</option><option>Bearish</option><option>Neutral</option>
          </Select>
        </Field>
        <Field label="Economic Calendar Events"><Textarea value={form.events} onChange={f("events")} placeholder="CPI, FOMC, NFP..." /></Field>
        <Field label="Targets"><Input value={form.targets} onChange={f("targets")} placeholder="4500, 4520, 4485..." /></Field>
        <Field label="Game Plan"><Textarea value={form.gamePlan} onChange={f("gamePlan")} style={{ minHeight: 100 }} /></Field>
        <Field label="Additional Notes"><Textarea value={form.notes} onChange={f("notes")} /></Field>
        <ImageUpload value={form.dailyChart} onChange={v => setForm(x => ({ ...x, dailyChart: v }))} label="Daily Chart Screenshot" />
        <ImageUpload value={form.intradayChart} onChange={v => setForm(x => ({ ...x, intradayChart: v }))} label="Intraday Chart Screenshot" />
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <Btn onClick={save} style={{ flex: 1 }}><Icon name="check" size={14} /> {editing ? "Update Plan" : "Save Plan"}</Btn>
          <Btn variant="secondary" onClick={() => setPanelOpen(false)}>Cancel</Btn>
        </div>
      </SlidePanel>
    </div>
  );
}

// ─── TRADE FORM ───────────────────────────────────────────────────────────────
function TradeForm({ trade, models, riskCriteria, tradeCriteria, plans, onSave, onClose }) {
  const empty = {
    date: "", entryTime: "", exitTime: "", instrument: "MNQ", model: models[0] || "",
    protocol: "LRLRC", entryPrice: "", exitPrice: "", contracts: "", netPnl: "",
    commission: "", result: "Win", planId: "", rating: "5", riskChecklist: {},
    tradeChecklist: {}, confluences: "", management: "", notes: "", screenshot: null, rr: ""
  };
  const [form, setForm] = useState(trade ? { ...empty, ...trade } : empty);
  const [riskOpen, setRiskOpen] = useState(false);
  const [checkOpen, setCheckOpen] = useState(false);
  const f = k => e => setForm(v => ({ ...v, [k]: e.target?.value ?? e }));

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Field label="Date"><Input type="date" value={form.date} onChange={f("date")} /></Field>
        <Field label="Result">
          <Select value={form.result} onChange={f("result")}>
            <option>Win</option><option>Loss</option><option>BE</option>
          </Select>
        </Field>
        <Field label="Entry Time"><Input type="time" value={form.entryTime} onChange={f("entryTime")} /></Field>
        <Field label="Exit Time"><Input type="time" value={form.exitTime} onChange={f("exitTime")} /></Field>
        <Field label="Instrument">
          <Select value={form.instrument} onChange={f("instrument")}>
            {["MNQ","MES","MYM","MGC","NQ","ES","YM","GC"].map(i => <option key={i}>{i}</option>)}
          </Select>
        </Field>
        <Field label="Protocol">
          <Select value={form.protocol} onChange={f("protocol")}>
            <option>LRLRC</option><option>HRLRC</option>
          </Select>
        </Field>
        <Field label="Entry Price"><Input type="number" value={form.entryPrice} onChange={f("entryPrice")} step="0.25" /></Field>
        <Field label="Exit Price"><Input type="number" value={form.exitPrice} onChange={f("exitPrice")} step="0.25" /></Field>
        <Field label="Contracts"><Input type="number" value={form.contracts} onChange={f("contracts")} min="1" /></Field>
        <Field label="Net P&L ($)"><Input type="number" value={form.netPnl} onChange={f("netPnl")} /></Field>
        <Field label="Commission ($)"><Input type="number" value={form.commission} onChange={f("commission")} /></Field>
        <Field label="R:R"><Input type="number" value={form.rr} onChange={f("rr")} step="0.1" placeholder="2.5" /></Field>
      </div>

      <Field label="Model">
        <Select value={form.model} onChange={f("model")}>
          {models.map(m => <option key={m}>{m}</option>)}
          {models.length === 0 && <option value="">No models — add in System tab</option>}
        </Select>
      </Field>

      <Field label="Link Pre-Market Plan">
        <Select value={form.planId} onChange={f("planId")}>
          <option value="">None</option>
          {plans.map(p => <option key={p.id} value={p.id}>{p.date} — {p.bias}</option>)}
        </Select>
      </Field>

      <Field label={`Performance Rating: ${form.rating}/10`}>
        <input type="range" min="1" max="10" value={form.rating} onChange={f("rating")} style={{ width: "100%", accentColor: "#22c55e" }} />
      </Field>

      {/* Risk Management Checklist */}
      <div style={{ marginBottom: 18 }}>
        <button onClick={() => setRiskOpen(o => !o)} style={{ width: "100%", background: "#1a1d23", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6, color: "#fff", padding: "10px 14px", fontSize: 13, fontFamily: "'Roboto Mono', monospace", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>Risk Management Checklist</span>
          <Icon name={riskOpen ? "chevron-up" : "chevron-down"} size={14} />
        </button>
        {riskOpen && (
          <div style={{ background: "#131620", border: "1px solid rgba(255,255,255,0.07)", borderTop: "none", borderRadius: "0 0 6px 6px", padding: "12px 14px" }}>
            {riskCriteria.map(c => (
              <label key={c} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, cursor: "pointer", fontSize: 13, color: "#ccc" }}>
                <input type="checkbox" checked={!!form.riskChecklist[c]} onChange={e => setForm(v => ({ ...v, riskChecklist: { ...v.riskChecklist, [c]: e.target.checked } }))} style={{ accentColor: "#22c55e" }} />
                {c}
              </label>
            ))}
            {riskCriteria.length === 0 && <div style={{ color: "#555", fontSize: 12 }}>No criteria — add in System tab</div>}
          </div>
        )}
      </div>

      {/* Trade Checklist */}
      <div style={{ marginBottom: 18 }}>
        <button onClick={() => setCheckOpen(o => !o)} style={{ width: "100%", background: "#1a1d23", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6, color: "#fff", padding: "10px 14px", fontSize: 13, fontFamily: "'Roboto Mono', monospace", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>Trade Checklist</span>
          <Icon name={checkOpen ? "chevron-up" : "chevron-down"} size={14} />
        </button>
        {checkOpen && (
          <div style={{ background: "#131620", border: "1px solid rgba(255,255,255,0.07)", borderTop: "none", borderRadius: "0 0 6px 6px", padding: "12px 14px" }}>
            {tradeCriteria.map(c => (
              <label key={c} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, cursor: "pointer", fontSize: 13, color: "#ccc" }}>
                <input type="checkbox" checked={!!form.tradeChecklist[c]} onChange={e => setForm(v => ({ ...v, tradeChecklist: { ...v.tradeChecklist, [c]: e.target.checked } }))} style={{ accentColor: "#22c55e" }} />
                {c}
              </label>
            ))}
            {tradeCriteria.length === 0 && <div style={{ color: "#555", fontSize: 12 }}>No criteria — add in System tab</div>}
          </div>
        )}
      </div>

      <Field label="Confluences"><Textarea value={form.confluences} onChange={f("confluences")} placeholder="Describe confluences for this trade..." /></Field>
      <Field label="Trade Management"><Textarea value={form.management} onChange={f("management")} placeholder="How did you manage this trade?" /></Field>
      <Field label="Trade Notes"><Textarea value={form.notes} onChange={f("notes")} /></Field>
      <ImageUpload value={form.screenshot} onChange={v => setForm(x => ({ ...x, screenshot: v }))} label="Execution Screenshot" />

      <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
        <Btn onClick={() => onSave(form)} style={{ flex: 1 }}><Icon name="check" size={14} /> {trade ? "Update Trade" : "Log Trade"}</Btn>
        <Btn variant="secondary" onClick={onClose}>Cancel</Btn>
      </div>
    </div>
  );
}

// ─── TRADING JOURNAL ──────────────────────────────────────────────────────────
function TradingJournal({ trades, setTrades, models, riskCriteria, tradeCriteria, plans, setLightbox }) {
  const [panelOpen, setPanelOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [expanded, setExpanded] = useState({});

  const openNew = () => { setEditing(null); setPanelOpen(true); };
  const openEdit = t => { setEditing(t); setPanelOpen(true); };
  const toggle = id => setExpanded(e => ({ ...e, [id]: !e[id] }));
  const del = id => setTrades(trades.filter(t => t.id !== id));

  const onSave = form => {
    if (editing) setTrades(trades.map(t => t.id === editing.id ? { ...form, id: editing.id } : t));
    else setTrades([{ ...form, id: uid() }, ...trades]);
    setPanelOpen(false);
  };

  const sorted = [...trades].sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div style={{ padding: 24, fontFamily: "'Roboto Mono', monospace" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "#fff" }}>Trading Journal</h1>
        <Btn onClick={openNew}><Icon name="plus" size={14} /> Log Trade</Btn>
      </div>

      {sorted.length === 0 && <div style={{ color: "#444", textAlign: "center", padding: 60, fontSize: 14 }}>No trades logged yet.</div>}

      {sorted.map(t => (
        <div key={t.id} style={{ background: "#1a1d23", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, marginBottom: 10, overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px" }}>
            <div onClick={() => toggle(t.id)} style={{ display: "flex", alignItems: "center", gap: 14, flex: 1, cursor: "pointer" }}>
              <span style={{ fontSize: 13, color: "#888" }}>{t.date}</span>
              <span style={{ fontSize: 14, color: "#fff", fontWeight: 700 }}>{t.instrument}</span>
              <span style={{ fontSize: 14, color: pnlColor(parseFloat(t.netPnl) || 0), fontWeight: 700 }}>{fmt(parseFloat(t.netPnl) || 0)}</span>
              <Tag result={t.result} />
              {t.model && <span style={{ fontSize: 11, color: "#666" }}>{t.model}</span>}
              <span style={{ fontSize: 11, color: "#555" }}>{t.protocol}</span>
              {t.rating && <span style={{ fontSize: 11, color: "#888" }}>★ {t.rating}/10</span>}
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={() => openEdit(t)} style={{ background: "none", border: "none", color: "#888", cursor: "pointer", padding: 4 }}><Icon name="edit" size={15} /></button>
              <button onClick={() => del(t.id)} style={{ background: "none", border: "none", color: "#666", cursor: "pointer", padding: 4 }}><Icon name="trash" size={15} /></button>
              <button onClick={() => toggle(t.id)} style={{ background: "none", border: "none", color: "#666", cursor: "pointer", padding: 4 }}><Icon name={expanded[t.id] ? "chevron-up" : "chevron-down"} size={15} /></button>
            </div>
          </div>
          {expanded[t.id] && (
            <div style={{ padding: "12px 16px 16px", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 14 }}>
                {[["Entry", t.entryTime],["Exit", t.exitTime],["Entry Price", t.entryPrice],["Exit Price", t.exitPrice],["Contracts", t.contracts],["Commission", t.commission ? fmt(parseFloat(t.commission)) : "—"],["R:R", t.rr || "—"],["Rating", t.rating ? `${t.rating}/10` : "—"]].map(([l, v]) => (
                  <div key={l}><div style={{ fontSize: 10, color: "#666", marginBottom: 3 }}>{l}</div><div style={{ fontSize: 13, color: "#ccc" }}>{v || "—"}</div></div>
                ))}
              </div>
              {t.confluences && <div style={{ marginBottom: 8 }}><span style={{ fontSize: 10, color: "#666" }}>CONFLUENCES: </span><span style={{ fontSize: 13, color: "#ccc" }}>{t.confluences}</span></div>}
              {t.management && <div style={{ marginBottom: 8 }}><span style={{ fontSize: 10, color: "#666" }}>MANAGEMENT: </span><span style={{ fontSize: 13, color: "#ccc" }}>{t.management}</span></div>}
              {t.notes && <div style={{ marginBottom: 8 }}><span style={{ fontSize: 10, color: "#666" }}>NOTES: </span><span style={{ fontSize: 13, color: "#ccc" }}>{t.notes}</span></div>}
              {/* Checklists */}
              {(Object.keys(t.riskChecklist || {}).length > 0 || Object.keys(t.tradeChecklist || {}).length > 0) && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 8 }}>
                  {Object.keys(t.riskChecklist || {}).length > 0 && (
                    <div><div style={{ fontSize: 10, color: "#666", marginBottom: 6 }}>RISK CHECKLIST</div>
                      {Object.entries(t.riskChecklist).map(([k, v]) => <div key={k} style={{ fontSize: 11, color: v ? "#22c55e" : "#ef4444", marginBottom: 4 }}>{v ? "✓" : "✗"} {k}</div>)}
                    </div>
                  )}
                  {Object.keys(t.tradeChecklist || {}).length > 0 && (
                    <div><div style={{ fontSize: 10, color: "#666", marginBottom: 6 }}>TRADE CHECKLIST</div>
                      {Object.entries(t.tradeChecklist).map(([k, v]) => <div key={k} style={{ fontSize: 11, color: v ? "#22c55e" : "#ef4444", marginBottom: 4 }}>{v ? "✓" : "✗"} {k}</div>)}
                    </div>
                  )}
                </div>
              )}
              {t.screenshot && <img onClick={() => setLightbox(t.screenshot)} src={t.screenshot} alt="Trade" style={{ height: 120, borderRadius: 4, border: "1px solid rgba(255,255,255,0.1)", cursor: "zoom-in", objectFit: "cover" }} />}
            </div>
          )}
        </div>
      ))}

      <SlidePanel open={panelOpen} onClose={() => setPanelOpen(false)} title={editing ? "Edit Trade" : "Log Trade"} width={1000}>
        {panelOpen && <TradeForm trade={editing} models={models} riskCriteria={riskCriteria} tradeCriteria={tradeCriteria} plans={plans} onSave={onSave} onClose={() => setPanelOpen(false)} />}
      </SlidePanel>
    </div>
  );
}

// ─── REFLECTIONS ──────────────────────────────────────────────────────────────
function Reflections({ reflections, setReflections, trades }) {
  const [panelOpen, setPanelOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState("All");
  const empty = { period: "Daily", date: "", rating: "7", title: "", reflection: "", wentWell: "", lessons: "", improvements: "" };
  const [form, setForm] = useState(empty);

  const openNew = () => { setForm(empty); setEditing(null); setPanelOpen(true); };
  const openEdit = r => { setForm({ ...r }); setEditing(r.id); setPanelOpen(true); };
  const save = () => {
    if (editing) setReflections(reflections.map(r => r.id === editing ? { ...form, id: editing } : r));
    else setReflections([{ ...form, id: uid() }, ...reflections]);
    setPanelOpen(false);
  };
  const del = id => setReflections(reflections.filter(r => r.id !== id));
  const f = k => e => setForm(v => ({ ...v, [k]: e.target?.value ?? e }));

  const PERIODS = ["All", "Daily", "Weekly", "Monthly", "Quarterly"];
  const filtered = filter === "All" ? reflections : reflections.filter(r => r.period === filter);

  // Period stats
  const now = new Date();
  const periodStats = useMemo(() => {
    const today = now.toISOString().slice(0, 10);
    const thisWeekStart = new Date(now); thisWeekStart.setDate(now.getDate() - now.getDay());
    const thisMonth = today.slice(0, 7);
    const thisQ = Math.floor(now.getMonth() / 3);

    const filter = (fn) => trades.filter(fn);
    const pnl = arr => arr.reduce((s, t) => s + (parseFloat(t.netPnl) || 0), 0);
    const winPct = arr => arr.length ? (arr.filter(t => t.result === "Win").length / arr.length * 100).toFixed(0) : 0;

    const daily = filter(t => t.date === today);
    const weekly = filter(t => new Date(t.date) >= thisWeekStart);
    const monthly = filter(t => t.date?.startsWith(thisMonth));
    const quarterly = filter(t => Math.floor((new Date(t.date).getMonth()) / 3) === thisQ && new Date(t.date).getFullYear() === now.getFullYear());

    return [
      { label: "Today", trades: daily.length, pnl: pnl(daily), winPct: winPct(daily) },
      { label: "This Week", trades: weekly.length, pnl: pnl(weekly), winPct: winPct(weekly) },
      { label: "This Month", trades: monthly.length, pnl: pnl(monthly), winPct: winPct(monthly) },
      { label: "This Quarter", trades: quarterly.length, pnl: pnl(quarterly), winPct: winPct(quarterly) },
    ];
  }, [trades]);

  return (
    <div style={{ padding: 24, fontFamily: "'Roboto Mono', monospace" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "#fff" }}>Reflections</h1>
        <Btn onClick={openNew}><Icon name="plus" size={14} /> New Reflection</Btn>
      </div>

      {/* Period Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 24 }}>
        {periodStats.map(s => (
          <div key={s.label} style={{ background: "#1a1d23", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 14 }}>
            <div style={{ fontSize: 10, color: "#666", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.07em" }}>{s.label}</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: pnlColor(s.pnl) }}>{fmt(s.pnl)}</div>
            <div style={{ fontSize: 11, color: "#888", marginTop: 4 }}>{s.trades} trades · {s.winPct}% W</div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div style={{ display: "flex", gap: 6, marginBottom: 20 }}>
        {PERIODS.map(p => (
          <button key={p} onClick={() => setFilter(p)} style={{ padding: "6px 14px", borderRadius: 20, fontSize: 12, fontFamily: "'Roboto Mono', monospace", cursor: "pointer", border: "1px solid rgba(255,255,255,0.15)", background: filter === p ? "#fff" : "transparent", color: filter === p ? "#000" : "#888" }}>{p}</button>
        ))}
      </div>

      {filtered.length === 0 && <div style={{ color: "#444", textAlign: "center", padding: 60, fontSize: 14 }}>No reflections yet.</div>}

      {filtered.map(r => (
        <div key={r.id} style={{ background: "#1a1d23", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 18, marginBottom: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
            <div>
              <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: "#888", background: "rgba(255,255,255,0.06)", borderRadius: 4, padding: "2px 8px" }}>{r.period}</span>
                <span style={{ fontSize: 11, color: "#666" }}>{r.date}</span>
                <span style={{ fontSize: 11, color: "#f59e0b" }}>★ {r.rating}/10</span>
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#fff" }}>{r.title || "Untitled"}</div>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={() => openEdit(r)} style={{ background: "none", border: "none", color: "#888", cursor: "pointer", padding: 4 }}><Icon name="edit" size={15} /></button>
              <button onClick={() => del(r.id)} style={{ background: "none", border: "none", color: "#666", cursor: "pointer", padding: 4 }}><Icon name="trash" size={15} /></button>
            </div>
          </div>
          {r.reflection && <div style={{ fontSize: 13, color: "#ccc", marginBottom: 10, lineHeight: 1.6 }}>{r.reflection}</div>}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            {r.wentWell && <div><div style={{ fontSize: 10, color: "#22c55e", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>What Went Well</div><div style={{ fontSize: 12, color: "#ccc" }}>{r.wentWell}</div></div>}
            {r.lessons && <div><div style={{ fontSize: 10, color: "#f59e0b", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Lessons Learned</div><div style={{ fontSize: 12, color: "#ccc" }}>{r.lessons}</div></div>}
            {r.improvements && <div><div style={{ fontSize: 10, color: "#ef4444", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Areas to Improve</div><div style={{ fontSize: 12, color: "#ccc" }}>{r.improvements}</div></div>}
          </div>
        </div>
      ))}

      <SlidePanel open={panelOpen} onClose={() => setPanelOpen(false)} title={editing ? "Edit Reflection" : "New Reflection"}>
        <Field label="Period">
          <Select value={form.period} onChange={f("period")}>
            <option>Daily</option><option>Weekly</option><option>Monthly</option><option>Quarterly</option>
          </Select>
        </Field>
        <Field label="Date"><Input type="date" value={form.date} onChange={f("date")} /></Field>
        <Field label={`Rating: ${form.rating}/10`}>
          <input type="range" min="1" max="10" value={form.rating} onChange={f("rating")} style={{ width: "100%", accentColor: "#f59e0b" }} />
        </Field>
        <Field label="Title"><Input value={form.title} onChange={f("title")} placeholder="Weekly review..." /></Field>
        <Field label="Reflection"><Textarea value={form.reflection} onChange={f("reflection")} style={{ minHeight: 120 }} /></Field>
        <Field label="What Went Well"><Textarea value={form.wentWell} onChange={f("wentWell")} /></Field>
        <Field label="Lessons Learned"><Textarea value={form.lessons} onChange={f("lessons")} /></Field>
        <Field label="Areas for Improvement"><Textarea value={form.improvements} onChange={f("improvements")} /></Field>
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <Btn onClick={save} style={{ flex: 1 }}><Icon name="check" size={14} /> Save Reflection</Btn>
          <Btn variant="secondary" onClick={() => setPanelOpen(false)}>Cancel</Btn>
        </div>
      </SlidePanel>
    </div>
  );
}

// ─── SYSTEM ───────────────────────────────────────────────────────────────────
function System({ models, setModels, riskCriteria, setRiskCriteria, tradeCriteria, setTradeCriteria, trades, plans, reflections }) {
  const [newModel, setNewModel] = useState("");
  const [newRisk, setNewRisk] = useState("");
  const [newTrade, setNewTrade] = useState("");

  const addModel = () => { if (newModel.trim()) { setModels([...models, newModel.trim()]); setNewModel(""); } };
  const addRisk = () => { if (newRisk.trim()) { setRiskCriteria([...riskCriteria, newRisk.trim()]); setNewRisk(""); } };
  const addTradeC = () => { if (newTrade.trim()) { setTradeCriteria([...tradeCriteria, newTrade.trim()]); setNewTrade(""); } };

  const exportData = () => {
    const data = { trades, plans, reflections, models, riskCriteria, tradeCriteria, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `trading-journal-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    URL.revokeObjectURL(url);
  };

  const importData = e => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const data = JSON.parse(ev.target.result);
        if (data.trades) { LS.set("trades", data.trades); window.location.reload(); }
      } catch { alert("Invalid JSON backup file"); }
    };
    reader.readAsText(file);
  };

  const Section = ({ title, children }) => (
    <div style={{ background: "#1a1d23", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, padding: 20, marginBottom: 16 }}>
      <div style={{ fontSize: 12, color: "#888", marginBottom: 16, textTransform: "uppercase", letterSpacing: "0.08em" }}>{title}</div>
      {children}
    </div>
  );

  const ListItem = ({ name, onRemove }) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
      <span style={{ fontSize: 13, color: "#ccc" }}>{name}</span>
      <button onClick={onRemove} style={{ background: "none", border: "none", color: "#555", cursor: "pointer", padding: 4 }}><Icon name="x" size={14} /></button>
    </div>
  );

  const AddRow = ({ value, onChange, placeholder, onAdd }) => (
    <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
      <Input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} onKeyDown={e => e.key === "Enter" && onAdd()} style={{ flex: 1 }} />
      <Btn onClick={onAdd}><Icon name="plus" size={14} /></Btn>
    </div>
  );

  const fileRef = useRef();

  return (
    <div style={{ padding: 24, fontFamily: "'Roboto Mono', monospace" }}>
      <h1 style={{ margin: "0 0 24px", fontSize: 20, fontWeight: 700, color: "#fff" }}>System</h1>

      <Section title="Trading Models">
        {models.map(m => <ListItem key={m} name={m} onRemove={() => setModels(models.filter(x => x !== m))} />)}
        <AddRow value={newModel} onChange={setNewModel} placeholder="New model name..." onAdd={addModel} />
      </Section>

      <Section title="Risk Management Checklist Criteria">
        {riskCriteria.map(c => <ListItem key={c} name={c} onRemove={() => setRiskCriteria(riskCriteria.filter(x => x !== c))} />)}
        <AddRow value={newRisk} onChange={setNewRisk} placeholder="New risk criterion..." onAdd={addRisk} />
      </Section>

      <Section title="Trade Checklist Criteria">
        {tradeCriteria.map(c => <ListItem key={c} name={c} onRemove={() => setTradeCriteria(tradeCriteria.filter(x => x !== c))} />)}
        <AddRow value={newTrade} onChange={setNewTrade} placeholder="New checklist item..." onAdd={addTradeC} />
      </Section>

      <Section title="Data Management">
        <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
          <Btn onClick={exportData}><Icon name="download" size={14} /> Export JSON Backup</Btn>
          <Btn variant="secondary" onClick={() => fileRef.current.click()}><Icon name="upload" size={14} /> Import Backup</Btn>
          <input ref={fileRef} type="file" accept=".json" style={{ display: "none" }} onChange={importData} />
        </div>
        <div style={{ background: "#131620", border: "1px solid rgba(255,200,100,0.2)", borderRadius: 6, padding: "12px 16px" }}>
          <div style={{ fontSize: 11, color: "#f59e0b", marginBottom: 6, fontWeight: 700 }}>⚠ DATA SAFETY NOTICE</div>
          <div style={{ fontSize: 12, color: "#888", lineHeight: 1.7 }}>
            All data is stored in your browser's localStorage. This means data is tied to this browser and device. Clearing browser data will delete your journal. Export regular JSON backups to prevent data loss. Importing a backup will reload the page.
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginTop: 16 }}>
          <StatCard label="Trades Logged" value={trades.length} />
          <StatCard label="Pre-Market Plans" value={plans.length} />
          <StatCard label="Reflections" value={reflections.length} />
        </div>
      </Section>
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────
const TABS = [
  { id: "dashboard", label: "Dashboard", icon: "dashboard" },
  { id: "plan", label: "Pre-Market", icon: "plan" },
  { id: "journal", label: "Journal", icon: "journal" },
  { id: "reflections", label: "Reflections", icon: "reflect" },
  { id: "system", label: "System", icon: "system" },
];

function Sidebar({ active, setActive, collapsed, setCollapsed }) {
  return (
    <div style={{ width: collapsed ? 56 : 190, background: "#0d0f14", borderRight: "1px solid rgba(255,255,255,0.07)", display: "flex", flexDirection: "column", transition: "width 0.25s ease", overflow: "hidden", flexShrink: 0, height: "100vh", position: "sticky", top: 0 }}>
      {/* Logo area */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: collapsed ? "center" : "space-between", padding: collapsed ? "20px 0" : "20px 16px", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
        {!collapsed && <span style={{ fontSize: 13, fontWeight: 800, color: "#fff", fontFamily: "'Roboto Mono', monospace", letterSpacing: "0.1em" }}>EDGE</span>}
        <button onClick={() => setCollapsed(c => !c)} style={{ background: "none", border: "none", color: "#666", cursor: "pointer", padding: 4, display: "flex" }}>
          <Icon name={collapsed ? "chevron-right" : "chevron-left"} size={16} />
        </button>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: "12px 0" }}>
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActive(tab.id)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: collapsed ? "12px 0" : "12px 18px", justifyContent: collapsed ? "center" : "flex-start", background: active === tab.id ? "rgba(255,255,255,0.07)" : "none", border: "none", color: active === tab.id ? "#fff" : "#666", cursor: "pointer", borderLeft: active === tab.id ? "2px solid #fff" : "2px solid transparent", transition: "all 0.15s", fontFamily: "'Roboto Mono', monospace", fontSize: 13 }}>
            <Icon name={tab.icon} size={17} />
            {!collapsed && <span>{tab.label}</span>}
          </button>
        ))}
      </nav>

      {!collapsed && <div style={{ padding: "12px 18px", borderTop: "1px solid rgba(255,255,255,0.07)", fontSize: 10, color: "#444", fontFamily: "'Roboto Mono', monospace" }}>EDGE JOURNAL v1.0</div>}
    </div>
  );
}

// ─── APP ROOT ─────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [lightbox, setLightbox] = useState(null);

  const [accountName, setAccountName] = useState(() => LS.get("accountName", "My Account"));
  const [trades, setTrades] = useState(() => LS.get("trades", []));
  const [plans, setPlans] = useState(() => LS.get("plans", []));
  const [reflections, setReflections] = useState(() => LS.get("reflections", []));
  const [models, setModels] = useState(() => LS.get("models", DEFAULT_MODELS));
  const [riskCriteria, setRiskCriteria] = useState(() => LS.get("riskCriteria", DEFAULT_RISK));
  const [tradeCriteria, setTradeCriteria] = useState(() => LS.get("tradeCriteria", DEFAULT_CHECKLIST));

  useEffect(() => { LS.set("accountName", accountName); }, [accountName]);
  useEffect(() => { LS.set("trades", trades); }, [trades]);
  useEffect(() => { LS.set("plans", plans); }, [plans]);
  useEffect(() => { LS.set("reflections", reflections); }, [reflections]);
  useEffect(() => { LS.set("models", models); }, [models]);
  useEffect(() => { LS.set("riskCriteria", riskCriteria); }, [riskCriteria]);
  useEffect(() => { LS.set("tradeCriteria", tradeCriteria); }, [tradeCriteria]);

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#0a0c10", color: "#fff", fontFamily: "'Roboto Mono', monospace" }}>
      <Sidebar active={tab} setActive={setTab} collapsed={collapsed} setCollapsed={setCollapsed} />
      <main style={{ flex: 1, overflowY: "auto", minWidth: 0 }}>
        {tab === "dashboard" && <Dashboard trades={trades} accountName={accountName} setAccountName={setAccountName} />}
        {tab === "plan" && <PreMarketPlan plans={plans} setPlans={setPlans} lightbox={lightbox} setLightbox={setLightbox} />}
        {tab === "journal" && <TradingJournal trades={trades} setTrades={setTrades} models={models} riskCriteria={riskCriteria} tradeCriteria={tradeCriteria} plans={plans} setLightbox={setLightbox} />}
        {tab === "reflections" && <Reflections reflections={reflections} setReflections={setReflections} trades={trades} />}
        {tab === "system" && <System models={models} setModels={setModels} riskCriteria={riskCriteria} setRiskCriteria={setRiskCriteria} tradeCriteria={tradeCriteria} setTradeCriteria={setTradeCriteria} trades={trades} plans={plans} reflections={reflections} />}
      </main>
      <Lightbox src={lightbox} onClose={() => setLightbox(null)} />
    </div>
  );
}
