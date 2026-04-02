"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

const TONES = ["professional", "casual", "social", "polite"] as const;
type Tone = (typeof TONES)[number];

const TONE_LABELS: Record<Tone, string> = {
  professional: "Professional",
  casual: "Casual",
  social: "Social",
  polite: "Polite",
};

const TONE_DESCRIPTIONS: Record<Tone, string> = {
  professional: "Formal & business-ready",
  casual: "Relaxed & conversational",
  social: "Punchy & shareable",
  polite: "Warm & respectful",
};

type Result = { tone: Tone; text: string };

export default function Home() {
  const [inputText, setInputText] = useState("");
  const [selectedTones, setSelectedTones] = useState<Set<Tone>>(new Set());
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allSelected = selectedTones.size === TONES.length;

  function toggleTone(tone: Tone) {
    setSelectedTones((prev) => {
      const next = new Set(prev);
      next.has(tone) ? next.delete(tone) : next.add(tone);
      return next;
    });
  }

  function toggleAll() {
    setSelectedTones(allSelected ? new Set() : new Set(TONES));
  }

  async function handleConvert() {
    if (!inputText.trim() || selectedTones.size === 0) return;
    setLoading(true);
    setError(null);
    setResults([]);

    try {
      const res = await fetch("/api/convert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: inputText, tones: Array.from(selectedTones) }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Conversion failed");
      }

      const data = await res.json();
      setResults(data.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const canConvert = inputText.trim().length > 0 && selectedTones.size > 0 && !loading;

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <header style={{ backgroundColor: "#032147" }} className="px-6 py-4 shadow-lg">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3">
            <div style={{ backgroundColor: "#ecad0a" }} className="w-1 h-8 rounded-full" />
            <h1 className="text-white text-xl font-semibold tracking-tight">
              Text Style Converter
            </h1>
          </div>
          <p style={{ color: "#888888" }} className="text-sm mt-1 ml-4">
            Transform your message into any tone instantly
          </p>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 px-6 py-10">
        <div className="max-w-3xl mx-auto space-y-8">

          {/* Input */}
          <section>
            <label
              htmlFor="input-text"
              className="block text-sm font-medium mb-2"
              style={{ color: "#032147" }}
            >
              Your text
            </label>
            <textarea
              id="input-text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste or type your text here..."
              rows={5}
              className="w-full rounded-xl border bg-white px-4 py-3 text-sm resize-none outline-none transition-shadow"
              style={{
                borderColor: "#e2e8f0",
                color: "#1e293b",
                boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = "#209dd7";
                e.currentTarget.style.boxShadow = "0 0 0 3px rgba(32,157,215,0.15)";
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = "#e2e8f0";
                e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.06)";
              }}
            />
          </section>

          {/* Tone selection */}
          <section>
            <p className="text-sm font-medium mb-3" style={{ color: "#032147" }}>
              Select tone
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={toggleAll}
                className="px-4 py-2 rounded-full text-sm font-medium border transition-all"
                style={
                  allSelected
                    ? { backgroundColor: "#032147", borderColor: "#032147", color: "#fff" }
                    : { backgroundColor: "#fff", borderColor: "#cbd5e1", color: "#475569" }
                }
              >
                All
              </button>
              {TONES.map((tone) => {
                const active = selectedTones.has(tone);
                return (
                  <button
                    key={tone}
                    onClick={() => toggleTone(tone)}
                    className="px-4 py-2 rounded-full text-sm font-medium border transition-all"
                    style={
                      active
                        ? { backgroundColor: "#753991", borderColor: "#753991", color: "#fff" }
                        : { backgroundColor: "#fff", borderColor: "#cbd5e1", color: "#475569" }
                    }
                  >
                    {TONE_LABELS[tone]}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Convert button */}
          <section>
            <button
              onClick={handleConvert}
              disabled={!canConvert}
              className="w-full py-3 rounded-xl text-sm font-semibold text-white transition-all flex items-center justify-center gap-2"
              style={{
                backgroundColor: canConvert ? "#753991" : "#c4a6d0",
                cursor: canConvert ? "pointer" : "not-allowed",
              }}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Converting...
                </>
              ) : (
                "Convert"
              )}
            </button>
          </section>

          {/* Error */}
          {error && (
            <div
              className="rounded-xl px-4 py-3 text-sm border"
              style={{ backgroundColor: "#fef2f2", borderColor: "#fecaca", color: "#b91c1c" }}
            >
              {error}
            </div>
          )}

          {/* Results */}
          {results.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-base font-semibold" style={{ color: "#032147" }}>
                Results
              </h2>
              {results.map(({ tone, text }) => (
                <div
                  key={tone}
                  className="rounded-xl bg-white border overflow-hidden"
                  style={{
                    borderColor: "#e2e8f0",
                    boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
                  }}
                >
                  <div
                    className="px-4 py-3 border-b flex items-center gap-2"
                    style={{ borderColor: "#e2e8f0", backgroundColor: "#f8fafc" }}
                  >
                    <div
                      className="w-0.5 h-4 rounded-full"
                      style={{ backgroundColor: "#209dd7" }}
                    />
                    <span className="text-sm font-semibold" style={{ color: "#032147" }}>
                      {TONE_LABELS[tone]}
                    </span>
                    <span className="text-xs" style={{ color: "#888888" }}>
                      {TONE_DESCRIPTIONS[tone]}
                    </span>
                  </div>
                  <div className="px-4 py-4">
                    <p className="text-sm leading-relaxed" style={{ color: "#334155" }}>
                      {text}
                    </p>
                  </div>
                </div>
              ))}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
