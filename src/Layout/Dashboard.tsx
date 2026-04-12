import { useState, useEffect } from "react";
import {
  LayoutDashboard, BookOpen, MessageCircle, BarChart2,
  CalendarDays, Settings, Search, Bell, ChevronRight,
  ChevronLeft, Pencil,
} from "lucide-react";

/* ── design tokens ── */
const COLOR_PURPLE       = "#8a70d6";
const COLOR_PURPLE_LIGHT = "#e9e3ff";
const COLOR_DARK         = "#424040";
const COLOR_BG           = "#fbfbfb";

/* ── static data (declared after consts so string refs are safe) ── */
const NAV_ITEMS = [
  { icon: LayoutDashboard, label: "Dashboard" },
  { icon: BookOpen,        label: "Courses"   },
  { icon: MessageCircle,   label: "Chats"     },
  { icon: BarChart2,       label: "Grades"    },
  { icon: CalendarDays,    label: "Schedule"  },
  { icon: Settings,        label: "Settings"  },
];

const COURSES = [
  {
    title: "Geography",
    lessons: 12,
    bg: "#fef4e4",
    thumbBg: "#f9d98a",
    color: "#f5a520",
    avColors: ["#c87840", "#a05828", "#784020"],
  },
  {
    title: "JavaScript Course",
    lessons: 15,
    bg: "#ede8fc",
    thumbBg: COLOR_PURPLE,
    color: COLOR_PURPLE,
    avColors: ["#8a70d6", "#7360c0", "#5d4faa"],
  },
  {
    title: "Photography Course",
    lessons: 8,
    bg: "#e4f0fc",
    thumbBg: "#90bce8",
    color: "#378add",
    avColors: ["#378add", "#2568b8", "#1555a0"],
  },
];

const MY_COURSES = [
  {
    icon: "✏️",
    name: "Web Design",
    lessons: 10,
    start: "May 12",
    rate: "4.8",
    level: "Elementary",
    badgeBg: COLOR_PURPLE_LIGHT,
    badgeColor: COLOR_PURPLE,
  },
  {
    icon: "🎨",
    name: "UI/UX Design",
    lessons: 8,
    start: "May 15",
    rate: "4.5",
    level: "Intermediate",
    badgeBg: "#e2f5ee",
    badgeColor: "#1a9e70",
  },
  {
    icon: "📊",
    name: "Data Science",
    lessons: 14,
    start: "May 20",
    rate: "4.9",
    level: "Advanced",
    badgeBg: "#fdecea",
    badgeColor: "#c0392b",
  },
];

const HW_ITEMS = [
  { name: "Mathematics", pct: 85, color: COLOR_PURPLE },
  { name: "Literature",  pct: 62, color: "#378add"    },
  { name: "Science",     pct: 91, color: "#1d9e75"    },
];

const PREV_DAYS = [28, 29, 30, 31];
const WDAYS     = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/* ─────────────────────────────────────────────
   ANIMATION HOOK
   returns true after `delay` ms → triggers CSS transition
───────────────────────────────────────────── */
function useAppear(delay: number = 0): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);
  return visible;
}

/* shared fade+slide style */
const appear = (
  visible: boolean,
  delay: number = 0,
  translateY: number = 18,
): React.CSSProperties => ({
  opacity:    visible ? 1 : 0,
  transform:  visible ? "translateY(0)" : `translateY(${translateY}px)`,
  transition: `opacity 0.5s ease ${delay}ms, transform 0.5s ease ${delay}ms`,
});

/* ── sub-components ── */

function Av({ color }: { color: string }) {
  return (
    <div style={{
      width: 24, height: 24, borderRadius: "50%",
      border: "2px solid #fff", marginLeft: -7,
      background: color, flexShrink: 0,
    }} />
  );
}

