// Live proxy for the Mr. Gunn YouTube uploads feed (RSS, no API key needed).
// YouTube marks Shorts in the entry link (/shorts/ID) vs regular videos (/watch?v=ID),
// so the feed lets us classify uploads without scraping watch pages.
const CHANNEL_ID = "UCfSAr8OS32AlfPFKoiWYfCA";
const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;

const decode = (text) =>
  text
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .trim();

const pick = (entry, tag) => {
  const match = entry.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return match ? decode(match[1]) : "";
};

export default async function handler(req, res) {
  try {
    const rss = await fetch(FEED_URL, { headers: { "User-Agent": "Mozilla/5.0" }, cache: "no-store" }).then(
      (response) => {
        if (!response.ok) throw new Error(`feed responded ${response.status}`);
        return response.text();
      }
    );

    const videos = rss
      .split("<entry>")
      .slice(1)
      .map((chunk) => {
        const entry = chunk.split("</entry>")[0];
        const id = pick(entry, "yt:videoId");
        const link = (entry.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/) || [])[1] || "";
        return {
          id,
          title: pick(entry, "title"),
          published: pick(entry, "published"),
          kind: link.includes("/shorts/") ? "short" : "long",
        };
      })
      .filter((video) => video.id);

    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=300");
    res.status(200).json({ channel: CHANNEL_ID, videos });
  } catch (error) {
    res.status(502).json({ error: "upstream", message: String(error) });
  }
}
