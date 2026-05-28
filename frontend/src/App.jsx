import { useState, useCallback, useRef } from "react";

// ── Palette & Theme ─────────────────────────────────────────────────────────
const C = {
  bg: "#0a0c10",
  panel: "#0f1117",
  border: "#1e2330",
  accent: "#00e5a0",
  accentDim: "#00e5a020",
  accentGlow: "#00e5a040",
  warn: "#ff6b35",
  warnDim: "#ff6b3520",
  blue: "#4a9eff",
  blueDim: "#4a9eff15",
  muted: "#4a5568",
  text: "#e2e8f0",
  textDim: "#718096",
  selected: "#00e5a0",
  rejected: "#ff6b35",
  error: "#f56565",
};

const style = {
  app: {
    minHeight: "100vh",
    background: C.bg,
    color: C.text,
    fontFamily: "'DM Mono', 'Fira Code', monospace",
    padding: "0",
    margin: "0",
  },
  header: {
    borderBottom: `1px solid ${C.border}`,
    padding: "24px 40px",
    display: "flex",
    alignItems: "center",
    gap: "16px",
    background: `linear-gradient(180deg, #0f1117 0%, ${C.bg} 100%)`,
  },
  logo: {
    width: 40, height: 40,
    background: `linear-gradient(135deg, ${C.accent}, ${C.blue})`,
    borderRadius: 8,
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 20,
  },
  headerTitle: { fontSize: 20, fontWeight: 700, letterSpacing: "0.05em", color: C.text },
  headerSub: { fontSize: 11, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase" },
  main: { maxWidth: 1200, margin: "0 auto", padding: "40px 40px" },
  grid: { display: "grid", gridTemplateColumns: "340px 1fr", gap: 24, alignItems: "start" },
  panel: {
    background: C.panel,
    border: `1px solid ${C.border}`,
    borderRadius: 12,
    padding: "24px",
  },
  sectionLabel: {
    fontSize: 10,
    color: C.muted,
    letterSpacing: "0.15em",
    textTransform: "uppercase",
    marginBottom: 12,
    display: "block",
  },
  dropZone: (active) => ({
    border: `2px dashed ${active ? C.accent : C.border}`,
    borderRadius: 10,
    padding: "32px 16px",
    textAlign: "center",
    cursor: "pointer",
    transition: "all 0.2s",
    background: active ? C.accentDim : "transparent",
  }),
  fileChip: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    background: C.blueDim,
    border: `1px solid ${C.blue}22`,
    borderRadius: 6,
    padding: "6px 10px",
    fontSize: 12,
    marginTop: 6,
    color: C.blue,
  },
  tagInput: {
    width: "100%",
    background: "#0a0c10",
    border: `1px solid ${C.border}`,
    borderRadius: 6,
    padding: "8px 12px",
    color: C.text,
    fontSize: 13,
    outline: "none",
    boxSizing: "border-box",
    fontFamily: "inherit",
  },
  tag: {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    background: C.accentDim,
    border: `1px solid ${C.accent}40`,
    borderRadius: 4,
    padding: "3px 8px",
    fontSize: 11,
    color: C.accent,
    margin: "2px",
  },
  btn: (variant = "primary") => ({
    padding: "10px 20px",
    borderRadius: 8,
    border: "none",
    cursor: "pointer",
    fontSize: 13,
    fontWeight: 600,
    fontFamily: "inherit",
    letterSpacing: "0.05em",
    transition: "all 0.2s",
    ...(variant === "primary"
      ? { background: C.accent, color: "#000" }
      : { background: "transparent", border: `1px solid ${C.border}`, color: C.textDim }),
  }),
  slider: {
    width: "100%",
    accentColor: C.accent,
    cursor: "pointer",
  },
  // Results
  resultCard: (status) => ({
    background: C.panel,
    border: `1px solid ${status === "selected" ? C.accent + "50" : status === "rejected" ? C.warn + "30" : C.error + "30"}`,
    borderRadius: 10,
    padding: "16px 20px",
    marginBottom: 12,
    position: "relative",
    overflow: "hidden",
  }),
  statusBadge: (status) => ({
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: "0.1em",
    textTransform: "uppercase",
    padding: "3px 8px",
    borderRadius: 4,
    color: status === "selected" ? C.accent : status === "rejected" ? C.warn : C.error,
    background: status === "selected" ? C.accentDim : status === "rejected" ? C.warnDim : C.error + "20",
  }),
  scoreBar: (score) => ({
    height: 4,
    borderRadius: 2,
    background: `linear-gradient(90deg, ${score >= 70 ? C.accent : score >= 40 ? "#f6c90e" : C.warn} ${score}%, ${C.border} ${score}%)`,
    marginTop: 8,
    marginBottom: 4,
  }),
  kwChip: (type) => ({
    display: "inline-block",
    fontSize: 10,
    padding: "2px 7px",
    borderRadius: 3,
    margin: "2px",
    background: type === "matched" ? C.accentDim : C.warnDim,
    color: type === "matched" ? C.accent : C.warn,
    border: `1px solid ${type === "matched" ? C.accent + "40" : C.warn + "40"}`,
  }),
};

