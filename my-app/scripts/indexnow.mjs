// Tell Bing (and engines that use IndexNow: Yandex, Seznam, Naver…) about every
// page in the live sitemap, so they recrawl now instead of in weeks.
// Run AFTER a deploy is live:  npm run indexnow
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.gurukriparesidency.com").replace(/\/$/, "");
const KEY = "4f967dbf12628644ed932f37758a02eb"; // must match public/4f967dbf12628644ed932f37758a02eb.txt

const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
});
console.log(`IndexNow: ${res.status} ${res.statusText} — submitted ${urlList.length} URLs`);
if (!res.ok && res.status !== 202) process.exitCode = 1;