/* Course card thumbnails */
function ThumbGeo() {
  return (
    <svg viewBox="0 0 72 72" width="72" height="72">
      <ellipse cx="36" cy="36" rx="26" ry="26" fill="#e8c060" />
      <path d="M14 32 L30 18 L50 26 L56 46 L40 58 L18 50Z" fill="#c8401c" opacity=".8" />
      <path d="M28 16 L48 23 L54 44 L34 56 L16 46Z"        fill="#e05030" opacity=".6" />
      <path d="M36 10 L56 30 L46 54 L24 51 L14 32Z"        fill="#4080c0" opacity=".55" />
      <ellipse cx="36" cy="36" rx="26" ry="26" fill="none" stroke="#b06028" strokeWidth="1.5" />
    </svg>
  );
}
function ThumbJS() {
  return (
    <svg viewBox="0 0 72 72" width="72" height="72">
      <rect x="6" y="10" width="60" height="46" rx="6" fill="#a090e0" />
      <rect x="6" y="10" width="60" height="12" rx="6" fill="#b8a8f0" />
      <circle cx="16" cy="16" r="3" fill="#ff6060" />
      <circle cx="25" cy="16" r="3" fill="#ffa040" />
      <circle cx="34" cy="16" r="3" fill="#60c060" />
      <text x="36" y="48" textAnchor="middle" fontSize="20" fontWeight="900"
            fill="#fff" fontFamily="monospace">&lt;/&gt;</text>
    </svg>
  );
}
function ThumbPhoto() {
  return (
    <svg viewBox="0 0 72 72" width="72" height="72">
      <rect x="4"  y="18" width="48" height="38" rx="4" fill="#f0e8d0" stroke="#d0c0a0" strokeWidth="1" />
      <rect x="10" y="24" width="48" height="38" rx="4" fill="#f5f0e0" stroke="#d0c0a0" strokeWidth="1" />
      <rect x="16" y="14" width="50" height="38" rx="4" fill="#fffdf5" stroke="#c8b890" strokeWidth="1" />
      <rect x="18" y="16" width="46" height="34" rx="3" fill="#e8e0c8" />
      <ellipse cx="41" cy="28" rx="9" ry="6" fill="#f0c040" />
      <path d="M22 44 Q31 34 41 40 Q51 46 64 38" fill="none" stroke="#6090d0" strokeWidth="2" />
    </svg>
  );
}
const THUMBS = [ThumbGeo, ThumbJS, ThumbPhoto];

