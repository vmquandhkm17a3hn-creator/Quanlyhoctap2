import { useEffect, useState } from 'react';
import { T, Badge, useAppear, appear, Spinner } from '../components/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { Subject } from '../types';

interface Props {
  courseId: string;
  onBack: () => void;
}

export default function SubjectDetailPage({ courseId, onBack }: Props) {
  const { supaUser } = useAuth();
  const [course, setCourse] = useState<Subject | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolled, setEnrolled] = useState(false);
  const show = useAppear(80);

  useEffect(() => {
    fetchCourse();
    if (supaUser) checkEnrollment();
  }, [courseId, supaUser]);

  async function fetchCourse() {
    const { data } = await supabase
      .from('subjects')
      .select('*')
      .eq('id', courseId)
      .single();

    if (data) {
      setCourse(data as Subject);
    }
    setLoading(false);
  }

  async function checkEnrollment() {
    if (!supaUser) return;

    const { data } = await supabase
      .from('subject_enrollments')
      .select('id')
      .eq('user_id', supaUser.id)
      .eq('subject_id', courseId)
      .single();

    setEnrolled(!!data);
  }

  if (loading) {
    return (
      <div style={{ padding: 28, display: 'flex', justifyContent: 'center' }}>
        <Spinner />
      </div>
    );
  }

  if (!course) {
    return (
      <div style={{ padding: 28 }}>
        <div>Course not found</div>
        <button onClick={onBack}>Back</button>
      </div>
    );
  }

  return (
    <div style={{ padding: 28 }}>
      {/* Header */}
      <div style={{ marginBottom: 24, ...appear(show) }}>
        <button onClick={onBack} style={{ marginBottom: 16 }}>← Back to Subjects</button>
        <div style={{ display: 'flex', gap: 20 }}>
          <div style={{
            width: 200,
            height: 150,
            background: '#f0f0f0',
            borderRadius: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 60
          }}>
            📚
          </div>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 28, fontWeight: 900, color: T.dark }}>{course.name}</h1>
            <p style={{ color: T.muted, marginBottom: 12 }}>{course.schedule}</p>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <Badge>{enrolled ? 'Enrolled' : 'Not Enrolled'}</Badge>
              {course.price !== undefined && <span style={{ color: T.muted }}>{course.price === 0 ? 'Free' : course.price.toLocaleString('vi-VN') + '₫'}</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}