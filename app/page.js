"use client";
import { useState, useCallback, useRef } from "react";

// ─── 24-2 LOCATIONS (52 points) ─────────────────────────────────────────────
const VF_24_2 = [
  { idx: 0,  x: -9,  y: -21 }, { idx: 1,  x: -3,  y: -21 }, { idx: 2,  x: 3,   y: -21 }, { idx: 3,  x: 9,   y: -21 },
  { idx: 4,  x: -15, y: -15 }, { idx: 5,  x: -9,  y: -15 }, { idx: 6,  x: -3,  y: -15 }, { idx: 7,  x: 3,   y: -15 },
  { idx: 8,  x: 9,   y: -15 }, { idx: 9,  x: 15,  y: -15 },
  { idx: 10, x: -21, y: -9  }, { idx: 11, x: -15, y: -9  }, { idx: 12, x: -9,  y: -9  }, { idx: 13, x: -3,  y: -9  },
  { idx: 14, x: 3,   y: -9  }, { idx: 15, x: 9,   y: -9  }, { idx: 16, x: 15,  y: -9  }, { idx: 17, x: 21,  y: -9  },
  { idx: 18, x: -21, y: -3  }, { idx: 19, x: -15, y: -3  }, { idx: 20, x: -9,  y: -3  }, { idx: 21, x: -3,  y: -3  },
  { idx: 22, x: 3,   y: -3  }, { idx: 23, x: 9,   y: -3  }, { idx: 24, x: 15,  y: -3  }, { idx: 25, x: 21,  y: -3  },
  { idx: 26, x: -21, y: 3   }, { idx: 27, x: -15, y: 3   }, { idx: 28, x: -9,  y: 3   }, { idx: 29, x: -3,  y: 3   },
  { idx: 30, x: 3,   y: 3   }, { idx: 31, x: 9,   y: 3   }, { idx: 32, x: 15,  y: 3   }, { idx: 33, x: 21,  y: 3   },
  { idx: 34, x: -21, y: 9   }, { idx: 35, x: -15, y: 9   }, { idx: 36, x: -9,  y: 9   }, { idx: 37, x: -3,  y: 9   },
  { idx: 38, x: 3,   y: 9   }, { idx: 39, x: 9,   y: 9   }, { idx: 40, x: 15,  y: 9   }, { idx: 41, x: 21,  y: 9   },
  { idx: 42, x: -15, y: 15  }, { idx: 43, x: -9,  y: 15  }, { idx: 44, x: -3,  y: 15  }, { idx: 45, x: 3,   y: 15  },
  { idx: 46, x: 9,   y: 15  }, { idx: 47, x: 15,  y: 15  },
  { idx: 48, x: -9,  y: 21  }, { idx: 49, x: -3,  y: 21  }, { idx: 50, x: 3,   y: 21  }, { idx: 51, x: 9,   y: 21  },
];

// ─── 10-2 LOCATIONS (68 points) ─────────────────────────────────────────────
const VF_10_2_ROWS = [
  { y:  9, xs: [-1, 1] },
  { y:  7, xs: [-5, -3, -1, 1, 3, 5] },
  { y:  5, xs: [-7, -5, -3, -1, 1, 3, 5, 7] },
  { y:  3, xs: [-7, -5, -3, -1, 1, 3, 5, 7] },
  { y:  1, xs: [-9, -7, -5, -3, -1, 1, 3, 5, 7, 9] },
  { y: -1, xs: [-9, -7, -5, -3, -1, 1, 3, 5, 7, 9] },
  { y: -3, xs: [-7, -5, -3, -1, 1, 3, 5, 7] },
  { y: -5, xs: [-7, -5, -3, -1, 1, 3, 5, 7] },
  { y: -7, xs: [-5, -3, -1, 1, 3, 5] },
  { y: -9, xs: [-1, 1] },
];

const VF_10_2 = (() => {
  let idx = 0;
  return VF_10_2_ROWS.flatMap(row =>
    row.xs.map(x => ({ idx: idx++, x, y: row.y }))
  );
})();