/* 3D student character */
function StudentChar() {
  return (
    <svg viewBox="0 0 200 200" width="185" style={{ display: "block" }}>
      <ellipse cx="100" cy="190" rx="58" ry="6"  fill="#d0c8e8" opacity=".35" />
      <rect x="32" y="158" width="126" height="12" rx="5" fill="#c8c0e0" />
      <rect x="44" y="112" width="102" height="52" rx="7" fill="#ddd8f5" />
      <rect x="50" y="117" width="90"  height="42" rx="4" fill="#8a70d6" />
      <rect x="55" y="122" width="48"  height="5"  rx="2"   fill="#fff" opacity=".5" />
      <rect x="55" y="130" width="34"  height="3"  rx="1.5" fill="#fff" opacity=".35" />
      <rect x="55" y="136" width="40"  height="3"  rx="1.5" fill="#fff" opacity=".35" />
      <rect x="55" y="143" width="2"   height="8"  rx="1"   fill="#fff" opacity=".8" />
      <rect x="60" y="136" width="80"  height="32" rx="14"  fill="#5dbfb0" />
      <ellipse cx="100" cy="168" rx="40" ry="14" fill="#5dbfb0" />
      <rect x="92" y="118" width="16" height="16" rx="6" fill="#e8b89a" />
      <ellipse cx="100" cy="104" rx="28" ry="26" fill="#f0c8a8" />
      <ellipse cx="100" cy="84"  rx="28" ry="14" fill="#7a4828" />
      <ellipse cx="100" cy="80"  rx="24" ry="10" fill="#8c5030" />
      <ellipse cx="74"  cy="98"  rx="7"  ry="13" fill="#7a4828" />
      <ellipse cx="126" cy="98"  rx="7"  ry="13" fill="#7a4828" />
      <ellipse cx="100" cy="78"  rx="18" ry="8"  fill="#9a5c38" />
      <ellipse cx="72"  cy="104" rx="5" ry="7" fill="#e8b89a" />
      <ellipse cx="128" cy="104" rx="5" ry="7" fill="#e8b89a" />
      <ellipse cx="89"  cy="104" rx="5" ry="5.5" fill="#fff" />
      <ellipse cx="111" cy="104" rx="5" ry="5.5" fill="#fff" />
      <circle  cx="90"  cy="105" r="3"  fill="#3a2a1a" />
      <circle  cx="112" cy="105" r="3"  fill="#3a2a1a" />
      <circle  cx="91"  cy="104" r="1"  fill="#fff" />
      <circle  cx="113" cy="104" r="1"  fill="#fff" />
      <path d="M84 98 Q89 95 94 98"   stroke="#7a4828" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M106 98 Q111 95 116 98" stroke="#7a4828" strokeWidth="2" fill="none" strokeLinecap="round" />
      <ellipse cx="100" cy="112" rx="3" ry="2" fill="#d4a080" />
      <path d="M93 118 Q100 124 107 118" stroke="#c08060" strokeWidth="2" fill="none" strokeLinecap="round" />
      <ellipse cx="83"  cy="113" rx="6" ry="4" fill="#f0a090" opacity=".35" />
      <ellipse cx="117" cy="113" rx="6" ry="4" fill="#f0a090" opacity=".35" />
      <path d="M64 148 Q50 156 38 160"   stroke="#5dbfb0" strokeWidth="16" strokeLinecap="round" fill="none" />
      <ellipse cx="36"  cy="160" rx="10" ry="8" fill="#e8b89a" />
      <path d="M136 148 Q150 156 162 160" stroke="#5dbfb0" strokeWidth="16" strokeLinecap="round" fill="none" />
      <ellipse cx="164" cy="160" rx="10" ry="8" fill="#e8b89a" />
    </svg>
  );
}

/* 3D blonde profile avatar */
function ProfileAvatar() {
  return (
    <svg viewBox="0 0 86 86" width="86" height="86">
      <circle cx="43" cy="43" r="43" fill="#e9e3ff" />
      <rect x="15" y="62" width="56" height="30" rx="12" fill="#2a2540" />
      <ellipse cx="43" cy="84" rx="30" ry="10" fill="#2a2540" />
      <rect x="36" y="52" width="14" height="14" rx="5" fill="#f0c090" />
      <ellipse cx="43" cy="44" rx="22" ry="22" fill="#f5c8a0" />
      <ellipse cx="43" cy="28" rx="22" ry="14" fill="#d4a030" />
      <ellipse cx="43" cy="24" rx="18" ry="10" fill="#e8b840" />
      <ellipse cx="22" cy="40" rx="6"  ry="10" fill="#d4a030" />
      <ellipse cx="64" cy="40" rx="6"  ry="10" fill="#d4a030" />
      <ellipse cx="43" cy="22" rx="15" ry="8"  fill="#f0c850" />
      <ellipse cx="21" cy="44" rx="4" ry="5" fill="#f0c090" />
      <ellipse cx="65" cy="44" rx="4" ry="5" fill="#f0c090" />
      <ellipse cx="35" cy="44" rx="5" ry="5.5" fill="#fff" />
      <ellipse cx="51" cy="44" rx="5" ry="5.5" fill="#fff" />
      <circle  cx="36" cy="45" r="3.2" fill="#3a2a10" />
      <circle  cx="52" cy="45" r="3.2" fill="#3a2a10" />
      <circle  cx="37" cy="44" r="1"   fill="#fff" />
      <circle  cx="53" cy="44" r="1"   fill="#fff" />
      <path d="M29 38 Q35 35 40 38" stroke="#c09030" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M46 38 Q51 35 57 38" stroke="#c09030" strokeWidth="2" fill="none" strokeLinecap="round" />
      <ellipse cx="43" cy="50" rx="2.5" ry="2" fill="#d4a070" />
      <path d="M37 56 Q43 61 49 56" stroke="#c08060" strokeWidth="2" fill="none" strokeLinecap="round" />
      <ellipse cx="29" cy="52" rx="5" ry="3.5" fill="#f08070" opacity=".28" />
      <ellipse cx="57" cy="52" rx="5" ry="3.5" fill="#f08070" opacity=".28" />
    </svg>
  );
}

