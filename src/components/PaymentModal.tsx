import React, { useState } from 'react';
import { X, Copy, CheckCircle, AlertCircle } from 'lucide-react';
import { T, Btn, Spinner } from './ui';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { Subject } from '../types';

type Method = 'zalopay' | 'momo' | 'vietcombank' | 'techcombank' | 'mbbank';
type Step    = 'select' | 'qr' | 'confirm' | 'success' | 'failed';

const METHODS: { id: Method; name: string; color: string; bg: string; icon: string }[] = [
  { id: 'zalopay',     name: 'ZaloPay',         color: '#0068FF', bg: '#E8F1FF', icon: '💙' },
  { id: 'momo',        name: 'MoMo',            color: '#AE2070', bg: '#F9E8F0', icon: '🟣' },
  { id: 'vietcombank', name: 'Vietcombank',      color: '#007B40', bg: '#E6F4ED', icon: '🟢' },
  { id: 'techcombank', name: 'Techcombank',      color: '#EE0033', bg: '#FFE8EC', icon: '🔴' },
  { id: 'mbbank',      name: 'MB Bank',          color: '#7B2D8B', bg: '#F3E8F6', icon: '🟤' },
];

const BANK_INFO: Record<string, { account: string; name: string; branch: string }> = {
  vietcombank: { account: '1234567890123', name: 'ACADEMY EDU JSC',    branch: 'Chi nhánh Hà Nội' },
  techcombank: { account: '9876543210987', name: 'ACADEMY EDU JSC',    branch: 'Chi nhánh HCM'    },
  mbbank:      { account: '5555666677778', name: 'CONG TY ACADEMY EDU', branch: 'Chi nhánh Đà Nẵng' },
};

