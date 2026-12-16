// Yerel deneme sunucusu (bağımlılık yok). GitHub Pages gibi dosyaları sunar; JSON da okunur.
// Kullanım (proje klasöründe):  node araclar/sunucu.js     → tarayıcıda http://localhost:8765
// Durdurmak için terminalde Ctrl+C.
const http = require("http"), fs = require("fs"), path = require("path");
const kok = path.resolve(__dirname, ".."), port = +process.argv[2] || 8765;
const TUR = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".pdf": "application/pdf" };
http.createServer((istek, yanit) => {
  let p = decodeURIComponent(istek.url.split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  const dosya = path.join(kok, p);
  if (!dosya.startsWith(kok) || !fs.existsSync(dosya) || fs.statSync(dosya).isDirectory()) { yanit.writeHead(404); return yanit.end("Bulunamadı: " + p); }
  yanit.writeHead(200, { "Content-Type": TUR[path.extname(dosya).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(dosya).pipe(yanit);
}).listen(port, () => console.log("Dijital ikiz: http://localhost:" + port + "  (durdurmak için Ctrl+C)"));
