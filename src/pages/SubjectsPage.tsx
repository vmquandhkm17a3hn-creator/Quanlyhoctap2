import { useEffect, useState } from 'react';
import { Search, Plus } from 'lucide-react';
import { T, Badge, useAppear, appear } from '../components/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { Subject } from '../types'; // updated

interface Props {
  setPage: (page: string, subjectId?: string) => void;
}

const EMOJIS = ['📚', '🧮', '⚗️', '📖', '🗺️', '💻', '🎨', '📊'];

interface SubjectScore {
  tbtk: string;
  diemThi: string;
}

function calcDiemTK(tbtk: number, diemThi: number) {
  return tbtk * 0.4 + diemThi * 0.6;
}

function calcGPA(diemTK: number): { gpa: number; grade: string } {
  if (diemTK >= 8.5) return { gpa: 4.0, grade: 'A' };
  if (diemTK >= 8.0) return { gpa: 3.5, grade: 'B+' };
  if (diemTK >= 7.0) return { gpa: 3.0, grade: 'B' };
  if (diemTK >= 6.5) return { gpa: 2.5, grade: 'C+' };
  if (diemTK >= 5.5) return { gpa: 2.0, grade: 'C' };
  if (diemTK >= 5.0) return { gpa: 1.5, grade: 'D+' };
  if (diemTK >= 4.0) return { gpa: 1.0, grade: 'D' };
  return { gpa: 0, grade: 'F' };
}

function getBarColor(diemTK: number) {
  if (diemTK >= 8.5) return '#22c55e';
  if (diemTK >= 7.0) return '#3b82f6';
  if (diemTK >= 5.5) return '#f59e0b';
  if (diemTK >= 4.0) return '#f97316';
  return '#ef4444';
}

