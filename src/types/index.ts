// src/types/index.ts
// Khớp 100% với schema SQL hiện tại

export interface User {
  id:         string;
  email:      string;
  full_name:  string;
  avatar_url?: string;
  level:      'Elementary' | 'Intermediate' | 'Advanced';
  created_at: string;
}

export interface Course {
  id:          string;
  title:       string;
  description?: string;
  price:       number;
  created_at:  string;
  // UI-only fields (không có trong DB, set cứng ở frontend)
  lessons_count?: number;
  instructor?:    string;
  thumbnail_color?: string;
  thumb_bg?:    string;
  card_bg?:     string;
  accent_color?: string;
  rating?:      number;
  enrolled_count?: number;
  category?:    string;
  level?:       'Elementary' | 'Intermediate' | 'Advanced';
}

// ── SUBJECTS ──────────────────────────────────
export interface Subject {
  id:         string;
  name:       string;
  schedule?:  string;
  created_at: string;
  // thêm 2 dòng này
  price?:     number;
  title?:     string;
}

// ── SUBJECT ENROLLMENTS ───────────────────────
export interface SubjectEnrollment {
  id:          string;
  user_id:     string;
  subject_id:  string;
  enrolled_at: string;
  progress?:   number;   // ← thêm (0-100)
  completed?:  boolean;  // ← thêm
  subject?:    Subject;
}

// ── GRADES ────────────────────────────────────
// Khớp đúng tên cột lowercase trong DB:
// tbtk, diemthi, diemtk, gpa
export interface Grade {
  id:         string;
  user_id:    string;
  subject_id: string;
  tbtk:       number;   // điểm trung bình thường kỳ (0-10)
  diemthi:    number;   // điểm thi                  (0-10)
  diemtk:     number;   // = tbtk*0.4 + diemthi*0.6
  gpa:        number;   // quy đổi theo thang 4.0
  created_at: string;
  subject?:   Subject;  // join
}

// ── MESSAGES ──────────────────────────────────
export interface Message {
  id:          string;
  sender_id:   string;
  receiver_id: string;
  content:     string;
  read:        boolean;
  created_at:  string;
  sender?:     User;
}

export interface ChatRoom {
  id:              string;
  name:            string;
  avatar?:         string;
  last_message?:   string;
  last_message_at?: string;
  unread_count:    number;
  participants:    User[];
}

// ── SCHEDULE EVENTS ───────────────────────────
export interface ScheduleEvent {
  id:         string;
  user_id:    string;
  subject_id: string;
  title:      string;
  date:       string;
  start_time: string;
  end_time:   string;
  type:       'class' | 'assignment' | 'exam';
  created_at?: string;  // ← thêm dấu ? vào đây
  subject?:   Subject;
  course?:    { title: string; accent_color?: string };
}

// ── PAYMENTS ──────────────────────────────────
export type PaymentMethod =
  | 'zalopay'
  | 'momo'
  | 'vietcombank'
  | 'techcombank'
  | 'mbbank';

export interface Payment {
  id:             string;
  user_id:        string;
  course_id:      string;
  amount:         number;
  method:         PaymentMethod;
  status:         'pending' | 'success' | 'failed';
  transaction_id?: string;
  created_at:     string;
  course?:        Course;
}

// ── LECTURES ──────────────────────────────────
export interface Lecture {
  id:          string;
  course_id:   string;
  title:       string;
  description?: string;
  content?:    string;
  video_url?:  string;
  duration:    number;  // giây
  order_index: number;
  created_at:  string;
}
