import { useState, useEffect } from "react";

const ACTIVITY_TYPES = [
  { id: "plateau", label: "Tournage", emoji: "🎬", color: "#132CFF" },
  { id: "montage", label: "Montage", emoji: "✂️", color: "#132CFF" },
  { id: "preprod", label: "Pré-production", emoji: "📐", color: "#132CFF" },
  { id: "admin", label: "Admin / Devis / Factures", emoji: "📋", color: "#132CFF" },
  { id: "business", label: "Clients / Prospection / Relances", emoji: "📡", color: "#132CFF" },
  { id: "contenu", label: "Création de contenu", emoji: "✦", color: "#132CFF" },
];

const MONTHS = ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"];
const DAYS_SHORT = ["L", "M", "M", "J", "V", "S", "D"];

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}
function getFirstDayOfMonth(year, month) {
  return (new Date(year, month, 1).getDay() + 6) % 7;
}
function toKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
function todayKey() {
  const t = new Date();
  return toKey(t.getFullYear(), t.getMonth(), t.getDate());
}

const STORAGE_KEY = "fayçal_tracker_v1";

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}
function saveData(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
}

// ── helpers ──────────────────────────────────────────────────────────────────

function getMonthStats(data, year, month) {
  const days = getDaysInMonth(year, month);
  const stats = {};
  ACTIVITY_TYPES.forEach(a => (stats[a.id] = 0));
  let activeDays = 0;
  for (let d = 1; d <= days; d++) {
    const k = toKey(year, month, d);
    const acts = data[k]?.activities || [];
    if (acts.length > 0) activeDays++;
    acts.forEach(id => { if (stats[id] !== undefined) stats[id]++; });
  }
  return { stats, activeDays, totalDays: days };
}

function getQuarterStats(data, year, quarter) {
  // quarter: 0-3
  const months = [quarter * 3, quarter * 3 + 1, quarter * 3 + 2];
  const stats = {};
  ACTIVITY_TYPES.forEach(a => (stats[a.id] = 0));
  let activeDays = 0, totalDays = 0;
  months.forEach(m => {
    const s = getMonthStats(data, year, m);
    activeDays += s.activeDays;
    totalDays += s.totalDays;
    ACTIVITY_TYPES.forEach(a => (stats[a.id] += s.stats[a.id]));
  });
  return { stats, activeDays, totalDays };
}

function getYearStats(data, year) {
  const stats = {};
  ACTIVITY_TYPES.forEach(a => (stats[a.id] = 0));
  let activeDays = 0, totalDays = 0;
  for (let m = 0; m < 12; m++) {
    const s = getMonthStats(data, year, m);
    activeDays += s.activeDays;
    totalDays += s.totalDays;
    ACTIVITY_TYPES.forEach(a => (stats[a.id] += s.stats[a.id]));
  }
  return { stats, activeDays, totalDays };
}

// ── ActivityBar ───────────────────────────────────────────────────────────────

