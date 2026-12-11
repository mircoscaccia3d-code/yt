"use client";

import { useEffect, useState } from "react";

type Period = "day" | "week" | "month";
type Duration = "short" | "medium" | "any";
type Sort = "viewCount" | "date" | "relevance" | "trend";
type Video = { id: string; title: string; channel: string; published: string; views: number; thumbnail: string };
type Snapshot = { at: number; totalViews: number };
type VideoSnapshot = { at: number; views: number };

const periods: { value: Period; label: string }[] = [
  { value: "day", label: "24 ore" },
  { value: "week", label: "Settimana" },
  { value: "month", label: "Mese" }
];

const durations: { value: Duration; label: string }[] = [
  { value: "short", label: "Shorts" },
  { value: "medium", label: "Brevi" },
  { value: "any", label: "Qualsiasi" }
];

const sorts: { value: Sort; label: string }[] = [
  { value: "viewCount", label: "Più popolari" },
  { value: "trend", label: "In tendenza" },
  { value: "date", label: "Più recenti" },
  { value: "relevance", label: "Rilevanza" }
];

export default function Rankings() {
  const [period, setPeriod] = useState<Period>("week");
  const [duration, setDuration] = useState<Duration>("short");
  const [sort, setSort] = useState<Sort>("viewCount");
  const [query, setQuery] = useState("anime edit");
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [rankingHistory, setRankingHistory] = useState<Snapshot[]>([]);
  const [videoHistory, setVideoHistory] = useState<Record<string, VideoSnapshot[]>>({});

  function historyKey(search: string, selectedPeriod: Period, selectedDuration: Duration) {
    return `anime-rank-history:${search.trim().toLowerCase()}:${selectedPeriod}:${selectedDuration}`;
  }

  async function loadStoredHistory(search: string, selectedPeriod: Period, selectedDuration: Duration) {
    try {
      const raw = localStorage.getItem(historyKey(search, selectedPeriod, selectedDuration));
      setRankingHistory(raw ? JSON.parse(raw).ranking || [] : []);

      const videoRaw = localStorage.getItem(`${historyKey(search, selectedPeriod, selectedDuration)}:videos`);
      setVideoHistory(videoRaw ? JSON.parse(videoRaw) : {});

      const params = new URLSearchParams({ q: search, period: selectedPeriod, duration: selectedDuration });
      const response = await fetch(`/api/history?${params}`, { cache: "no-store" });
      if (response.ok) {
        const data = await response.json();
        if (data.ranking?.length) setRankingHistory(data.ranking);
        if (data.videoHistory) setVideoHistory(data.videoHistory);
      }
    } catch {
      // Local storage remains available even when Supabase is not configured.
    }
  }

  async function saveSnapshot(search: string, selectedPeriod: Period, selectedDuration: Duration, currentVideos: Video[]) {
    if (!currentVideos.length) return;

    const now = Date.now();
    let ranking: Snapshot[] = [];
    try {
      const rankingRaw = localStorage.getItem(historyKey(search, selectedPeriod, selectedDuration));
      ranking = rankingRaw ? JSON.parse(rankingRaw).ranking || [] : [];
    } catch {
      ranking = [];
    }
    ranking.push({ at: now, totalViews: currentVideos.reduce((sum, video) => sum + video.views, 0) });
    const compactRanking = ranking.slice(-30);
    localStorage.setItem(historyKey(search, selectedPeriod, selectedDuration), JSON.stringify({ ranking: compactRanking }));

    const videoKey = `${historyKey(search, selectedPeriod, selectedDuration)}:videos`;
    let previous: Record<string, VideoSnapshot[]> = {};
    try {
      const videoRaw = localStorage.getItem(videoKey);
      previous = videoRaw ? JSON.parse(videoRaw) : {};
    } catch {
      previous = {};
    }
    const next: Record<string, VideoSnapshot[]> = {};

    for (const video of currentVideos) {
      const points = [...(previous[video.id] || []), { at: now, views: video.views }].slice(-30);
      next[video.id] = points;
    }

    localStorage.setItem(videoKey, JSON.stringify(next));
    setRankingHistory(compactRanking);
    setVideoHistory(next);

    try {
      await fetch("/api/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          q: search,
          period: selectedPeriod,
          duration: selectedDuration,
          at: now,
          totalViews: compactRanking[compactRanking.length - 1].totalViews,
          videoHistory: next
        })
      });

      await loadStoredHistory(search, selectedPeriod, selectedDuration);
    } catch {
      // The local snapshot has already been saved.
    }
  }

  async function load(search = query, selectedPeriod = period, selectedDuration = duration, selectedSort = sort) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/rankings?q=${encodeURIComponent(search)}&period=${selectedPeriod}&duration=${selectedDuration}&sort=${selectedSort}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Errore durante il caricamento");
      setVideos(data.videos);
      await saveSnapshot(search, selectedPeriod, selectedDuration, data.videos);
    } catch (event) {
      setError(event instanceof Error ? event.message : "Errore sconosciuto");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStoredHistory("anime edit", period, duration);
    load("anime edit", period, duration, sort);
  }, [period, duration, sort]);

  function miniChart(points: VideoSnapshot[] | undefined) {
    if (!points || points.length < 2) return <div className="mini-empty">In attesa di una nuova rilevazione</div>;
    const values = points.map((point) => point.views);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    const width = 220;
    const height = 48;
    const coordinates = values.map((value, index) => {
      const x = values.length === 1 ? 0 : index * (width / (values.length - 1));
      const y = height - ((value - min) / range) * (height - 8) - 4;
      return `${x},${y}`;
    }).join(" ");

    return (
      <svg className="mini-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Andamento delle visualizzazioni">
        <polyline points={coordinates} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  function rankingChart() {
    if (rankingHistory.length < 2) return <div className="chart-empty">Apri di nuovo la pagina dopo nuove rilevazioni per vedere l'andamento.</div>;
    const values = rankingHistory.map((point) => point.totalViews);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    const width = 760;
    const height = 220;
    const coordinates = values.map((value, index) => {
      const x = index * (width / (values.length - 1));
      const y = height - ((value - min) / range) * (height - 24) - 12;
      return `${x},${y}`;
    }).join(" ");
    const latest = rankingHistory[rankingHistory.length - 1];
    const first = rankingHistory[0];
    const delta = latest.totalViews - first.totalViews;

    return (
      <div className="history-chart">
        <div className="history-heading">
          <div><span>Visualizzazioni osservate</span><strong>{latest.totalViews.toLocaleString("it-IT")}</strong></div>
          <div className={delta >= 0 ? "delta positive" : "delta"}>{delta >= 0 ? "+" : ""}{delta.toLocaleString("it-IT")} dalla prima rilevazione</div>
        </div>
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Storico visualizzazioni della classifica">
          <line x1="0" y1={height - 12} x2={width} y2={height - 12} className="chart-axis" />
          <polyline points={coordinates} fill="none" stroke="#ff304f" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    );
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">ANIME<span>EDIT</span> RANK</div>
        <nav className="periods" aria-label="Periodo">
          {periods.map((item) => <button key={item.value} className={period === item.value ? "active" : ""} onClick={() => setPeriod(item.value)}>{item.label}</button>)}
        </nav>
      </header>

      <section className="hero">
        <div className="hero-card"><h1>Gli edit più <span>visti</span></h1><p>Scopri i video anime più popolari su YouTube Shorts e confronta i risultati per giorno, settimana o mese.</p></div>
        <div className="search-card"><h2>Cerca una classifica</h2><form className="search" onSubmit={(event) => { event.preventDefault(); load(); } }><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Esempio: anime edit" /><button type="submit">Cerca</button></form></div>
      </section>

      <section className="filters" aria-label="Filtri classifica">
        <label>
          <span>Durata</span>
          <select value={duration} onChange={(event) => setDuration(event.target.value as Duration)}>
            {durations.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <label>
          <span>Ordina per</span>
          <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
            {sorts.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
      </section>

      {loading && <p className="status">Caricamento classifica...</p>}
      {error && <p className="status">Errore: {error}</p>}

      <section className="history-section">
        <div className="section-heading">
          <div><span className="eyebrow">Storico locale</span><h2>Andamento della classifica</h2></div>
          <span className="observation-count">{rankingHistory.length} rilevazioni</span>
        </div>
        {rankingChart()}
      </section>

      <section className="grid">
        {videos.map((video, index) => (
          <article className="card" key={video.id}>
            <a href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer">
              <div className="rank">{index + 1}</div><img src={video.thumbnail} alt="" />
              <div className="card-body"><h3>{video.title}</h3><div className="channel">{video.channel}</div><div className="stats"><strong>{video.views.toLocaleString("it-IT")}</strong><span>visualizzazioni</span></div></div>
              <div className="card-chart">{miniChart(videoHistory[video.id])}</div>
            </a>
          </article>
        ))}
      </section>
    </main>
  );
}
