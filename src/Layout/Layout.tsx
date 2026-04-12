import React from 'react';
import {
  LayoutDashboard, BookOpen, MessageCircle, BarChart2,
  CalendarDays, Settings, LogOut, Bell, ChevronDown,
} from 'lucide-react';
import { T, Avatar, useAppear, appear } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const NAV = [
  { icon: LayoutDashboard, label: 'Dashboard', path: 'dashboard' },
  { icon: BookOpen,        label: 'Subjects',  path: 'subjects'  },
  { icon: MessageCircle,   label: 'Chats',     path: 'chats'     },
  { icon: BarChart2,       label: 'Grades',    path: 'grades'    },
  { icon: CalendarDays,    label: 'Schedule',  path: 'schedule'  },
  { icon: Settings,        label: 'Settings',  path: 'settings'  },
];

interface Props {
  page: string;
  setPage: (p: string) => void;
  children: React.ReactNode;
  onNotif?: () => void;
  notifCount?: number;
}

export default function Layout({ page, setPage, children, onNotif, notifCount = 0 }: Props) {
  const { profile, signOut } = useAuth();
  const showSidebar = useAppear(0);

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#12101e', padding: 20, gap: 0 }}>
      <div style={{
        width: '100%', maxWidth: 1200, margin: '0 auto',
        background: '#fff', borderRadius: 24,
        display: 'grid', gridTemplateColumns: '220px 1fr',
        overflow: 'hidden', height: '100%',
      }}>
        {/* ── Sidebar ── */}
        <aside style={{
          padding: '24px 14px 0',
          display: 'flex', flexDirection: 'column',
          background: '#fff', borderRight: `1px solid ${T.border}`,
          position: 'relative', overflow: 'hidden',
          ...appear(showSidebar, 0, 0),
        }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingLeft: 6, marginBottom: 28 }}>
            <div style={{ width: 34, height: 34, background: T.purple, borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="#fff"><polygon points="8,1 15,5 15,11 8,15 1,11 1,5" /></svg>
            </div>
            <span style={{ fontWeight: 900, fontSize: 15, color: T.dark }}>Academy</span>
          </div>

          {/* Nav */}
          {NAV.map(({ icon: Icon, label, path }, idx) => {
            const active = page === path;
            return (
              <button key={path} onClick={() => setPage(path)} style={{
                display: 'flex', alignItems: 'center', gap: 11,
                padding: '10px 13px', borderRadius: 13, border: 'none', cursor: 'pointer',
                background: active ? T.purpleLight : 'transparent',
                color: active ? T.purple : '#aaa9c0',
                fontWeight: active ? 700 : 400,
                fontSize: 13, fontFamily: T.font,
                marginBottom: 2, textAlign: 'left',
                transition: 'all .15s',
                ...appear(showSidebar, 60 + idx * 40),
              }}>
                <Icon size={17} strokeWidth={active ? 2 : 1.6} />
                {label}
              </button>
            );
          })}

          {/* Logout */}
          <button onClick={signOut} style={{
            display: 'flex', alignItems: 'center', gap: 11,
            padding: '10px 13px', borderRadius: 13, border: 'none', cursor: 'pointer',
            background: 'transparent', color: '#aaa9c0',
            fontSize: 13, fontFamily: T.font, marginTop: 8,
            transition: 'all .15s',
          }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = T.dangerLight; (e.currentTarget as HTMLElement).style.color = T.danger; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = '#aaa9c0'; }}
          >
            <LogOut size={17} strokeWidth={1.6} />
            Sign Out
          </button>

          {/* 3D character */}
          <div style={{ marginTop: 'auto', marginLeft: -14, marginRight: -14, ...appear(showSidebar, 400, 30) }}>
            <StudentChar />
          </div>
        </aside>

        {/* ── Main area ── */}
        <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Topbar */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '18px 28px', borderBottom: `1px solid ${T.border}`,
            background: '#fff', flexShrink: 0,
          }}>
            <h1 style={{ fontSize: 22, fontWeight: 900, color: T.dark, margin: 0, textTransform: 'capitalize' }}>
              {page}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {/* Search */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: T.bg, border: `1px solid ${T.border}`, borderRadius: 20,
                padding: '8px 16px', fontSize: 13, color: T.mutedLight,
              }}>
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke={T.mutedLight} strokeWidth="2"><circle cx="6.5" cy="6.5" r="4.5"/><path d="M10 10l3.5 3.5" strokeLinecap="round"/></svg>
                Search...
              </div>
              {/* Bell */}
              <button onClick={onNotif} style={{
                position: 'relative', width: 36, height: 36, borderRadius: '50%',
                background: '#fff', border: `1px solid ${T.border}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
              }}>
                <Bell size={16} color={T.purple} strokeWidth={1.6} />
                {notifCount > 0 && (
                  <span style={{
                    position: 'absolute', top: -3, right: -3,
                    width: 16, height: 16, borderRadius: '50%',
                    background: T.danger, color: '#fff', fontSize: 9, fontWeight: 700,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>{notifCount}</span>
                )}
              </button>
              {/* Profile chip */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '6px 12px 6px 6px',
                background: T.purpleLight, borderRadius: 20, cursor: 'pointer',
              }} onClick={() => setPage('settings')}>
                <Avatar name={profile?.full_name || 'User'} size={28} />
                <span style={{ fontSize: 13, fontWeight: 700, color: T.purple }}>{profile?.full_name?.split(' ')[0] || 'Student'}</span>
                <ChevronDown size={12} color={T.purple} />
              </div>
            </div>
          </div>

          {/* Page content */}
          <div style={{ flex: 1, overflowY: 'auto', background: T.bg }}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

function StudentChar() {
  return (
    <svg viewBox="0 0 200 200" width="185" style={{ display: 'block' }}>
      <ellipse cx="100" cy="190" rx="58" ry="6" fill="#d0c8e8" opacity=".35" />
      <rect x="32" y="158" width="126" height="12" rx="5" fill="#c8c0e0" />
      <rect x="44" y="112" width="102" height="52" rx="7" fill="#ddd8f5" />
      <rect x="50" y="117" width="90" height="42" rx="4" fill="#8a70d6" />
      <rect x="55" y="122" width="48" height="5" rx="2" fill="#fff" opacity=".5" />
      <rect x="55" y="130" width="34" height="3" rx="1.5" fill="#fff" opacity=".35" />
      <rect x="55" y="136" width="40" height="3" rx="1.5" fill="#fff" opacity=".35" />
      <rect x="55" y="143" width="2"  height="8" rx="1"   fill="#fff" opacity=".8" />
      <rect x="60" y="136" width="80" height="32" rx="14" fill="#5dbfb0" />
      <ellipse cx="100" cy="168" rx="40" ry="14" fill="#5dbfb0" />
      <rect x="92" y="118" width="16" height="16" rx="6" fill="#e8b89a" />
      <ellipse cx="100" cy="104" rx="28" ry="26" fill="#f0c8a8" />
      <ellipse cx="100" cy="84"  rx="28" ry="14" fill="#7a4828" />
      <ellipse cx="100" cy="80"  rx="24" ry="10" fill="#8c5030" />
      <ellipse cx="74"  cy="98"  rx="7"  ry="13" fill="#7a4828" />
      <ellipse cx="126" cy="98"  rx="7"  ry="13" fill="#7a4828" />
      <ellipse cx="100" cy="78"  rx="18" ry="8"  fill="#9a5c38" />
      <ellipse cx="72"  cy="104" rx="5" ry="7"   fill="#e8b89a" />
      <ellipse cx="128" cy="104" rx="5" ry="7"   fill="#e8b89a" />
      <ellipse cx="89"  cy="104" rx="5" ry="5.5" fill="#fff" />
      <ellipse cx="111" cy="104" rx="5" ry="5.5" fill="#fff" />
      <circle  cx="90"  cy="105" r="3"  fill="#3a2a1a" />
      <circle  cx="112" cy="105" r="3"  fill="#3a2a1a" />
      <circle  cx="91"  cy="104" r="1"  fill="#fff" />
      <circle  cx="113" cy="104" r="1"  fill="#fff" />
      <path d="M84 98 Q89 95 94 98"    stroke="#7a4828" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M106 98 Q111 95 116 98" stroke="#7a4828" strokeWidth="2" fill="none" strokeLinecap="round" />
      <ellipse cx="100" cy="112" rx="3" ry="2" fill="#d4a080" />
      <path d="M93 118 Q100 124 107 118" stroke="#c08060" strokeWidth="2" fill="none" strokeLinecap="round" />
      <ellipse cx="83"  cy="113" rx="6" ry="4" fill="#f0a090" opacity=".35" />
      <ellipse cx="117" cy="113" rx="6" ry="4" fill="#f0a090" opacity=".35" />
      <path d="M64 148 Q50 156 38 160"   stroke="#5dbfb0" strokeWidth="16" strokeLinecap="round" fill="none" />
      <ellipse cx="36"  cy="160" rx="10" ry="8" fill="#e8b89a" />
      <path d="M136 148 Q150 156 162 160" stroke="#5dbfb0" strokeWidth="16" strokeLinecap="round" fill="none" />
      <ellipse cx="164" cy="160" rx="10" ry="8" fill="#e8b89a" />
    </svg>
  );
}