/* ════════════════════════════════════════════
   MAIN COMPONENT
════════════════════════════════════════════ */
export default function AcademyDashboard() {
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [activeDay, setActiveDay] = useState(8);

  /* staggered appear flags */
  const showSidebar  = useAppear(0);
  const showTopbar   = useAppear(80);
  const showCourses  = useAppear(180);
  const showTable    = useAppear(300);
  const showProfile  = useAppear(120);
  const showCalendar = useAppear(240);
  const showHW       = useAppear(360);

  return (
    <div style={{
      minHeight: "100vh",
      background: "#12101e",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 28,
      fontFamily: "'Lato', sans-serif",
    }}>
      <link
        href="https://fonts.googleapis.com/css2?family=Lato:wght@400;700;900&display=swap"
        rel="stylesheet"
      />

      <div style={{
        width: "100%",
        maxWidth: 1100,
        background: "#fff",
        borderRadius: 24,
        display: "grid",
        gridTemplateColumns: "230px 1fr 290px",
        minHeight: 680,
        overflow: "hidden",
      }}>

        {/* ── SIDEBAR ── */}
        <aside style={{
          padding: "28px 14px 0",
          display: "flex",
          flexDirection: "column",
          background: "#fff",
          borderRight: "1px solid #f0ecfa",
          position: "relative",
          overflow: "hidden",
          ...appear(showSidebar, 0, 0),   /* fade in only, no slide */
        }}>
          {/* logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, paddingLeft: 6, marginBottom: 30 }}>
            <div style={{
              width: 34, height: 34, background: COLOR_PURPLE, borderRadius: 9,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="#fff">
                <polygon points="8,1 15,5 15,11 8,15 1,11 1,5" />
              </svg>
            </div>
            <span style={{ fontWeight: 700, fontSize: 15, color: COLOR_DARK }}>Academy</span>
          </div>

          {/* nav items — each staggered */}
          {NAV_ITEMS.map(({ icon: Icon, label }, idx) => {
            const active = activeNav === label;
            return (
              <button
                key={label}
                onClick={() => setActiveNav(label)}
                style={{
                  display: "flex", alignItems: "center", gap: 11,
                  padding: "10px 13px", borderRadius: 13,
                  border: "none", cursor: "pointer",
                  background: active ? COLOR_PURPLE_LIGHT : "transparent",
                  color: active ? COLOR_PURPLE : "#aaa9c0",
                  fontWeight: active ? 700 : 400,
                  fontSize: 13, fontFamily: "'Lato',sans-serif",
                  marginBottom: 2, textAlign: "left",
                  ...appear(showSidebar, idx * 40),
                }}
              >
                <Icon size={17} strokeWidth={active ? 2 : 1.6} />
                {label}
              </button>
            );
          })}

          {/* 3D character */}
          <div style={{
            marginTop: "auto", marginLeft: -14, marginRight: -14,
            ...appear(showSidebar, 320, 30),
          }}>
            <StudentChar />
          </div>
        </aside>

        {/* ── MAIN ── */}
        <main style={{ background: COLOR_BG, padding: 28, display: "flex", flexDirection: "column", gap: 22 }}>

          {/* topbar */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", ...appear(showTopbar) }}>
            <h1 style={{ fontSize: 26, fontWeight: 900, color: COLOR_DARK, margin: 0 }}>Dashboard</h1>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{
                display: "flex", alignItems: "center", gap: 7,
                background: "#fff", border: "1px solid #ede9f8",
                borderRadius: 22, padding: "9px 16px",
                fontSize: 13, color: "#c5c2d8",
              }}>
                <Search size={13} color="#c5c2d8" strokeWidth={2} />
                Search
              </div>
              <div style={{
                width: 36, height: 36, borderRadius: "50%",
                background: "#fff", border: "1px solid #ede9f8",
                display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
              }}>
                <Bell size={16} color={COLOR_PURPLE} strokeWidth={1.6} />
              </div>
            </div>
          </div>

          {/* new courses */}
          <div style={appear(showCourses)}>
            <div style={{ fontSize: 16, fontWeight: 700, color: COLOR_DARK, marginBottom: 14 }}>New Courses</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 13 }}>
              {COURSES.map((c, i) => {
                const Thumb = THUMBS[i];
                return (
                  <div
                    key={c.title}
                    style={{
                      background: c.bg, borderRadius: 18, overflow: "hidden",
                      cursor: "pointer", transition: "transform .2s",
                      ...appear(showCourses, i * 60),
                    }}
                    onMouseEnter={e => e.currentTarget.style.transform = "translateY(-4px)"}
                    onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
                  >
                    <div style={{
                      height: 108, background: c.thumbBg,
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      <Thumb />
                    </div>
                    <div style={{ padding: "12px 14px 14px" }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: COLOR_DARK, marginBottom: 2 }}>{c.title}</div>
                      <div style={{ fontSize: 11, color: "#b8b5cc", marginBottom: 11 }}>{c.lessons} lessons</div>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <div style={{ display: "flex", marginLeft: 7 }}>
                          {c.avColors.map((col, j) => <Av key={j} color={col} />)}
                        </div>
                        <button style={{
                          width: 30, height: 30, borderRadius: "50%",
                          border: "none", background: c.color, cursor: "pointer",
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                          <ChevronRight size={16} color="#fff" strokeWidth={2.5} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* my courses table */}
          <div style={appear(showTable)}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: COLOR_DARK }}>My Courses</div>
              <button style={{
                fontSize: 13, color: COLOR_PURPLE, background: "none",
                border: "none", cursor: "pointer", fontWeight: 700, fontFamily: "'Lato',sans-serif",
              }}>View All</button>
            </div>
            <div style={{ background: "#fff", borderRadius: 16, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr>
                    {["Course name", "Start", "Rate", "Level"].map(h => (
                      <th key={h} style={{
                        padding: "10px 14px", textAlign: "left",
                        color: "#c0bdd4", fontWeight: 600, fontSize: 11,
                        borderBottom: "1px solid #f3f0fc",
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {MY_COURSES.map((c, idx) => (
                    <tr key={c.name} style={appear(showTable, 80 + idx * 60)}>
                      <td style={{ padding: "11px 14px", borderBottom: "1px solid #f8f5fd" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                          <div style={{
                            width: 34, height: 34, borderRadius: 10,
                            background: COLOR_PURPLE_LIGHT,
                            display: "flex", alignItems: "center", justifyContent: "center",
                            fontSize: 15, flexShrink: 0,
                          }}>{c.icon}</div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 12, color: COLOR_DARK }}>{c.name}</div>
                            <div style={{ fontSize: 10, color: "#c5c2d8" }}>{c.lessons} lessons</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: "11px 14px", borderBottom: "1px solid #f8f5fd", color: "#b8b5cc" }}>{c.start}</td>
                      <td style={{ padding: "11px 14px", borderBottom: "1px solid #f8f5fd", color: "#f5a520", fontWeight: 700 }}>★ {c.rate}</td>
                      <td style={{ padding: "11px 14px", borderBottom: "1px solid #f8f5fd" }}>
                        <span style={{
                          padding: "3px 11px", borderRadius: 20,
                          fontSize: 10, fontWeight: 700,
                          background: c.badgeBg, color: c.badgeColor,
                        }}>{c.level}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>

        {/* ── RIGHT PANEL ── */}
        <aside style={{
          background: "#fff", borderLeft: "1px solid #f0ecfa",
          padding: "26px 18px", display: "flex", flexDirection: "column",
          gap: 20, overflowY: "auto",
        }}>
          {/* header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", ...appear(showProfile) }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: COLOR_DARK, margin: 0 }}>Profile</h2>
            <button style={{
              width: 28, height: 28, borderRadius: 8,
              background: "#f5f0ff", border: "none", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Pencil size={13} color={COLOR_PURPLE} strokeWidth={1.8} />
            </button>
          </div>

          {/* profile card */}
          <div style={{ textAlign: "center", ...appear(showProfile, 80) }}>
            <div style={{ width: 86, height: 86, borderRadius: "50%", margin: "0 auto 12px", overflow: "hidden" }}>
              <ProfileAvatar />
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 5, marginBottom: 3 }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: COLOR_DARK }}>Esther Howard</span>
              <div style={{
                width: 16, height: 16, background: COLOR_PURPLE, borderRadius: "50%",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <svg width="9" height="9" viewBox="0 0 10 10">
                  <polyline points="2,5.5 4.5,8 8.5,2.5"
                    stroke="#fff" strokeWidth="2" fill="none"
                    strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
            <div style={{ fontSize: 12, color: "#b0adca" }}>Elementary</div>
          </div>

          {/* calendar */}
          <div style={appear(showCalendar)}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: COLOR_DARK }}>May 2022</span>
              <div style={{ display: "flex", gap: 2 }}>
                {[ChevronLeft, ChevronRight].map((Icon, i) => (
                  <button key={i} style={{
                    border: "none", background: "none", cursor: "pointer",
                    color: "#c0bdd4", width: 22, height: 22,
                    display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 5,
                  }}>
                    <Icon size={14} strokeWidth={2} />
                  </button>
                ))}
              </div>
            </div>

            {/* weekday headers */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", textAlign: "center", marginBottom: 2 }}>
              {WDAYS.map(d => (
                <div key={d} style={{ fontSize: 9, fontWeight: 700, color: "#c0bdd4", padding: "3px 0 6px" }}>{d}</div>
              ))}
            </div>

            {/* day cells */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", textAlign: "center" }}>
              {PREV_DAYS.map(d => (
                <div key={"p" + d} style={{
                  width: 28, height: 28, margin: "1px auto", fontSize: 10,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "#d8d5e8",
                }}>{d}</div>
              ))}
              {Array.from({ length: 31 }, (_, i) => i + 1).map(d => {
                const isActive = d === activeDay;
                const isDot    = d === 15 && !isActive;
                return (
                  <button
                    key={d}
                    onClick={() => setActiveDay(d)}
                    style={{
                      width: 28, height: 28, borderRadius: "50%",
                      border: "none", margin: "1px auto", fontSize: 10,
                      cursor: "pointer", fontFamily: "'Lato',sans-serif",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      background: isActive ? COLOR_PURPLE : "transparent",
                      color:      isActive ? "#fff"        : COLOR_DARK,
                      fontWeight: isActive ? 700            : 400,
                      position: "relative",
                      transition: "background .15s, color .15s",
                    }}
                  >
                    {d}
                    {isDot && (
                      <span style={{
                        position: "absolute", bottom: 2,
                        left: "50%", transform: "translateX(-50%)",
                        width: 3, height: 3, borderRadius: "50%",
                        background: COLOR_PURPLE,
                      }} />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* homework progress */}
          <div style={appear(showHW)}>
            <div style={{ fontSize: 14, fontWeight: 700, color: COLOR_DARK, marginBottom: 13 }}>
              Homework progress
            </div>
            {HW_ITEMS.map((h, idx) => (
              <div key={h.name} style={{ marginBottom: 11, ...appear(showHW, idx * 80) }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 5 }}>
                  <span style={{ color: "#8a8899" }}>{h.name}</span>
                  <span style={{ fontWeight: 700, color: h.color }}>{h.pct}%</span>
                </div>
                <div style={{ height: 5, background: "#f0ecfa", borderRadius: 3, overflow: "hidden" }}>
                  <div style={{
                    height: "100%",
                    width: showHW ? `${h.pct}%` : "0%",
                    background: h.color, borderRadius: 3,
                    transition: `width 0.7s ease ${idx * 120}ms`,
                  }} />
                </div>
              </div>
            ))}
          </div>
        </aside>

      </div>
    </div>
  );
} 