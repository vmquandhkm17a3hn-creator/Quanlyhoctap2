import { useEffect, useState } from 'react';
import { Award, TrendingUp, BookOpen, Plus, X, Trash2 } from 'lucide-react';
import { T, Card, Badge, Btn, useAppear, appear } from '../components/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { Grade, Subject } from '../types';

/* ── GPA helpers ─────────────────────────── */
function calcGPA(diemtk: number): number {
  if (diemtk >= 8.5) return 4.0;
  if (diemtk >= 8.0) return 3.5;
  if (diemtk >= 7.0) return 3.0;
  if (diemtk >= 6.5) return 2.5;
  if (diemtk >= 5.5) return 2.0;
  if (diemtk >= 5.0) return 1.5;
  if (diemtk >= 4.0) return 1.0;
  return 0;
}
function gpaLabel(gpa: number) {
  if (gpa >= 3.7) return 'A';
  if (gpa >= 3.5) return 'B+';
  if (gpa >= 3.0) return 'B';
  if (gpa >= 2.5) return 'C+';
  if (gpa >= 2.0) return 'C';
  if (gpa >= 1.5) return 'D+';
  if (gpa >= 1.0) return 'D';
  return 'F';
}
function gpaColor(gpa: number) {
  if (gpa >= 3.0) return T.success;
  if (gpa >= 2.0) return T.warning;
  return T.danger;
}
function gpaBg(gpa: number) {
  if (gpa >= 3.0) return T.successLight;
  if (gpa >= 2.0) return T.warningLight;
  return T.dangerLight;
}

/* ── Mini Bar Chart ──────────────────────── */
function GpaBarChart({ grades }: { grades: Grade[] }) {
  const MAX_H = 140;
  if (grades.length === 0) return null;

  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: MAX_H + 40, paddingBottom: 30, position: 'relative' }}>
      {/* Y-axis labels */}
      {[4, 3, 2, 1, 0].map(v => (
        <div key={v} style={{
          position: 'absolute', left: 0,
          bottom: 30 + (v / 4) * MAX_H - 7,
          fontSize: 9, color: T.muted, width: 20, textAlign: 'right',
        }}>{v}</div>
      ))}

      {/* Bars */}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, marginLeft: 28, flex: 1 }}>
        {grades.slice().reverse().map((g, i) => {
          const barH = Math.max(4, (g.gpa / 4) * MAX_H);
          const color = gpaColor(g.gpa);
          const name  = g.subject?.name?.slice(0, 8) || '—';
          return (
            <div key={g.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, minWidth: 0 }}>
              {/* GPA label on top */}
              <div style={{ fontSize: 9, fontWeight: 700, color, marginBottom: 3 }}>{g.gpa}</div>
              {/* Bar */}
              <div style={{
                width: '100%', height: barH,
                background: color, borderRadius: '4px 4px 0 0',
                transition: `height 0.6s ease ${i * 80}ms`,
                minWidth: 14, maxWidth: 48,
              }} />
              {/* Subject name */}
              <div style={{
                fontSize: 8, color: T.muted, marginTop: 4,
                textAlign: 'center', overflow: 'hidden',
                textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%',
              }}>{name}</div>
            </div>
          );
        })}
      </div>

      {/* X-axis line */}
      <div style={{
        position: 'absolute', bottom: 30, left: 28, right: 0,
        height: 1, background: T.border,
      }} />
    </div>
  );
}

