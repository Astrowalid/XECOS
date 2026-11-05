import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { session_id, message, dialect } = body;

    // Log received parameters for debugging
    console.log(`[Mock SSE] Session: ${session_id}, Dialect: ${dialect}`);

    const lowerMessage = (message || '').toLowerCase();
    let replyText = 'Salam a si l\'tbib. Kayderni rasi men lor bzaf w melli kanoud kan7ess b dwekh.';

    if (lowerMessage.includes('dwa') || lowerMessage.includes('traitement') || lowerMessage.includes('medicament') || lowerMessage.includes('kinina')) {
      replyText = 'Saraha a wldi, tqada lia dwa dyal tansion simana hadi, w guelt safi rani hssan ma mchitch l la pharmacie.';
    } else if (lowerMessage.includes('tansion') || lowerMessage.includes('tension') || lowerMessage.includes('dam') || lowerMessage.includes('pressure')) {
      replyText = 'Ah a si l\'tbib, 3ndi tansion hadi chi 5 snin, kount kanakhod kinina f sbah walakin ma 3awdthach melli tsalat.';
    } else if (lowerMessage.includes('makla') || lowerMessage.includes('salé') || lowerMessage.includes('ml7a') || lowerMessage.includes('regime')) {
      replyText = 'Kont f 3ers had l\'weekend f Casa, klina tajine w zitoun mserreq w l\'pastilla... ma rdditch l\'bal l l\'mel7a.';
    } else if (lowerMessage.includes('9alb') || lowerMessage.includes('sadrek') || lowerMessage.includes('galb') || lowerMessage.includes('coeur') || lowerMessage.includes('nefs')) {
      replyText = 'La l7amdullah, galbi ma fih walou w nefsi 3adiya, ghir rasi li gha ytferge3 3lia w dwekh.';
    }

    // Split into natural Moroccan Darija tokens
    const words = replyText.split(' ');
    const tokens: string[] = [];
    for (let i = 0; i < words.length; i++) {
      tokens.push(words[i] + (i === words.length - 1 ? '' : ' '));
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        for (let i = 0; i < tokens.length; i++) {
          const isDone = i === tokens.length - 1;
          const chunkData = JSON.stringify({ token: tokens[i], done: isDone });
          controller.enqueue(encoder.encode(`data: ${chunkData}\n\n`));
          // Realistic token streaming delay: 40ms
          await new Promise((resolve) => setTimeout(resolve, 40));
        }
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      },
    });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Internal Server Error';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
