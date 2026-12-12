"use client";
import { useState } from "react";

export default function VoiceAdvisoryButton({ diagnosisText, lang = "kn-IN" }) {
  const [loading, setLoading] = useState(false);

  async function handleSpeak() {
    if (!diagnosisText) return;
    setLoading(true);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: diagnosisText, language: lang }),
      });
      const data = await res.json();
      if (!res.ok || !data.audioBase64) {
        alert(data.error || "Unable to play voice advisory");
        return;
      }
      const audio = new Audio(`data:${data.mimeType};base64,${data.audioBase64}`);
      await audio.play();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleSpeak}
      disabled={loading}
      className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-medium disabled:opacity-50"
    >
      {loading
        ? "Speaking..."
        : lang === "hi-IN"
        ? "हिंदी में सुनें"
        : "ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ"}
    </button>
  );
}