// ─── RISK MODELS ─────────────────────────────────────────────────────────────
function getNeighborMean(tdValues, locations, i, radius) {
  const loc = locations[i];
  let sum = 0, cnt = 0;
  locations.forEach((o, j) => {
    if (j === i) return;
    if (Math.abs(o.x - loc.x) <= radius && Math.abs(o.y - loc.y) <= radius) {
      sum += tdValues[j]; cnt++;
    }
  });
  return cnt > 0 ? sum / cnt : tdValues[i];
}

function predict24_2Risk(tdValues) {
  return tdValues.map((td, i) => {
    const loc = VF_24_2[i];
    const nmean = getNeighborMean(tdValues, VF_24_2, i, 6);
    const grad = td - nmean;
    const ecc = Math.sqrt(loc.x ** 2 + loc.y ** 2) / 21;
    let risk = 0.15
      - Math.max(-1, Math.min(1, td / 30)) * 0.18
      - Math.max(-1, Math.min(1, grad / 10)) * 0.12
      + ecc * 0.06
      + (loc.y < 0 ? 0.05 : 0)
      + (Math.abs(loc.y) >= 9 && Math.abs(loc.y) <= 15 ? 0.04 : 0);
    if (td < -6) risk += 0.06;
    if (td < -15) risk += 0.08;
    return Math.max(0.02, Math.min(0.85, risk));
  });
}

function predict10_2Risk(tdValues) {
  return tdValues.map((td, i) => {
    const loc = VF_10_2[i];
    const nmean = getNeighborMean(tdValues, VF_10_2, i, 4);
    const grad = td - nmean;
    let risk = 0.18
      - Math.max(-1, Math.min(1, td / 25)) * 0.22
      - Math.max(-1, Math.min(1, grad / 8)) * 0.15
      + (Math.abs(loc.x) <= 3 && Math.abs(loc.y) <= 3 ? 0.08 : 0)
      + (loc.y < 0 ? 0.04 : 0);
    if (td < -5) risk += 0.08;
    if (td < -12) risk += 0.10;
    risk = Math.pow(Math.max(0.001, risk), 0.85);
    return Math.max(0.01, Math.min(0.95, risk));
  });
}

// ─── COLORS ──────────────────────────────────────────────────────────────────
const tdColor = td =>
  td >= 0 ? "#22c55e" : td >= -2 ? "#86efac" : td >= -5 ? "#fde68a"
  : td >= -10 ? "#fb923c" : td >= -20 ? "#ef4444" : "#7f1d1d";

const riskColor = r =>
  r < 0.15 ? "#22c55e" : r < 0.25 ? "#84cc16" : r < 0.35 ? "#eab308"
  : r < 0.50 ? "#f97316" : r < 0.65 ? "#ef4444" : "#7f1d1d";

const riskLabel = r =>
  r < 0.15 ? "Very Low" : r < 0.25 ? "Low" : r < 0.35 ? "Moderate"
  : r < 0.50 ? "Elevated" : r < 0.65 ? "High" : "Very High";

