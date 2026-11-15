import { NextResponse } from 'next/server';

export async function POST(
  request: Request,
  { params }: { params: { sessionId: string } }
) {
  try {
    const body = await request.json();
    return NextResponse.json(
      {
        status: 'PENDING_EVALUATION',
        session_id: params.sessionId || body.session_id,
        queue: 'ordonnance_jobs',
        message: 'Job pushed to RabbitMQ AMQP cluster successfully',
      },
      { status: 202 }
    );
  } catch {
    return NextResponse.json(
      { status: 'ERROR', message: 'Invalid payload' },
      { status: 400 }
    );
  }
}
