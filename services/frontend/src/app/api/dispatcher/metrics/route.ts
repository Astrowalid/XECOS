import { NextResponse } from 'next/server';
import { DispatcherMetrics } from '@/types/clinical';

export async function GET() {
  const metrics: DispatcherMetrics = {
    dispatcher_status: 'online',
    algorithm: 'least_connections',
    active_connections_total: 4,
    workers: [
      {
        id: 'llm_worker_1',
        url: 'http://llm_worker_1:8001',
        provider: 'groq',
        model: 'llama-3.3-70b-versatile',
        status: 'healthy',
        active_streams: 2,
        total_requests_served: 48,
        latency_ms: 115.4,
      },
      {
        id: 'llm_worker_2',
        url: 'http://llm_worker_2:8002',
        provider: 'groq',
        model: 'llama-3.3-70b-versatile',
        status: 'healthy',
        active_streams: 2,
        total_requests_served: 45,
        latency_ms: 118.2,
      },
      {
        id: 'llm_worker_backup',
        url: 'http://llm_worker_backup:8003',
        provider: 'cloud_emergency',
        model: 'gemini-2.0-flash',
        status: 'standby',
        active_streams: 0,
        total_requests_served: 0,
        latency_ms: 0.0,
      },
    ],
    failovers_triggered: 0,
  };

  return NextResponse.json(metrics);
}
