import { useState, useMemo, useCallback } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceDot } from "recharts";

/* ════════════════════════════════════════════════
   COLOR PALETTE — matched to reference screenshot
   ════════════════════════════════════════════════ */
const C = {
  bg: "#0b1120",        // deepest background
  nav: "#0e1525",       // top nav / sidebar
  card: "#111a2e",      // card backgrounds
  cardAlt: "#0d1628",   // darker card variant (composite score)
  border: "#1a2540",    // subtle borders
  borderLight: "#243352",
  text: "#e1e7ef",      // primary text
  textMid: "#8892a4",   // secondary text
  textDim: "#4e5a6e",   // dim labels
  blue: "#3b9eff",      // primary accent
  blueBg: "#152847",    // blue background tint
  blueBorder: "#1e3d6e",
  cyan: "#00d4aa",      // secondary accent
  red: "#ff4d4d",       // danger/critical
  redBg: "#2d1425",
  orange: "#ff9f43",    // warning
  green: "#2ecc71",     // success/improving
  greenBg: "#122d1f",
  purple: "#a78bfa",
  amber: "#f0b429",
  line1: "#3b9eff",     // chart: main line (Cohort)
  line2: "#ff9f43",     // chart: Predicted
  line3: "#8892a4",     // chart: Baseline
};

/* ════════════════════════════════════════════════
   MOCK DATA
   ════════════════════════════════════════════════ */
const genChart = (base, dir, n) => {
  const m = ["Jan'25","Feb'25","Mar'25","Apr'25","May'25","Jun'25","Jul'25","Aug'25","Sep'25","Oct'25"];
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const d = dir === "down" ? -t * base * 0.35 : t * base * 0.3;
    const noise = (Math.random() - 0.5) * base * 0.12;
    const v = Math.max(1, base + d + noise);
    pts.push({
      date: m[i],
      cohort: Math.round(v),
      predicted: Math.round(base * (1 + (dir === "down" ? -t * 0.2 : t * 0.15))),
      baseline: Math.round(base),
      // event markers — medicine/alert/biomarker at certain points
      medicine: i === 1 || i === 4 || i === 7 ? Math.round(v) + 4 : null,
      alert: i === 5 ? Math.round(v) - 3 : null,
      biomarker: i === 3 || i === 8 ? Math.round(v) + 2 : null,
    });
  }
  return pts;
};

