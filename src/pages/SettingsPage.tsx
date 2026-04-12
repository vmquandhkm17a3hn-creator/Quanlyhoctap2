import React, { useState } from 'react';
import { User, Lock, Bell, CreditCard, Shield, ChevronRight, Check } from 'lucide-react';
import { T, Card, Btn, Badge, useAppear, appear } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

const SECTIONS = [
  { id: 'profile',   label: 'Thông tin cá nhân', icon: User       },
  { id: 'security',  label: 'Bảo mật',            icon: Lock       },
  { id: 'notif',     label: 'Thông báo',          icon: Bell       },
  { id: 'payment',   label: 'Thanh toán',         icon: CreditCard },
  { id: 'privacy',   label: 'Quyền riêng tư',    icon: Shield     },
];

export default function SettingsPage() {
  const { profile, supaUser, updateProfile, signOut } = useAuth();
  const [active,    setActive]    = useState('profile');
  const [name,      setName]      = useState(profile?.full_name || '');
  const [level,     setLevel]     = useState<string>(profile?.level || 'Elementary');
  const [saved,     setSaved]     = useState(false);
  const [pwForm,    setPwForm]    = useState({ current: '', newPw: '', confirm: '' });
  const [pwError,   setPwError]   = useState('');
  const [pwSaved,   setPwSaved]   = useState(false);
  const [notifs,    setNotifs]    = useState({ course: true, grade: true, chat: true, payment: true, promo: false });
  const [loading,   setLoading]   = useState(false);
  const show = useAppear(80);

  async function saveProfile() {
    setLoading(true);
    await updateProfile({ full_name: name, level: level as any });
    setSaved(true); setTimeout(() => setSaved(false), 2500);
    setLoading(false);
  }

  async function changePassword() {
    setPwError('');
    if (pwForm.newPw !== pwForm.confirm) { setPwError('Mật khẩu mới không khớp.'); return; }
    if (pwForm.newPw.length < 6) { setPwError('Mật khẩu phải có ít nhất 6 ký tự.'); return; }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password: pwForm.newPw });
    if (error) { setPwError(error.message); } else { setPwSaved(true); setPwForm({ current: '', newPw: '', confirm: '' }); setTimeout(() => setPwSaved(false), 2500); }
    setLoading(false);
  }

  const paymentHistory = [
    { name: 'JavaScript Course', date: '10/05/2024', amount: 499000, method: 'ZaloPay', status: 'success' },
    { name: 'Web Design',        date: '02/04/2024', amount: 599000, method: 'MoMo',    status: 'success' },
    { name: 'Data Science',      date: '15/03/2024', amount: 699000, method: 'Vietcombank', status: 'success' },
  ];

  return (
    <div style={{ padding: 28, display: 'grid', gridTemplateColumns: '220px 1fr', gap: 20 }}>
      {/* Section nav */}
      <div style={appear(show)}>
        <Card style={{ padding: 12 }}>
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setActive(id)} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              width: '100%', padding: '11px 13px', borderRadius: 11, border: 'none', cursor: 'pointer',
              background: active === id ? T.purpleLight : 'transparent',
              color: active === id ? T.purple : T.muted,
              fontFamily: T.font, fontSize: 13, fontWeight: active === id ? 700 : 400,
              transition: 'all .15s', marginBottom: 2, textAlign: 'left',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Icon size={16} strokeWidth={active === id ? 2 : 1.6} />
                {label}
              </div>
              {active === id && <ChevronRight size={13} />}
            </button>
          ))}
          <div style={{ borderTop: `1px solid ${T.border}`, marginTop: 8, paddingTop: 8 }}>
            <button onClick={signOut} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              width: '100%', padding: '11px 13px', borderRadius: 11, border: 'none', cursor: 'pointer',
              background: 'transparent', color: T.danger, fontFamily: T.font, fontSize: 13, fontWeight: 700,
            }}>Đăng xuất</button>
          </div>
        </Card>
      </div>

      {/* Content */}
      <div style={appear(show, 80)}>
        {/* PROFILE */}
        {active === 'profile' && (
          <Card style={{ padding: 28 }}>
            <h3 style={{ fontSize: 17, fontWeight: 900, color: T.dark, marginBottom: 24 }}>Thông tin cá nhân</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 28, padding: '20px', background: T.bg, borderRadius: 14 }}>
              <div style={{ width: 72, height: 72, borderRadius: '50%', background: T.purpleLight, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}>👱</div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 900, color: T.dark }}>{profile?.full_name || 'Student'}</div>
                <div style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>{supaUser?.email}</div>
                <div style={{ marginTop: 8 }}>
  <Badge>{profile?.level}</Badge>
