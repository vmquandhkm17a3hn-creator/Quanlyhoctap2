import React, { useState } from 'react';
import { Eye, EyeOff, Mail, Lock, User } from 'lucide-react';
import { T, Btn, useAppear, appear } from '../components/ui';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { signIn, signUp } = useAuth();
  const [mode,     setMode]     = useState<'login'|'register'>('login');
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [name,     setName]     = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const [success,  setSuccess]  = useState('');

  const show = useAppear(100);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setSuccess(''); setLoading(true);
    let err: string | null = null;
    if (mode === 'login') {
      err = await signIn(email, password);
    } else {
      if (!name.trim()) { setError('Vui lòng nhập họ tên.'); setLoading(false); return; }
      err = await signUp(email, password, name);
      if (!err) setSuccess('Đăng ký thành công! Kiểm tra email để xác nhận tài khoản.');
    }
    if (err) setError(err);
    setLoading(false);
  }

  return (
    <div style={{
      minHeight: '100vh', background: '#12101e',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: T.font, padding: 20,
    }}>
      {/* Left decorative panel */}
      <div style={{
        width: 420, background: T.purple, borderRadius: '24px 0 0 24px',
        padding: 48, display: 'flex', flexDirection: 'column', justifyContent: 'center',
        minHeight: 580, position: 'relative', overflow: 'hidden',
        ...appear(show, 0, 0),
      }}>
        <div style={{ position: 'absolute', top: -60, right: -60, width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />
        <div style={{ position: 'absolute', bottom: -40, left: -40, width: 160, height: 160, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 48 }}>
          <div style={{ width: 36, height: 36, background: '#fff', borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 16 16" fill={T.purple}><polygon points="8,1 15,5 15,11 8,15 1,11 1,5" /></svg>
          </div>
          <span style={{ fontWeight: 900, fontSize: 20, color: '#fff' }}>Academy</span>
        </div>
        <h2 style={{ fontSize: 28, fontWeight: 900, color: '#fff', lineHeight: 1.3, marginBottom: 16 }}>
          {mode === 'login' ? 'Chào mừng\ntrở lại! 👋' : 'Bắt đầu\nhọc tập! 🚀'}
        </h2>
        <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.75)', lineHeight: 1.7 }}>
          Nền tảng học trực tuyến với hàng trăm khoá học chất lượng cao từ các giảng viên hàng đầu.
        </p>
        <div style={{ marginTop: 48 }}>
          {['Học mọi lúc, mọi nơi', 'Chứng chỉ được công nhận', 'Giảng viên chuyên nghiệp'].map((t, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="10" height="10" viewBox="0 0 10 10"><polyline points="2,5 4,7.5 8,3" stroke="#fff" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>{t}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right form panel */}
      <div style={{
        width: 420, background: '#fff', borderRadius: '0 24px 24px 0',
        padding: 48, minHeight: 580, display: 'flex', flexDirection: 'column', justifyContent: 'center',
        ...appear(show, 80),
      }}>
        <h3 style={{ fontSize: 22, fontWeight: 900, color: T.dark, marginBottom: 6 }}>
          {mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
        </h3>
        <p style={{ fontSize: 13, color: T.muted, marginBottom: 28 }}>
          {mode === 'login' ? 'Nhập thông tin tài khoản của bạn' : 'Điền thông tin để tạo tài khoản mới'}
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {mode === 'register' && (
            <div style={{ position: 'relative' }}>
              <User size={16} color={T.muted} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', zIndex: 1 }} />
              <input
                type="text" placeholder="Họ và tên" value={name}
                onChange={e => setName(e.target.value)}
                style={inputStyle}
              />
            </div>
          )}
          <div style={{ position: 'relative' }}>
            <Mail size={16} color={T.muted} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', zIndex: 1 }} />
            <input
              type="email" placeholder="Email" value={email}
              onChange={e => setEmail(e.target.value)}
              style={inputStyle}
            />
          </div>
          <div style={{ position: 'relative' }}>
            <Lock size={16} color={T.muted} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', zIndex: 1 }} />
            <input
              type={showPw ? 'text' : 'password'} placeholder="Mật khẩu" value={password}
              onChange={e => setPassword(e.target.value)}
              style={{ ...inputStyle, paddingRight: 44 }}
            />
            <button type="button" onClick={() => setShowPw(!showPw)} style={{
              position: 'absolute', right: 13, top: '50%', transform: 'translateY(-50%)',
              background: 'none', border: 'none', cursor: 'pointer', color: T.muted,
            }}>
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {mode === 'login' && (
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: 12, color: T.purple, cursor: 'pointer', fontWeight: 700 }}>Quên mật khẩu?</span>
            </div>
          )}

          {error   && <div style={msgStyle(T.dangerLight,  T.danger)}>⚠ {error}</div>}
          {success && <div style={msgStyle(T.successLight, T.success)}>✓ {success}</div>}

          <Btn type="submit" loading={loading} style={{ width: '100%', padding: '13px', marginTop: 4 }}>
            {mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
          </Btn>
        </form>

        <div style={{ textAlign: 'center', marginTop: 24, fontSize: 13, color: T.muted }}>
          {mode === 'login' ? 'Chưa có tài khoản? ' : 'Đã có tài khoản? '}
          <span
            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); setSuccess(''); }}
            style={{ color: T.purple, fontWeight: 700, cursor: 'pointer' }}
          >
            {mode === 'login' ? 'Đăng ký ngay' : 'Đăng nhập'}
          </span>
        </div>
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '11px 14px 11px 40px',
  borderRadius: 12, border: `1.5px solid #f0ecfa`,
  fontSize: 14, fontFamily: "'Lato',sans-serif",
  color: '#424040', background: '#fff', outline: 'none',
  boxSizing: 'border-box', transition: 'border .18s',
};

const msgStyle = (bg: string, color: string): React.CSSProperties => ({
  padding: '10px 14px', borderRadius: 10, fontSize: 12,
  background: bg, color, fontWeight: 600,
});