"use client";

import { useState } from "react";

function renderMarkdown(text: string) {
  return text.split("\n").map((line, i) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("## ")) return <h2 key={i} className="text-xl font-bold text-white mt-7 mb-3">{trimmed.replace("## ","")}</h2>;
    if (trimmed.startsWith("- ")) return <li key={i} className="text-slate-300 text-sm ml-4 mb-1 list-disc">{trimmed.replace("- ","")}</li>;
    if (/^\d+\.\s/.test(trimmed)) return <li key={i} className="text-slate-300 text-sm ml-4 mb-1">{trimmed.replace(/^\d+\.\s/,"")}</li>;
    if (trimmed.startsWith("```")) return null;
    if (trimmed === "") return <div key={i} className="h-2" />;
    return <p key={i} className="text-slate-300 text-sm leading-relaxed mb-1">{trimmed}</p>;
  });
}

function CodeBlock({ text }: { text: string }) {
  return (
    <pre className="bg-slate-900 border border-slate-700 rounded-xl p-4 text-cyan-300 text-xs font-mono overflow-auto whitespace-pre-wrap leading-relaxed my-3">
      {text.trim()}
    </pre>
  );
}

function extractSections(text: string) {
  const sections: Array<{ title: string; content: string; isQuery: boolean }> = [];
  const parts = text.split(/(?=## )/);
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const titleMatch = trimmed.match(/^##\s+(.+)/);
    const title = titleMatch ? titleMatch[1] : "Output";
    const content = trimmed.replace(/^##\s+.+\n?/, "");
    const isQuery = title.includes("QUERY");
    sections.push({ title, content, isQuery });
  }
  return sections;
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [schema, setSchema] = useState("");
  const [result, setResult] = useState("");
  const [sections, setSections] = useState<Array<{ title: string; content: string; isQuery: boolean }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const generate = async () => {
    if (!query.trim()) { setError("Please enter a query."); return; }
    setLoading(true);
    setError("");
    setResult("");
    setSections([]);
    setDone(false);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, schema: schema || undefined }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Generation failed."); return; }
      setResult(data.result);
      setSections(extractSections(data.result));
      setDone(true);
    } catch { setError("Failed to connect."); }
    finally { setLoading(false); }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950">
      <header className="border-b border-white/10 sticky top-0 z-10 bg-slate-950/80 backdrop-blur">
        <div className="max-w-4xl mx-auto px-6 py-5 flex items-center gap-3">
          <span className="text-3xl">🗄️</span>
          <div>
            <h1 className="text-xl font-bold text-white">AI SQL Query Builder</h1>
            <p className="text-xs text-slate-400">Natural language → SQL · Query explanation · DeepSeek</p>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-10 space-y-6">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-white">Describe Your Data Needs 🗄️</h2>
          <p className="text-slate-400 text-sm max-w-md mx-auto mt-1">Type what you want in plain English → get clean SQL with explanations.</p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-5">
          <div>
            <label className="text-white font-semibold text-sm block mb-2">💬 What data do you want? *</label>
            <textarea value={query} onChange={(e) => setQuery(e.target.value)} rows={3}
              placeholder="e.g. Show all users who signed up in the last 30 days, grouped by their country, ordered by signup count..."
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400 resize-none" />
          </div>
          <div>
            <label className="text-white font-semibold text-sm block mb-2">📋 Database Schema (optional — for accurate queries)</label>
            <textarea value={schema} onChange={(e) => setSchema(e.target.value)} rows={4}
              placeholder="e.g.\nusers(id, name, email, country, created_at)\norders(id, user_id, total, status, created_at)"
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white text-sm font-mono placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-400 resize-none" />
          </div>
          <button onClick={generate} disabled={loading}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 disabled:opacity-50 text-white font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2">
            {loading ? <><span className="animate-spin text-xl">⚙️</span> Generating SQL...</> : <><span>🗄️</span> Generate SQL Query</>}
          </button>
        </div>

        {error && <div className="bg-red-500/20 border border-red-500/40 rounded-xl px-5 py-3 text-red-300 text-sm">{error}</div>}

        {done && sections.length > 0 && (
          <div className="space-y-5">
            {sections.map((section, i) => (
              <div key={i} className={`bg-white/5 border rounded-2xl overflow-hidden ${section.isQuery ? "border-cyan-500/30" : "border-white/10"}`}>
                <div className={`px-5 py-3 border-b ${section.isQuery ? "bg-cyan-500/10 border-cyan-500/20" : "bg-white/5 border-white/10"}`}>
                  <p className={`text-xs font-bold uppercase tracking-wide ${section.isQuery ? "text-cyan-300" : "text-slate-400"}`}>{section.title}</p>
                </div>
                <div className="px-5 py-4">
                  {section.isQuery ? (
                    <CodeBlock text={section.content} />
                  ) : (
                    renderMarkdown(section.content)
                  )}
                </div>
              </div>
            ))}
            <div className="flex justify-end">
              <button onClick={() => navigator.clipboard?.writeText(result)}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 text-xs border border-white/10 transition-all">
                📋 Copy Full Response
              </button>
            </div>
          </div>
        )}

        <p className="text-center text-xs text-slate-600">AI SQL Query Builder · {new Date().getFullYear()} · DeepSeek</p>
      </div>
    </main>
  );
}