// ── Subcomponents ────────────────────────────────────────────────────────────

function SummaryBar({ summary }) {
  const items = [
    { label: "Total", val: summary.total, color: C.blue },
    { label: "Selected", val: summary.selected, color: C.accent },
    { label: "Rejected", val: summary.rejected, color: C.warn },
    { label: "Avg Score", val: summary.avg_score + "%", color: C.textDim },
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 20 }}>
      {items.map(({ label, val, color }) => (
        <div key={label} style={{ ...style.panel, padding: "14px 16px", borderColor: color + "30" }}>
          <div style={{ fontSize: 22, fontWeight: 700, color }}>{val}</div>
          <div style={{ fontSize: 10, color: C.muted, letterSpacing: "0.1em", textTransform: "uppercase", marginTop: 2 }}>{label}</div>
        </div>
      ))}
    </div>
  );
}

function WordCloud({ words }) {
  if (!words || !words.length) return null;
  const max = words[0]?.count || 1;
  return (
    <div style={{ marginTop: 8, lineHeight: 2 }}>
      {words.slice(0, 15).map(({ word, count }) => {
        const ratio = count / max;
        const size = 10 + ratio * 8;
        const op = 0.4 + ratio * 0.6;
        return (
          <span key={word} style={{ fontSize: size, opacity: op, color: C.accent, marginRight: 8, cursor: "default" }}>
            {word}
          </span>
        );
      })}
    </div>
  );
}