</div>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: T.dark, marginBottom: 6, display: 'block' }}>Họ và tên</label>
                <input value={name} onChange={e => setName(e.target.value)}
                  style={inputStyle} placeholder="Nhập họ và tên" />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: T.dark, marginBottom: 6, display: 'block' }}>Email</label>
                <input value={supaUser?.email || ''} disabled style={{ ...inputStyle, background: T.bg, color: T.muted }} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: T.dark, marginBottom: 8, display: 'block' }}>Cấp độ học</label>
                <div style={{ display: 'flex', gap: 10 }}>
                  {['Elementary','Intermediate','Advanced'].map(l => (
                    <button key={l} onClick={() => setLevel(l)} style={{
                      flex: 1, padding: '10px', borderRadius: 12,
                      border: `1.5px solid ${level === l ? T.purple : T.border}`,
                      background: level === l ? T.purpleLight : '#fff',
                      color: level === l ? T.purple : T.muted,
                      cursor: 'pointer', fontSize: 12, fontWeight: 700, fontFamily: T.font,
                    }}>{l}</button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <Btn onClick={saveProfile} loading={loading} style={{ flex: 1 }}>
                  {saved ? <><Check size={14} /> Đã lưu</> : 'Lưu thay đổi'}
                </Btn>
              </div>
            </div>
          </Card>
        )}

        {/* SECURITY */}
        {active === 'security' && (
          <Card style={{ padding: 28 }}>
            <h3 style={{ fontSize: 17, fontWeight: 900, color: T.dark, marginBottom: 24 }}>Bảo mật tài khoản</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[
                { label: 'Mật khẩu hiện tại', key: 'current', type: 'password' },
                { label: 'Mật khẩu mới',      key: 'newPw',   type: 'password' },
                { label: 'Xác nhận mật khẩu', key: 'confirm', type: 'password' },
              ].map(({ label, key, type }) => (
                <div key={key}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: T.dark, marginBottom: 6, display: 'block' }}>{label}</label>
                  <input type={type} value={(pwForm as any)[key]} onChange={e => setPwForm(f => ({ ...f, [key]: e.target.value }))}
                    style={inputStyle} placeholder="••••••••" />
                </div>
              ))}
              {pwError  && <div style={{ padding: '10px 14px', background: T.dangerLight,  color: T.danger,  borderRadius: 10, fontSize: 12 }}>⚠ {pwError}</div>}
              {pwSaved  && <div style={{ padding: '10px 14px', background: T.successLight, color: T.success, borderRadius: 10, fontSize: 12 }}>✓ Đổi mật khẩu thành công!</div>}
              <Btn onClick={changePassword} loading={loading}>Đổi mật khẩu</Btn>
            </div>
          </Card>
        )}

        {/* NOTIFICATIONS */}
        {active === 'notif' && (
          <Card style={{ padding: 28 }}>
            <h3 style={{ fontSize: 17, fontWeight: 900, color: T.dark, marginBottom: 24 }}>Cài đặt thông báo</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              {[
                { key: 'course',  label: 'Khoá học mới',       desc: 'Nhận thông báo khi có khoá học mới phù hợp với bạn' },
                { key: 'grade',   label: 'Kết quả bài tập',    desc: 'Thông báo khi giảng viên chấm điểm bài của bạn' },
                { key: 'chat',    label: 'Tin nhắn mới',       desc: 'Thông báo khi có tin nhắn từ giảng viên hoặc bạn học' },
                { key: 'payment', label: 'Thanh toán',         desc: 'Xác nhận giao dịch và thông báo thanh toán' },
                { key: 'promo',   label: 'Khuyến mãi',         desc: 'Thông báo ưu đãi và giảm giá đặc biệt' },
              ].map(({ key, label, desc }, i) => (
                <div key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 0', borderBottom: i < 4 ? `1px solid ${T.border}` : 'none' }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: T.dark }}>{label}</div>
                    <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>{desc}</div>
                  </div>
                  <button onClick={() => setNotifs(n => ({ ...n, [key]: !n[key as keyof typeof n] }))} style={{
                    width: 44, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer', flexShrink: 0,
                    background: notifs[key as keyof typeof notifs] ? T.purple : '#ddd', transition: 'background .2s', position: 'relative',
                  }}>
                    <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, transition: 'left .2s', left: notifs[key as keyof typeof notifs] ? 23 : 3 }} />
                  </button>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* PAYMENT HISTORY */}
        {active === 'payment' && (
          <Card style={{ padding: 28 }}>
            <h3 style={{ fontSize: 17, fontWeight: 900, color: T.dark, marginBottom: 24 }}>Lịch sử thanh toán</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${T.border}` }}>
                  {['Khoá học','Ngày','Số tiền','Phương thức','Trạng thái'].map(h => (
                    <th key={h} style={{ padding: '10px 14px', textAlign: 'left', color: T.muted, fontWeight: 600, fontSize: 11 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paymentHistory.map((p, i) => (
                  <tr key={i} style={{ borderBottom: i < paymentHistory.length - 1 ? `1px solid ${T.border}` : 'none' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: T.dark }}>{p.name}</td>
                    <td style={{ padding: '12px 14px', color: T.muted }}>{p.date}</td>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: T.purple }}>{p.amount.toLocaleString('vi-VN')}₫</td>
                    <td style={{ padding: '12px 14px', color: T.muted }}>{p.method}</td>
                    <td style={{ padding: '12px 14px' }}>
                      <Badge bg={T.successLight} color={T.success}>✓ Thành công</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        {/* PRIVACY */}
        {active === 'privacy' && (
          <Card style={{ padding: 28 }}>
            <h3 style={{ fontSize: 17, fontWeight: 900, color: T.dark, marginBottom: 20 }}>Quyền riêng tư</h3>
            <div style={{ fontSize: 13, color: T.muted, lineHeight: 1.8, marginBottom: 20 }}>
              Academy cam kết bảo vệ thông tin cá nhân của bạn. Dữ liệu của bạn được mã hoá và không được chia sẻ với bên thứ ba mà không có sự đồng ý của bạn.
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                'Xoá lịch sử tìm kiếm',
                'Tải xuống dữ liệu của tôi',
                'Xoá tài khoản vĩnh viễn',
              ].map((action, i) => (
                <button key={action} style={{
                  padding: '12px 16px', borderRadius: 12, textAlign: 'left',
                  border: `1px solid ${i === 2 ? T.danger + '50' : T.border}`,
                  background: i === 2 ? T.dangerLight : '#fff', cursor: 'pointer',
                  fontSize: 13, fontWeight: 700, fontFamily: T.font,
                  color: i === 2 ? T.danger : T.dark,
                }}>{action}</button>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '11px 14px', borderRadius: 12,
  border: `1.5px solid #f0ecfa`, fontSize: 13,
  fontFamily: "'Lato',sans-serif", color: '#424040',
  background: '#fff', outline: 'none', boxSizing: 'border-box',
};
