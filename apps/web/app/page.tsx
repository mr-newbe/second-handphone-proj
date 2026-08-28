'use client';

import { useEffect, useState } from 'react';

interface User { id: string; email: string; name: string }
interface PrototypeData {
  message: string;
  summary: { total: number; available: number; inspecting: number; sold: number };
  recentDevices: Array<{ id: string; model: string; grade: string; status: string }>;
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

async function refreshSession(): Promise<string | null> {
  const refreshToken = localStorage.getItem('refreshToken');
  if (!refreshToken) return null;
  const response = await fetch(`${apiUrl}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  if (!response.ok) return null;
  const result = await response.json();
  localStorage.setItem('accessToken', result.accessToken);
  localStorage.setItem('refreshToken', result.refreshToken);
  localStorage.setItem('user', JSON.stringify(result.user));
  return result.accessToken;
}

export default function HomePage() {
  const [data, setData] = useState<PrototypeData | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      let accessToken = localStorage.getItem('accessToken');
      if (!accessToken) {
        window.location.href = '/login';
        return;
      }

      let response = await fetch(`${apiUrl}/prototype`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (response.status === 401) {
        accessToken = await refreshSession();
        if (accessToken) {
          response = await fetch(`${apiUrl}/prototype`, {
            headers: { Authorization: `Bearer ${accessToken}` },
          });
        }
      }
      if (!response.ok) {
        localStorage.clear();
        window.location.href = '/login';
        return;
      }

      setData(await response.json());
      const storedUser = localStorage.getItem('user');
      if (storedUser) setUser(JSON.parse(storedUser));
    }
    load().catch((reason: Error) => setError(reason.message));
  }, []);

  async function logout() {
    const refreshToken = localStorage.getItem('refreshToken');
    if (refreshToken) {
      await fetch(`${apiUrl}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
    }
    localStorage.clear();
    window.location.href = '/login';
  }

  return (
    <main>
      <header>
        <div className="header-row">
          <div>
            <span className="eyebrow">SECOND HANDPHONE</span>
            <h1>재고관리 프로토타입</h1>
          </div>
          <div className="user-box">
            <span>{user?.name ?? '사용자'}</span>
            <button onClick={logout}>로그아웃</button>
          </div>
        </div>
        <p>{data?.message ?? (error || '인증과 데이터를 확인하고 있습니다...')}</p>
      </header>

      {data && (
        <>
          <section className="summary">
            <article><span>전체 재고</span><strong>{data.summary.total}</strong></article>
            <article><span>판매 가능</span><strong>{data.summary.available}</strong></article>
            <article><span>검수 중</span><strong>{data.summary.inspecting}</strong></article>
            <article><span>판매 완료</span><strong>{data.summary.sold}</strong></article>
          </section>
          <section className="panel">
            <h2>최근 등록 기기</h2>
            {data.recentDevices.map((device) => (
              <div className="device" key={device.id}>
                <div><strong>{device.model}</strong><span>등급 {device.grade}</span></div>
                <span className="status">{device.status}</span>
              </div>
            ))}
          </section>
        </>
      )}
    </main>
  );
}
