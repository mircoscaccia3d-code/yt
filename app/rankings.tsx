"use client";

import { useEffect, useState } from "react";

type Period = "day" | "week" | "month";
type Video = { id: string; title: string; channel: string; published: string; views: number; thumbnail: string };

const periods: { value: Period; label: string }[] = [
  { value: "day", label: "24 ore" },
  { value: "week", label: "Settimana" },
  { value: "month", label: "Mese" }
];

export default function Rankings() {
  const [period, setPeriod] = useState<Period>("week");
  const [query, setQuery] = useState("anime edit");
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load(search = query, selectedPeriod = period) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/rankings?q=${encodeURIComponent(search)}&period=${selectedPeriod}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Errore durante il caricamento");
      setVideos(data.videos);
    } catch (event) {
      setError(event instanceof Error ? event.message : "Errore sconosciuto");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load("anime edit", period); }, [period]);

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
        <div className="search-card"><h2>Cerca una classifica</h2><form className="search" onSubmit={(event) => { event.prevent(event); load(); } }><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Esempio: anime edit" /><button type="submit">Cerca</button></form></div>
      </section>

      {loading && <p className="status">Caricamento classifica...</p>}
      {error && <p className="status">Errore: {error}</p>}

      <section className="grid">
        {videos.map((video, index) => (
          <article className="card" key={video.id}>
            <a href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer">
              <div className="rank">{index + 1}</div><img src={video.thumbnail} alt="" />
              <div className="card-body"><h3>{video.title}</h3><div className="channel">{video.channel}</div><div className="stats"><strong>{video.views.toLocaleString("it-IT")}</strong><span>visualizzazioni</span></div></div>
            </a>
          </article>
        ))}
      </section>
    </main>
  );
}
