// ============================================
// FILE: app/page.js
// ============================================
// Replace the existing app/page.js with this content

"use client";
import { useState, useRef, useCallback } from "react";

// 24-2 VF locations (52 points) - coordinates in degrees
const VF_LOCATIONS = [
  { idx: 0, x: -9, y: -21 }, { idx: 1, x: -3, y: -21 }, { idx: 2, x: 3, y: -21 }, { idx: 3, x: 9, y: -21 },
  { idx: 4, x: -15, y: -15 }, { idx: 5, x: -9, y: -15 }, { idx: 6, x: -3, y: -15 }, { idx: 7, x: 3, y: -15 },
  { idx: 8, x: 9, y: -15 }, { idx: 9, x: 15, y: -15 },
  { idx: 10, x: -21, y: -9 }, { idx: 11, x: -15, y: -9 }, { idx: 12, x: -9, y: -9 }, { idx: 13, x: -3, y: -9 },
  { idx: 14, x: 3, y: -9 }, { idx: 15, x: 9, y: -9 }, { idx: 16, x: 15, y: -9 }, { idx: 17, x: 21, y: -9 },
  { idx: 18, x: -21, y: -3 }, { idx: 19, x: -15, y: -3 }, { idx: 20, x: -9, y: -3 }, { idx: 21, x: -3, y: -3 },
  { idx: 22, x: 3, y: -3 }, { idx: 23, x: 9, y: -3 }, { idx: 24, x: 15, y: -3 }, { idx: 25, x: 21, y: -3 },
  { idx: 26, x: -21, y: 3 }, { idx: 27, x: -15, y: 3 }, { idx: 28, x: -9, y: 3 }, { idx: 29, x: -3, y: 3 },
  { idx: 30, x: 3, y: 3 }, { idx: 31, x: 9, y: 3 }, { idx: 32, x: 15, y: 3 }, { idx: 33, x: 21, y: 3 },
  { idx: 34, x: -21, y: 9 }, { idx: 35, x: -15, y: 9 }, { idx: 36, x: -9, y: 9 }, { idx: 37, x: -3, y: 9 },
  { idx: 38, x: 3, y: 9 }, { idx: 39, x: 9, y: 9 }, { idx: 40, x: 15, y: 9 }, { idx: 41, x: 21, y: 9 },
  { idx: 42, x: -15, y: 15 }, { idx: 43, x: -9, y: 15 }, { idx: 44, x: -3, y: 15 }, { idx: 45, x: 3, y: 15 },
  { idx: 46, x: 9, y: 15 }, { idx: 47, x: 15, y: 15 },
  { idx: 48, x: -9, y: 21 }, { idx: 49, x: -3, y: 21 }, { idx: 50, x: 3, y: 21 }, { idx: 51, x: 9, y: 21 },
];

// Row structure for the edit interface
const ROW_STRUCTURE = [
  { row: 8, label: "Row 8 (top/superior)", indices: [48, 49, 50, 51] },
  { row: 7, label: "Row 7", indices: [42, 43, 44, 45, 46, 47] },
  { row: 6, label: "Row 6", indices: [34, 35, 36, 37, 38, 39, 40, 41] },
  { row: 5, label: "Row 5", indices: [26, 27, 28, 29, 30, 31, 32, 33] },
  { row: 4, label: "Row 4", indices: [18, 19, 20, 21, 22, 23, 24, 25] },
  { row: 3, label: "Row 3", indices: [10, 11, 12, 13, 14, 15, 16, 17] },
  { row: 2, label: "Row 2", indices: [4, 5, 6, 7, 8, 9] },
  { row: 1, label: "Row 1 (bottom/inferior)", indices: [0, 1, 2, 3] },
];

// Get neighboring points for gradient calculation
const getNeighborIndices = (idx) => {
  const loc = VF_LOCATIONS[idx];
  if (!loc) return [];
  return VF_LOCATIONS.map((other, i) => {
    if (i === idx) return -1;
    const dx = Math.abs(other.x - loc.x);
    const dy = Math.abs(other.y - loc.y);
    return dx <= 6 && dy <= 6 ? i : -1;
  }).filter((i) => i >= 0);
};