/* ── GPA Trend Line Chart (SVG) ─────────── */
function GpaTrendChart({ grades }: { grades: Grade[] }) {
  if (grades.length < 2) return null;

  const W = 400, H = 100, PAD = 16;
  const data = grades.slice().reverse(); // oldest first
  const xs = data.map((_, i) => PAD + (i / (data.length - 1)) * (W - PAD * 2));
  const ys = data.map(g => H - PAD - (g.gpa / 4) * (H - PAD * 2));

  const pathD = xs.map((x, i) => `${i === 0 ? 'M' : 'L'} ${x} ${ys[i]}`).join(' ');
  const areaD = `${pathD} L ${xs[xs.length-1]} ${H-PAD} L ${xs[0]} ${H-PAD} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 100 }}>
      {/* Grid lines */}
      {[0,1,2,3,4].map(v => {
        const y = H - PAD - (v / 4) * (H - PAD * 2);
        return (
          <g key={v}>
            <line x1={PAD} y1={y} x2={W-PAD} y2={y} stroke={T.border} strokeWidth="0.5" />
            <text x={PAD - 4} y={y + 3} fontSize="7" fill={T.muted} textAnchor="end">{v}</text>
          </g>
        );
      })}
      {/* Area fill */}
      <path d={areaD} fill={T.purple} opacity="0.08" />
      {/* Line */}
      <path d={pathD} fill="none" stroke={T.purple} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Dots */}
      {xs.map((x, i) => (
        <g key={i}>
          <circle cx={x} cy={ys[i]} r="4" fill={gpaColor(data[i].gpa)} stroke="#fff" strokeWidth="1.5" />
          <text x={x} y={ys[i] - 7} fontSize="8" fill={gpaColor(data[i].gpa)} textAnchor="middle" fontWeight="700">
            {data[i].gpa}
          </text>
        </g>
      ))}
    </svg>
  );
}

/* ══════════════════════════════════════════
   MAIN PAGE
══════════════════════════════════════════ */
export default function GradesPage() {
  const { supaUser } = useAuth();
  const [grades,   setGrades]   = useState<Grade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [showAdd,  setShowAdd]  = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [errMsg,   setErrMsg]   = useState('');
  const [form,     setForm]     = useState({ subject_name: '', tbtk: '', diemthi: '' });
  const show = useAppear(80);

  useEffect(() => {
    if (!supaUser) return;
    fetchGrades();
    fetchSubjects();
  }, [supaUser]);

  async function fetchGrades() {
    const { data, error } = await supabase
      .from('grades')
      .select('*, subject:subjects(name)')
      .eq('user_id', supaUser!.id)
      .order('created_at', { ascending: false });
    if (error) console.error('fetchGrades:', error);
    if (data)  setGrades(data as Grade[]);
  }

  async function fetchSubjects() {
    const { data } = await supabase.from('subjects').select('*').order('name');
    if (data) setSubjects(data as Subject[]);
  }

  /* ── Add grade ── */
  async function addGrade() {
    setErrMsg('');

    if (!form.subject_name.trim() || !form.tbtk || !form.diemthi) {
      setErrMsg('Vui lòng điền đầy đủ tên môn học, điểm TK và điểm thi.'); return;
    }

    const tbtk    = parseFloat(form.tbtk);
    const diemthi = parseFloat(form.diemthi);
    if (isNaN(tbtk) || isNaN(diemthi) || tbtk < 0 || tbtk > 10 || diemthi < 0 || diemthi > 10) {
      setErrMsg('Điểm phải là số từ 0 đến 10.'); return;
    }

    setLoading(true);

    try {
      /* 1. Tìm hoặc tạo môn học */
      let subjectId = subjects.find(
        s => s.name.toLowerCase().trim() === form.subject_name.toLowerCase().trim()
      )?.id;

      if (!subjectId) {
        const { data: newSub, error: subErr } = await supabase
          .from('subjects')
          .insert({ name: form.subject_name.trim() })
          .select('id')
          .single();

        if (subErr || !newSub) {
          setErrMsg('Không thể tạo môn học: ' + (subErr?.message || 'unknown'));
          setLoading(false); return;
        }
        subjectId = newSub.id;
        await fetchSubjects();
      }

      /* 2. Tính điểm tổng kết & GPA */
      const diemtk = parseFloat((tbtk * 0.4 + diemthi * 0.6).toFixed(2));
      const gpa    = calcGPA(diemtk);

      /* 3. Insert vào Supabase */
      const { error: gradeErr } = await supabase.from('grades').insert({
        user_id:    supaUser!.id,
        subject_id: subjectId,
        tbtk,
        diemthi,
        diemtk,
        gpa,
      });

      if (gradeErr) {
        setErrMsg('Lỗi lưu điểm: ' + gradeErr.message);
        setLoading(false); return;
      }

      /* 4. Reset form & reload */
      setForm({ subject_name: '', tbtk: '', diemthi: '' });
      setShowAdd(false);
      await fetchGrades();

    } catch (err: any) {
      setErrMsg('Lỗi: ' + err.message);
    }

    setLoading(false);
  }

  /* ── Delete grade ── */
  async function deleteGrade(id: string) {
    await supabase.from('grades').delete().eq('id', id);
    setGrades(prev => prev.filter(g => g.id !== id));
  }

  /* ── Stats ── */
  const avgGPA  = grades.length ? grades.reduce((a, g) => a + g.gpa, 0) / grades.length : 0;
  const highGPA = grades.length ? Math.max(...grades.map(g => g.gpa)) : 0;

  /* ── GPA distribution ── */
  const dist = [
    { label: 'A  (≥3.7)',  range: [3.7, 4.0], color: '#4CAF50' },
    { label: 'B+ (3.5)',   range: [3.5, 3.7], color: '#8BC34A' },
    { label: 'B  (3.0)',   range: [3.0, 3.5], color: T.success },
    { label: 'C+ (2.5)',   range: [2.5, 3.0], color: T.warning },
    { label: 'C  (2.0)',   range: [2.0, 2.5], color: '#FF9800' },
    { label: 'D  (<2.0)',  range: [0,   2.0], color: T.danger  },
  ];

  return (
    <div style={{ padding: 28, fontFamily: T.font }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, ...appear(show) }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 900, color: T.dark, margin: 0 }}>Điểm số & GPA</h2>
          <p style={{ fontSize: 12, color: T.muted, marginTop: 3 }}>Hệ thang điểm 10 — Quy đổi GPA 4.0</p>
        </div>
        <Btn onClick={() => { setShowAdd(true); setErrMsg(''); }}>
          <Plus size={15} /> Nhập điểm
        </Btn>
      </div>

      {/* ── Add Form Modal ── */}
      {showAdd && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 20,
        }} onClick={() => setShowAdd(false)}>
          <div style={{
            background: '#fff', borderRadius: 20, padding: 28,
            width: '100%', maxWidth: 420, animation: 'fadeIn .22s ease',
          }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontSize: 16, fontWeight: 900, color: T.dark, margin: 0 }}>Nhập điểm môn học</h3>
              <button onClick={() => setShowAdd(false)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: T.muted }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Subject name + datalist autocomplete */}
              <div>
                <label style={labelStyle}>Tên môn học</label>
                <input
                  list="subject-list"
                  placeholder="VD: Toán cao cấp"
                  value={form.subject_name}
                  onChange={e => setForm(p => ({ ...p, subject_name: e.target.value }))}
                  style={inputStyle}
                />
                <datalist id="subject-list">
                  {subjects.map(s => <option key={s.id} value={s.name} />)}
                </datalist>
              </div>

              <div>
                <label style={labelStyle}>Điểm trung bình thường kỳ <span style={{ color: T.muted }}>(0–10)</span></label>
                <input
                  type="number" step="0.1" min="0" max="10"
                  placeholder="VD: 7.5"
                  value={form.tbtk}
                  onChange={e => setForm(p => ({ ...p, tbtk: e.target.value }))}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>Điểm thi <span style={{ color: T.muted }}>(0–10)</span></label>
                <input
                  type="number" step="0.1" min="0" max="10"
                  placeholder="VD: 8.0"
                  value={form.diemthi}
                  onChange={e => setForm(p => ({ ...p, diemthi: e.target.value }))}
                  style={inputStyle}
                />
              </div>

              {/* Preview tính điểm */}
              {form.tbtk && form.diemthi && (() => {
                const t = parseFloat(form.tbtk), d = parseFloat(form.diemthi);
                if (!isNaN(t) && !isNaN(d) && t >= 0 && t <= 10 && d >= 0 && d <= 10) {
                  const dk  = parseFloat((t * 0.4 + d * 0.6).toFixed(2));
                  const gpa = calcGPA(dk);
                  return (
                    <div style={{ background: gpaBg(gpa), borderRadius: 12, padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontSize: 12, color: gpaColor(gpa) }}>
                        Điểm TK: <strong>{dk}</strong> &nbsp;→&nbsp; GPA: <strong>{gpa}</strong>
                      </div>
                      <Badge bg={gpaBg(gpa)} color={gpaColor(gpa)}>{gpaLabel(gpa)}</Badge>
                    </div>
                  );
                }
                return null;
              })()}

              {errMsg && (
                <div style={{ background: T.dangerLight, color: T.danger, padding: '10px 14px', borderRadius: 10, fontSize: 12 }}>
                  ⚠ {errMsg}
                </div>
              )}

              <div style={{ display: 'flex', gap: 10 }}>
                <Btn onClick={addGrade} loading={loading} style={{ flex: 1 }}>Lưu điểm</Btn>
                <Btn variant="outline" onClick={() => setShowAdd(false)} style={{ flex: 1 }}>Huỷ</Btn>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Stats cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 24, ...appear(show, 60) }}>
        {[
          { icon: TrendingUp, label: 'GPA trung bình', value: avgGPA.toFixed(2), color: T.purple,  bg: T.purpleLight  },
          { icon: BookOpen,   label: 'Số môn đã học',  value: grades.length,     color: T.info,    bg: T.infoLight    },
          { icon: Award,      label: 'GPA cao nhất',   value: highGPA.toFixed(1),color: T.success, bg: T.successLight },
        ].map(({ icon: Icon, label, value, color, bg }) => (
          <Card key={label} style={{ padding: '20px 22px', background: bg, border: 'none', display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: color + '22', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon size={22} color={color} strokeWidth={1.8} />
            </div>
            <div>
              <div style={{ fontSize: 24, fontWeight: 900, color }}>{value}</div>
              <div style={{ fontSize: 11, color, opacity: 0.8 }}>{label}</div>
            </div>
          </Card>
        ))}
      </div>

      {/* ── Charts row ── */}
      {grades.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24, ...appear(show, 120) }}>
          {/* Bar chart */}
          <Card style={{ padding: '18px 20px' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: T.dark, marginBottom: 14 }}>GPA theo môn (biểu đồ cột)</div>
            <GpaBarChart grades={grades} />
          </Card>

          {/* Trend line */}
          <Card style={{ padding: '18px 20px' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: T.dark, marginBottom: 14 }}>Xu hướng GPA theo thời gian</div>
            {grades.length >= 2
              ? <GpaTrendChart grades={grades} />
              : <p style={{ fontSize: 12, color: T.muted, marginTop: 16 }}>Cần ít nhất 2 môn để hiện trend.</p>
            }

            {/* Distribution */}
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: T.muted, marginBottom: 8 }}>PHÂN BỐ XẾP LOẠI</div>
              {dist.map(({ label, range, color }) => {
                const count = grades.filter(g => g.gpa >= range[0] && g.gpa < range[1]).length;
                const pct   = grades.length ? Math.round((count / grades.length) * 100) : 0;
                return (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 2, background: color, flexShrink: 0 }} />
                    <span style={{ fontSize: 10, color: T.muted, width: 70 }}>{label}</span>
                    <div style={{ flex: 1, height: 6, background: T.border, borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 3, transition: 'width .7s ease' }} />
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 700, color, minWidth: 24 }}>{count}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* ── Grades Table ── */}
      <div style={appear(show, 160)}>
        <div style={{ fontSize: 14, fontWeight: 700, color: T.dark, marginBottom: 12 }}>Chi tiết điểm từng môn</div>
        <Card style={{ overflow: 'hidden', padding: 0 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${T.border}`, background: T.bg }}>
                {['Môn học', 'TB T/K (40%)', 'Điểm thi (60%)', 'Điểm TK', 'GPA', 'Xếp loại', ''].map(h => (
                  <th key={h} style={{ padding: '11px 16px', textAlign: 'left', color: T.muted, fontWeight: 700, fontSize: 11 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grades.map((g, i) => (
                <tr key={g.id} style={{
                  borderBottom: i < grades.length - 1 ? `1px solid ${T.border}` : 'none',
                  transition: 'background .12s',
                  ...appear(show, 180 + i * 40),
                }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = T.bg}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                >
                  <td style={{ padding: '12px 16px', fontWeight: 700, color: T.dark }}>
                    {g.subject?.name || '—'}
                  </td>
                  <td style={{ padding: '12px 16px', color: T.dark }}>{g.tbtk}</td>
                  <td style={{ padding: '12px 16px', color: T.dark }}>{g.diemthi}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 700, color: T.purple, fontSize: 15 }}>
                    {Number(g.diemtk).toFixed(1)}
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 900, color: gpaColor(g.gpa), fontSize: 16 }}>
                    {g.gpa}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <Badge bg={gpaBg(g.gpa)} color={gpaColor(g.gpa)}>{gpaLabel(g.gpa)}</Badge>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <button onClick={() => deleteGrade(g.id)} style={{
                      border: 'none', background: 'none', cursor: 'pointer', color: T.muted, padding: 4,
                      borderRadius: 6, transition: 'color .15s, background .15s',
                    }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = T.danger; (e.currentTarget as HTMLElement).style.background = T.dangerLight; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = T.muted; (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {grades.length === 0 && (
            <div style={{ padding: '40px 20px', textAlign: 'center' }}>
              <div style={{ fontSize: 36, marginBottom: 12 }}>📊</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: T.dark, marginBottom: 6 }}>Chưa có điểm số nào</div>
              <div style={{ fontSize: 12, color: T.muted, marginBottom: 16 }}>Nhấn "Nhập điểm" để thêm môn học đầu tiên</div>
              <Btn onClick={() => setShowAdd(true)}><Plus size={14} /> Nhập điểm ngay</Btn>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

/* ── Shared input styles ── */
const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: 12, fontWeight: 700,
  color: '#424040', marginBottom: 6,
};
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '11px 14px', borderRadius: 12,
  border: '1.5px solid #f0ecfa', fontSize: 13,
  fontFamily: "'Lato', sans-serif", color: '#424040',
  background: '#fff', outline: 'none', boxSizing: 'border-box',
  transition: 'border .18s',
};