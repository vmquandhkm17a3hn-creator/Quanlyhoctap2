import { useEffect, useState } from 'react';
import { Play, Clock } from 'lucide-react';
import { T, Card, Badge, useAppear, appear, Spinner } from '../components/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { Course, Lecture } from '../types';

interface Props {
  courseId: string;
  onBack: () => void;
}

export default function CourseDetailPage({ courseId, onBack }: Props) {
  const { supaUser } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrolled, setEnrolled] = useState(false);
  const show = useAppear(80);

  useEffect(() => {
    fetchCourse();
    if (supaUser) checkEnrollment();
  }, [courseId, supaUser]);

  async function fetchCourse() {
    const { data } = await supabase
      .from('courses')
      .select('*')
      .eq('id', courseId)
      .single();

    if (data) {
      setCourse(data as Course);
      fetchLectures();
    }
  }

  async function fetchLectures() {
    const { data } = await supabase
      .from('lectures')
      .select('*')
      .eq('course_id', courseId)
      .order('order_index', { ascending: true });

    setLectures(data || []);
    setLoading(false);
  }

  async function checkEnrollment() {
    if (!supaUser) return;

    const { data } = await supabase
      .from('enrollments')
      .select('id')
      .eq('user_id', supaUser.id)
      .eq('course_id', courseId)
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
        <button onClick={onBack} style={{ marginBottom: 16 }}>← Back to Courses</button>
        <div style={{ display: 'flex', gap: 20 }}>
          <div style={{
            width: 200,
            height: 150,
            background: course.card_bg,
            borderRadius: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 60
          }}>
            📚
          </div>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 28, fontWeight: 900, color: T.dark }}>{course.title}</h1>
            <p style={{ color: T.muted, marginBottom: 12 }}>{course.description}</p>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <Badge>{course.level}</Badge>
              <span style={{ color: T.muted }}>by {course.instructor}</span>
              <span style={{ color: T.muted }}>{course.lessons_count} lessons</span>
            </div>
          </div>
        </div>
      </div>

      {/* Lectures */}
      <div style={appear(show, 100)}>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Course Content</h2>
        <div style={{ display: 'grid', gap: 12 }}>
          {lectures.map((lecture, i) => (
            <Card key={lecture.id} style={{
              padding: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              cursor: enrolled ? 'pointer' : 'not-allowed',
              opacity: enrolled ? 1 : 0.6,
              ...appear(show, 150 + i * 50)
            }}>
              <div style={{
                width: 40,
                height: 40,
                borderRadius: 8,
                background: course.accent_color + '20',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Play size={16} color={course.accent_color} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>{lecture.title}</div>
                <div style={{ fontSize: 12, color: T.muted }}>{lecture.description}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: T.muted }}>
                <Clock size={14} />
                <span>{lecture.duration} min</span>
              </div>
            </Card>
          ))}
        </div>
        {!enrolled && (
          <div style={{ textAlign: 'center', marginTop: 24 }}>
            <p>You need to enroll in this course to access the lectures.</p>
          </div>
        )}
      </div>
    </div>
  );
}