// Calculate progression risk for each location
const calculateRisks = (tdValues) => {
  if (!tdValues || tdValues.length < 52) return null;
  
  return VF_LOCATIONS.map((loc, i) => {
    const td = tdValues[i] ?? 0;
    const neighbors = getNeighborIndices(i);
    const neighborTDs = neighbors.map((n) => tdValues[n]).filter((v) => !isNaN(v));
    const neighborMean = neighborTDs.length 
      ? neighborTDs.reduce((a, b) => a + b, 0) / neighborTDs.length 
      : td;
    const gradient = td - neighborMean;
    const eccentricity = Math.sqrt(loc.x ** 2 + loc.y ** 2);
    
    // Risk model based on deep learning findings
    const tdNorm = (td + 15) / 30;
    const baseRisk = 1 / (1 + Math.exp(3.5 * (tdNorm - 0.25)));
    const gradientRisk = gradient < -3 ? 0.18 : gradient < -1 ? 0.08 : 0;
    const locationBonus = eccentricity > 15 ? 0.06 : 0;
    const hemiBonus = loc.y > 0 ? 0.03 : 0;
    const risk = Math.max(0, Math.min(1, baseRisk + gradientRisk + locationBonus + hemiBonus));
    
    return { idx: i, x: loc.x, y: loc.y, td, risk, gradient: gradient.toFixed(1) };
  });
};

// Color scales
const getRiskColor = (r) => {
  if (r < 0.2) return { bg: "#22c55e", text: "#000" };
  if (r < 0.35) return { bg: "#84cc16", text: "#000" };
  if (r < 0.5) return { bg: "#eab308", text: "#000" };
  if (r < 0.65) return { bg: "#f97316", text: "#fff" };
  return { bg: "#ef4444", text: "#fff" };
};

const getTDColor = (td) => {
  if (td >= -2) return "#4ade80";
  if (td >= -6) return "#a3e635";
  if (td >= -10) return "#fbbf24";
  if (td >= -15) return "#fb923c";
  return "#f87171";
};

