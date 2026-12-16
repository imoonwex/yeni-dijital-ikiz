// veri/*.json dosyalarını js/gomulu_veri.js içine "gömülü yedek" olarak kopyalar.
// Kullanım (proje klasöründe):  node araclar/gomulu_guncelle.js
// JSON'u değiştirdikten sonra bunu çalıştırın; böylece JSON okunamazsa (ör. file:// ile açınca)
// uygulama aynı veriyi kullanır.
const fs = require("fs");
const path = require("path");

const kok = path.join(__dirname, "..");
const dosyalar = { kilavuz: "veri/kilavuz_olcumleri.json", model: "veri/model.json" };
const gomulu = {};
for (const [ad, yol] of Object.entries(dosyalar)) {
  const tam = path.join(kok, yol);
  if (!fs.existsSync(tam)) { console.log("atlandı (yok):", yol); continue; }
  gomulu[ad] = JSON.parse(fs.readFileSync(tam, "utf8"));
  console.log("eklendi:", yol);
}
const metin = "// OTOMATİK ÜRETİLDİ — elle düzenlemeyin. Kaynak: veri/*.json\n" +
  "// Güncellemek için: node araclar/gomulu_guncelle.js\n" +
  "window.GOMULU_VERI = " + JSON.stringify(gomulu, null, 1) + ";\n";
fs.writeFileSync(path.join(kok, "js/gomulu_veri.js"), metin, "utf8");
console.log("yazıldı: js/gomulu_veri.js");