export default function SubjectsPage({ setPage }: Props) {
  const { supaUser } = useAuth();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [enrollments, setEnrollments] = useState<Set<string>>(new Set());
  const [scores, setScores] = useState<Record<string, SubjectScore>>({});

  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', schedule: '' });

  const show = useAppear(80);

  useEffect(() => {
    fetchSubjects();
    if (supaUser) fetchEnrollments();
  }, [supaUser]);

  async function fetchSubjects() {
    setLoading(true);
    const { data, error } = await supabase
      .from('subjects')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) setSubjects(data as Subject[]);
    setLoading(false);
  }

  async function fetchEnrollments() {
    if (!supaUser) return;
    const { data, error } = await supabase
      .from('subject_enrollments')
      .select('subject_id')
      .eq('user_id', supaUser.id);
    if (!error && data) setEnrollments(new Set(data.map(e => e.subject_id)));
  }

  const filtered = subjects.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  async function handleEnroll(subject: Subject) {
    if (!supaUser) return;
    if (enrollments.has(subject.id)) {
      setPage('subject-detail', subject.id);
      return;
    }
    const { error } = await supabase.from('subject_enrollments').insert({
      user_id: supaUser.id,
      subject_id: subject.id,
    });
    if (!error) setEnrollments(prev => new Set([...prev, subject.id]));
  }

  async function addSubject() {
    if (!supaUser) return alert('Bạn cần đăng nhập để thêm môn học');
    if (!form.name.trim()) return alert('Vui lòng nhập tên môn học');
    const { error } = await supabase.from('subjects').insert({
      name: form.name,
      schedule: form.schedule,
    });
    if (error) {
      console.error('Add subject error:', error);
      alert('Thêm môn học thất bại: ' + error.message);
    } else {
      setForm({ name: '', schedule: '' });
      setShowAdd(false);
      fetchSubjects();
    }
  }

  // Lưu điểm vào Supabase
  async function handleSaveScore(subjectId: string) {
    if (!supaUser) return alert('Bạn chưa đăng nhập');

    // Kiểm tra xem user đã đăng ký môn học chưa
    const { data: enrollment, error: enrollError } = await supabase
      .from('subject_enrollments')
      .select('id')
      .eq('user_id', supaUser.id)
      .eq('subject_id', subjectId)
      .single();

    if (enrollError || !enrollment) {
      return alert('Bạn cần đăng ký môn học trước khi nhập điểm');
    }

    const sc = scores[subjectId];
    if (!sc) return alert('Không có điểm để lưu');
    const tbtkNum = parseFloat(sc.tbtk);
    const thiNum = parseFloat(sc.diemThi);
    if (isNaN(tbtkNum) || isNaN(thiNum)) return alert('Vui lòng nhập cả hai điểm (0-10)');

    console.log('Saving score:', { subjectId, tbtkNum, thiNum });

    const diemTK = calcDiemTK(tbtkNum, thiNum);
    const { gpa } = calcGPA(diemTK);

    try {
      // Kiểm tra xem điểm đã tồn tại hay chưa
      const { data: existing, error: checkError } = await supabase
        .from('grades')
        .select('id')
        .eq('user_id', supaUser.id)
        .eq('subject_id', subjectId)
        .limit(1);

      if (checkError) {
        console.error('Check existing error:', checkError);
        return alert('Lỗi kiểm tra điểm: ' + checkError.message);
      }

      console.log('Existing grade:', existing);

      if (existing && existing.length > 0) {
        // Update existing grade
        const { error } = await supabase
          .from('grades')
          .update({
            tbtk: tbtkNum,
            diemthi: thiNum,
            diemtk: parseFloat(diemTK.toFixed(2)),
            gpa,
          })
          .eq('id', existing[0].id);
        if (error) {
          console.error('Update error:', error);
          return alert('Cập nhật điểm thất bại: ' + error.message);
        }
      } else {
        // Insert new grade
        const { error } = await supabase
          .from('grades')
          .insert({
            user_id: supaUser.id,
            subject_id: subjectId,
            tbtk: tbtkNum,
            diemthi: thiNum,
            diemtk: parseFloat(diemTK.toFixed(2)),
            gpa,
          });
        if (error) {
          console.error('Insert error:', error);
          return alert('Lưu điểm thất bại: ' + error.message);
        }
      }
      alert('✓ Lưu điểm thành công!');
    } catch (err) {
      console.error('Unexpected error:', err);
      alert('Lỗi không mong muốn: ' + err);
    }
  }

  // Tính điểm cho tất cả môn có nhập đủ điểm
  const chartData = filtered
    .map((s, i) => {
      const sc = scores[s.id];
      if (!sc) return null;
      const tbtkNum = parseFloat(sc.tbtk);
      const thiNum = parseFloat(sc.diemThi);
      if (isNaN(tbtkNum) || isNaN(thiNum)) return null;
      const diemTK = calcDiemTK(tbtkNum, thiNum);
      const { gpa, grade } = calcGPA(diemTK);
      return { name: s.name, diemTK: parseFloat(diemTK.toFixed(2)), gpa, grade, color: getBarColor(diemTK), emoji: EMOJIS[i % EMOJIS.length] };
    })
    .filter(Boolean) as { name: string; diemTK: number; gpa: number; grade: string; color: string; emoji: string }[];

  const avgGPA = chartData.length
    ? (chartData.reduce((sum, d) => sum + d.gpa, 0) / chartData.length).toFixed(2)
    : null;

  return (
    <div style={{ padding: 28, display: 'flex', gap: 24, alignItems: 'flex-start' }}>
      {/* LEFT: Danh sách môn học */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {/* HEADER */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, ...appear(show) }}>
          <h2>Môn học</h2>
          <button
            onClick={() => setShowAdd(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 8, background: T.primary, color: 'white', border: 'none', borderRadius: 8, padding: '8px 16px', cursor: 'pointer' }}
          >
            <Plus size={16} />
            Thêm môn học
          </button>
        </div>

        {/* SEARCH */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 24, ...appear(show) }}>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, background: '#fff', border: `1px solid ${T.border}`, borderRadius: 14, padding: '10px 16px' }}>
            <Search size={15} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Tìm môn học..."
              style={{ border: 'none', outline: 'none', flex: 1 }}
            />
          </div>
        </div>

        {/* ADD FORM */}
        {showAdd && (
          <div style={{ background: '#fff', border: `1px solid ${T.border}`, borderRadius: 12, padding: 20, marginBottom: 24, ...appear(show) }}>
            <h3>Thêm môn học mới</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
              <input
                type="text"
                placeholder="Tên môn học"
                value={form.name}
                onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                style={{ padding: '10px', border: `1px solid ${T.border}`, borderRadius: 8, outline: 'none' }}
              />
              <input
                type="text"
                placeholder="Lịch học (vd: Mon 8:00-10:00, Wed 14:00-16:00)"
                value={form.schedule}
                onChange={e => setForm(prev => ({ ...prev, schedule: e.target.value }))}
                style={{ padding: '10px', border: `1px solid ${T.border}`, borderRadius: 8, outline: 'none' }}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={addSubject} style={{ background: T.primary, color: 'white', border: 'none', borderRadius: 8, padding: '10px 16px', cursor: 'pointer' }}>Thêm</button>
                <button onClick={() => setShowAdd(false)} style={{ background: T.border, color: T.text, border: 'none', borderRadius: 8, padding: '10px 16px', cursor: 'pointer' }}>Hủy</button>
              </div>
            </div>
          </div>
        )}

        {/* GRID */}
        {loading ? (
          <div>Loading...</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
            {filtered.map((s, i) => {
              const enrolled = enrollments.has(s.id);
              const sc = scores[s.id] ?? { tbtk: '', diemThi: '' };

              const tbtkNum = parseFloat(sc.tbtk);
              const thiNum = parseFloat(sc.diemThi);
              const hasScore = !isNaN(tbtkNum) && !isNaN(thiNum) && sc.tbtk !== '' && sc.diemThi !== '';
              const diemTK = hasScore ? calcDiemTK(tbtkNum, thiNum) : null;
              const result = diemTK !== null ? calcGPA(diemTK) : null;

              return (
                <div
                  key={s.id}
                  style={{ background: '#fff', border: `1px solid ${T.border}`, borderRadius: 18, padding: 16, cursor: 'pointer', ...appear(show, i * 40) }}
                  onClick={() => setPage('subject-detail', s.id)}
                >
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <div style={{ fontSize: 32, lineHeight: 1 }}>{EMOJIS[i % EMOJIS.length]}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, marginBottom: 2 }}>{s.name}</div>
                      <div style={{ fontSize: 12, color: T.textSecondary, marginBottom: 8 }}>{s.schedule}</div>
                      <Badge>{enrolled ? '✓ Đã đăng ký' : 'Chưa đăng ký'}</Badge>
                    </div>
                    {result && (
                      <div style={{ textAlign: 'center', minWidth: 48 }}>
                        <div style={{ fontSize: 18, fontWeight: 800, color: getBarColor(diemTK!) }}>{diemTK!.toFixed(1)}</div>
                        <div style={{ fontSize: 11, color: '#888' }}>{result.grade} · {result.gpa}</div>
                      </div>
                    )}
                  </div>

                  {/* NHẬP ĐIỂM */}
                  <div
                    style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center' }}
                    onClick={e => e.stopPropagation()}
                  >
                    <input
                      type="number"
                      min={0} max={10} step={0.1}
                      placeholder="ĐTB TK"
                      value={sc.tbtk}
                      onChange={e => setScores(prev => ({ ...prev, [s.id]: { ...prev[s.id] ?? { tbtk: '', diemThi: '' }, tbtk: e.target.value } }))}
                      style={{ flex: 1, padding: '6px 10px', border: `1px solid ${T.border}`, borderRadius: 8, outline: 'none', fontSize: 13 }}
                    />
                    <input
                      type="number"
                      min={0} max={10} step={0.1}
                      placeholder="Điểm thi"
                      value={sc.diemThi}
                      onChange={e => setScores(prev => ({ ...prev, [s.id]: { ...prev[s.id] ?? { tbtk: '', diemThi: '' }, diemThi: e.target.value } }))}
                      style={{ flex: 1, padding: '6px 10px', border: `1px solid ${T.border}`, borderRadius: 8, outline: 'none', fontSize: 13 }}
                    />
                    {hasScore && (
                      <button
                        onClick={e => { e.stopPropagation(); handleSaveScore(s.id); }}
                        title="Lưu điểm vào Supabase"
                        style={{ background: '#4caf50', color: 'white', border: 'none', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
                      >
                        💾 Lưu
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'center', marginTop: 12 }}>
                    <button
                      onClick={e => { e.stopPropagation(); handleEnroll(s); }}
                      style={{ background: enrolled ? T.success : T.primary, color: 'white', border: 'none', borderRadius: 8, padding: '7px 16px', cursor: 'pointer', fontSize: 13 }}
                    >
                      {enrolled ? 'Xem chi tiết' : 'Đăng ký'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* RIGHT: Biểu đồ điểm */}
      <div style={{
        width: 300,
        flexShrink: 0,
        background: '#fff',
        border: `1px solid ${T.border}`,
        borderRadius: 18,
        padding: 20,
        position: 'sticky',
        top: 24,
        ...appear(show)
      }}>
        <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>📊 Biểu đồ điểm</div>
        {avgGPA && (
          <div style={{ fontSize: 13, color: T.textSecondary, marginBottom: 16 }}>
            GPA trung bình: <strong style={{ color: T.primary }}>{avgGPA} / 4.0</strong>
          </div>
        )}

        {chartData.length === 0 ? (
          <div style={{ textAlign: 'center', color: T.textSecondary, fontSize: 13, padding: '40px 0' }}>
            Nhập điểm cho môn học<br />để xem biểu đồ
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {chartData.map((d, i) => (
              <div key={i}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: T.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 160 }}>
                    {d.emoji} {d.name}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: d.color }}>
                    {d.diemTK} <span style={{ fontSize: 11, color: '#888' }}>({d.grade})</span>
                  </div>
                </div>
                {/* Bar */}
                <div style={{ background: '#f3f4f6', borderRadius: 6, height: 10, overflow: 'hidden' }}>
                  <div style={{
                    height: '100%',
                    width: `${(d.diemTK / 10) * 100}%`,
                    background: d.color,
                    borderRadius: 6,
                    transition: 'width 0.5s ease'
                  }} />
                </div>
                <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>GPA: {d.gpa}</div>
              </div>
            ))}

            {/* Thang điểm chú thích */}
            <div style={{ marginTop: 8, borderTop: `1px solid ${T.border}`, paddingTop: 12 }}>
              <div style={{ fontSize: 11, color: T.textSecondary, marginBottom: 6, fontWeight: 600 }}>Thang điểm:</div>
              {[
                { label: 'A  (≥8.5)', color: '#22c55e', gpa: '4.0' },
                { label: 'B+ (≥8.0)', color: '#3b82f6', gpa: '3.5' },
                { label: 'B  (≥7.0)', color: '#3b82f6', gpa: '3.0' },
                { label: 'C+ (≥6.5)', color: '#f59e0b', gpa: '2.5' },
                { label: 'C  (≥5.5)', color: '#f59e0b', gpa: '2.0' },
                { label: 'F  (<4.0)', color: '#ef4444', gpa: '0' },
              ].map((r, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                  <div style={{ width: 10, height: 10, borderRadius: 3, background: r.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 11, fontFamily: 'monospace', color: T.text }}>{r.label}</span>
                  <span style={{ fontSize: 11, color: '#888', marginLeft: 'auto' }}>GPA {r.gpa}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}