function ResultCard({ r, rank }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div style={style.resultCard(r.status)}>
      {/* Rank ribbon */}
      <div style={{
        position: "absolute", left: 0, top: 0, bottom: 0, width: 3,
        background: r.status === "selected" ? C.accent : r.status === "rejected" ? C.warn : C.error,
        borderRadius: "10px 0 0 10px"
      }} />
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span style={{ fontSize: 11, color: C.muted }}>#{rank}</span>
            <span style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{r.candidate_name}</span>
            <span style={style.statusBadge(r.status)}>{r.status}</span>
          </div>
          <div style={{ fontSize: 11, color: C.textDim, marginTop: 3 }}>
            {r.email && <span>✉ {r.email} &nbsp;</span>}
            {r.phone && <span>☎ {r.phone} &nbsp;</span>}
            <span style={{ color: C.muted }}>📄 {r.filename}</span>
          </div>
        </div>
        <div style={{ textAlign: "right", minWidth: 70 }}>
          <div style={{ fontSize: 26, fontWeight: 800, color: r.score >= 70 ? C.accent : r.score >= 40 ? "#f6c90e" : C.warn }}>
            {r.score}
          </div>
          <div style={{ fontSize: 9, color: C.muted, letterSpacing: "0.1em" }}>SCORE</div>
        </div>
      </div>

      <div style={style.scoreBar(r.score)} />

      {/* Keywords summary */}
      <div style={{ marginTop: 8, fontSize: 12 }}>
        {r.matched_keywords?.map(kw => <span key={kw} style={style.kwChip("matched")}>✓ {kw}</span>)}
        {r.missing_keywords?.map(kw => <span key={kw} style={style.kwChip("missing")}>✗ {kw}</span>)}
      </div>

      {/* Expand */}
      {!r.error && (
        <button
          onClick={() => setExpanded(!expanded)}
          style={{ ...style.btn("ghost"), padding: "4px 8px", fontSize: 10, marginTop: 10, letterSpacing: "0.08em" }}
        >
          {expanded ? "▲ LESS" : "▼ MORE DETAILS"}
        </button>
      )}
      {r.error && <div style={{ color: C.error, fontSize: 11, marginTop: 8 }}>⚠ {r.error}</div>}

      {expanded && (
        <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${C.border}` }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <span style={style.sectionLabel}>Sections Detected</span>
              <div style={{ fontSize: 12, color: C.textDim }}>
                {r.sections_found?.length ? r.sections_found.join(" · ") : "—"}
              </div>
            </div>
            <div>
              <span style={style.sectionLabel}>Word Count</span>
              <div style={{ fontSize: 12, color: C.textDim }}>{r.word_count} tokens</div>
            </div>
          </div>
          <div style={{ marginTop: 12 }}>
            <span style={style.sectionLabel}>Top Terms in Resume</span>
            <WordCloud words={r.word_cloud} />
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────

export default function ResumeScreener() {
  const [files, setFiles] = useState([]);
  const [keywords, setKeywords] = useState(["Python", "Java", "SQL", "Machine Learning"]);
  const [kwInput, setKwInput] = useState("");
  const [minScore, setMinScore] = useState(50);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef();

  const addFiles = (newFiles) => {
    const pdfs = Array.from(newFiles).filter(f => f.name.toLowerCase().endsWith(".pdf"));
    setFiles(prev => {
      const existing = new Set(prev.map(f => f.name));
      return [...prev, ...pdfs.filter(f => !existing.has(f.name))];
    });
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    addFiles(e.dataTransfer.files);
  }, []);

  const addKeyword = (e) => {
    if ((e.key === "Enter" || e.key === ",") && kwInput.trim()) {
      e.preventDefault();
      const kw = kwInput.trim().replace(/,$/, "");
      if (kw && !keywords.includes(kw)) setKeywords(prev => [...prev, kw]);
      setKwInput("");
    }
  };

  const removeKeyword = (kw) => setKeywords(prev => prev.filter(k => k !== kw));
  const removeFile = (name) => setFiles(prev => prev.filter(f => f.name !== name));

  const runScreening = async () => {
    if (!files.length) { setError("Please upload at least one PDF resume."); return; }
    if (!keywords.length) { setError("Please add at least one skill keyword."); return; }
    setError(null);
    setLoading(true);
    setResults(null);
    setSummary(null);

    const fd = new FormData();
    files.forEach(f => fd.append("files[]", f));
    fd.append("keywords", JSON.stringify(keywords));
    fd.append("min_score", minScore);

    try {
      const res = await fetch("http://localhost:5000/api/screen", {
        method: "POST",
        body: fd,
      });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const data = await res.json();
      setResults(data.results);
      setSummary(data.summary);
    } catch (err) {
      setError("Could not connect to backend. Make sure Flask server is running on port 5000.\n\nDemo mode: Showing mock results below.");
      // Provide DEMO results when backend unavailable
      const demo = files.map((f, i) => {
        const mockMatched = keywords.slice(0, Math.max(1, keywords.length - i));
        const mockMissing = keywords.slice(mockMatched.length);
        const score = Math.round((mockMatched.length / keywords.length) * 100 * (0.8 + Math.random() * 0.2));
        return {
          filename: f.name,
          candidate_name: ["Rahul Sharma", "Priya Nair", "Aditya Kumar", "Sneha Rao", "Vikram Singh"][i % 5],
          email: `candidate${i + 1}@email.com`,
          phone: `+91 9${String(800000000 + i * 111111111).slice(0, 9)}`,
          score,
          matched_keywords: mockMatched,
          missing_keywords: mockMissing,
          keyword_details: {},
          sections_found: ["Education", "Skills", "Experience", "Projects"],
          word_count: 300 + i * 50,
          word_cloud: [{ word: "python", count: 5 }, { word: "java", count: 3 }, { word: "sql", count: 2 }],
          status: score >= minScore ? "selected" : "rejected",
          error: null,
        };
      });
      demo.sort((a, b) => b.score - a.score);
      setResults(demo);
      setSummary({
        total: demo.length,
        selected: demo.filter(r => r.status === "selected").length,
        rejected: demo.filter(r => r.status === "rejected").length,
        errors: 0,
        avg_score: Math.round(demo.reduce((s, r) => s + r.score, 0) / demo.length),
      });
    } finally {
      setLoading(false);
    }
  };

  const downloadCSV = () => {
    if (!results) return;
    const header = "Rank,Candidate,Email,Phone,Score,Status,Matched,Missing,File";
    const rows = results.map((r, i) =>
      `${i + 1},"${r.candidate_name}","${r.email || ""}","${r.phone || ""}",${r.score},${r.status},"${r.matched_keywords?.join("; ")}","${r.missing_keywords?.join("; ")}","${r.filename}"`
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "screening_results.csv"; a.click();
  };

  const filtered = results
    ? filter === "all" ? results : results.filter(r => r.status === filter)
    : [];

  return (
    <div style={style.app}>
      {/* Header */}
      <div style={style.header}>
        <div style={style.logo}>🔍</div>
        <div>
          <div style={style.headerTitle}>ResumeIQ Screener</div>
          <div style={style.headerSub}>NLP · Keyword Extraction · Candidate Ranking</div>
        </div>
      </div>

      <div style={style.main}>
        {/* Summary */}
        {summary && <SummaryBar summary={summary} />}

        <div style={style.grid}>
          {/* ── LEFT PANEL: Config ── */}
          <div>
            {/* Upload */}
            <div style={style.panel}>
              <span style={style.sectionLabel}>📁 Upload Resumes (PDF)</span>
              <div
                style={style.dropZone(dragOver)}
                onClick={() => fileInputRef.current.click()}
                onDrop={onDrop}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
              >
                <div style={{ fontSize: 28, marginBottom: 6 }}>⬆</div>
                <div style={{ fontSize: 13, color: C.textDim }}>Drop PDFs here or click to browse</div>
                <div style={{ fontSize: 10, color: C.muted, marginTop: 4 }}>Multiple files supported</div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                multiple
                onChange={(e) => addFiles(e.target.files)}
                style={{ display: "none" }}
              />
              {files.length > 0 && (
                <div style={{ marginTop: 10 }}>
                  {files.map(f => (
                    <div key={f.name} style={style.fileChip}>
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 200 }}>
                        📄 {f.name}
                      </span>
                      <button
                        onClick={() => removeFile(f.name)}
                        style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 14, padding: 0, marginLeft: 8 }}
                      >×</button>
                    </div>
                  ))}
                  <div style={{ fontSize: 10, color: C.muted, marginTop: 6 }}>{files.length} file(s) ready</div>
                </div>
              )}
            </div>

            {/* Keywords */}
            <div style={{ ...style.panel, marginTop: 16 }}>
              <span style={style.sectionLabel}>🏷 Required Skill Keywords</span>
              <input
                style={style.tagInput}
                placeholder="Type keyword, press Enter..."
                value={kwInput}
                onChange={e => setKwInput(e.target.value)}
                onKeyDown={addKeyword}
              />
              <div style={{ marginTop: 8 }}>
                {keywords.map(kw => (
                  <span key={kw} style={style.tag}>
                    {kw}
                    <span onClick={() => removeKeyword(kw)} style={{ cursor: "pointer", opacity: 0.6, marginLeft: 2 }}>×</span>
                  </span>
                ))}
              </div>
              <div style={{ fontSize: 10, color: C.muted, marginTop: 8 }}>
                {keywords.length} keywords · Press Enter to add
              </div>
            </div>

            {/* Threshold */}
            <div style={{ ...style.panel, marginTop: 16 }}>
              <span style={style.sectionLabel}>⚡ Minimum Match Score</span>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <input
                  type="range" min="10" max="95" step="5"
                  value={minScore}
                  onChange={e => setMinScore(Number(e.target.value))}
                  style={style.slider}
                />
                <span style={{ fontSize: 20, fontWeight: 700, color: C.accent, minWidth: 45 }}>{minScore}%</span>
              </div>
              <div style={{ fontSize: 10, color: C.muted, marginTop: 4 }}>
                Candidates below this score are rejected
              </div>
            </div>

            {/* Quick presets */}
            <div style={{ ...style.panel, marginTop: 16 }}>
              <span style={style.sectionLabel}>⚙ Preset Keyword Sets</span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {[
                  { label: "Java Full Stack", kws: ["Java", "Spring Boot", "React", "SQL", "REST API", "Maven"] },
                  { label: "Data Science", kws: ["Python", "Machine Learning", "Pandas", "NumPy", "SQL", "TensorFlow"] },
                  { label: "DevOps", kws: ["Docker", "Kubernetes", "Jenkins", "AWS", "Linux", "CI/CD"] },
                  { label: "Frontend", kws: ["React", "JavaScript", "CSS", "HTML", "TypeScript", "Node.js"] },
                ].map(({ label, kws }) => (
                  <button
                    key={label}
                    style={{ ...style.btn("ghost"), padding: "4px 10px", fontSize: 10 }}
                    onClick={() => setKeywords(kws)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Run */}
            <button
              style={{ ...style.btn("primary"), width: "100%", marginTop: 16, padding: "14px", fontSize: 14 }}
              onClick={runScreening}
              disabled={loading}
            >
              {loading ? "⏳ Analyzing Resumes..." : "▶ RUN SCREENING"}
            </button>

            {results && (
              <button
                style={{ ...style.btn("ghost"), width: "100%", marginTop: 8, padding: "10px" }}
                onClick={downloadCSV}
              >
                ↓ Export CSV Report
              </button>
            )}
          </div>

          {/* ── RIGHT PANEL: Results ── */}
          <div>
            {!results && !loading && (
              <div style={{ ...style.panel, textAlign: "center", padding: "60px 40px" }}>
                <div style={{ fontSize: 48, marginBottom: 16 }}>🤖</div>
                <div style={{ fontSize: 16, color: C.muted }}>Upload resumes and configure keywords</div>
                <div style={{ fontSize: 12, color: C.muted, marginTop: 8 }}>to begin NLP-powered screening</div>
              </div>
            )}

            {loading && (
              <div style={{ ...style.panel, textAlign: "center", padding: "60px 40px" }}>
                <div style={{ fontSize: 36, marginBottom: 16, animation: "spin 1s linear infinite" }}>⚙</div>
                <div style={{ fontSize: 14, color: C.accent }}>Extracting text & running NLP analysis...</div>
                <div style={{ fontSize: 11, color: C.muted, marginTop: 8 }}>Processing {files.length} resume(s)</div>
              </div>
            )}

            {error && (
              <div style={{
                background: "#1a0e0e", border: `1px solid ${C.error}40`,
                borderRadius: 10, padding: "14px 16px", marginBottom: 16,
                fontSize: 12, color: C.error, whiteSpace: "pre-line"
              }}>
                ⚠ {error}
              </div>
            )}

            {results && (
              <>
                {/* Filter tabs */}
                <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                  {["all", "selected", "rejected"].map(f => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      style={{
                        ...style.btn("ghost"),
                        padding: "6px 14px", fontSize: 11,
                        borderColor: filter === f ? C.accent : C.border,
                        color: filter === f ? C.accent : C.textDim,
                      }}
                    >
                      {f.toUpperCase()} ({
                        f === "all" ? results.length :
                        results.filter(r => r.status === f).length
                      })
                    </button>
                  ))}
                </div>

                {/* Cards */}
                {filtered.map((r, i) => (
                  <ResultCard key={r.filename} r={r} rank={results.indexOf(r) + 1} />
                ))}

                {filtered.length === 0 && (
                  <div style={{ ...style.panel, textAlign: "center", padding: "40px", color: C.muted }}>
                    No candidates in this category.
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{ marginTop: 40, paddingTop: 20, borderTop: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", fontSize: 10, color: C.muted }}>
          <span>ResumeIQ Screener · NLP Resume Analyzer</span>
          <span>TF-IDF Scoring · Keyword Extraction · Candidate Ranking</span>
        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; } ::-webkit-scrollbar-track { background: #0a0c10; }
        ::-webkit-scrollbar-thumb { background: #1e2330; border-radius: 3px; }
        input[type=range]::-webkit-slider-thumb { background: #00e5a0; }
        button:hover { opacity: 0.85; }
      `}</style>
    </div>
  );
}