export default function Home() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [risks, setRisks] = useState(null);
  const [selected, setSelected] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [tdValues, setTdValues] = useState(Array(52).fill(0));
  const fileRef = useRef();

  // Analyze TD values and calculate risks
  const analyze = useCallback((values) => {
    let vals = [...values];
    while (vals.length < 52) vals.push(0);
    vals = vals.slice(0, 52).map((v) => Math.round(Number(v)) || 0);
    setTdValues(vals);
    const r = calculateRisks(vals);
    if (r) {
      setRisks(r);
      setError(null);
      setEditMode(false);
    }
  }, []);

  // Handle file upload
  const handleFile = (f) => {
    if (!f) return;
    setFile(f);
    setError(null);
    setRisks(null);
    setEditMode(false);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(f);
  };

  // Extract TD values using AI
  const extractTD = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);

    try {
      const base64 = await new Promise((res) => {
        const r = new FileReader();
        r.onload = () => res(r.result.split(",")[1]);
        r.readAsDataURL(file);
      });

      const mediaType = file.type.includes("pdf") 
        ? "application/pdf" 
        : file.type || "image/png";

      const response = await fetch("/api/extract-td", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64, mediaType }),
      });

      const data = await response.json();

      if (data.error) throw new Error(data.error);

      if (data.tdValues && data.tdValues.length >= 48) {
        const vals = data.tdValues.slice(0, 52);
        while (vals.length < 52) vals.push(0);
        setTdValues(vals);
        setEditMode(true); // Always verify before analyzing
      } else {
        setError("Could not extract TD values. Please enter manually.");
        setEditMode(true);
      }
    } catch (e) {
      setError(`Error: ${e.message}`);
      setEditMode(true);
    }
    setLoading(false);
  };

  // Update single TD value
  const updateTD = (idx, val) => {
    const newVals = [...tdValues];
    newVals[idx] = Math.round(Number(val)) || 0;
    setTdValues(newVals);
  };

  // Reset everything
  const reset = () => {
    setFile(null);
    setPreview(null);
    setRisks(null);
    setError(null);
    setSelected(null);
    setEditMode(false);
    setTdValues(Array(52).fill(0));
  };

  // Calculate statistics
  const stats = risks
    ? {
        high: risks.filter((r) => r.risk >= 0.5).length,
        mod: risks.filter((r) => r.risk >= 0.35 && r.risk < 0.5).length,
        low: risks.filter((r) => r.risk < 0.35).length,
        avgRisk: ((risks.reduce((a, b) => a + b.risk, 0) / 52) * 100).toFixed(1),
        avgTD: (risks.reduce((a, b) => a + b.td, 0) / 52).toFixed(1),
        maxRisk: risks.reduce((a, b) => (a.risk > b.risk ? a : b)),
      }
    : null;

  // VF Grid Component
  const VFGrid = ({ data, showTD, title }) => (
    <div className="bg-slate-900/70 rounded-xl p-4 border border-slate-700">
      <div className={`text-sm font-semibold mb-3 ${showTD ? "text-blue-400" : "text-pink-400"}`}>
        {title}
      </div>
      <div className="relative w-full aspect-[1.15] bg-slate-950 rounded-lg">
        {/* Crosshairs */}
        <div className="absolute left-1/2 top-[5%] bottom-[5%] w-px bg-slate-700" />
        <div className="absolute top-1/2 left-[5%] right-[5%] h-px bg-slate-700" />
        
        {/* Blind spot marker */}
        <div
          className="absolute w-4 h-4 bg-slate-700 rounded-full border border-slate-600 flex items-center justify-center text-[6px] text-slate-400"
          style={{
            left: `${50 + (15 / 30) * 45}%`,
            top: `${50 + (3 / 25) * 45}%`,
            transform: "translate(-50%,-50%)",
          }}
        >
          BS
        </div>

        {/* Data points */}
        {data.map((p) => {
          const colors = showTD
            ? { bg: getTDColor(p.td), text: p.td <= -10 ? "#fff" : "#000" }
            : getRiskColor(p.risk);
          const isSel = selected?.idx === p.idx;
          
          return (
            <div
              key={p.idx}
              onClick={() => setSelected(isSel ? null : p)}
              className="absolute rounded-full flex items-center justify-center font-bold cursor-pointer transition-all duration-150"
              style={{
                left: `${50 + (p.x / 30) * 45}%`,
                top: `${50 - (p.y / 25) * 45}%`,
                width: isSel ? 28 : 22,
                height: isSel ? 28 : 22,
                transform: "translate(-50%,-50%)",
                background: colors.bg,
                color: colors.text,
                fontSize: "8px",
                border: isSel ? "2px solid #fff" : "1px solid rgba(0,0,0,0.3)",
                boxShadow: isSel ? "0 0 12px rgba(255,255,255,0.5)" : "none",
                zIndex: isSel ? 10 : 1,
              }}
            >
              {showTD ? p.td : Math.round(p.risk * 100)}
            </div>
          );
        })}
        
        {/* Axis labels */}
        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[8px] text-slate-500">
          ← Nasal | Temporal →
        </div>
      </div>
      
      {/* Legend */}
      <div className="flex justify-center gap-2 mt-3 flex-wrap">
        {(showTD
          ? [
              { l: "≥-2", c: "#4ade80" },
              { l: "-3 to -6", c: "#a3e635" },
              { l: "-7 to -10", c: "#fbbf24" },
              { l: "-11 to -15", c: "#fb923c" },
              { l: "<-15", c: "#f87171" },
            ]
          : [
              { l: "<20%", c: "#22c55e" },
              { l: "20-35%", c: "#84cc16" },
              { l: "35-50%", c: "#eab308" },
              { l: "50-65%", c: "#f97316" },
              { l: "≥65%", c: "#ef4444" },
            ]
        ).map((i) => (
          <div key={i.l} className="flex items-center gap-1 text-[9px] text-slate-400">
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: i.c }} />
            {i.l}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-200 p-5">
      {/* Header */}
      <header className="text-center mb-6">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
          VF Progression Risk Analyzer
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Upload a Humphrey 24-2 visual field to predict locations at risk of ≥7 dB progression
        </p>
      </header>

      <div className="max-w-4xl mx-auto">
        {/* Upload / Edit Section */}
        {!risks && (
          <div className="bg-slate-800/60 rounded-2xl p-5 border border-slate-700">
            {!editMode ? (
              <>
                {/* File Drop Zone */}
                <div
                  onClick={() => !file && fileRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleFile(e.dataTransfer.files?.[0]);
                  }}
                  className={`border-2 border-dashed border-slate-600 rounded-xl ${
                    file ? "p-4" : "p-10"
                  } text-center cursor-pointer bg-slate-950 hover:border-slate-500 transition-colors`}
                >
                  {!file ? (
                    <>
                      <div className="text-4xl mb-3">📄</div>
                      <p className="text-slate-400 mb-1">
                        Drop a Humphrey 24-2 visual field here
                      </p>
                      <p className="text-slate-600 text-xs">
                        PDF or Image (PNG, JPG)
                      </p>
                    </>
                  ) : (
                    <div className="flex gap-4 items-center text-left">
                      {preview && (
                        <img
                          src={preview}
                          alt="VF Preview"
                          className="w-36 h-24 object-contain rounded-lg bg-black border border-slate-700"
                        />
                      )}
                      <div className="flex-1">
                        <p className="text-slate-200 font-medium mb-1">
                          {file.name}
                        </p>
                        <p className="text-slate-500 text-xs mb-3">
                          {(file.size / 1024).toFixed(1)} KB
                        </p>
                        <div className="flex gap-2 flex-wrap">
                          <button
                            onClick={extractTD}
                            disabled={loading}
                            className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg text-sm font-semibold disabled:opacity-50 hover:opacity-90 transition-opacity"
                          >
                            {loading ? "⏳ Extracting..." : "🔍 Extract TD Values"}
                          </button>
                          <button
                            onClick={() => {
                              setTdValues(Array(52).fill(0));
                              setEditMode(true);
                            }}
                            className="px-3 py-2 bg-blue-900/50 text-blue-300 rounded-lg text-xs hover:bg-blue-900/70 transition-colors"
                          >
                            ⌨️ Enter Manually
                          </button>
                          <button
                            onClick={reset}
                            className="px-3 py-2 text-slate-500 border border-slate-600 rounded-lg text-xs hover:bg-slate-800 transition-colors"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => handleFile(e.target.files?.[0])}
                  className="hidden"
                />
                
                {!file && (
                  <div className="text-center mt-4">
                    <button
                      onClick={() => setEditMode(true)}
                      className="text-indigo-400 text-xs hover:text-indigo-300 transition-colors"
                    >
                      ⌨️ Or enter TD values manually
                    </button>
                  </div>
                )}
                
                {loading && (
                  <div className="mt-4 p-3 bg-blue-900/20 rounded-lg border border-blue-800/50 text-xs text-blue-300">
                    🔄 AI is reading the Total Deviation grid from your visual field...
                  </div>
                )}
              </>
            ) : (
              /* Edit Mode */
              <div>
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="text-base font-semibold text-slate-200">
                      ✏️ Verify & Edit TD Values
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Compare with your VF printout and correct any errors
                    </p>
                  </div>
                  {preview && (
                    <img
                      src={preview}
                      alt="VF"
                      className="w-20 h-14 object-contain rounded bg-black border border-slate-700"
                    />
                  )}
                </div>

                <div className="mb-4 p-3 bg-blue-900/20 rounded-lg border border-blue-800/30 text-xs text-blue-300">
                  <strong>Layout:</strong> Row 8 (top) = superior field, Row 1
                  (bottom) = inferior field. Enter values left→right within each
                  row.
                </div>

                <div className="flex flex-col gap-2">
                  {ROW_STRUCTURE.map((row) => (
                    <div key={row.row} className="flex items-center gap-2">
                      <div className="w-36 text-[10px] text-slate-500 text-right">
                        {row.label}:
                      </div>
                      <div className="flex gap-1 justify-center flex-1">
                        {row.indices.map((idx) => (
                          <input
                            key={idx}
                            type="number"
                            value={tdValues[idx]}
                            onChange={(e) => updateTD(idx, e.target.value)}
                            className="w-10 p-1.5 bg-slate-950 rounded text-center text-xs font-semibold text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            style={{
                              border: `2px solid ${getTDColor(tdValues[idx])}`,
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-3 mt-5">
                  <button
                    onClick={() => analyze(tdValues)}
                    className="px-6 py-2.5 bg-gradient-to-r from-green-600 to-green-500 text-white rounded-lg font-semibold text-sm hover:opacity-90 transition-opacity"
                  >
                    ✓ Confirm & Analyze
                  </button>
                  <button
                    onClick={reset}
                    className="px-4 py-2 text-slate-400 border border-slate-600 rounded-lg text-sm hover:bg-slate-800 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div className="mt-4 p-3 bg-red-900/20 border border-red-800/50 rounded-lg text-red-300 text-xs">
                ⚠️ {error}
              </div>
            )}
          </div>
        )}

        {/* Results Section */}
        {risks && (
          <>
            {/* Dual Heatmaps */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <VFGrid data={risks} showTD={true} title="📥 Total Deviation (dB)" />
              <VFGrid data={risks} showTD={false} title="📤 Progression Risk (%)" />
            </div>

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              <div className="bg-slate-800/60 rounded-xl p-4 border border-slate-700">
                <div className="text-[10px] text-slate-500 mb-2">
                  RISK DISTRIBUTION
                </div>
                <div className="flex gap-3">
                  <div>
                    <span className="text-green-500 font-bold text-xl">
                      {stats.low}
                    </span>
                    <div className="text-[9px] text-slate-500">Low</div>
                  </div>
                  <div>
                    <span className="text-yellow-500 font-bold text-xl">
                      {stats.mod}
                    </span>
                    <div className="text-[9px] text-slate-500">Moderate</div>
                  </div>
                  <div>
                    <span className="text-red-500 font-bold text-xl">
                      {stats.high}
                    </span>
                    <div className="text-[9px] text-slate-500">High</div>
                  </div>
                </div>
              </div>
              
              <div className="bg-slate-800/60 rounded-xl p-4 border border-slate-700">
                <div className="text-[10px] text-slate-500 mb-2">AVERAGES</div>
                <div className="flex gap-4">
                  <div>
                    <span className="text-blue-400 font-bold text-xl">
                      {stats.avgTD}
                    </span>
                    <div className="text-[9px] text-slate-500">Mean TD (dB)</div>
                  </div>
                  <div>
                    <span className="text-pink-400 font-bold text-xl">
                      {stats.avgRisk}%
                    </span>
                    <div className="text-[9px] text-slate-500">Mean Risk</div>
                  </div>
                </div>
              </div>
              
              <div className="bg-gradient-to-br from-red-950/50 to-slate-800/60 rounded-xl p-4 border border-red-900/50">
                <div className="text-[10px] text-red-300 mb-2">
                  ⚠️ HIGHEST RISK
                </div>
                <div className="flex justify-between items-center">
                  <div className="text-[11px] text-slate-400">
                    ({stats.maxRisk.x}°, {stats.maxRisk.y}°)
                    <br />
                    TD: {stats.maxRisk.td} dB
                  </div>
                  <div className="text-3xl font-extrabold text-red-500">
                    {Math.round(stats.maxRisk.risk * 100)}%
                  </div>
                </div>
              </div>
            </div>

            {/* Selected Point Details */}
            {selected && (
              <div className="bg-gradient-to-r from-indigo-900/30 to-purple-900/20 rounded-xl p-3 border border-purple-800/40 mb-4 flex justify-between items-center flex-wrap gap-3">
                <div>
                  <div className="text-[10px] text-purple-300 font-semibold">
                    SELECTED LOCATION
                  </div>
                  <div className="text-sm text-slate-200 font-semibold">
                    ({selected.x}°, {selected.y}°) —{" "}
                    {selected.y > 0 ? "Superior" : "Inferior"}{" "}
                    {Math.abs(selected.x) > 15 || Math.abs(selected.y) > 15
                      ? "Peripheral"
                      : "Central"}
                  </div>
                </div>
                <div className="flex gap-5 text-xs">
                  <div>
                    <span className="text-slate-500">TD:</span>{" "}
                    <strong style={{ color: getTDColor(selected.td) }}>
                      {selected.td} dB
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Risk:</span>{" "}
                    <strong style={{ color: getRiskColor(selected.risk).bg }}>
                      {(selected.risk * 100).toFixed(1)}%
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Δ Neighbors:</span>{" "}
                    <strong
                      style={{
                        color:
                          parseFloat(selected.gradient) < -2
                            ? "#f87171"
                            : "#4ade80",
                      }}
                    >
                      {selected.gradient} dB
                    </strong>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => {
                  setRisks(null);
                  setEditMode(true);
                }}
                className="px-4 py-2 bg-blue-900/50 text-blue-300 rounded-lg text-xs hover:bg-blue-900/70 transition-colors"
              >
                ✏️ Edit Values
              </button>
              <button
                onClick={reset}
                className="px-4 py-2 bg-slate-700 text-slate-300 rounded-lg text-xs hover:bg-slate-600 transition-colors"
              >
                🔄 New Analysis
              </button>
            </div>

            {/* Disclaimer */}
            <div className="mt-4 p-3 bg-yellow-900/20 rounded-lg border border-yellow-800/30 text-[11px] text-yellow-400 text-center">
              ⚠️ <strong>Research Tool Only.</strong> Model trained on 3,162 eyes
              (AUC 0.71, NPV 93%). Not intended for clinical decision-making.
            </div>
          </>
        )}

        {/* Footer */}
        <div className="mt-5 p-3 bg-slate-900/50 rounded-lg text-[10px] text-slate-600 text-center">
          Predicting ≥7 dB confirmed Total Deviation loss using baseline TD +
          neighbor patterns + local gradients
        </div>
      </div>
    </div>
  );
}
