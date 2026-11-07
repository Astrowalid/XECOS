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
    const isFrench = dialect === 'french';

    let replyText = isFrench
      ? "Bonjour Docteur. J'ai très mal derrière la tête depuis 48 heures, et dès que je me lève de mon lit ou d'une chaise, j'ai de gros vertiges..."
      : "Salam a si l'tbib. Kayderni rasi men lor bzaf hadi yumayn, w melli kanoud kan7ess b dwekh kbira...";

    if (lowerMessage.includes('dwa') || lowerMessage.includes('traitement') || lowerMessage.includes('medicament') || lowerMessage.includes('kinina') || lowerMessage.includes('comprime')) {
      replyText = isFrench
        ? "En toute franchise Docteur, ma boîte de médicaments pour la tension s'est terminée il y a 3 semaines. Comme je me sentais bien, j'ai tardé à aller chez le médecin pour renouveler..."
        : "Saraha a wldi, tqada lia dwa dyal tansion simana hadi, w guelt safi rani hssan ma mchitch l la pharmacie.";
    } else if (lowerMessage.includes('tansion') || lowerMessage.includes('tension') || lowerMessage.includes('dam') || lowerMessage.includes('arterielle') || lowerMessage.includes('hypertension')) {
      replyText = isFrench
        ? "Oui Docteur, je suis connue pour une tension artérielle élevée depuis 5 ans. D'habitude je prenais un comprimé chaque matin, mais là je l'ai arrêté."
        : "Ah a si l'tbib, 3ndi tansion hadi chi 5 snin, kount kanakhod kinina f sbah walakin ma 3awdthach melli tsalat.";
    } else if (lowerMessage.includes('makla') || lowerMessage.includes('salé') || lowerMessage.includes('sale') || lowerMessage.includes('ml7a') || lowerMessage.includes('sel') || lowerMessage.includes('regime')) {
      replyText = isFrench
        ? "C'est vrai qu'on avait un mariage de famille ce weekend à Casablanca, on a mangé du tajine, des olives très salées et des pastillas... je n'ai pas fait attention au sel."
        : "Kont f 3ers had l'weekend f Casa, klina tajine w zitoun mserreq w l'pastilla... ma rdditch l'bal l l'mel7a.";
    } else if (lowerMessage.includes('9alb') || lowerMessage.includes('sadrek') || lowerMessage.includes('galb') || lowerMessage.includes('coeur') || lowerMessage.includes('nefs') || lowerMessage.includes('poitrine') || lowerMessage.includes('respirer') || lowerMessage.includes('poumon')) {
      replyText = isFrench
        ? "Non Dieu merci Docteur, pas de douleur dans la poitrine ni d'essoufflement inhabituel. C'est surtout ma tête qui va exploser et des bourdonnements d'oreilles."
        : "La l7amdullah, galbi ma fih walou w nefsi 3adiya, ghir rasi li gha ytferge3 3lia w dwekh w tnin f wedniya.";
    } else if (lowerMessage.includes('yeux') || lowerMessage.includes('3inik') || lowerMessage.includes('3ayn') || lowerMessage.includes('vision') || lowerMessage.includes('flou') || lowerMessage.includes('chouf')) {
      replyText = isFrench
        ? "Parfois quand la douleur augmente, je vois comme des mouches volantes ou des petits éclairs lumineux devant les yeux..."
        : "Ba3d lmarat melli kaytzad 3lia sda3, kanbda nchouf b7al deban kaytir wla dwaw sghar f 3ayniya...";
    }

    // Split into tokens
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
          // Realistic token streaming delay: 35ms
          await new Promise((resolve) => setTimeout(resolve, 35));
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
