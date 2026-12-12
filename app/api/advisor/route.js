import { NextResponse } from 'next/server';

export async function POST(req) {
  try {
    const body = await req.json();
    const question = String(body?.question || '').trim();
    if (!question) {
      return NextResponse.json({ error: 'Please enter a question.' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY is missing in .env.local.' }, { status: 500 });
    }

    const lang = body?.lang === 'kn' ? 'Kannada' : body?.lang === 'hi' ? 'Hindi' : 'English';
    const soilContext = [
      `Soil Type: ${body?.soil_type || 'Unknown'}`,
      `Health Score: ${body?.soil_health_score ?? 'N/A'}`,
      `Deficiency Status: ${body?.deficiency_status || 'Balanced'}`,
      `pH: ${body?.ph ?? 'N/A'}, N: ${body?.nitrogen ?? 'N/A'}, P: ${body?.phosphorus ?? 'N/A'}, K: ${body?.potassium ?? 'N/A'}`,
      `Recommended Crops: ${Array.isArray(body?.recommended_crops) ? body.recommended_crops.join(', ') : 'N/A'}`,
    ].join('\n');

    const prompt = [
      `You are SoilSense AI, an agronomy assistant for farmers.`,
      `Reply clearly and concisely in ${lang}.`,
      `Directly answer the farmer's question using the soil telemetry below, without repeating template filler.`,
      soilContext,
      `Farmer Question: ${question}`,
    ].join('\n\n');

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await geminiRes.json();
    if (!geminiRes.ok) {
      return NextResponse.json(
        { error: data?.error?.message || 'Gemini API request failed.' },
        { status: 502 }
      );
    }

    const answer =
      data?.candidates?.[0]?.content?.parts
        ?.map((part) => part?.text || '')
        .join('')
        .trim() || '';

    if (!answer) {
      return NextResponse.json({ error: 'Empty response from Gemini.' }, { status: 502 });
    }

    return NextResponse.json({ answer }, { status: 200 });
  } catch (err) {
    console.error('Advisor route error:', err);
    return NextResponse.json({ error: 'Failed to generate AI advice.' }, { status: 500 });
  }
}