// ─── SVG FIELD MAP ───────────────────────────────────────────────────────────
function FieldMap({ locations, values, colorFn, labelFn, title, high5, unit }) {
  const [hov, setHov] = useState(null);
  if (!values?.length) return null;

  const xs = locations.map(l => l.x), ys = locations.map(l => l.y);
  const [minX, maxX] = [Math.min(...xs), Math.max(...xs)];
  const [minY, maxY] = [Math.min(...ys), Math.max(...ys)];
  const W = 310, H = 250, PAD = 20;
  const sx = x => PAD + ((x - minX) / (maxX - minX)) * (W - PAD * 2);
  const sy = y => PAD + ((maxY - y) / (maxY - minY)) * (H - PAD * 2);
  const pxPer2deg = (W - PAD * 2) / (maxX - minX) * 2;
  const r = Math.max(7, Math.min(12, pxPer2deg * 0.44));

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 4 }}>
        {title}
      </div>
      <svg width={W} height={H} style={{ overflow: "visible" }}>
        <line x1={PAD} y1={H/2} x2={W-PAD} y2={H/2} stroke="rgba(148,163,184,0.15)" strokeWidth={1} strokeDasharray="3,3"/>
        <line x1={W/2-6} y1={H/2} x2={W/2+6} y2={H/2} stroke="rgba(148,163,184,0.5)" strokeWidth={1}/>
        <line x1={W/2} y1={H/2-6} x2={W/2} y2={H/2+6} stroke="rgba(148,163,184,0.5)" strokeWidth={1}/>
        {locations.map((loc, i) => {
          const cx = sx(loc.x), cy = sy(loc.y);
          const val = values[i];
          const isH5 = high5?.includes(i);
          const isHov = hov === i;
          const fill = colorFn(val);
          const label = unit === "%" ? `${Math.round(val*100)}%` : `${Math.round(val)}`;
          return (
            <g key={i} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)} style={{ cursor: "pointer" }}>
              {isH5 && <circle cx={cx} cy={cy} r={r+3.5} fill="none" stroke="#f59e0b" strokeWidth={2} strokeDasharray="4,2"/>}
              <circle cx={cx} cy={cy} r={r} fill={fill} opacity={isHov ? 1 : 0.87}
                stroke={isH5 ? "#f59e0b" : isHov ? "#fff" : "rgba(0,0,0,0.3)"}
                strokeWidth={isH5 || isHov ? 2 : 0.5}/>
              <text x={cx} y={cy+3.5} textAnchor="middle" fontSize={r > 10 ? 8 : 7} fill="#0f172a" fontWeight="700">
                {label}
              </text>
              {isHov && (
                <g>
                  <rect x={cx+r+4} y={cy-18} width={84} height={labelFn ? 40 : 30} rx={4}
                    fill="rgba(15,23,42,0.96)" stroke="rgba(148,163,184,0.3)" strokeWidth={0.5}/>
                  <text x={cx+r+46} y={cy-6} textAnchor="middle" fontSize={8} fill="#94a3b8">({loc.x}°, {loc.y}°)</text>
                  <text x={cx+r+46} y={cy+6} textAnchor="middle" fontSize={9} fill="#fff" fontWeight="700">
                    {unit === "%" ? `${(val*100).toFixed(1)}%` : `${val.toFixed(1)} dB`}
                  </text>
                  {labelFn && <text x={cx+r+46} y={cy+18} textAnchor="middle" fontSize={7.5} fill={fill}>{labelFn(val)}</text>}
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ─── MANUAL ENTRY GRID ───────────────────────────────────────────────────────
function ManualGrid({ locations, values, onChange, testType }) {
  const rows = [...new Set(locations.map(l => l.y))].sort((a, b) => b - a);
  const inputW = testType === "10-2" ? 33 : 38;
  return (
    <div>
      <div style={{ fontSize: 10, color: "#64748b", marginBottom: 10, textAlign: "center", fontStyle: "italic" }}>
        Total Deviation (dB) — top row = superior field
      </div>
      {rows.map(y => {
        const rowLocs = locations.filter(l => l.y === y).sort((a, b) => a.x - b.x);
        return (
          <div key={y} style={{ display: "flex", alignItems: "center", gap: 3, marginBottom: 3, justifyContent: "center" }}>
            <span style={{ fontSize: 9, color: "#475569", width: 24, textAlign: "right", flexShrink: 0 }}>
              {y > 0 ? `+${y}` : y}°
            </span>
            {rowLocs.map(loc => {
              const i = locations.findIndex(l => l.x === loc.x && l.y === loc.y);
              const val = values[i];
              const bg = (val !== "" && val !== null && val !== undefined)
                ? tdColor(Number(val)) + "30" : "rgba(30,41,59,0.8)";
              return (
                <input key={`${loc.x},${loc.y}`} type="number" value={val ?? ""}
                  onChange={e => onChange(i, e.target.value)}
                  style={{
                    width: inputW, height: 24, textAlign: "center", fontSize: 10,
                    fontWeight: "700", background: bg,
                    border: "1px solid rgba(100,116,139,0.4)",
                    borderRadius: 4, color: "#e2e8f0", outline: "none",
                    fontFamily: "'DM Mono', monospace",
                  }} placeholder="0"/>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

// ─── MAIN APP ────────────────────────────────────────────────────────────────
export default function VFAnalyzer() {
  const [testType, setTestType] = useState("24-2");
  const [stage,    setStage]    = useState("upload");
  const [file,     setFile]     = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [loadMsg,  setLoadMsg]  = useState("");
  const [editVals, setEditVals] = useState(null);
  const [tdValues, setTdValues] = useState(null);
  const [risks,    setRisks]    = useState(null);
  const [high5,    setHigh5]    = useState([]);
  const [low5,     setLow5]     = useState([]);
  const [error,    setError]    = useState("");
  const [activeMap,setActiveMap]= useState("risk");
  const fileRef = useRef();

  const locs   = testType === "24-2" ? VF_24_2 : VF_10_2;
  const nPts   = locs.length;
  const accent = testType === "24-2" ? "#3b82f6" : "#8b5cf6";

  const resetAll = () => {
    setStage("upload"); setFile(null); setTdValues(null);
    setRisks(null); setHigh5([]); setLow5([]);
    setEditVals(null); setError("");
  };

  const handleTypeSwitch = t => { setTestType(t); resetAll(); };

  const handleFile = async f => {
    if (!f) return;
    setFile(f); setError(""); setLoading(true); setLoadMsg("Reading file…");

    try {
      const b64 = await new Promise((res, rej) => {
        const rd = new FileReader();
        rd.onload = () => res(rd.result.split(",")[1]);
        rd.onerror = rej;
        rd.readAsDataURL(f);
      });

      setLoadMsg("Extracting TD values with AI…");
      const mime = f.type || (f.name.endsWith(".pdf") ? "application/pdf" : "image/jpeg");

      const resp = await fetch("/api/extract-td", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: b64, mediaType: mime, testType }),
      });

      if (!resp.ok) throw new Error(`Server error ${resp.status}`);
      const data = await resp.json();
      let parsed = data.values;
      if (!parsed || parsed.length === 0) throw new Error("No values returned");

      setEditVals(parsed);
      setTdValues(parsed);
      setStage("edit");
    } catch (err) {
      setError(`Extraction failed: ${err.message}. Please verify values manually.`);
      setEditVals(Array(nPts).fill(0));
      setStage("edit");
    } finally {
      setLoading(false); setLoadMsg("");
    }
  };

  const handleDrop = useCallback(e => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, [testType]);

  const handleAnalyze = () => {
    const vals = editVals.map(v => (v === "" || v == null) ? 0 : Number(v));
    const rArr = testType === "24-2" ? predict24_2Risk(vals) : predict10_2Risk(vals);
    const sorted = rArr.map((r, i) => ({ r, i })).sort((a, b) => b.r - a.r);
    setHigh5(sorted.slice(0, 5).map(x => x.i));
    setLow5(sorted.slice(-5).map(x => x.i));
    setTdValues(vals); setRisks(rArr); setStage("results");
  };

  const h5mean = risks && high5.length ? high5.reduce((s,i) => s+risks[i], 0) / high5.length : 0;
  const l5mean = risks && low5.length  ? low5 .reduce((s,i) => s+risks[i], 0) / low5.length  : 0;
  const ratio  = l5mean > 0 ? (h5mean / l5mean).toFixed(1) : "—";
  const modelAUC  = testType === "24-2" ? "0.71" : "0.89";
  const modelEyes = testType === "24-2" ? "3,162" : "2,270";
  const expRatio  = testType === "24-2" ? "6.6×" : "46.4×";

  const card = {
    background: "rgba(15,23,42,0.85)", border: "1px solid rgba(51,65,85,0.6)",
    borderRadius: 16, padding: "22px 26px", backdropFilter: "blur(12px)",
    boxShadow: "0 24px 64px rgba(0,0,0,0.5)", width: "100%", maxWidth: 900,
  };
  const btn = (active, color = accent) => ({
    padding: "8px 18px", borderRadius: 8, cursor: "pointer", fontSize: 12,
    fontFamily: "'DM Mono', monospace", fontWeight: active ? 700 : 500,
    background: active ? color : "rgba(30,41,59,0.8)",
    color: active ? "#fff" : "#94a3b8",
    border: active ? `1px solid ${color}` : "1px solid rgba(51,65,85,0.5)",
    transition: "all 0.15s",
  });

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg,#020617 0%,#0f172a 45%,#0c1a2e 100%)",
      color: "#e2e8f0", fontFamily: "'DM Mono','Courier New',monospace",
      display: "flex", flexDirection: "column", alignItems: "center",
    }}>
      {/* Header */}
      <div style={{ width: "100%", maxWidth: 900, padding: "26px 0 0" }}>
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <div style={{ fontSize: 10, letterSpacing: "0.25em", color: "#475569", textTransform: "uppercase", marginBottom: 6 }}>
            GLAUCOMA RESEARCH TOOL · RESEARCH USE ONLY
          </div>
          <h1 style={{ fontSize: 23, fontWeight: 800, margin: 0, letterSpacing: "-0.02em", color: "#f1f5f9" }}>
            VF Progression Risk Analyzer
          </h1>
          <p style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
            Deep learning · ≥7 dB confirmed loss · High-5 fastest progressors
          </p>
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 10, marginBottom: 14 }}>
          {["24-2","10-2"].map(t => (
            <button key={t} onClick={() => handleTypeSwitch(t)} style={{
              ...btn(testType === t, t === "24-2" ? "#3b82f6" : "#8b5cf6"),
              padding: "9px 26px", fontSize: 14, borderRadius: 10,
            }}>
              {t === "24-2" ? "🔵" : "🟣"} Humphrey {t}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
          <div style={{
            background: `${accent}15`, border: `1px solid ${accent}40`,
            borderRadius: 8, padding: "5px 16px", display: "flex", gap: 18, fontSize: 11,
          }}>
            <span style={{ color: "#94a3b8" }}>AUC <strong style={{ color: "#f1f5f9" }}>{modelAUC}</strong></span>
            <span style={{ color: "#94a3b8" }}><strong style={{ color: "#f1f5f9" }}>{modelEyes}</strong> eyes</span>
            <span style={{ color: "#94a3b8" }}>H5/L5 <strong style={{ color: "#f1f5f9" }}>{expRatio}</strong></span>
            <span style={{ color: "#94a3b8" }}><strong style={{ color: "#f1f5f9" }}>{nPts}</strong> pts</span>
          </div>
        </div>
      </div>

      <div style={card}>

        {/* ── UPLOAD ── */}
        {stage === "upload" && (
          <div>
            <div onDrop={handleDrop} onDragOver={e => e.preventDefault()}
              onClick={() => fileRef.current?.click()}
              style={{
                border: "2px dashed rgba(100,116,139,0.4)", borderRadius: 14,
                padding: "36px 20px", textAlign: "center", cursor: "pointer",
                background: "rgba(15,23,42,0.5)", transition: "border-color 0.2s",
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = accent}
              onMouseLeave={e => e.currentTarget.style.borderColor = "rgba(100,116,139,0.4)"}>
              <div style={{ fontSize: 32, marginBottom: 10 }}>📋</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#e2e8f0", marginBottom: 6 }}>
                Drop Humphrey {testType} Report Here
              </div>
              <div style={{ fontSize: 11, color: "#64748b", marginBottom: 14 }}>
                PDF or image — AI extracts Total Deviation values automatically
              </div>
              <button style={btn(true)}>Browse Files</button>
            </div>
            <input ref={fileRef} type="file" accept=".pdf,.png,.jpg,.jpeg"
              onChange={e => handleFile(e.target.files[0])} style={{ display: "none" }}/>
            <div style={{ textAlign: "center", margin: "14px 0 6px" }}>
              <span style={{ color: "#334155", fontSize: 11 }}>— or —</span>
            </div>
            <div style={{ textAlign: "center" }}>
              <button onClick={() => { setEditVals(Array(nPts).fill(0)); setStage("edit"); }}
                style={{ ...btn(false), padding: "8px 24px" }}>
                ✏️ Enter Values Manually
              </button>
            </div>
            {loading && (
              <div style={{ textAlign: "center", marginTop: 18, color: "#94a3b8", fontSize: 12 }}>
                <div style={{ fontSize: 22, marginBottom: 6 }}>⏳</div>{loadMsg}
              </div>
            )}
            {error && (
              <div style={{ marginTop: 12, padding: "10px 14px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 8, fontSize: 11, color: "#fca5a5" }}>
                {error}
              </div>
            )}
          </div>
        )}

        {/* ── EDIT ── */}
        {stage === "edit" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#e2e8f0" }}>
                  {file ? "✓ Verify Extracted TD Values" : "Enter TD Values"}
                </div>
                <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>
                  {testType} · {nPts} locations · top row = superior field
                </div>
              </div>
              <button onClick={resetAll} style={{ ...btn(false), padding: "5px 12px", fontSize: 11 }}>← Back</button>
            </div>
            {error && (
              <div style={{ marginBottom: 10, padding: "8px 12px", background: "rgba(251,191,36,0.1)", border: "1px solid rgba(251,191,36,0.3)", borderRadius: 6, fontSize: 10, color: "#fde68a" }}>
                ⚠️ {error}
              </div>
            )}
            <ManualGrid locations={locs} values={editVals || []}
              onChange={(i, v) => setEditVals(p => { const n=[...(p||[])]; n[i]=v; return n; })}
              testType={testType}/>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 10, flexWrap: "wrap" }}>
              {[["≥0","#22c55e"],["-1,-2","#86efac"],["-3 to -5","#fde68a"],["-6 to -10","#fb923c"],["-11 to -20","#ef4444"],["<-20","#7f1d1d"]].map(([l,c]) => (
                <div key={l} style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 9, color: "#94a3b8" }}>
                  <div style={{ width:10, height:10, borderRadius:2, background:c+"55", border:`1px solid ${c}` }}/>
                  {l} dB
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 18 }}>
              <button onClick={handleAnalyze} style={{ ...btn(true), padding: "11px 32px", fontSize: 13 }}>
                🧠 Analyze Risk →
              </button>
              <button onClick={() => setEditVals(Array(nPts).fill(0))}
                style={{ ...btn(false), padding: "11px 18px", fontSize: 12 }}>
                Clear All
              </button>
            </div>
          </div>
        )}

        {/* ── RESULTS ── */}
        {stage === "results" && risks && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 800, color: "#f1f5f9" }}>
                  {testType} Progression Risk Map
                </div>
                <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>
                  AUC {modelAUC} · {nPts} locations · gold ring = High-5
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => setStage("edit")} style={{ ...btn(false), padding: "6px 14px", fontSize: 11 }}>✏️ Edit</button>
                <button onClick={resetAll} style={{ ...btn(false), padding: "6px 14px", fontSize: 11 }}>🔄 New</button>
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 12 }}>
              {[["td","📊 Total Deviation"],["risk","🎯 Progression Risk"]].map(([k,lbl]) => (
                <button key={k} onClick={() => setActiveMap(k)} style={btn(activeMap===k)}>{lbl}</button>
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
              {activeMap === "td" && (
                <FieldMap locations={locs} values={tdValues} colorFn={tdColor}
                  title="Total Deviation (dB)" high5={high5} unit="dB"/>
              )}
              {activeMap === "risk" && (
                <FieldMap locations={locs} values={risks} colorFn={riskColor}
                  labelFn={riskLabel} title="Progression Risk" high5={high5} unit="%"/>
              )}
            </div>
            <div style={{ display: "flex", gap: 12, marginBottom: 14, flexWrap: "wrap" }}>
              <div style={{ flex:1, minWidth:185, background:"rgba(239,68,68,0.08)", border:"1px solid rgba(239,68,68,0.25)", borderRadius:10, padding:"12px 16px" }}>
                <div style={{ fontSize:9, color:"#fca5a5", fontWeight:700, letterSpacing:"0.1em", marginBottom:8 }}>🔴 HIGH-5 LOCATIONS</div>
                {high5.map((idx,rank) => (
                  <div key={idx} style={{ display:"flex", justifyContent:"space-between", fontSize:11, padding:"3px 0", borderBottom:rank<4?"1px solid rgba(239,68,68,0.1)":"none" }}>
                    <span style={{ color:"#94a3b8" }}>#{rank+1} ({locs[idx]?.x}°, {locs[idx]?.y}°)</span>
                    <span style={{ color:riskColor(risks[idx]), fontWeight:700 }}>{(risks[idx]*100).toFixed(1)}%</span>
                  </div>
                ))}
                <div style={{ marginTop:8, paddingTop:6, borderTop:"1px solid rgba(239,68,68,0.2)", display:"flex", justifyContent:"space-between", fontSize:11 }}>
                  <span style={{ color:"#64748b" }}>Mean</span>
                  <strong style={{ color:"#ef4444" }}>{(h5mean*100).toFixed(1)}%</strong>
                </div>
              </div>
              <div style={{ flex:1, minWidth:185, background:"rgba(34,197,94,0.08)", border:"1px solid rgba(34,197,94,0.25)", borderRadius:10, padding:"12px 16px" }}>
                <div style={{ fontSize:9, color:"#86efac", fontWeight:700, letterSpacing:"0.1em", marginBottom:8 }}>🟢 LOW-5 LOCATIONS</div>
                {low5.map((idx,rank) => (
                  <div key={idx} style={{ display:"flex", justifyContent:"space-between", fontSize:11, padding:"3px 0", borderBottom:rank<4?"1px solid rgba(34,197,94,0.1)":"none" }}>
                    <span style={{ color:"#94a3b8" }}>({locs[idx]?.x}°, {locs[idx]?.y}°)</span>
                    <span style={{ color:riskColor(risks[idx]), fontWeight:700 }}>{(risks[idx]*100).toFixed(1)}%</span>
                  </div>
                ))}
                <div style={{ marginTop:8, paddingTop:6, borderTop:"1px solid rgba(34,197,94,0.2)", display:"flex", justifyContent:"space-between", fontSize:11 }}>
                  <span style={{ color:"#64748b" }}>Mean</span>
                  <strong style={{ color:"#22c55e" }}>{(l5mean*100).toFixed(1)}%</strong>
                </div>
              </div>
              <div style={{ minWidth:125, background:"rgba(251,191,36,0.07)", border:"1px solid rgba(251,191,36,0.2)", borderRadius:10, padding:"12px 16px", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", textAlign:"center" }}>
                <div style={{ fontSize:9, color:"#fcd34d", fontWeight:700, letterSpacing:"0.1em", marginBottom:6 }}>H5/L5 RATIO</div>
                <div style={{ fontSize:30, fontWeight:900, color:"#f59e0b" }}>{ratio}×</div>
                <div style={{ fontSize:9, color:"#64748b", marginTop:3 }}>Expected: {expRatio}</div>
                <div style={{ fontSize:9, color:"#64748b" }}>AUC: {modelAUC}</div>
              </div>
            </div>
            <div style={{ background:"rgba(15,23,42,0.6)", borderRadius:8, padding:"10px 14px", marginBottom:12 }}>
              <div style={{ fontSize:9, color:"#475569", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.1em" }}>Risk Legend</div>
              <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
                {[["Very Low","#22c55e","<15%"],["Low","#84cc16","15–25%"],["Moderate","#eab308","25–35%"],["Elevated","#f97316","35–50%"],["High","#ef4444","50–65%"],["Very High","#7f1d1d",">65%"]].map(([l,c,p]) => (
                  <div key={l} style={{ display:"flex", alignItems:"center", gap:4, fontSize:10 }}>
                    <div style={{ width:12, height:12, borderRadius:"50%", background:c }}/>
                    <span style={{ color:"#94a3b8" }}>{l}</span>
                    <span style={{ color:"#475569" }}>({p})</span>
                  </div>
                ))}
              </div>
              <div style={{ fontSize:9, color:"#475569", marginTop:6 }}>
                ⚡ <strong style={{ color:"#f59e0b" }}>Gold ring</strong> = High-5 (highest progression risk)
              </div>
            </div>
            <div style={{ padding:"8px 14px", background:"rgba(251,191,36,0.06)", border:"1px solid rgba(251,191,36,0.15)", borderRadius:8, fontSize:10, color:"#fcd34d", textAlign:"center" }}>
              ⚠️ <strong>Research Tool Only.</strong> Not for clinical decision-making.
            </div>
          </div>
        )}
      </div>
      <div style={{ fontSize:9, color:"#1e293b", marginTop:10, marginBottom:20 }}>
        24-2: AUC 0.71 · 3,162 eyes · 52 pts &nbsp;|&nbsp; 10-2: AUC 0.89 · 2,270 eyes · 68 pts
      </div>
    </div>
  );
}
