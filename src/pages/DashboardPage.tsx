import { useEffect, useState } from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { T, Card, Badge, useAppear, appear } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import type { Subject, SubjectEnrollment, Grade } from '../types';

const WDAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

export default function DashboardPage({ setPage }: { setPage: (p: string) => void }) {
  const { profile, supaUser } = useAuth();
  const [enrollments, setEnrollments] = useState<SubjectEnrollment[]>([]);
  const [newSubjects, setNewSubjects] = useState<Subject[]>([]);
  const [grades,      setGrades]      = useState<Grade[]>([]);
  const [activeDay,   setActiveDay]   = useState(new Date().getDate());
  const [calMonth,    setCalMonth]    = useState(new Date());

  const s0 = useAppear(0);
  const s1 = useAppear(100);
  const s2 = useAppear(200);
  const s3 = useAppear(320);

  // ── DEBUG: kiểm tra env + session ──────────────────────────────
  useEffect(() => {
    console.log('=== SUPABASE DEBUG ===');
    console.log('URL:', import.meta.env.VITE_SUPABASE_URL);
    console.log('KEY:', import.meta.env.VITE_SUPABASE_ANON_KEY?.slice(0, 30) + '...');
    supabase.auth.getSession().then(({ data }) => {
      console.log('SESSION:', data.session);
      console.log('USER ID:', data.session?.user?.id);
    });
    console.log('supaUser from context:', supaUser);
  }, [supaUser]);
  // ────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!supaUser) {
      console.warn('⚠️ supaUser is null — bỏ qua fetch');
      return;
    }
    console.log('✅ Fetching data for user:', supaUser.id);

    supabase.from('subjects').select('*').order('created_at', { ascending: false }).limit(3)
      .then(({ data, error }) => {
        if (error) console.error('subjects error:', error);
        else data && setNewSubjects(data as Subject[]);
      });

    supabase.from('subject_enrollments').select('*, subject:subjects(*)').eq('user_id', supaUser.id).limit(5)
      .then(({ data, error }) => {
        if (error) console.error('subject_enrollments error:', error);
        else data && setEnrollments(data as SubjectEnrollment[]);
      });

    supabase.from('grades').select('*, subject:subjects(name)').eq('user_id', supaUser.id).limit(3)
      .then(({ data, error }) => {
        if (error) console.error('grades error:', error);
        else data && setGrades(data as Grade[]);
      });
  }, [supaUser]);

  /* calendar helpers */
  const year  = calMonth.getFullYear();
  const month = calMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrev  = new Date(year, month, 0).getDate();
  const today = new Date();

  const hwData = grades.map(g => ({
    name:  g.subject?.name || 'Unknown',
    pct:   Math.round(g.diemtk * 10),
    color: g.gpa >= 3.0 ? T.success : g.gpa >= 2.0 ? T.warning : T.danger,
  }));

  return (
    <div style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Welcome */}
      <div style={appear(s0)}>
        <h2 style={{ fontSize: 20, fontWeight: 900, color: T.dark }}>
          Xin chào, {profile?.full_name?.split(' ')[0] || 'Bạn'} 👋
        </h2>
        <p style={{ fontSize: 13, color: T.muted, marginTop: 4 }}>Hãy tiếp tục học tập hôm nay!</p>
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, ...appear(s0, 60) }}>
        {[
          { label: 'Môn học',    value: enrollments.length,                                                            color: T.purple,  bg: T.purpleLight  },
          { label: 'Hoàn thành', value: enrollments.filter(e => e.completed).length,                                   color: T.success, bg: T.successLight },
          { label: 'GPA TB',     value: grades.length ? (grades.reduce((a,g) => a + g.gpa, 0)/grades.length).toFixed(1) : '—', color: T.warning, bg: T.warningLight },
        ].map(s => (
          <Card key={s.label} style={{ padding: '16px 20px', background: s.bg, border: 'none' }}>
            <div style={{ fontSize: 26, fontWeight: 900, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 12, color: s.color, opacity: 0.8, marginTop: 2 }}>{s.label}</div>
          </Card>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* New Subjects */}
          <div style={appear(s1)}>
            <div style={{ fontSize: 15, fontWeight: 700, color: T.dark, marginBottom: 14 }}>Môn học mới</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
              {newSubjects.map((s, i) => (
                <div key={s.id} onClick={() => setPage('subjects')} style={{
                  background: '#fff', border: `1px solid ${T.border}`, borderRadius: 18, overflow: 'hidden',
                  cursor: 'pointer', transition: 'transform .2s, box-shadow .2s',
                  ...appear(s1, i * 60),
                }}
                  onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.transform = 'translateY(-4px)'; el.style.boxShadow = T.shadowHover; }}
                  onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.transform = 'none'; el.style.boxShadow = 'none'; }}
                >
                  <div style={{ height: 96, background: T.purpleLight, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 38 }}>
                    {['📚','🧮','⚗️','📖','🗺️','💻','🎨','📊'][i % 8]}
                  </div>
                  <div style={{ padding: '11px 13px 13px' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: T.dark, marginBottom: 2 }}>{s.name}</div>
                    <div style={{ fontSize: 11, color: T.muted, marginBottom: 10 }}>{s.schedule}</div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: T.primary }}>Môn học</span>
                      <button style={{ width: 26, height: 26, borderRadius: '50%', border: 'none', background: T.primary, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <ChevronRight size={14} color="#fff" strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {newSubjects.length === 0 && [0,1,2].map(i => (
                <div key={i} style={{ background: ['#fef4e4','#ede8fc','#e4f0fc'][i], borderRadius: 18, height: 170, animation: 'pulse 1.5s infinite' }} />
              ))}
            </div>
          </div>

          {/* My Courses Table */}
          <div style={appear(s2)}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: T.dark }}>Môn học của tôi</div>
              <button onClick={() => setPage('subjects')} style={{ fontSize: 12, color: T.purple, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700, fontFamily: T.font }}>Xem tất cả</button>
            </div>
            <Card style={{ overflow: 'hidden', padding: 0 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${T.border}` }}>
                    {['Tên môn học','Tiến độ','Đánh giá','Trạng thái'].map(h => (
                      <th key={h} style={{ padding: '10px 16px', textAlign: 'left', color: T.muted, fontWeight: 600, fontSize: 11 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {enrollments.map((e, idx) => (
                    <tr key={e.id} style={{ borderBottom: idx < enrollments.length-1 ? `1px solid ${T.border}` : 'none', ...appear(s2, 80 + idx * 50) }}>
                      <td style={{ padding: '11px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <div style={{ width: 32, height: 32, borderRadius: 8, background: T.purpleLight, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>
                            {['📚','🧮','⚗️','📖','🗺️'][idx % 5]}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, color: T.dark }}>{e.subject?.name}</div>
                            <div style={{ fontSize: 10, color: T.muted }}>{e.subject?.schedule}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '11px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ flex: 1, height: 5, background: T.border, borderRadius: 3, overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${e.progress ?? 0}%`, background: T.purple, borderRadius: 3, transition: 'width .6s ease' }} />
                          </div>
                          <span style={{ fontSize: 10, fontWeight: 700, color: T.purple, minWidth: 28 }}>{e.progress ?? 0}%</span>
                        </div>
                      </td>
                      <td style={{ padding: '11px 16px', color: T.warning, fontWeight: 700 }}>
                        GPA: {grades.find(g => g.subject_id === e.subject_id)?.gpa ?? '—'}
                      </td>
                      <td style={{ padding: '11px 16px' }}>
                        <Badge>{e.completed ? 'Hoàn thành' : 'Đang học'}</Badge>
                      </td>
                    </tr>
                  ))}
                  {enrollments.length === 0 && (
                    <tr><td colSpan={4} style={{ padding: 24, textAlign: 'center', color: T.muted, fontSize: 13 }}>
                      Chưa đăng ký khoá học nào.{' '}
                      <span style={{ color: T.purple, cursor: 'pointer', fontWeight: 700 }} onClick={() => setPage('courses')}>Khám phá ngay</span>
                    </td></tr>
                  )}
                </tbody>
              </table>
            </Card>
          </div>
        </div>

        {/* Right: Profile + Calendar + HW */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* Profile card */}
          <Card style={{ padding: '20px 16px', textAlign: 'center', ...appear(s0, 80) }}>
            <div style={{ width: 72, height: 72, borderRadius: '50%', background: T.purpleLight, margin: '0 auto 10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36 }}>👱</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, marginBottom: 2 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: T.dark }}>{profile?.full_name || 'Student'}</span>
              <div style={{ width: 15, height: 15, background: T.purple, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="8" height="8" viewBox="0 0 10 10"><polyline points="2,5.5 4.5,8 8.5,2.5" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
            </div>
            <div style={{ fontSize: 11, color: T.muted }}>{profile?.level || 'Elementary'}</div>
          </Card>

          {/* Calendar */}
          <Card style={{ padding: '16px', ...appear(s1, 120) }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: T.dark }}>
                {calMonth.toLocaleString('vi-VN', { month: 'long', year: 'numeric' })}
              </span>
              <div style={{ display: 'flex', gap: 2 }}>
                {[ChevronLeft, ChevronRight].map((Icon, i) => (
                  <button key={i} onClick={() => setCalMonth(new Date(year, month + (i ? 1 : -1), 1))}
                    style={{ border: 'none', background: 'none', cursor: 'pointer', color: T.muted, width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 5 }}>
                    <Icon size={13} strokeWidth={2} />
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', textAlign: 'center', marginBottom: 4 }}>
              {WDAYS.map(d => <div key={d} style={{ fontSize: 9, fontWeight: 700, color: T.muted, padding: '2px 0 5px' }}>{d}</div>)}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', textAlign: 'center' }}>
              {Array.from({ length: firstDay }, (_, i) => (
                <div key={'p'+i} style={{ width: 26, height: 26, margin: '1px auto', fontSize: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ddd' }}>
                  {daysInPrev - firstDay + i + 1}
                </div>
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const d = i + 1;
                const isActive = d === activeDay && month === today.getMonth() && year === today.getFullYear();
                const isToday  = d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
                return (
                  <button key={d} onClick={() => setActiveDay(d)} style={{
                    width: 26, height: 26, borderRadius: '50%', border: 'none',
                    margin: '1px auto', fontSize: 9, cursor: 'pointer',
                    fontFamily: T.font, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: isActive ? T.purple : 'transparent',
                    color: isActive ? '#fff' : T.dark, fontWeight: isActive ? 700 : 400,
                    position: 'relative', transition: 'background .12s',
                  }}>
                    {d}
                    {isToday && !isActive && (
                      <span style={{ position: 'absolute', bottom: 2, left: '50%', transform: 'translateX(-50%)', width: 3, height: 3, borderRadius: '50%', background: T.purple }} />
                    )}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Homework progress */}
          <Card style={{ padding: '16px', ...appear(s3) }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: T.dark, marginBottom: 12 }}>Tiến độ bài tập</div>
            {hwData.length === 0 && <p style={{ fontSize: 12, color: T.muted }}>Chưa có dữ liệu điểm.</p>}
            {hwData.map((h, idx) => (
              <div key={h.name} style={{ marginBottom: 10, ...appear(s3, idx * 80) }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                  <span style={{ color: '#8a8899' }}>{h.name}</span>
                  <span style={{ fontWeight: 700, color: h.color }}>{h.pct}%</span>
                </div>
                <div style={{ height: 5, background: T.border, borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: s3 ? `${h.pct}%` : '0%', background: h.color, borderRadius: 3, transition: `width 0.7s ease ${idx * 120}ms` }} />
                </div>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}