const mkPatient = (i) => {
  const isGT = i < 25;
  const age = 4 + Math.floor(Math.random() * 16);
  const fn = ["Liam","Noah","Oliver","James","Elijah","Henry","Lucas","Ben","Theodore","Jack","Levi","Alex","Mason","Ethan","Daniel","Jacob","Logan","Sebastian","Aiden","Owen","Samuel","Ryan","Nathan","Caleb","Christian","Hunter","Andrew","Joshua","Isaiah","Thomas","David","Carter","Luke","Dylan","Jayden","Gabriel","Anthony","Isaac","Lincoln","Julian","Chris","Maverick","Josiah","Ezra","Adrian","Miles","Leo","Mateo","Diego","Rafael"][i];
  const ln = ["Smith","Johnson","Williams","Brown","Garcia","Miller","Davis","Rodriguez","Martinez","Anderson","Taylor","Thomas","Moore","Jackson","Martin","Lee","Perez","White","Harris","Clark","Lewis","Robinson","Walker","Young","Allen"][i % 25];
  const ck = isGT ? 800 + Math.round(Math.random() * 2500) : 8000 + Math.round(Math.random() * 18000);
  const nsaa = age > 14 && !isGT ? Math.floor(Math.random() * 8) : isGT ? 18 + Math.floor(Math.random() * 16) : 4 + Math.floor(Math.random() * 20);
  const pNsaa = nsaa + Math.floor(Math.random() * 10) - 3;
  const trop = isGT ? 8 + Math.round(Math.random() * 22) : 35 + Math.round(Math.random() * 110);
  const bnp = isGT ? 20 + Math.round(Math.random() * 50) : 80 + Math.round(Math.random() * 180);
  const vitd = isGT ? 30 + Math.round(Math.random() * 20) : 10 + Math.round(Math.random() * 16);
  const hba1c = +(5.0 + Math.random() * (isGT ? 0.5 : 1.2)).toFixed(1);
  const ggt = isGT ? 10 + Math.round(Math.random() * 20) : 12 + Math.round(Math.random() * 22);
  const sixmwt = nsaa === 0 ? 0 : Math.round(nsaa * 13 + Math.random() * 40);
  const pCk = Math.round(isGT ? ck * (1.1 + Math.random() * 0.3) : ck * (0.82 + Math.random() * 0.12));
  const comp = Math.min(100, Math.max(8, Math.round((nsaa / 34) * 40 + (sixmwt / 500) * 30 + (1 - Math.min(ck, 20000) / 20000) * 30)));
  const pComp = comp + Math.floor(Math.random() * 14) - 4;
  const dob = new Date(2026 - age, Math.floor(Math.random() * 12), 1 + Math.floor(Math.random() * 28));
  const risk = trop > 100 || ck > 25000 || (sixmwt < 300 && sixmwt > 0) ? "High Risk" : ck > 15000 || vitd < 18 ? "Moderate" : "Stable";
  const rc = risk === "High Risk" ? C.red : risk === "Moderate" ? C.orange : C.green;

  return {
    id: i, cid: `DMD-${1001 + i}`, fn, ln, age,
    dob: `${dob.getDate()}-${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][dob.getMonth()]}-${dob.getFullYear()}`,
    ageStr: `${age}y ${Math.floor(Math.random() * 11)}m`,
    cohort: isGT ? "Gene Therapy" : "Non-Gene Therapy", isGT,
    amb: nsaa > 10 ? "Ambulatory" : nsaa > 0 ? "Transitioning" : "Non-Ambulatory",
    steroid: i % 2 ? "Deflazacort" : "Prednisone",
    gtProd: isGT ? (i % 2 ? "Elevidys" : "SRP-9001") : null,
    ck, pCk, ast: Math.round(ck * 0.024), alt: Math.round(ck * 0.017), ggt,
    lac: +(1 + Math.random() * 1.5).toFixed(1), trop, bnp,
    chol: 150 + Math.round(Math.random() * 65), ldl: 80 + Math.round(Math.random() * 55),
    hdl: 35 + Math.round(Math.random() * 28), tg: 90 + Math.round(Math.random() * 75),
    vitd, ca: +(8.5 + Math.random() * 1.8).toFixed(1), phos: +(3 + Math.random() * 1.1).toFixed(1),
    pth: 20 + Math.round(Math.random() * 38), alp: 80 + Math.round(Math.random() * 110),
    ctx: +(0.15 + Math.random() * 0.38).toFixed(2), hba1c,
    ins: +(5 + Math.random() * 16).toFixed(1), glu: 75 + Math.round(Math.random() * 32),
    testo: age < 10 ? 5 + Math.round(Math.random() * 12) : 50 + Math.round(Math.random() * 280),
    fsh: +(0.5 + Math.random() * 6.5).toFixed(1),
    bili: +(0.2 + Math.random() * 0.75).toFixed(1), alb: +(3.5 + Math.random() * 1.3).toFixed(1),
    cysC: +(0.55 + Math.random() * 0.33).toFixed(2), cr: +(0.15 + Math.random() * 0.18).toFixed(2),
    bun: 8 + Math.round(Math.random() * 9),
    wbc: +(5 + Math.random() * 4.5).toFixed(1), hgb: +(12 + Math.random() * 3.5).toFixed(1),
    plt: 160 + Math.round(Math.random() * 180), pt: +(10 + Math.random() * 2.8).toFixed(1),
    inr: +(0.9 + Math.random() * 0.18).toFixed(2), ptt: +(26 + Math.random() * 7).toFixed(1),
    tsh: +(0.8 + Math.random() * 2.2).toFixed(1), b12: 300 + Math.round(Math.random() * 380),
    mg: +(1.7 + Math.random() * 0.35).toFixed(1),
    nsaa, pNsaa, sixmwt, gowers: nsaa > 5 ? +(3 + Math.random() * 9).toFixed(1) : null,
    comp, pComp, risk, rc,
    chart: genChart(50, isGT ? "up" : "down", 10),
    ckChart: genChart(isGT ? ck * 2 : ck * 0.6, isGT ? "down" : "up", 10),
    ai: isGT
      ? `Patient shows ${ck < 2500 ? "positive" : "moderate"} response to gene therapy with ${ck < 2500 ? "significant CK reduction" : "CK trending down"}. ${trop < 30 ? "Cardiac markers stable." : "Troponin requires monitoring."} ${hba1c > 5.7 ? "Steroid-related side effects (elevated CK, ALT) are emerging. Monitoring and dosage adjustment recommended." : "Metabolic profile within acceptable range."}`
      : `Patient shows ${ck > 18000 ? "moderate but accelerating" : "gradual"} disease progression over the last 2 years, with declining functional and ${vitd < 20 ? "pulmonary " : ""}scores despite stabilized biomarkers. ${trop > 80 ? "Cardiac involvement detected." : ""} Monitoring and dosage adjustment recommended.`,
  };
};
const PATIENTS = Array.from({ length: 50 }, (_, i) => mkPatient(i));

/* ════════════════════════════════════════════════
   CUSTOM CHART DOT (event markers)
   ════════════════════════════════════════════════ */
const EventDot = ({ cx, cy, payload, dataKey, color, symbol }) => {
  if (!payload[dataKey] || !cx || !cy) return null;
  return (
    <g>
      <circle cx={cx} cy={cy - 14} r={8} fill={color} opacity={0.9} />
      <text x={cx} y={cy - 10} textAnchor="middle" fill="#fff" fontSize={9} fontWeight="bold">{symbol}</text>
    </g>
  );
};

/* ════════════════════════════════════════════════
   APP
   ════════════════════════════════════════════════ */
