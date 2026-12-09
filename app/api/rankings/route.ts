import { NextRequest, NextResponse } from "next/server";

const hoursByPeriod = { day: 24, week: 24 * 7, month: 24 * 30 };

export async function GET(request: NextRequest) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return NextResponse.json({ error: "Configura YOUTUBE_API_KEY su GitHub o in .env.local" }, { status: 500 });

  const query = request.nextUrl.searchParams.get("q") || "anime edit";
  const period = request.nextUrl.searchParams.get("period") || "week";
  const safePeriod = period in hoursByPeriod ? period as keyof typeof hoursByPeriod : "week";
  const publishedAfter = new Date(Date.now() - hoursByPeriod[safePeriod] * 60 * 60 * 1000).toISOString();

  try {
    const searchParams = new URLSearchParams({ key, part: "snippet", type: "video", videoDuration: "short", q: query, publishedAfter, maxResults: "50", order: "viewCount", relevanceLanguage: "it" });
    const searchResponse = await fetch(`https://www.googleapis.com/youtube/v3/search?${searchParams}`, { next: { revalidate: 900 } });
    const searchData = await searchResponse.json();
    if (!searchResponse.ok) throw new Error(searchData.error?.message || "Errore YouTube");

    const ids = (searchData.items || []).map((item: any) => item.id.videoId).filter(Boolean);
    if (!ids.length) return NextResponse.json({ videos: [] });

    const detailsParams = new URLSearchParams({ key, part: "snippet,statistics", id: ids.join(",") });
    const detailsResponse = await fetch(`https://www.googleapis.com/youtube/v3/videos?${detailsParams}`, { next: { revalidate: 900 } });
    const detailsData = await detailsResponse.json();
    if (!detailsResponse.ok) throw new Error(detailsData.error?.message || "Errore YouTube");

    const videos = (detailsData.items || []).map((item: any) => ({
      id: item.id,
      title: item.snippet.title,
      channel: item.snippet.channelTitle,
      published: item.snippet.publishedAt,
      views: Number(item.statistics.viewCount || 0),
      thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.medium?.url || ""
    })).sort((a: any, b: any) => b.views - a.views);

    return NextResponse.json({ videos });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Errore sconosciuto" }, { status: 502 });
  }
}
