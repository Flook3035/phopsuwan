const API_BASE = import.meta.env.VITE_API_URL || '';

let accessToken: string | null = localStorage.getItem('ps_token');

export function setAccessToken(token: string | null) {
  accessToken = token;
  if (token) localStorage.setItem('ps_token', token);
  else localStorage.removeItem('ps_token');
}

export function getAccessToken(): string | null {
  return accessToken;
}

export async function apiRequest<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new Error('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบอินเทอร์เน็ตหรือลองใหม่อีกครั้ง');
  }

  if (res.status === 401 && path !== '/api/auth/login' && path !== '/api/auth/register' && path !== '/api/auth/refresh') {
    try {
      const refreshRes = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      if (refreshRes.ok) {
        const data = await refreshRes.json();
        if (data?.accessToken) {
          setAccessToken(data.accessToken);
          headers.Authorization = `Bearer ${data.accessToken}`;
          res = await fetch(`${API_BASE}${path}`, { ...options, headers, credentials: 'include' });
        }
      } else {
        setAccessToken(null);
        window.dispatchEvent(new CustomEvent('ps:auth-expired'));
      }
    } catch {
      // Keep original 401 response handling below
    }
  }

  const rawText = await res.text();
  let json: any = {};
  try {
    json = rawText ? JSON.parse(rawText) : {};
  } catch {
    json = {};
  }

  if (!res.ok) {
    if (res.status === 429) {
      throw new Error(json.error || 'ส่งคำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่');
    }
    if (res.status === 401 && path !== '/api/auth/login') {
      throw new Error(json.error || 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
    }
    throw new Error(
      json.reason
        ? `${json.error}: ${json.reason}`
        : json.error || `เกิดข้อผิดพลาด (HTTP ${res.status})`
    );
  }
  return json as T;
}
