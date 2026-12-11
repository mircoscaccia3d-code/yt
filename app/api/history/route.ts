import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function supabaseClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

function isSafeFilter(value: string | null, allowed: string[]) {
  return value !== null && allowed.includes(value);
}

export async function GET(request: NextRequest) {
  const supabase = supabaseClient();
  if (!supabase) return NextResponse.json({ ranking: [], videoHistory: {} });

  const search = (request.nextUrl.searchParams.get("q") || "anime edit").trim().slice(0, 100);
  const period = request.nextUrl.searchParams.get("period") || "week";
  const duration = request.nextUrl.searchParams.get("duration") || "short";
  if (!isSafeFilter(period, ["day", "week", "month"]) || !isSafeFilter(duration, ["short", "medium", "any"])) {
    return NextResponse.json({ error: "Filtro non valido" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("ranking_snapshots")
    .select("recorded_at,total_views,video_snapshots")
    .eq("search", search.toLowerCase())
    .eq("period", period)
    .eq("duration", duration)
    .order("recorded_at", { ascending: true })
    .limit(30);

  if (error) return NextResponse.json({ error: "Errore durante il caricamento dello storico" }, { status: 502 });

  const ranking = (data || []).map((row) => ({
    at: new Date(row.recorded_at).getTime(),
    totalViews: Number(row.total_views || 0)
  }));

  const videoHistory: Record<string, { at: number; views: number }[]> = {};
  for (const row of data || []) {
    const at = new Date(row.recorded_at).getTime();
    const snapshots = row.video_snapshots || {};
    for (const [videoId, views] of Object.entries(snapshots)) {
      if (!videoHistory[videoId]) videoHistory[videoId] = [];
      videoHistory[videoId].push({ at, views: Number(views) });
    }
  }

  return NextResponse.json({ ranking, videoHistory });
}

export async function POST(request: NextRequest) {
  const supabase = supabaseClient();
  if (!supabase) return NextResponse.json({ saved: false, reason: "Database non configurato" }, { status: 503 });

  const body = await request.json();
  const search = String(body.q || "anime edit").trim().toLowerCase().slice(0, 100);
  const period = String(body.period || "");
  const duration = String(body.duration || "");
  const at = Number(body.at);
  const totalViews = Number(body.totalViews);
  const videoHistory = body.videoHistory && typeof body.videoHistory === "object" ? body.videoHistory : {};

  if (!isSafeFilter(period, ["day", "week", "month"]) || !isSafeFilter(duration, ["short", "medium", "any"])) {
    return NextResponse.json({ error: "Filtro non valido" }, { status: 400 });
  }
  if (!Number.isFinite(at) || !Number.isFinite(totalViews)) {
    return NextResponse.json({ error: "Rilevazione non valida" }, { status: 400 });
  }

  const videoSnapshots: Record<string, number> = {};
  for (const [videoId, points] of Object.entries(videoHistory)) {
    if (!Array.isArray(points) || !points.length) continue;
    const latest = points[points.length - 1] as { views?: number };
    if (videoId.length <= 100 && Number.isFinite(Number(latest.views))) {
      videoSnapshots[videoId] = Number(latest.views);
    }
  }

  const { error } = await supabase.from("ranking_snapshots").insert({
    search,
    period,
    duration,
    recorded_at: new Date(at).toISOString(),
    total_views: totalViews,
    video_snapshots: videoSnapshots
  });

  if (error) return NextResponse.json({ error: "Errore durante il salvataggio dello storico" }, { status: 502 });
  return NextResponse.json({ saved: true });
}
