import { useState } from 'react';
import { DEFAULT_APPEARANCE } from '@phop-suwan/shared';
import { apiRequest, setAccessToken } from '../lib/api';
import { ChibiPreviewCanvas } from './ChibiPreviewCanvas';

interface Props {
  onSuccess: (user: { id: string; username: string; role: string }) => void;
}

export function AuthScreen({ onSuccess }: Props) {
  const [isRegister, setIsRegister] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isRegister) {
        await apiRequest('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ username: identifier, email, password }),
        });
        setIsRegister(false);
        setError('สมัครสมาชิกสำเร็จ! กรุณาเข้าสู่ระบบ');
      } else {
        const res = await apiRequest('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ identifier, password }),
        });
        setAccessToken(res.accessToken);
        onSuccess(res.user);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-cover bg-center p-4 relative"
      style={{ backgroundImage: `url('/assets/maps/lantern_market.jpg')` }}
    >
      <div className="fixed inset-0 bg-[#1a0f2e]/55 pointer-events-none" />
      <div className="relative z-10 w-full max-w-md p-6 rounded-2xl border-2 border-[#f5b841] bg-[#231438]/92 shadow-2xl">
        <div className="text-center mb-5 flex flex-col items-center">
          <div className="drop-shadow-[0_6px_12px_rgba(44,21,64,0.9)] -mt-2 mb-1">
            <ChibiPreviewCanvas appearance={DEFAULT_APPEARANCE} scale={3.2} pose="idle" />
          </div>
          <h1 className="text-2xl font-bold text-amber-300 tracking-wide">ภพสุวรรณ: รอยแยกพิกเซล</h1>
          <p className="text-xs text-amber-100/75 mt-1">ผจญภัยโลกแฟนตาซีพิกเซลไทย · สักยันต์ · คาถา · ต่อสู้</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-amber-300 mb-1">
              {isRegister ? 'ชื่อผู้ใช้ (a-z, 0-9, _)' : 'ชื่อผู้ใช้ หรือ อีเมล'}
            </label>
            <input
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full px-3 py-2 bg-black/50 border border-amber-700 rounded text-sm text-amber-50 focus:outline-none focus:border-amber-400"
            />
          </div>

          {isRegister && (
            <div>
              <label className="block text-xs text-amber-300 mb-1">อีเมล</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 bg-black/50 border border-amber-700 rounded text-sm text-amber-50 focus:outline-none focus:border-amber-400"
              />
            </div>
          )}

          <div>
            <label className="block text-xs text-amber-300 mb-1">รหัสผ่าน</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 bg-black/50 border border-amber-700 rounded text-sm text-amber-50 focus:outline-none focus:border-amber-400"
            />
          </div>

          {error && <div className="p-2 bg-red-950/80 border border-red-500 text-xs text-red-200 rounded">{error}</div>}

          <button
            disabled={loading}
            className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 font-bold text-black rounded transition"
          >
            {loading ? 'กำลังดำเนินการ...' : isRegister ? 'สมัครสมาชิก' : 'เข้าสู่โลกภพสุวรรณ'}
          </button>
        </form>

        <button
          onClick={() => {
            setIsRegister(!isRegister);
            setError('');
          }}
          className="w-full mt-4 text-xs text-amber-300 hover:underline"
        >
          {isRegister ? 'มีบัญชีแล้ว? กลับไปหน้าเข้าสู่ระบบ' : 'ยังไม่มีบัญชี? สมัครสมาชิกใหม่'}
        </button>
      </div>
    </div>
  );
}
