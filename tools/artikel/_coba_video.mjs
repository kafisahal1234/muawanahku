const H = ["@nuonline_id","@NUOnline","@NUCHANNEL","@tvMuhammadiyah","@tvmuchannel","@MuhammadiyahChannel","@muhammadiyah","@SuaraMuhammadiyah","@suaramuhammadiyahtv","@KemenagRI","@kemenag_ri","@kementerianagamari","@MUITV","@muipusat","@MajelisUlamaIndonesia","@tebuirengonline","@TebuirengTV","@PondokLirboyo","@lirboyonet","@LirboyoOfficial","@SidogiriMedia","@sidogiritv","@muawanahofficial","@muawanah.official","@kampungquranalmuawanah"];
const UA = { "user-agent": "Mozilla/5.0 (compatible; MuawanahQu/1.0; +https://muawanahku.santripay.com)", "accept-language": "id" };
for (const h of H) {
  try {
    const r = await fetch("https://www.youtube.com/" + h, { headers: UA }); const s = await r.text();
    const id = (s.match(/"externalId":"(UC[\w-]{22})"/) || s.match(/channel\/(UC[\w-]{22})/) || [])[1];
    const nm = (s.match(/<meta property="og:title" content="([^"]+)"/) || [])[1];
    let n = 0, contoh = "";
    if (id) { const f = await (await fetch("https://www.youtube.com/feeds/videos.xml?channel_id=" + id, { headers: UA })).text(); const t = [...f.matchAll(/<entry>[\s\S]*?<title>([^<]+)<\/title>/g)].map(m => m[1]); n = t.length; contoh = t.slice(0, 6).join(" || "); }
    console.log(`${h} | ${r.status} | ${id || "-"} | ${nm || "-"} | ${n} | ${contoh}`);
  } catch (e) { console.log(h, "GAGAL", e.message); }
}
