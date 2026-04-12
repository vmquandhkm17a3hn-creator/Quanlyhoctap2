import React, { useEffect, useState } from 'react';
import { Plus, X, ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { T, Card, Badge, Btn, useAppear, appear } from '../components/ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { ScheduleEvent, Subject } from '../types';

const WDAYS_SHORT = ['CN','T2','T3','T4','T5','T6','T7'];
const MONTHS = ['Tháng 1','Tháng 2','Tháng 3','Tháng 4','Tháng 5','Tháng 6','Tháng 7','Tháng 8','Tháng 9','Tháng 10','Tháng 11','Tháng 12'];
const TYPE_COLOR: Record<string, { color: string; bg: string; label: string }> = {
  class:      { color: T.purple,  bg: T.purpleLight,  label: 'Lớp học'   },
  assignment: { color: T.warning, bg: T.warningLight, label: 'Bài tập'   },
  exam:       { color: T.danger,  bg: T.dangerLight,  label: 'Kiểm tra'  },
};

export default function SchedulePage() {
  const { supaUser } = useAuth();
  const [events,      setEvents]      = useState<ScheduleEvent[]>([]);
  const [subjects,    setSubjects]    = useState<Subject[]>([]);
  const [calDate,     setCalDate]     = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<number | null>(new Date().getDate());
  const [showAdd,     setShowAdd]     = useState(false);
  const [form,        setForm]        = useState({ title: '', date: '', start_time: '', end_time: '', type: 'class', subject_id: '' });
  const [loading,     setLoading]     = useState(false);
  const show = useAppear(80);

  const year  = calDate.getFullYear();
  const month = calDate.getMonth();
  const firstDay    = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrev  = new Date(year, month, 0).getDate();

  useEffect(() => {
    if (!supaUser) return;
    fetchEvents();
    supabase.from('subjects').select('id, name').then(({ data }) => data && setSubjects(data as Subject[]));
  }, [supaUser, calDate]);

  async function fetchEvents() {
    const from = `${year}-${String(month+1).padStart(2,'0')}-01`;
    const to   = `${year}-${String(month+1).padStart(2,'0')}-${daysInMonth}`;
    const { data } = await supabase.from('schedule_events')
      .select('*, subject:subjects(name)')
      .eq('user_id', supaUser!.id)
      .gte('date', from).lte('date', to)
      .order('date').order('start_time');
    if (data) setEvents(data as ScheduleEvent[]);
  }

  async function addEvent() {
    if (!form.title || !form.date || !form.start_time || !form.end_time) return;
    setLoading(true);
    await supabase.from('schedule_events').insert({ ...form, user_id: supaUser!.id });
    await fetchEvents();
    setShowAdd(false);
    setForm({ title: '', date: '', start_time: '', end_time: '', type: 'class', subject_id: '' });
    setLoading(false);
  }

  async function deleteEvent(id: string) {
    await supabase.from('schedule_events').delete().eq('id', id);
    setEvents(prev => prev.filter(e => e.id !== id));
  }

  // Demo events if none
  const demoEvents: ScheduleEvent[] = [
    { id: '1', user_id: '', subject_id: '1', title: 'Lớp Toán học', date: `${year}-${String(month+1).padStart(2,'0')}-${String(new Date().getDate()).padStart(2,'0')}`, start_time: '08:00', end_time: '09:30', type: 'class',      subject: { name: 'Toán học' } as Subject },
    { id: '2', user_id: '', subject_id: '2', title: 'Nộp bài Vật lý', date: `${year}-${String(month+1).padStart(2,'0')}-${String(new Date().getDate()).padStart(2,'0')}`, start_time: '23:59', end_time: '23:59', type: 'assignment', subject: { name: 'Vật lý' } as Subject },
    { id: '3', user_id: '', subject_id: '3', title: 'Kiểm tra Hóa học', date: `${year}-${String(month+1).padStart(2,'0')}-${String(Math.min(new Date().getDate()+2, daysInMonth)).padStart(2,'0')}`, start_time: '09:00', end_time: '11:00', type: 'exam', subject: { name: 'Hóa học' } as Subject },
  ];
  const allEvents = events.length > 0 ? events : demoEvents;

  const dayEvents = allEvents.filter(e => {
    const d = new Date(e.date);
    return d.getDate() === selectedDay && d.getMonth() === month && d.getFullYear() === year;
  });

  function daysWithEvents(): Set<number> {
    return new Set(allEvents.map(e => new Date(e.date).getDate()));
  }
  const marked = daysWithEvents();
  const today = new Date();

  return (
    <div style={{ padding: 28, display: 'grid', gridTemplateColumns: '1fr 320px', gap: 20, height: '100%' }}>
      {/* Calendar */}
      <div style={appear(show)}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ fontSize: 18, fontWeight: 900, color: T.dark }}>
            {MONTHS[month]} {year}
          </h2>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {[ChevronLeft, ChevronRight].map((Icon, i) => (
              <button key={i} onClick={() => setCalDate(new Date(year, month + (i ? 1 : -1), 1))} style={{
                width: 32, height: 32, borderRadius: 8, border: `1px solid ${T.border}`, background: '#fff',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.muted,
              }}><Icon size={16} /></button>
            ))}
            <Btn onClick={() => setShowAdd(true)} style={{ padding: '8px 16px' }}>
              <Plus size={14} /> Thêm lịch
            </Btn>
          </div>
        </div>

        <Card style={{ padding: 20 }}>
          {/* Weekday headers */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', textAlign: 'center', marginBottom: 8 }}>
            {WDAYS_SHORT.map(d => <div key={d} style={{ fontSize: 11, fontWeight: 700, color: T.muted, padding: '4px 0' }}>{d}</div>)}
          </div>

          {/* Day cells */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 4 }}>
            {Array.from({ length: firstDay }, (_, i) => (
              <div key={'p'+i} style={{ height: 52, borderRadius: 10, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 6 }}>
                <span style={{ fontSize: 12, color: '#ddd' }}>{daysInPrev - firstDay + i + 1}</span>
              </div>
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const d = i + 1;
              const isSelected = d === selectedDay;
              const isToday    = d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
              const hasEvent   = marked.has(d);
              const dayEvs     = allEvents.filter(e => new Date(e.date).getDate() === d && new Date(e.date).getMonth() === month);
              return (
                <div key={d} onClick={() => setSelectedDay(d)} style={{
                  height: 52, borderRadius: 10, cursor: 'pointer',
                  background: isSelected ? T.purple : isToday ? T.purpleLight : 'transparent',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 6,
                  border: isToday && !isSelected ? `1.5px solid ${T.purple}` : '1.5px solid transparent',
                  transition: 'all .15s',
                }}
                  onMouseEnter={e => !isSelected && ((e.currentTarget as HTMLElement).style.background = T.purpleLight)}
                  onMouseLeave={e => !isSelected && ((e.currentTarget as HTMLElement).style.background = isToday ? T.purpleLight : 'transparent')}
                >
                  <span style={{ fontSize: 13, fontWeight: isSelected || isToday ? 700 : 400, color: isSelected ? '#fff' : T.dark }}>{d}</span>
                  {hasEvent && (
                    <div style={{ display: 'flex', gap: 2, marginTop: 3 }}>
                      {dayEvs.slice(0, 3).map(ev => (
                        <div key={ev.id} style={{ width: 5, height: 5, borderRadius: '50%', background: isSelected ? '#fff' : TYPE_COLOR[ev.type]?.color || T.purple }} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        {/* Legend */}
        <div style={{ display: 'flex', gap: 16, marginTop: 14 }}>
          {Object.entries(TYPE_COLOR).map(([type, { color, label }]) => (
            <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
              <span style={{ fontSize: 11, color: T.muted }}>{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Events for selected day */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, ...appear(show, 120) }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: T.dark }}>
          {selectedDay ? `Ngày ${selectedDay}/${month+1}/${year}` : 'Chọn một ngày'}
        </div>
        {dayEvents.length === 0 && selectedDay && (
          <Card style={{ padding: 24, textAlign: 'center' }}>
            <Calendar size={32} color={T.muted} style={{ margin: '0 auto 10px' }} strokeWidth={1.5} />
            <div style={{ fontSize: 13, color: T.muted }}>Không có sự kiện nào</div>
            <button onClick={() => setShowAdd(true)} style={{ marginTop: 12, fontSize: 12, color: T.purple, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700, fontFamily: T.font }}>+ Thêm lịch học</button>
          </Card>
        )}
        {dayEvents.map((ev, i) => {
          const tc = TYPE_COLOR[ev.type] || TYPE_COLOR.class;
          return (
            <Card key={ev.id} style={{ padding: '14px 16px', borderLeft: `4px solid ${tc.color}`, ...appear(show, 120 + i * 60) }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: T.dark, marginBottom: 4 }}>{ev.title}</div>
                  <div style={{ fontSize: 11, color: T.muted, marginBottom: 6 }}>{ev.subject?.name}</div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <Badge bg={tc.bg} color={tc.color}>{tc.label}</Badge>
                    <span style={{ fontSize: 11, color: T.muted }}>🕐 {ev.start_time} – {ev.end_time}</span>
                  </div>
                </div>
                <button onClick={() => deleteEvent(ev.id)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: T.muted, padding: 4 }}>
                  <X size={14} />
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Add event modal */}
      {showAdd && (
        <div style={overlayStyle} onClick={() => setShowAdd(false)}>
          <div style={modalStyle} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontSize: 17, fontWeight: 900, color: T.dark }}>Thêm lịch học</h3>
              <button onClick={() => setShowAdd(false)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: T.muted }}><X size={18} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { label: 'Tiêu đề', key: 'title', type: 'text', placeholder: 'VD: JavaScript - Lesson 6' },
                { label: 'Ngày',   key: 'date',  type: 'date' },
                { label: 'Giờ bắt đầu', key: 'start_time', type: 'time' },
                { label: 'Giờ kết thúc', key: 'end_time',  type: 'time' },
              ].map(({ label, key, type, placeholder }) => (
                <div key={key}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: T.dark, marginBottom: 5, display: 'block' }}>{label}</label>
                  <input type={type} placeholder={placeholder} value={(form as any)[key]}
                    onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                    style={{ width: '100%', padding: '10px 13px', borderRadius: 10, border: `1.5px solid ${T.border}`, fontSize: 13, fontFamily: T.font, outline: 'none', color: T.dark, boxSizing: 'border-box' as const }} />
                </div>
              ))}
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: T.dark, marginBottom: 5, display: 'block' }}>Loại</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {Object.entries(TYPE_COLOR).map(([type, { color, bg, label }]) => (
                    <button key={type} onClick={() => setForm(f => ({ ...f, type }))} style={{
                      flex: 1, padding: '8px', borderRadius: 10, border: `1.5px solid ${form.type === type ? color : T.border}`,
                      background: form.type === type ? bg : '#fff', cursor: 'pointer', fontSize: 12, fontWeight: 700, color: form.type === type ? color : T.muted, fontFamily: T.font,
                    }}>{label}</button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: T.dark, marginBottom: 5, display: 'block' }}>Môn học</label>
                <select value={form.subject_id} onChange={e => setForm(f => ({ ...f, subject_id: e.target.value }))}
                  style={{ width: '100%', padding: '10px 13px', borderRadius: 10, border: `1.5px solid ${T.border}`, fontSize: 13, fontFamily: T.font, outline: 'none', color: T.dark, background: '#fff', boxSizing: 'border-box' as const }}>
                  <option value="">-- Chọn môn học --</option>
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <Btn onClick={addEvent} loading={loading} style={{ width: '100%', marginTop: 4 }}>Thêm lịch</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const overlayStyle: React.CSSProperties = { position:'fixed',inset:0,background:'rgba(0,0,0,0.45)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000,padding:20 };
const modalStyle:   React.CSSProperties = { background:'#fff',borderRadius:20,padding:28,width:'100%',maxWidth:440,animation:'fadeIn .25s ease' };
