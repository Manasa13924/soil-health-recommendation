import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { text, language = "kn-IN" } = await req.json();

    if (!text || !String(text).trim()) {
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }

    const apiKey = process.env.SARVAM_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "SARVAM_API_KEY is not configured in .env.local" },
        { status: 500 }
      );
    }

    const targetLanguageCode =
      language === "hi" || language === "hi-IN" ? "hi-IN" : "kn-IN";

    const response = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        text: String(text).slice(0, 2500),
        target_language_code: targetLanguageCode,
        model: "bulbul:v3",
        speaker: "shubh",
        pace: 1.0,
        speech_sample_rate: 22050,
        enable_preprocessing: true,
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      return NextResponse.json(
        { error: "Sarvam TTS request failed", details: errBody },
        { status: response.status }
      );
    }

    const data = await response.json();
    const base64Audio = data?.audios?.[0];

    if (!base64Audio) {
      return NextResponse.json(
        { error: "No audio returned by Sarvam AI" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      audioBase64: base64Audio,
      mimeType: "audio/wav",
      language: targetLanguageCode,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to synthesize voice", details: err.message },
      { status: 500 }
    );
  }
}