export default function PaymentModal({ course, onClose, onSuccess }: {
  course:    Subject;
  onClose:   () => void;
  onSuccess: (courseId: string) => void;
}) {
  const { supaUser } = useAuth();
  const [method,     setMethod]     = useState<Method | null>(null);
  const [step,       setStep]       = useState<Step>('select');
  const [loading,    setLoading]    = useState(false);
  const [copied,     setCopied]     = useState<string | null>(null);
  const [txCode,     setTxCode]     = useState('');
  const [paymentId,  setPaymentId]  = useState('');

  const selectedMethod = METHODS.find(m => m.id === method);

  async function createPendingPayment(m: Method): Promise<string> {
    const { data } = await supabase.from('payments').insert({
      user_id:   supaUser!.id,
      course_id: course.id,
      amount:    course.price,
      method:    m,
      status:    'pending',
    }).select().single();
    return data?.id || '';
  }

  async function handleSelectMethod(m: Method) {
    setMethod(m);
    setLoading(true);
    const pid = await createPendingPayment(m);
    setPaymentId(pid);
    setLoading(false);
    setStep('qr');
  }

  async function confirmPayment() {
    if (!txCode.trim()) return;
    setLoading(true);
    // Simulate payment verification (in production: call your backend to verify with gateway)
    await new Promise(r => setTimeout(r, 1800));
    const success = txCode.length >= 6; // mock: any 6+ char code is valid
    if (success) {
      await supabase.from('payments').update({ status: 'success', transaction_id: txCode }).eq('id', paymentId);
      await supabase.from('enrollments').insert({ user_id: supaUser!.id, course_id: course.id, progress: 0 });
      setStep('success');
    } else {
      await supabase.from('payments').update({ status: 'failed' }).eq('id', paymentId);
      setStep('failed');
    }
    setLoading(false);
  }

  function copyText(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }

  const isBank = method && ['vietcombank','techcombank','mbbank'].includes(method);
  const bankInfo = method ? BANK_INFO[method] : null;

  const qrContent = isBank
    ? `${bankInfo?.account}|${course.price}|ACADEMY${course.id.slice(0,8).toUpperCase()}`
    : `${method?.toUpperCase()}_PAY_${course.price}_${course.id.slice(0,8).toUpperCase()}`;

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 900, color: T.dark }}>Thanh toán khoá học</h2>
            <p style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>{course.title}</p>
          </div>
          <button onClick={onClose} style={{ border: 'none', background: 'none', cursor: 'pointer', color: T.muted }}><X size={20} /></button>
        </div>

        {/* Amount */}
        <div style={{ background: T.purpleLight, borderRadius: 14, padding: '14px 18px', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 13, color: T.purple }}>Tổng thanh toán</span>
          <span style={{ fontSize: 22, fontWeight: 900, color: T.purple }}>{(course.price || 0).toLocaleString('vi-VN')}₫</span>
        </div>

        {/* STEP: SELECT METHOD */}
        {step === 'select' && (
          <div>
            <p style={{ fontSize: 13, fontWeight: 700, color: T.dark, marginBottom: 14 }}>Chọn phương thức thanh toán</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {METHODS.map(m => (
                <button key={m.id} onClick={() => handleSelectMethod(m.id)}
                  disabled={loading}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 14,
                    padding: '14px 18px', borderRadius: 14,
                    border: `1.5px solid ${m.color}30`,
                    background: m.bg, cursor: 'pointer',
                    transition: 'all .15s', fontFamily: T.font,
                  }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = m.color)}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = m.color + '30')}
                >
                  <span style={{ fontSize: 24 }}>{m.icon}</span>
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: m.color }}>{m.name}</div>
                    <div style={{ fontSize: 11, color: T.muted }}>
                      {['vietcombank','techcombank','mbbank'].includes(m.id)
                        ? 'Chuyển khoản ngân hàng'
                        : 'Ví điện tử – Quét mã QR'}
                    </div>
                  </div>
                  {loading && <Spinner size={18} color={m.color} />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP: QR / BANK INFO */}
        {step === 'qr' && selectedMethod && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
              <button onClick={() => setStep('select')} style={{ border: 'none', background: T.purpleLight, borderRadius: 8, padding: '4px 10px', cursor: 'pointer', fontSize: 12, color: T.purple, fontFamily: T.font }}>← Quay lại</button>
              <span style={{ fontSize: 14, fontWeight: 700, color: selectedMethod.color }}>{selectedMethod.icon} {selectedMethod.name}</span>
            </div>

            {isBank && bankInfo ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { label: 'Ngân hàng',    value: selectedMethod.name },
                  { label: 'Số tài khoản', value: bankInfo.account, copy: true },
                  { label: 'Chủ tài khoản',value: bankInfo.name },
                  { label: 'Chi nhánh',    value: bankInfo.branch },
                  { label: 'Số tiền',      value: (course.price || 0).toLocaleString('vi-VN') + '₫', copy: true },
                  { label: 'Nội dung CK',  value: `ACADEMY ${course.id.slice(0,8).toUpperCase()}`, copy: true },
                ].map(row => (
                  <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: T.bg, borderRadius: 10 }}>
                    <span style={{ fontSize: 12, color: T.muted }}>{row.label}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: T.dark }}>{row.value}</span>
                      {row.copy && (
                        <button onClick={() => copyText(row.value, row.label)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: copied === row.label ? T.success : T.muted }}>
                          {copied === row.label ? <CheckCircle size={14} /> : <Copy size={14} />}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                <div style={{ padding: '10px 14px', background: T.warningLight, borderRadius: 10, fontSize: 11, color: '#b45309' }}>
                  ⚠ Vui lòng chuyển <strong>đúng nội dung</strong> để hệ thống xác nhận tự động.
                </div>
              </div>
            ) : (
              /* QR Code for e-wallets */
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  width: 180, height: 180, margin: '0 auto 14px',
                  background: '#fff', border: `2px solid ${selectedMethod.color}`,
                  borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 10, color: T.dark, padding: 12, wordBreak: 'break-all',
                  fontFamily: 'monospace', lineHeight: 1.4,
                }}>
                  {/* In production: use real QR lib like qrcode.react */}
                  <div>
                    <div style={{ fontSize: 40, marginBottom: 8 }}>{selectedMethod.icon}</div>
                    <div style={{ fontSize: 9, color: T.muted }}>QR Code</div>
                    <div style={{ fontSize: 8, marginTop: 4, color: T.dark }}>{qrContent.slice(0,24)}...</div>
                  </div>
                </div>
                <p style={{ fontSize: 12, color: T.muted, marginBottom: 4 }}>Mở app <strong>{selectedMethod.name}</strong> và quét mã QR</p>
                <p style={{ fontSize: 12, fontWeight: 700, color: selectedMethod.color }}>{(course.price || 0).toLocaleString('vi-VN')}₫</p>
              </div>
            )}

            {/* Confirm section */}
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: `1px solid ${T.border}` }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: T.dark, marginBottom: 8 }}>Nhập mã giao dịch để xác nhận</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  value={txCode} onChange={e => setTxCode(e.target.value)}
                  placeholder="VD: ZP240101ABCDEF hoặc FT24000001"
                  style={{ flex: 1, padding: '10px 14px', borderRadius: 10, border: `1.5px solid ${T.border}`, fontSize: 12, fontFamily: T.font, outline: 'none', color: T.dark }}
                />
                <Btn onClick={confirmPayment} loading={loading} disabled={!txCode.trim()}>
                  Xác nhận
                </Btn>
              </div>
            </div>
          </div>
        )}

        {/* STEP: SUCCESS */}
        {step === 'success' && (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <CheckCircle size={56} color={T.success} style={{ margin: '0 auto 16px' }} />
            <h3 style={{ fontSize: 20, fontWeight: 900, color: T.success, marginBottom: 8 }}>Thanh toán thành công!</h3>
            <p style={{ fontSize: 13, color: T.muted, marginBottom: 24 }}>Bạn đã đăng ký thành công khoá học <strong>{course.title}</strong></p>
            <Btn onClick={() => onSuccess(course.id)} style={{ width: '100%' }}>Bắt đầu học ngay</Btn>
          </div>
        )}

        {/* STEP: FAILED */}
        {step === 'failed' && (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <AlertCircle size={56} color={T.danger} style={{ margin: '0 auto 16px' }} />
            <h3 style={{ fontSize: 20, fontWeight: 900, color: T.danger, marginBottom: 8 }}>Xác nhận thất bại</h3>
            <p style={{ fontSize: 13, color: T.muted, marginBottom: 24 }}>Mã giao dịch không hợp lệ. Vui lòng kiểm tra lại và thử lại.</p>
            <div style={{ display: 'flex', gap: 10 }}>
              <Btn variant="outline" onClick={() => setStep('qr')} style={{ flex: 1 }}>Thử lại</Btn>
              <Btn variant="ghost"   onClick={() => setStep('select')} style={{ flex: 1 }}>Đổi phương thức</Btn>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const overlayStyle: React.CSSProperties = {
  position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
  display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: 20,
};
const modalStyle: React.CSSProperties = {
  background: '#fff', borderRadius: 20, padding: 28,
  width: '100%', maxWidth: 460, maxHeight: '90vh', overflowY: 'auto',
  animation: 'fadeIn 0.25s ease',
};