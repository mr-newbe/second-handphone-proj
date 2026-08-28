'use client';

import { useEffect, useState } from 'react';

interface PrototypeData {
  message: string;
  summary: { total: number; available: number; inspecting: number; sold: number };
  recentDevices: Array<{ id: string; model: string; grade: string; status: string }>;
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

export default function HomePage() {
  const [data, setData] = useState<PrototypeData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${apiUrl}/prototype`)
      .then((response) => {
        if (!response.ok) throw new Error('API 요청에 실패했습니다.');
        return response.json() as Promise<PrototypeData>;
      })
      .then(setData)
      .catch((reason: Error) => setError(reason.message));
  }, []);

  return (
    <main>
      <header>
        <span className="eyebrow">SECOND HANDPHONE</span>
        <h1>재고관리 프로토타입</h1>
        <p>{data?.message ?? (error || '백엔드 연결을 확인하고 있습니다...')}</p>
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