function ActivityBars({ stats, totalDays }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      {ACTIVITY_TYPES.map(type => {
        const count = stats[type.id];
        const pct = totalDays > 0 ? count / totalDays : 0;
        return (
          <div key={type.id} style={{
            background: "#F7F7F7", border: "1px solid #E8E8E8",
            borderRadius: "8px", padding: "14px 16px",
            display: "flex", alignItems: "center", gap: "14px",
          }}>
            <span style={{ fontSize: "16px" }}>{type.emoji}</span>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                <span style={{ fontSize: "12px", color: "#AAAAAA" }}>{type.label}</span>
                <span style={{ fontSize: "12px", fontWeight: "600", color: count > 0 ? "#132CFF" : "#CCCCCC" }}>{count} j</span>
              </div>
              <div style={{ height: "3px", background: "#E8E8E8", borderRadius: "2px", overflow: "hidden" }}>
                <div style={{
                  height: "100%", width: `${Math.min(pct * 100, 100)}%`,
                  background: "#FFE500", borderRadius: "2px", transition: "width 0.4s ease",
                }} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── MiniBar chart ─────────────────────────────────────────────────────────────

function BarChart({ bars, highlight }) {
  const max = Math.max(...bars.map(b => b.value), 1);
  return (
    <div style={{ display: "flex", gap: "8px", alignItems: "flex-end", height: "90px" }}>
      {bars.map((b, i) => {
        const h = Math.max((b.value / max) * 70, b.value > 0 ? 6 : 2);
        const isH = b.highlight;
        return (
          <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "5px" }}>
            <div style={{ fontSize: "10px", color: isH ? "#132CFF" : "#CCCCCC" }}>{b.value || ""}</div>
            <div style={{
              width: "100%", height: `${h}px`,
              background: isH ? "#FFE500" : "#F0F0F0",
              borderRadius: "3px 3px 0 0", transition: "height 0.3s ease",
            }} />
            <div style={{ fontSize: "9px", color: isH ? "#0A0A0A" : "#CCCCCC", letterSpacing: "0.04em", textAlign: "center" }}>{b.label}</div>
          </div>
        );
      })}
    </div>
  );
}

// ── Hero counter ──────────────────────────────────────────────────────────────

function HeroCounter({ activeDays, totalDays, label }) {
  return (
    <div style={{
      background: "#132CFF", borderRadius: "10px", padding: "20px 24px",
      marginBottom: "20px", border: "none",
      display: "flex", alignItems: "center", justifyContent: "space-between",
    }}>
      <div>
        <div style={{ fontSize: "11px", color: "rgba(255,255,255,0.6)", letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: "6px" }}>
          {label}
        </div>
        <div style={{ fontSize: "42px", fontWeight: 900, color: "#FFE500", lineHeight: 1 }}>
          {activeDays}
        </div>
      </div>
      <div style={{ textAlign: "right" }}>
        <div style={{ fontSize: "11px", color: "rgba(255,255,255,0.6)", letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: "6px" }}>sur</div>
        <div style={{ fontSize: "28px", fontWeight: 700, color: "rgba(255,255,255,0.4)" }}>
          {totalDays} j
        </div>
      </div>
    </div>
  );
}

// ── DashboardView ─────────────────────────────────────────────────────────────

function DashboardView({ data, today, MONTHS }) {
  const [statsView, setStatsView] = useState("mois"); // mois | trimestre | année
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const currentQuarter = Math.floor(today.getMonth() / 3);
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth());
  const [selectedQuarter, setSelectedQuarter] = useState(currentQuarter);
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());

  // ── MOIS ──
  function prevMonth() {
    if (selectedMonth === 0) { setSelectedMonth(11); setSelectedYear(y => y - 1); }
    else setSelectedMonth(m => m - 1);
  }
  function nextMonth() {
    if (selectedMonth === 11) { setSelectedMonth(0); setSelectedYear(y => y + 1); }
    else setSelectedMonth(m => m + 1);
  }

  // ── TRIMESTRE ──
  function prevQ() {
    if (selectedQuarter === 0) { setSelectedQuarter(3); setSelectedYear(y => y - 1); }
    else setSelectedQuarter(q => q - 1);
  }
  function nextQ() {
    if (selectedQuarter === 3) { setSelectedQuarter(0); setSelectedYear(y => y + 1); }
    else setSelectedQuarter(q => q + 1);
  }

  // ── ANNÉE ──
  function prevYear() { setSelectedYear(y => y - 1); }
  function nextYear() { setSelectedYear(y => y + 1); }

  const QUARTER_LABELS = ["T1", "T2", "T3", "T4"];
  const QUARTER_MONTHS = [[0,1,2],[3,4,5],[6,7,8],[9,10,11]];

  // Compute stats
  const monthStats = getMonthStats(data, selectedYear, selectedMonth);
  const quarterStats = getQuarterStats(data, selectedYear, selectedQuarter);
  const yearStats = getYearStats(data, selectedYear);

  // Bar chart data per view
  function getMonthBars() {
    // last 6 months
    const result = [];
    for (let i = 5; i >= 0; i--) {
      let m = selectedMonth - i;
      let y = selectedYear;
      if (m < 0) { m += 12; y -= 1; }
      const s = getMonthStats(data, y, m);
      result.push({ label: MONTHS[m], value: s.activeDays, highlight: m === selectedMonth && y === selectedYear });
    }
    return result;
  }

  function getQuarterBars() {
    // 4 quarters of selected year
    return QUARTER_LABELS.map((label, q) => {
      const s = getQuarterStats(data, selectedYear, q);
      return { label, value: s.activeDays, highlight: q === selectedQuarter };
    });
  }

  function getYearBars() {
    // last 3 years
    return [-2, -1, 0].map(offset => {
      const y = selectedYear + offset;
      const s = getYearStats(data, y);
      return { label: String(y), value: s.activeDays, highlight: offset === 0 };
    });
  }

  const currentStats = statsView === "mois" ? monthStats : statsView === "trimestre" ? quarterStats : yearStats;

  return (
    <div style={{ padding: "28px", maxWidth: "680px", margin: "0 auto" }}>

      {/* Sub-tabs */}
      <div style={{ display: "flex", gap: "4px", background: "#F2F2F2", borderRadius: "8px", padding: "4px", marginBottom: "28px" }}>
        {["mois", "trimestre", "année"].map(v => (
          <button key={v} className="tab-btn" onClick={() => setStatsView(v)} style={{
            flex: 1,
            padding: "7px 0",
            borderRadius: "6px",
            fontSize: "11px",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: statsView === v ? "#FFFFFF" : "#AAAAAA",
            background: statsView === v ? "#132CFF" : "transparent",
            fontWeight: statsView === v ? "600" : "400",
          }}>{v}</button>
        ))}
      </div>

      {/* Navigator */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
        <button className="tab-btn"
          onClick={statsView === "mois" ? prevMonth : statsView === "trimestre" ? prevQ : prevYear}
          style={{ color: "#AAAAAA", fontSize: "18px", padding: "4px 8px" }}>←</button>
        <span style={{ fontSize: "13px", letterSpacing: "0.15em", textTransform: "uppercase", color: "#0A0A0A", fontWeight: "600" }}>
          {statsView === "mois" && `${MONTHS[selectedMonth]} ${selectedYear}`}
          {statsView === "trimestre" && `${QUARTER_LABELS[selectedQuarter]} · ${selectedYear}`}
          {statsView === "année" && selectedYear}
        </span>
        <button className="tab-btn"
          onClick={statsView === "mois" ? nextMonth : statsView === "trimestre" ? nextQ : nextYear}
          style={{ color: "#AAAAAA", fontSize: "18px", padding: "4px 8px" }}>→</button>
      </div>

      {/* Hero */}
      <HeroCounter
        activeDays={currentStats.activeDays}
        totalDays={currentStats.totalDays}
        label={statsView === "mois" ? "Jours actifs" : statsView === "trimestre" ? "Jours actifs ce trimestre" : "Jours actifs cette année"}
      />

      {/* Activity breakdown */}
      <div style={{ marginBottom: "32px" }}>
        <ActivityBars stats={currentStats.stats} totalDays={currentStats.totalDays} />
      </div>

      {/* Bar chart */}
      <div style={{ borderTop: "1px solid #E8E8E8", paddingTop: "24px" }}>
        <div style={{ fontSize: "11px", letterSpacing: "0.15em", color: "#CCCCCC", textTransform: "uppercase", marginBottom: "16px" }}>
          {statsView === "mois" && "6 derniers mois"}
          {statsView === "trimestre" && `Trimestres ${selectedYear}`}
          {statsView === "année" && "Sur 3 ans"}
        </div>
        <BarChart bars={
          statsView === "mois" ? getMonthBars() :
          statsView === "trimestre" ? getQuarterBars() :
          getYearBars()
        } />
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function App() {
  const today = new Date();
  const [view, setView] = useState("journal"); // journal | dashboard
  const [data, setData] = useState(loadData);
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [note, setNote] = useState("");
  const [editingNote, setEditingNote] = useState(false);

  useEffect(() => { saveData(data); }, [data]);

  useEffect(() => {
    setNote(data[selectedDate]?.note || "");
    setEditingNote(false);
  }, [selectedDate]);

  const entry = data[selectedDate] || { activities: [], note: "" };

  function toggleActivity(id) {
    const current = entry.activities || [];
    const next = current.includes(id) ? current.filter(a => a !== id) : [...current, id];
    setData(prev => ({ ...prev, [selectedDate]: { ...prev[selectedDate], activities: next } }));
  }

  function saveNote() {
    setData(prev => ({ ...prev, [selectedDate]: { ...prev[selectedDate], note } }));
    setEditingNote(false);
  }

  // Calendar
  function renderCalendar() {
    const daysInMonth = getDaysInMonth(currentYear, currentMonth);
    const firstDay = getFirstDayOfMonth(currentYear, currentMonth);
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    const key = toKey(currentYear, currentMonth, cells[cells.length - 1]);
    return cells;
  }

  const cells = renderCalendar();

  function prevMonth() {
    if (currentMonth === 0) { setCurrentYear(y => y - 1); setCurrentMonth(11); }
    else setCurrentMonth(m => m - 1);
  }
  function nextMonth() {
    if (currentMonth === 11) { setCurrentYear(y => y + 1); setCurrentMonth(0); }
    else setCurrentMonth(m => m + 1);
  }

  const tk = todayKey();
  const selectedParts = selectedDate.split("-");
  const selectedDisplay = selectedParts[2] + " " + MONTHS[parseInt(selectedParts[1]) - 1] + " " + selectedParts[0];

  // Color dot for calendar cell
  function getCellColor(day) {
    if (!day) return null;
    const k = toKey(currentYear, currentMonth, day);
    const acts = data[k]?.activities || [];
    if (acts.length === 0) return null;
    // dominant activity
    const type = ACTIVITY_TYPES.find(a => acts.includes(a.id));
    return type?.color || "#aaa";
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "#FFFFFF",
      color: "#0A0A0A",
      fontFamily: "'Work Sans', sans-serif",
      padding: "0",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Work+Sans:wght@300;400;500;600;700;900&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #f5f5f5; }
        ::-webkit-scrollbar-thumb { background: #ddd; border-radius: 2px; }
        .tab-btn { background: none; border: none; cursor: pointer; font-family: inherit; }
        .tab-btn:hover { opacity: 0.6; }
        .activity-chip { cursor: pointer; transition: all 0.15s ease; border: none; font-family: inherit; }
        .activity-chip:hover { transform: translateY(-1px); }
        .cal-cell { cursor: pointer; transition: background 0.1s; border-radius: 4px; }
        .cal-cell:hover { background: rgba(19,44,255,0.05); }
        textarea { resize: none; outline: none; font-family: inherit; }
        textarea:focus { border-color: #132CFF !important; }
        .btn-save { cursor: pointer; font-family: inherit; transition: opacity 0.15s; }
        .btn-save:hover { opacity: 0.75; }
      `}</style>

      {/* Header */}
      <div style={{
        borderBottom: "1px solid #E8E8E8",
        padding: "20px 28px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}>
        <div>
          <div style={{ fontSize: "11px", letterSpacing: "0.2em", color: "#AAAAAA", textTransform: "uppercase", marginBottom: "4px" }}>Activité freelance</div>
          <div style={{ fontSize: "22px", fontWeight: 900, letterSpacing: "-0.02em", color: "#132CFF" }}>
            Fayçal
          </div>
        </div>
        <div style={{ display: "flex", gap: "4px", background: "#F2F2F2", borderRadius: "8px", padding: "4px" }}>
          {["journal", "dashboard"].map(v => (
            <button key={v} className="tab-btn" onClick={() => setView(v)} style={{
              padding: "7px 18px",
              borderRadius: "6px",
              fontSize: "11px",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: view === v ? "#FFFFFF" : "#AAAAAA",
              background: view === v ? "#132CFF" : "transparent",
              fontWeight: view === v ? "600" : "400",
            }}>
              {v === "journal" ? "Journal" : "Stats"}
            </button>
          ))}
        </div>
      </div>

      {view === "journal" && (
        <div style={{ padding: "28px", maxWidth: "680px", margin: "0 auto" }}>

          {/* Month nav + calendar */}
          <div style={{ marginBottom: "32px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
              <button className="tab-btn" onClick={prevMonth} style={{ color: "#AAAAAA", fontSize: "18px", padding: "4px 8px" }}>←</button>
              <span style={{ fontSize: "13px", letterSpacing: "0.15em", textTransform: "uppercase", color: "#0A0A0A" }}>
                {MONTHS[currentMonth]} {currentYear}
              </span>
              <button className="tab-btn" onClick={nextMonth} style={{ color: "#AAAAAA", fontSize: "18px", padding: "4px 8px" }}>→</button>
            </div>

            {/* Day headers */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "3px", marginBottom: "4px" }}>
              {DAYS_SHORT.map((d, i) => (
                <div key={i} style={{ textAlign: "center", fontSize: "10px", color: "#CCCCCC", letterSpacing: "0.1em", padding: "4px 0" }}>{d}</div>
              ))}
            </div>

            {/* Calendar cells */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "3px" }}>
              {cells.map((day, i) => {
                if (!day) return <div key={i} />;
                const k = toKey(currentYear, currentMonth, day);
                const isSelected = k === selectedDate;
                const isToday = k === tk;
                const dotColor = getCellColor(day);
                const acts = data[k]?.activities || [];
                return (
                  <div key={i} className="cal-cell" onClick={() => setSelectedDate(k)} style={{
                    padding: "6px 0 5px",
                    textAlign: "center",
                    position: "relative",
                    background: isSelected ? "#132CFF" : "transparent",
                    border: isToday && !isSelected ? "1px solid #132CFF" : "1px solid transparent",
                  }}>
                    <span style={{
                      fontSize: "12px",
                      fontWeight: isSelected ? "600" : "400",
                      color: isSelected ? "#FFFFFF" : isToday ? "#132CFF" : "#AAAAAA",
                    }}>{day}</span>
                    {dotColor && (
                      <div style={{ display: "flex", justifyContent: "center", gap: "2px", marginTop: "3px", flexWrap: "wrap" }}>
                        {acts.slice(0, 3).map((id, idx) => {
                          const t = ACTIVITY_TYPES.find(a => a.id === id);
                          return <div key={idx} style={{ width: "4px", height: "4px", borderRadius: "50%", background: t?.color || "#aaa" }} />;
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected day */}
          <div style={{ borderTop: "1px solid #E8E8E8", paddingTop: "28px" }}>
            <div style={{ fontSize: "11px", letterSpacing: "0.2em", color: "#AAAAAA", textTransform: "uppercase", marginBottom: "16px" }}>
              {selectedDate === tk ? "Aujourd'hui — " : ""}{selectedDisplay}
            </div>

            {/* Activity chips */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "28px" }}>
              {ACTIVITY_TYPES.map(type => {
                const active = (entry.activities || []).includes(type.id);
                return (
                  <button key={type.id} className="activity-chip" onClick={() => toggleActivity(type.id)} style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "14px",
                    padding: "12px 16px",
                    borderRadius: "8px",
                    background: active ? "#FFE500" : "#F7F7F7",
                    border: active ? "1px solid #FFE500" : "1px solid #E8E8E8",
                    textAlign: "left",
                  }}>
                    <span style={{ fontSize: "18px" }}>{type.emoji}</span>
                    <span style={{ fontSize: "13px", color: active ? "#0A0A0A" : "#AAAAAA", fontWeight: active ? "600" : "400", letterSpacing: "0.02em", flex: 1 }}>
                      {type.label}
                    </span>
                    {active && (
                      <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#132CFF" }} />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Note */}
            <div>
              <div style={{ fontSize: "11px", letterSpacing: "0.15em", color: "#CCCCCC", textTransform: "uppercase", marginBottom: "10px" }}>Note du jour</div>
              {editingNote ? (
                <div>
                  <textarea
                    value={note}
                    onChange={e => setNote(e.target.value)}
                    placeholder="Ce qui s'est passé, un client, une idée..."
                    rows={4}
                    style={{
                      width: "100%",
                      background: "#F7F7F7",
                      border: "1px solid #E8E8E8",
                      borderRadius: "8px",
                      color: "#0A0A0A",
                      fontSize: "13px",
                      lineHeight: "1.7",
                      padding: "14px",
                      marginBottom: "10px",
                    }}
                  />
                  <button className="btn-save" onClick={saveNote} style={{
                    background: "#132CFF",
                    color: "#fff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "8px 20px",
                    fontSize: "11px",
                    letterSpacing: "0.15em",
                    textTransform: "uppercase",
                    fontWeight: "600",
                  }}>Enregistrer</button>
                </div>
              ) : (
                <div onClick={() => setEditingNote(true)} style={{
                  minHeight: "60px",
                  background: "#F7F7F7",
                  border: "1px solid #E8E8E8",
                  borderRadius: "8px",
                  padding: "14px",
                  fontSize: "13px",
                  color: entry.note ? "#0A0A0A" : "#CCCCCC",
                  lineHeight: "1.7",
                  cursor: "text",
                  fontStyle: entry.note ? "normal" : "italic",
                }}>
                  {entry.note || "Ajouter une note…"}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {view === "dashboard" && (
        <DashboardView data={data} today={today} MONTHS={MONTHS} />
      )}
    </div>
  );
}