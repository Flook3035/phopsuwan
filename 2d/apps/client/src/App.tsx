import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { GameView } from './components/GameView';
import { LobbyAndServerBrowser } from './components/LobbyAndServerBrowser';
import { apiRequest, getAccessToken, setAccessToken } from './lib/api';
import { disconnectGameSocket } from './lib/socket';

const AdminApp = lazy(() => import('./admin/AdminApp'));

class AppErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิด' };
  }
  componentDidCatch(error: Error) {
    console.error('[UI ErrorBoundary]', error);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#1f1333] flex items-center justify-center p-6 text-amber-50">
          <div className="max-w-md w-full rounded-2xl border-2 border-amber-400 bg-[#231438] p-6 text-center space-y-4 shadow-2xl">
            <h2 className="text-xl font-bold text-amber-300">หน้าจอสะดุดชั่วคราว</h2>
            <p className="text-xs text-amber-100/80 break-words">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#2c1540] font-bold text-sm"
            >
              โหลดเกมใหม่อีกครั้ง
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  return (
    <AppErrorBoundary>
      <AppContent />
    </AppErrorBoundary>
  );
}

function AppContent() {
  const [user, setUser] = useState<{ id: string; username: string; role: string } | null>(null);
  const [session, setSession] = useState<{ character: any; roomId: string; regionId: string; roomName: string; spawnX?: number } | null>(null);
  const [showAdmin, setShowAdmin] = useState(() => window.location.pathname.startsWith('/admin'));
  const [kickReason, setKickReason] = useState<string | null>(null);

  useEffect(() => {
    const onExpired = () => {
      setAccessToken(null);
      localStorage.removeItem('ps_user');
      disconnectGameSocket();
      setSession(null);
      setShowAdmin(false);
      setUser(null);
    };
    window.addEventListener('ps:auth-expired', onExpired);

    if (getAccessToken()) {
      apiRequest('/api/rooms')
        .then(() => {
          const raw = localStorage.getItem('ps_user');
          if (raw) {
            try {
              setUser(JSON.parse(raw));
            } catch {
              localStorage.removeItem('ps_user');
            }
          }
        })
        .catch(() => onExpired());
    }
    return () => window.removeEventListener('ps:auth-expired', onExpired);
  }, []);

  if (kickReason) {
    return (
      <div className="min-h-screen bg-[#1f1333] flex items-center justify-center p-4">
        <div className="pixel-panel max-w-md w-full p-6 rounded text-center space-y-4">
          <h2 className="text-xl font-bold text-red-400">การเชื่อมต่อถูกตัด</h2>
          <p className="text-sm text-amber-100">{kickReason}</p>
          <button
            onClick={() => {
              setKickReason(null);
              setSession(null);
              disconnectGameSocket();
            }}
            className="px-4 py-2 bg-amber-400 text-[#2c1540] font-bold rounded"
          >
            ตกลง
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        onSuccess={(u) => {
          setUser(u);
          localStorage.setItem('ps_user', JSON.stringify(u));
        }}
      />
    );
  }

  if (showAdmin) {
    return (
      <Suspense fallback={<div className="p-8 text-amber-300">กำลังโหลดระบบแอดมิน...</div>}>
        <AdminApp
          user={user}
          onBack={() => {
            window.history.pushState({}, '', '/');
            setShowAdmin(false);
          }}
        />
      </Suspense>
    );
  }

  if (session) {
    return (
      <GameView
        character={session.character}
        roomId={session.roomId}
        regionId={session.regionId}
        roomName={session.roomName}
        initialSpawnX={session.spawnX}
        userRole={user.role}
        onOpenAdmin={() => {
          window.history.pushState({}, '', '/admin');
          setShowAdmin(true);
        }}
        onExitLobby={() => setSession(null)}
        onSwitchRegion={(next) => setSession(next)}
        onForcedDisconnect={(reason) => setKickReason(reason)}
      />
    );
  }

  return (
    <LobbyAndServerBrowser
      user={user}
      onEnterGame={(s) => setSession(s)}
      onOpenAdmin={() => {
        window.history.pushState({}, '', '/admin');
        setShowAdmin(true);
      }}
      onLogout={async () => {
        await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => null);
        setAccessToken(null);
        localStorage.removeItem('ps_user');
        disconnectGameSocket();
        setUser(null);
      }}
    />
  );
}
export default App;
