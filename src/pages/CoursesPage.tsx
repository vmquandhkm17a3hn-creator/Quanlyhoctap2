import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { T, Badge, useAppear, appear } from '../components/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { Subject } from '../types';
import PaymentModal from '../components/PaymentModal';

interface Props {
}

const EMOJIS     = ['🗺️','💻','📷','✏️','🔍','📊','🎬','📢','🧮','🎯'];

export default function CoursesPage({ }: Props) {
  const { supaUser } = useAuth();

  const [courses, setCourses] = useState<Subject[]>([]);
  const [enrollments, setEnrollments] = useState<Set<string>>(new Set());

  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [payTarget, setPayTarget] = useState<Subject | null>(null);

  const show = useAppear(80);

  useEffect(() => {
    fetchCourses();
    if (supaUser) fetchEnrollments();
  }, [supaUser]);

  async function fetchCourses() {
    setLoading(true);

    const { data, error } = await supabase
      .from('subjects')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setCourses(data as Subject[]);
    }

    setLoading(false);
  }

  async function fetchEnrollments() {
    if (!supaUser) return;

    const { data, error } = await supabase
      .from('subject_enrollments')
      .select('subject_id')
      .eq('user_id', supaUser.id);

    if (!error && data) {
      setEnrollments(new Set(data.map(e => e.subject_id)));
    }
  }

  const filtered = courses.filter(c => {
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase());

    return matchSearch;
  });

  function handleEnroll(course: Subject) {
    if (!supaUser) return;

    if (enrollments.has(course.id)) {
      // setPage('subject-detail', course.id);
      return;
    }

    enrollFree(course.id);
  }

  async function enrollFree(courseId: string) {
    if (!supaUser) return;

    const { error } = await supabase.from('subject_enrollments').insert({
      user_id: supaUser.id,
      subject_id: courseId,
      progress: 0,
    });

    if (!error) {
      setEnrollments(prev => new Set([...prev, courseId]));
    }
  }

  function onPaymentSuccess(courseId: string) {
    setEnrollments(prev => new Set([...prev, courseId]));
    setPayTarget(null);
  }

  return (
    <div style={{ padding: 28 }}>
      {/* SEARCH */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, ...appear(show) }}>
        <div style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: '#fff',
          border: `1px solid ${T.border}`,
          borderRadius: 14,
          padding: '10px 16px'
        }}>
          <Search size={15} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Tìm môn học..."
            style={{ border: 'none', outline: 'none', flex: 1 }}
          />
        </div>
      </div>

      {/* GRID */}
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4,1fr)',
          gap: 16
        }}>
          {filtered.map((c, i) => {
            const enrolled = enrollments.has(c.id);

            return (
              <div
                key={c.id}
                style={{
                  background: '#fff',
                  borderRadius: 18,
                  padding: 14,
                  cursor: 'pointer',
                  ...appear(show, i * 40)
                }}
                onClick={() => {/* setPage('subject-detail', c.id) */}}
              >
                <div style={{
                  height: 100,
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  fontSize: 40
                }}>
                  {EMOJIS[i % EMOJIS.length]}
                </div>

                <div style={{ fontWeight: 700 }}>{c.name}</div>
                <div style={{ fontSize: 12 }}>{c.schedule}</div>

                <Badge>
                  {enrolled ? '✓ Đã đăng ký' : 'Chưa đăng ký'}
                </Badge>

                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 10
                }}>
                  <span>
                    {c.price === undefined || c.price === 0 ? 'Miễn phí' : c.price.toLocaleString('vi-VN') + '₫'}
                  </span>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEnroll(c);
                    }}
                  >
                    {enrolled ? 'Tiếp tục' : 'Đăng ký'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* PAYMENT */}
      {payTarget && (
        <PaymentModal
          course={payTarget}
          onClose={() => setPayTarget(null)}
          onSuccess={onPaymentSuccess}
        />
      )}
    </div>
  );
}