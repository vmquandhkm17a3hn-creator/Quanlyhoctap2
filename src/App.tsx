import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import AuthPage        from './pages/AuthPage';
import DashboardPage   from './pages/DashboardPage';
import SubjectsPage    from './pages/SubjectsPage';
import ChatsPage       from './pages/ChatsPage';
import GradesPage      from './pages/GradesPage';
import SchedulePage    from './pages/SchedulePage';
import SettingsPage    from './pages/SettingsPage';
import Layout          from './components/Layout';
import { Spinner }     from './components/ui';
import { useState }    from 'react';
import './App.css';

function AppInner() {
  const { session, loading } = useAuth();
  const [page, setPage] = useState('dashboard');

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#12101e', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Spinner size={40} />
      </div>
    );
  }

  if (!session) return <AuthPage />;

  const handleSetPage = (newPage: string) => {
    setPage(newPage);
  };

  const pages: Record<string, React.ReactNode> = {
    dashboard: <DashboardPage setPage={handleSetPage} />,
    subjects:  <SubjectsPage setPage={handleSetPage} />,
    chats:     <ChatsPage />,
    grades:    <GradesPage />,
    schedule:  <SchedulePage />,
    settings:  <SettingsPage />,
  };

  return (
    <Layout page={page} setPage={handleSetPage}>
      {pages[page] ?? pages.dashboard}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}