export default function App() {
  const [screen, setScreen] = useState("login");
  const [pat, setPat] = useState(null);
  const [tab, setTab] = useState("overview");
  const [tr, setTr] = useState("3M");
  const [q, setQ] = useState("");
  const [coh, setCoh] = useState("all");
  const [si, setSi] = useState(2);

  const filtered = useMemo(() => {
    let r = PATIENTS;
    if (q) r = r.filter(p => `${p.fn} ${p.ln} ${p.cid}`.toLowerCase().includes(q.toLowerCase()));
    if (coh !== "all") r = r.filter(p => coh === "gt" ? p.isGT : !p.isGT);
    return r;
  }, [q, coh]);

  const go = useCallback((s, p) => { setScreen(s); if (p !== undefined) setPat(p); setTab("overview"); }, []);

  const sideIcons = [
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>,
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="7" r="4"/><path d="M5.5 21a6.5 6.5 0 0113 0"/></svg>,
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>,
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>,
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/></svg>,
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/></svg>,
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>,
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>,
  ];

  const tabs = ["Overview", "Functional", "Biomarkers", "Organ Systems", "Video Analytics", "Timeline"];
  const font = "'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif";

  // ═══════════ LOGIN ═══════════
  if (screen === "login") return (
    <div style={{ minHeight: "100vh", background: `radial-gradient(ellipse at 30% 20%, #111d35 0%, ${C.bg} 70%)`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: font }}>
      <div style={{ width: 380, padding: 40, background: C.card, borderRadius: 16, border: `1px solid ${C.border}`, boxShadow: "0 32px 64px rgba(0,0,0,0.5)" }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: `linear-gradient(135deg, ${C.blue}, ${C.cyan})`, display: "inline-flex", alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><path d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
          </div>
          <h1 style={{ color: C.text, fontSize: 22, fontWeight: 700, margin: "0 0 4px" }}>DMD Clinical Hub</h1>
          <p style={{ color: C.textDim, fontSize: 13 }}>Enterprise Intelligence Platform</p>
        </div>
        {[["Email", "dr.jane@neurocenter.org"], ["Password", "••••••••"]].map(([l, ph], i) => (
          <div key={i} style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontSize: 12, color: C.textMid, marginBottom: 5, fontWeight: 600 }}>{l}</label>
            <input type={i ? "password" : "text"} placeholder={ph} style={{ width: "100%", padding: "10px 14px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.bg, color: C.text, fontSize: 13, outline: "none", boxSizing: "border-box" }}/>
          </div>
        ))}
        <button onClick={() => go("list")} style={{ width: "100%", padding: 11, borderRadius: 8, border: "none", background: `linear-gradient(135deg, ${C.blue}, #2478e0)`, color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer", marginTop: 8 }}>Sign In</button>
        <p style={{ textAlign: "center", color: C.textDim, fontSize: 11, marginTop: 20 }}>Powered by Snowflake · HIPAA Compliant</p>
      </div>
    </div>
  );

  // ═══════════ CHROME (nav + sidebar) ═══════════
  const Shell = ({ children }) => (
    <div style={{ minHeight: "100vh", background: C.bg, color: C.text, fontFamily: font, fontSize: 13 }}>
      {/* TOP NAV */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: C.nav, borderBottom: `1px solid ${C.border}`, height: 50, padding: "0 20px", position: "sticky", top: 0, zIndex: 100 }}>
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div style={{ width: 28, height: 28, borderRadius: 7, background: `linear-gradient(135deg, ${C.blue}, ${C.cyan})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><path d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
          </div>
        </div>
        {/* Center Tabs */}
        <div style={{ display: "flex", gap: 6 }}>
          {[
            { l: "Patients", active: true, ic: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg> },
            { l: "Cohort Analytics", ic: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg> },
            { l: "Gen AI Playground", ic: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/></svg> },
          ].map((t, i) => (
            <button key={i} onClick={() => { if (i === 0) go("list", null); }}
              style={{ display: "flex", alignItems: "center", gap: 7, padding: "7px 18px", borderRadius: 8, border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer", background: t.active ? C.blueBg : "transparent", color: t.active ? C.blue : C.textDim, transition: "all 0.15s" }}>
              <span style={{ display: "flex" }}>{t.ic}</span>{t.l}
            </button>
          ))}
        </div>
        {/* Right — Doctor info */}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ textAlign: "right", lineHeight: 1.3 }}>
            <div style={{ fontSize: 13, color: C.text, fontWeight: 600 }}>Dr. Jane Doe</div>
            <div style={{ fontSize: 11, color: C.textDim }}>Pediatric Pulmonologist</div>
          </div>
          <div style={{ position: "relative", cursor: "pointer" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={C.textMid} strokeWidth="2"><path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
          </div>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={C.textDim} strokeWidth="2" style={{ cursor: "pointer" }}><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3m.08 4h.01"/></svg>
          <div style={{ width: 32, height: 32, borderRadius: "50%", background: `linear-gradient(135deg, #1a3a5f, ${C.blue})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#fff" }}>JD</div>
        </div>
      </div>

      <div style={{ display: "flex", minHeight: "calc(100vh - 50px)" }}>
        {/* SIDEBAR */}
        <div style={{ width: 48, background: C.nav, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 10, gap: 2, flexShrink: 0 }}>
          {sideIcons.map((ic, i) => (
            <div key={i} onClick={() => setSi(i)} style={{ width: 34, height: 34, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: si === i ? C.blue : C.textDim, background: si === i ? C.blueBg : "transparent", border: si === i ? `1px solid ${C.blueBorder}` : "1px solid transparent", transition: "all 0.15s" }}>{ic}</div>
          ))}
        </div>
        {/* CONTENT */}
        <div style={{ flex: 1, overflowY: "auto", maxHeight: "calc(100vh - 50px)" }}>{children}</div>
      </div>
    </div>
  );

  // ═══════════ PATIENT LIST ═══════════
  if (screen === "list") return (
    <Shell>
      <div style={{ padding: "18px 24px" }}>
        {/* Header row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
          <span style={{ fontSize: 14, fontWeight: 600, color: C.textMid }}>Patients</span>
          <div style={{ display: "flex", alignItems: "center", gap: 8, background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, padding: "7px 14px", width: 380 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.textDim} strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search patients, biomarkers, alerts, videos ..." style={{ background: "transparent", border: "none", color: C.text, fontSize: 13, outline: "none", flex: 1 }}/>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <select value={coh} onChange={e => setCoh(e.target.value)} style={{ padding: "7px 12px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.card, color: C.text, fontSize: 12, outline: "none" }}>
              <option value="all">All Cohorts</option><option value="gt">Gene Therapy</option><option value="ngt">Non-Gene Therapy</option>
            </select>
            <button style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 16px", borderRadius: 8, border: `1px solid ${C.blueBorder}`, background: C.blueBg, color: C.blue, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"/></svg>
              Filters
            </button>
          </div>
        </div>
        {/* Summary */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 10, marginBottom: 18 }}>
          {[{l:"Total Patients",v:50,c:C.blue},{l:"Gene Therapy",v:25,c:C.purple},{l:"Non-Gene Therapy",v:25,c:C.orange},{l:"High Risk",v:PATIENTS.filter(x=>x.risk==="High Risk").length,c:C.red},{l:"Stable",v:PATIENTS.filter(x=>x.risk==="Stable").length,c:C.green}].map((c,i)=>(
            <div key={i} style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: "14px 16px" }}>
              <div style={{ fontSize: 11, color: C.textDim, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.4px" }}>{c.l}</div>
              <div style={{ fontSize: 26, fontWeight: 800, color: c.c, marginTop: 2 }}>{c.v}</div>
            </div>
          ))}
        </div>
        {/* Table */}
        <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr>{["Patient","Age","Cohort","Risk","NSAA","CK","6MWT","Score",""].map(h=><th key={h} style={{ padding: "9px 14px", textAlign: "left", color: C.textDim, fontWeight: 600, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.4px", borderBottom: `1px solid ${C.border}` }}>{h}</th>)}</tr></thead>
            <tbody>{filtered.map(p=>(
              <tr key={p.id} onClick={() => go("detail", p)} style={{ cursor: "pointer", transition: "background 0.12s" }} onMouseEnter={e=>e.currentTarget.style.background="#151e33"} onMouseLeave={e=>e.currentTarget.style.background=""}>
                <td style={{ padding: "10px 14px", borderBottom: `1px solid ${C.bg}` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 30, height: 30, borderRadius: "50%", background: `linear-gradient(135deg, #1a3050, ${C.blue}40)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: C.blue, flexShrink: 0 }}>{p.fn[0]}{p.ln[0]}</div>
                    <div><div style={{ fontWeight: 600, color: C.text }}>{p.fn} {p.ln}</div><div style={{ fontSize: 11, color: C.textDim }}>{p.cid}</div></div>
                  </div>
                </td>
                <td style={{ padding: "10px 14px", borderBottom: `1px solid ${C.bg}`, color: C.textMid }}>{p.age}y</td>
                <td style={{ padding: "10px 14px", borderBottom: `1px solid ${C.bg}` }}><span style={{ padding: "2px 9px", borderRadius: 5, fontSize: 11, fontWeight: 600, background: (p.isGT ? C.purple : C.orange) + "18", color: p.isGT ? C.purple : C.orange }}>{p.isGT ? "GT" : "Non-GT"}</span></td>
                <td style={{ padding: "10px 14px", borderBottom: `1px solid ${C.bg}` }}><span style={{ padding: "3px 10px", borderRadius: 5, fontSize: 11, fontWeight: 700, background: p.rc + "18", color: p.rc }}>{p.risk === "High Risk" ? "▲ " : "● "}{p.risk}</span></td>
                <td style={{ padding: "10px 14px", borderBottom: `1px solid ${C.bg}`, fontWeight: 700, color: p.nsaa < 10 ? C.red : C.text }}>{p.nsaa}<span style={{ fontWeight: 400, color: C.textDim }}>/34</span></td>
                <td style={{ padding: "10px 14px", borderBottom: `1px solid ${C.bg}`, fontWeight: 600, color: p.ck > 15000 ? C.red : C.textMid }}>{p.ck.toLocaleString()}</td>
                <td style={{ padding: "10px 14px", borderBottom: `1px solid ${C.bg}`, color: p.sixmwt > 0 && p.sixmwt < 300 ? C.red : C.textMid }}>{p.sixmwt > 0 ? `${p.sixmwt}m` : "N/A"}</td>
                <td style={{ padding: "10px 14px", borderBottom: `1px solid ${C.bg}` }}><span style={{ fontWeight: 700, color: p.comp > 60 ? C.green : p.comp > 35 ? C.orange : C.red }}>{p.comp}</span> <span style={{ fontSize: 10, color: p.comp < p.pComp ? C.red : C.green }}>{p.comp < p.pComp ? "▼" : "▲"}</span></td>
                <td style={{ padding: "10px 14px", borderBottom: `1px solid ${C.bg}` }}><span style={{ color: C.blue, fontSize: 12, cursor: "pointer", fontWeight: 600 }}>View ↗</span></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </Shell>
  );

  // ═══════════ PATIENT DETAIL ═══════════
  const p = pat;
  if (!p) return null;
  const cd = p.comp < p.pComp ? "down" : "up";
  const cD = Math.abs(p.comp - p.pComp);
  const nD = p.nsaa - p.pNsaa;

  return (
    <Shell>
      <div style={{ padding: "16px 24px" }}>
        {/* Sub-header: breadcrumb + search + filters */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button onClick={() => go("list", null)} style={{ background: "none", border: "none", color: C.blue, cursor: "pointer", fontSize: 13, fontWeight: 600 }}>← Back</button>
            <span style={{ color: C.textDim }}>|</span>
            <span style={{ fontSize: 14, fontWeight: 600, color: C.textMid }}>Progression</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, padding: "7px 14px", width: 380 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.textDim} strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
            <input placeholder="Search patients, biomarkers, therapies, alerts, videos ..." style={{ background: "transparent", border: "none", color: C.text, fontSize: 13, outline: "none", flex: 1 }}/>
          </div>
          <button style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 16px", borderRadius: 8, border: `1px solid ${C.blueBorder}`, background: C.blueBg, color: C.blue, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"/></svg>
            Filters
          </button>
        </div>

        {/* ═══ 3-PANEL PATIENT HEADER ═══ */}
        <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1.2fr 0.85fr", gap: 14, marginBottom: 18 }}>
          {/* LEFT: Patient Info */}
          <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: "18px 20px" }}>
            <div style={{ display: "flex", gap: 16 }}>
              <div style={{ width: 70, height: 70, borderRadius: 10, background: `linear-gradient(135deg, #1a3050, ${C.blue}50)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 700, color: C.blue, flexShrink: 0 }}>{p.fn[0]}{p.ln[0]}</div>
              <div style={{ flex: 1 }}>
                <h2 style={{ fontSize: 17, fontWeight: 700, color: C.text, margin: 0 }}>{p.fn} {p.ln}</h2>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 5 }}>
                  <span style={{ background: C.blueBg, color: C.blue, padding: "1px 7px", borderRadius: 4, fontSize: 11, fontWeight: 700, border: `1px solid ${C.blueBorder}` }}>M</span>
                  <span style={{ color: C.textMid, fontSize: 12 }}>{p.dob}· {p.ageStr}</span>
                </div>
                <div style={{ color: C.textMid, fontSize: 13, marginTop: 5 }}>Duchenne Muscular Disease</div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 11px", borderRadius: 6, fontSize: 12, fontWeight: 700, background: p.rc + "18", color: p.rc }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>
                    {p.risk}
                  </span>
                  <button style={{ background: "none", border: "none", color: C.blue, cursor: "pointer", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>Full Details <span style={{ fontSize: 11 }}>↗</span></button>
                </div>
              </div>
            </div>
          </div>

          {/* CENTER: AI Summary */}
          <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: "18px 20px" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 10 }}>AI Summary</div>
            <p style={{ fontSize: 12.5, color: C.textMid, lineHeight: 1.65, margin: 0 }}>{p.ai}</p>
          </div>

          {/* RIGHT: Composite Score */}
          <div style={{ background: C.cardAlt, borderRadius: 10, border: `1px solid ${C.border}`, padding: "18px 20px", display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: C.textMid, lineHeight: 1.3 }}>Composite Functional Score</div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 3 }}>
                <span style={{ fontSize: 34, fontWeight: 800, color: C.text, lineHeight: 1 }}>{p.comp}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill={cd === "down" ? C.red : C.green}><path d={cd === "down" ? "M7 14l5 5 5-5H7z" : "M7 10l5-5 5 5H7z"}/></svg>
              </div>
            </div>
            <div style={{ display: "flex", gap: 5, marginTop: 10, flexWrap: "wrap" }}>
              {["Score breakdown", "Functional Domains", "Sources"].map((t, i) => (
                <button key={i} style={{ padding: "3px 10px", borderRadius: 5, border: `1px solid ${C.blueBorder}`, background: "transparent", color: C.blue, fontSize: 11, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 3 }}>{t} <span style={{ fontSize: 10 }}>↗</span></button>
              ))}
            </div>
            <div style={{ background: "#0e1a30", borderRadius: 7, padding: "10px 12px", marginTop: "auto", display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ color: C.blue }}>📈</span>
              <span style={{ fontSize: 11.5, color: C.textMid, lineHeight: 1.4 }}>
                {cd === "down" ? `Declined from ${p.pComp} to ${p.comp} over 6 months (↓${cD} pts), indicating ${cD > 8 ? "accelerating" : "moderate"} progression` : `Improved from ${p.pComp} to ${p.comp} over 6 months (↑${cD} pts), indicating therapeutic benefit`}
              </span>
            </div>
          </div>
        </div>

        {/* ═══ TAB BAR ═══ */}
        <div style={{ display: "flex", borderBottom: `1px solid ${C.border}`, marginBottom: 20, gap: 0 }}>
          {tabs.map(t => {
            const k = t.toLowerCase().replace(/ /g, "_");
            const a = tab === k;
            return <button key={t} onClick={() => setTab(k)} style={{ padding: "11px 22px", fontSize: 14, fontWeight: a ? 600 : 400, color: a ? C.blue : C.textDim, background: "transparent", border: "none", borderBottom: `2px solid ${a ? C.blue : "transparent"}`, cursor: "pointer", transition: "all 0.15s" }}>{t}</button>;
          })}
        </div>

        {/* ═══ OVERVIEW TAB ═══ */}
        {tab === "overview" && (
          <div style={{ display: "grid", gridTemplateColumns: "370px 1fr", gap: 18 }}>
            {/* LEFT COL */}
            <div>
              {/* Progression Status */}
              <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: "18px 20px", marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <span style={{ fontSize: 15, fontWeight: 700, color: C.text }}>Progression Status</span>
                  <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: p.rc }}/>
                    <span style={{ fontSize: 13, fontWeight: 700, color: p.rc }}>{p.risk === "High Risk" ? "Critical" : p.risk}</span>
                  </span>
                </div>
                <p style={{ fontSize: 13, color: C.textMid, lineHeight: 1.55, margin: 0 }}>
                  {p.risk === "High Risk" ? "Functional decline detected across mobility and endurance measures." : p.risk === "Moderate" ? "Moderate decline detected in some functional domains with partially stabilized biomarkers." : "Patient maintaining stable function with controlled biomarker levels."}
                </p>
              </div>
              {/* Key Drivers */}
              <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: "18px 20px" }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 12 }}>Key Drivers</div>
                <div style={{ fontSize: 12.5, color: C.textDim, marginBottom: 14, lineHeight: 1.5 }}>
                  <span style={{ marginRight: 6 }}>●</span>
                  Primary contributors identified in <span style={{ color: C.blue, fontWeight: 600, cursor: "pointer" }}>Mobility & Gait</span> and <span style={{ color: C.green, fontWeight: 600, cursor: "pointer", textDecoration: "underline" }}>Video-Based Functional Assessments</span>
                </div>
                {[
                  `${nD < 0 ? "Mobility" : "NSAA"} score ${nD < 0 ? "declined" : "improved"} ${Math.abs(nD)} points over 6 months`,
                  p.sixmwt > 0 && p.sixmwt < 300 ? "6MWT below 300m — ambulation loss risk detected" : p.isGT ? "Gait patterns showing stabilization post-therapy" : "Increased gait asymmetry detected in real-world monitoring",
                  `Reduced endurance during sit-to-stand assessments`,
                ].map((d, i) => (
                  <div key={i} style={{ padding: "11px 14px", background: C.cardAlt, borderRadius: 8, border: `1px solid ${C.border}`, marginBottom: 7, display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", transition: "border-color 0.15s" }} onMouseEnter={e => e.currentTarget.style.borderColor = C.borderLight} onMouseLeave={e => e.currentTarget.style.borderColor = C.border}>
                    <span style={{ fontSize: 12.5, color: C.textMid }}>{d}</span>
                    <span style={{ color: C.textDim, fontSize: 16 }}>→</span>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT COL — Main Chart */}
            <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: "18px 22px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: C.text }}>Overall Disease Progression</div>
                {/* Time filter */}
                <div style={{ display: "flex", gap: 4 }}>
                  {["1W","1M","3M","6M","1Y"].map(r => (
                    <button key={r} onClick={() => setTr(r)} style={{ padding: "4px 12px", borderRadius: 5, border: `1px solid ${tr === r ? C.blueBorder : C.border}`, background: tr === r ? C.blueBg : "transparent", color: tr === r ? C.blue : C.textDim, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>{r}</button>
                  ))}
                </div>
              </div>
              <p style={{ fontSize: 12.5, color: C.textDim, lineHeight: 1.55, margin: "6px 0 14px", maxWidth: 700 }}>
                {p.fn} Shows {p.risk === "High Risk" ? "Moderate But Accelerating" : "Gradual"} Disease Progression Over The Last 2 Years, With {nD < 0 ? "Declining" : "Stabilized"} Functional And {p.isGT ? "Improving" : "Declining"} Scores {p.isGT ? "Following Gene Therapy" : "Despite Stabilized Biomarkers"}.
              </p>

              {/* Normalized score */}
              <div style={{ marginBottom: 2 }}>
                <div style={{ fontSize: 10, color: C.textDim, textTransform: "uppercase", letterSpacing: "0.6px", fontWeight: 600 }}>Normalized Score</div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 5, marginTop: 2 }}>
                  <span style={{ fontSize: 36, fontWeight: 800, color: C.text }}>{p.comp}</span>
                  <span style={{ fontSize: 16, color: C.textMid }}>%</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill={cd === "down" ? C.red : C.green} style={{ marginLeft: 2 }}><path d={cd === "down" ? "M7 14l5 5 5-5H7z" : "M7 10l5-5 5 5H7z"}/></svg>
                </div>
                <div style={{ fontSize: 11, color: C.textDim, marginBottom: 12 }}>27 Jun 21:35 PM</div>
              </div>

              {/* Legend */}
              <div style={{ display: "flex", gap: 14, marginBottom: 6, fontSize: 11, flexWrap: "wrap" }}>
                {[
                  { c: C.line1, l: "Cohort", dash: true },
                  { c: "#5a6578", l: "Baseline" },
                  { c: C.line2, l: "Predicted", dash: true },
                  { c: C.red, l: "Alerts", icon: "🚩" },
                  { c: C.green, l: "Medicines", icon: "💊" },
                  { c: C.purple, l: "Biomarkers", icon: "🧬" },
                ].map((l, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 4, color: C.textDim }}>
                    {l.icon
                      ? <span style={{ fontSize: 10 }}>{l.icon}</span>
                      : <svg width="18" height="6"><line x1="0" y1="3" x2="18" y2="3" stroke={l.c} strokeWidth={l.dash ? 1.5 : 2} strokeDasharray={l.dash ? "4 2" : "0"}/></svg>
                    }
                    <span>{l.l}</span>
                  </div>
                ))}
              </div>

              {/* CHART */}
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={p.chart} margin={{ top: 20, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a2438" vertical={false}/>
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: C.textDim }} axisLine={{ stroke: C.border }} tickLine={false}/>
                  <YAxis tick={{ fontSize: 11, fill: C.textDim }} axisLine={false} tickLine={false} domain={['auto', 'auto']}/>
                  <Tooltip contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12, color: C.text }} labelStyle={{ color: C.textMid }}/>
                  {/* Baseline (gray) */}
                  <Line type="monotone" dataKey="baseline" stroke="#3a4558" strokeWidth={1.5} strokeDasharray="6 4" dot={false} />
                  {/* Predicted (orange dashed) */}
                  <Line type="monotone" dataKey="predicted" stroke={C.line2} strokeWidth={1.5} strokeDasharray="5 3" dot={false} />
                  {/* Main cohort line */}
                  <Line type="monotone" dataKey="cohort" stroke={C.line1} strokeWidth={2.5} dot={{ fill: C.line1, r: 4, stroke: C.bg, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                  {/* Event markers */}
                  <Line dataKey="medicine" stroke="none" dot={<EventDot dataKey="medicine" color={C.green} symbol="💊"/>} />
                  <Line dataKey="alert" stroke="none" dot={<EventDot dataKey="alert" color={C.red} symbol="🚩"/>} />
                  <Line dataKey="biomarker" stroke="none" dot={<EventDot dataKey="biomarker" color={C.purple} symbol="🧬"/>} />
                </LineChart>
              </ResponsiveContainer>

              {/* Bottom alert bar */}
              <div style={{ padding: "12px 16px", borderRadius: 8, background: (cd === "down" ? C.red : C.green) + "10", border: `1px solid ${(cd === "down" ? C.red : C.green)}25`, display: "flex", alignItems: "flex-start", gap: 10, marginTop: 14 }}>
                <span style={{ fontSize: 15, marginTop: 1 }}>⚡</span>
                <span style={{ fontSize: 12.5, color: cd === "down" ? "#e8a0a0" : "#a0e8c0", lineHeight: 1.5 }}>
                  {p.isGT
                    ? `Functional capacity has ${cd === "up" ? "improved" : "slightly declined"} ${cD} points post gene therapy; CK ${p.ck < 2500 ? "significantly reduced, indicating dystrophin expression" : "trending toward target levels"}. Continue monitoring per protocol.`
                    : `Functional capacity has dropped by ${cD} NSAA points; ${p.sixmwt < 300 && p.sixmwt > 0 ? `FVC fell from ${p.pComp}% to ${p.comp}%, indicating increased risk of mobility and respiratory decline within the next 6–12 months.` : `indicating ${cD > 8 ? "accelerating" : "moderate"} progression with declining functional and endurance scores.`}`}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ═══ FUNCTIONAL TAB ═══ */}
        {tab === "functional" && (
          <div style={{ display: "grid", gridTemplateColumns: "370px 1fr", gap: 18 }}>
            <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: "18px 20px" }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 18 }}>Motor Function Summary</div>
              {[
                { l: "NSAA Score", v: `${p.nsaa}/34`, pct: (p.nsaa/34)*100, c: p.nsaa < 10 ? C.red : p.nsaa < 20 ? C.orange : C.green, sub: `${nD < 0 ? "↓" : "↑"} ${Math.abs(nD)} pts from baseline` },
                { l: "6MWT Distance", v: p.sixmwt > 0 ? `${p.sixmwt}m` : "N/A", pct: Math.min(100, (p.sixmwt/500)*100), c: p.sixmwt > 0 && p.sixmwt < 300 ? C.red : C.blue, sub: p.sixmwt < 300 && p.sixmwt > 0 ? "⚠ Below 300m threshold" : "" },
                { l: "Rise from Floor (Gowers)", v: p.gowers ? `${p.gowers}s` : "Unable", pct: p.gowers ? Math.max(10, 100 - p.gowers * 7) : 0, c: !p.gowers ? C.red : p.gowers > 8 ? C.orange : C.green, sub: "" },
              ].map((m, i) => (
                <div key={i} style={{ marginBottom: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}><span style={{ fontSize: 13, fontWeight: 600, color: C.textMid }}>{m.l}</span><span style={{ fontSize: 20, fontWeight: 800, color: m.c }}>{m.v}</span></div>
                  <div style={{ width: "100%", height: 5, background: "#1a2438", borderRadius: 3 }}><div style={{ width: `${m.pct}%`, height: "100%", background: m.c, borderRadius: 3, transition: "width 0.4s" }}/></div>
                  {m.sub && <div style={{ fontSize: 11, color: m.c, marginTop: 4 }}>{m.sub}</div>}
                </div>
              ))}
            </div>
            <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: "18px 22px" }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 16 }}>NSAA Trajectory</div>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={p.chart.map(d => ({ ...d, nsaa: Math.max(0, Math.min(34, Math.round(d.cohort * 0.6))) }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a2438" vertical={false}/><XAxis dataKey="date" tick={{ fontSize: 11, fill: C.textDim }} axisLine={{ stroke: C.border }} tickLine={false}/><YAxis domain={[0,34]} tick={{ fontSize: 11, fill: C.textDim }} axisLine={false} tickLine={false}/><Tooltip contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12 }}/>
                  <Line type="monotone" dataKey="nsaa" stroke={p.isGT ? C.green : C.blue} strokeWidth={2.5} dot={{ fill: p.isGT ? C.green : C.blue, r: 4, stroke: C.bg, strokeWidth: 2 }}/>
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* ═══ BIOMARKERS TAB ═══ */}
        {tab === "biomarkers" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}><span style={{ fontSize: 15, fontWeight: 700, color: C.text }}>Biomarker Panels</span><div style={{ display: "flex", gap: 4 }}>{["1W","1M","3M","6M","1Y"].map(r=>(<button key={r} onClick={()=>setTr(r)} style={{ padding: "4px 12px", borderRadius: 5, border: `1px solid ${tr===r?C.blueBorder:C.border}`, background: tr===r?C.blueBg:"transparent", color: tr===r?C.blue:C.textDim, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>{r}</button>))}</div></div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
              {[
                { t: "🔴 Muscle", c: C.red, q: "Is degeneration accelerating?", items: [{n:"CK",v:p.ck.toLocaleString(),u:"U/L",h:true},{n:"AST",v:p.ast,u:"U/L",h:p.ast>32},{n:"ALT",v:p.alt,u:"U/L",h:p.alt>56},{n:"GGT",v:p.ggt,u:"U/L"},{n:"Lactic Acid",v:p.lac,u:"mmol/L"}] },
                { t: "❤️ Cardiac", c: "#f43f5e", q: "Is cardiomyopathy progressing?", items: [{n:"Troponin",v:p.trop,u:"ng/L",h:p.trop>34},{n:"BNP",v:p.bnp,u:"pg/mL",h:p.bnp>100},{n:"LDL",v:p.ldl,u:"mg/dL"},{n:"HDL",v:p.hdl,u:"mg/dL"}] },
                { t: "🦴 Bone", c: C.orange, q: "Is fracture risk elevated?", items: [{n:"Vit D",v:p.vitd,u:"ng/mL",h:p.vitd<30},{n:"Calcium",v:p.ca,u:"mg/dL"},{n:"PTH",v:p.pth,u:"pg/mL"},{n:"CTX",v:p.ctx}] },
                { t: "💊 Steroid Effects", c: C.purple, q: "Metabolic harm from steroids?", items: [{n:"HbA1c",v:p.hba1c,u:"%",h:p.hba1c>5.7},{n:"Glucose",v:p.glu,u:"mg/dL",h:p.glu>100},{n:"Insulin",v:p.ins,u:"uIU/mL"},{n:"Testosterone",v:p.testo,u:"ng/dL"}] },
                { t: "🧪 Organ Safety", c: C.cyan, q: "Liver & kidneys safe?", items: [{n:"GGT",v:p.ggt,u:"U/L",h:p.ggt>40},{n:"Bilirubin",v:p.bili,u:"mg/dL"},{n:"Cystatin C",v:p.cysC,u:"mg/L"},{n:"BUN",v:p.bun,u:"mg/dL"}] },
                { t: "📊 General Health", c: C.green, q: "Is patient systemically stable?", items: [{n:"Hgb",v:p.hgb,u:"g/dL"},{n:"Platelets",v:p.plt},{n:"TSH",v:p.tsh,u:"mIU/L"},{n:"B12",v:p.b12,u:"pg/mL"}] },
              ].map((tile, ti) => (
                <div key={ti} style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: "16px 18px", borderLeft: `3px solid ${tile.c}` }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: tile.c, marginBottom: 3 }}>{tile.t}</div>
                  <div style={{ fontSize: 11, color: C.textDim, marginBottom: 12, fontStyle: "italic" }}>{tile.q}</div>
                  {tile.items.map((l, li) => (
                    <div key={li} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: li < tile.items.length - 1 ? `1px solid ${C.bg}` : "none" }}>
                      <span style={{ fontSize: 12, color: C.textDim }}>{l.n}</span>
                      <div><span style={{ fontSize: 13, fontWeight: 700, color: l.h ? C.red : C.text }}>{l.v}</span>{l.u && <span style={{ fontSize: 10, color: C.textDim, marginLeft: 4 }}>{l.u}</span>}</div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═══ ORGAN SYSTEMS TAB ═══ */}
        {tab === "organ_systems" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
            {[
              { o: "Skeletal Muscle", ic: "💪", s: p.ck < 5000 ? "Stabilizing" : "Active Breakdown", c: p.ck < 5000 ? C.green : C.red, labs: [`CK: ${p.ck.toLocaleString()} U/L`, `AST: ${p.ast} U/L`, `ALT: ${p.alt} U/L`] },
              { o: "Heart", ic: "❤️", s: p.trop < 34 ? "Stable" : "Monitor", c: p.trop < 34 ? C.green : C.orange, labs: [`Troponin: ${p.trop} ng/L`, `BNP: ${p.bnp} pg/mL`] },
              { o: "Liver", ic: "🫁", s: p.ggt <= 40 ? "Safe" : "Stress", c: p.ggt <= 40 ? C.green : C.red, labs: [`GGT: ${p.ggt} U/L`, `Bili: ${p.bili}`, `Albumin: ${p.alb}`] },
              { o: "Kidney", ic: "🫘", s: parseFloat(p.cysC) <= 0.95 ? "Normal" : "Monitor", c: parseFloat(p.cysC) <= 0.95 ? C.green : C.orange, labs: [`Cystatin C: ${p.cysC}`, `Cr: ${p.cr}`, `BUN: ${p.bun}`] },
              { o: "Bone", ic: "🦴", s: p.vitd >= 30 ? "Adequate" : "At Risk", c: p.vitd >= 30 ? C.green : C.red, labs: [`Vit D: ${p.vitd}`, `Ca: ${p.ca}`, `PTH: ${p.pth}`] },
              { o: "Blood / Marrow", ic: "🩸", s: "Stable", c: C.green, labs: [`Hgb: ${p.hgb}`, `Plt: ${p.plt}`, `PT/INR: ${p.pt}/${p.inr}`] },
            ].map((o, i) => (
              <div key={i} style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: "18px 20px", borderTop: `3px solid ${o.c}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}><span style={{ fontSize: 20 }}>{o.ic}</span><span style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{o.o}</span></div>
                  <span style={{ padding: "2px 9px", borderRadius: 5, fontSize: 11, fontWeight: 600, background: o.c + "18", color: o.c }}>{o.s}</span>
                </div>
                {o.labs.map((l, li) => <div key={li} style={{ fontSize: 12, color: C.textMid, padding: "4px 0", borderBottom: li < o.labs.length - 1 ? `1px solid ${C.bg}` : "none" }}>{l}</div>)}
              </div>
            ))}
          </div>
        )}

        {/* ═══ PLACEHOLDER TABS ═══ */}
        {["video_analytics","timeline"].includes(tab) && (
          <div style={{ background: C.card, borderRadius: 10, border: `1px solid ${C.border}`, padding: "60px 40px", textAlign: "center" }}>
            <div style={{ fontSize: 44, marginBottom: 14 }}>{tab === "video_analytics" ? "🎥" : "📅"}</div>
            <div style={{ fontSize: 17, fontWeight: 700, color: C.text }}>{tab === "video_analytics" ? "Video Analytics" : "Clinical Timeline"}</div>
            <p style={{ color: C.textDim, marginTop: 8, maxWidth: 440, margin: "8px auto 0" }}>{tab === "video_analytics" ? "Upload and analyze gait videos, movement assessments, and functional recordings with AI-powered motion tracking." : "Chronological view of all clinical events, lab visits, motor function tests, gene therapy doses, and hospitalizations."}</p>
            <p style={{ color: "#2a3345", fontSize: 12, marginTop: 20 }}>Module under development</p>
          </div>
        )}
      </div>
    </Shell>
  );
}
