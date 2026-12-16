# Rüzgâr Santrali Dijital İkizi — EDIBON AEL-WPPI

EDIBON AEL-WPPI "Wind Power Plants with Induction Generator" deney setinin tarayıcıda çalışan dijital ikizi.
Öğrenci rüzgârı (tahrik motorunun hızı) ayarlar, indüksiyon jeneratörünü yumuşak yolverici üzerinden şebekeye bağlar,
senkronaltı / senkron / senkronüstü çalışmayı, kondansatörle kompanzasyonu ve verimi gözlemler.

**Canlı sürüm:** https://imoonwex.github.io/yeni-dijital-ikiz/

## Neler var?
- **Etkileşimli deney rafı:** N-ALI01, N-EALD (PM135EH analizör ekranı), N-CAR19T3, N-VVCA2K, N-ARS, N-MPS modülleri ve motor-jeneratör grubu.
  Düğmeler gerçek setteki sırayla çalışır; korumalar (N-MPS termik, konvertör OL alarmı, acil stop) ve uyarılar vardır.
- **Rehberli deney:** "❓ Nasıl kullanılır?" → "Rehberli deneyi başlat". Sıradaki basılacak düğme sahnede vurgulanır.
- **Sekmeler:** Konu anlatımı · Grafikler (T–n, P/Q/I–n, kompanzasyon, güç üçgeni, fazör, dalga) ·
  Ölçüm tablosu (CSV) · Verim (güç akışı / Sankey, verim–hız) · Model notları.
- **Konsol:** zaman hızı 1× / 10× / 60×, enerji ölçümü (Wh, VArh), nokta kaydetme, şebeke gerilimi 380 / 400 V.
- Açık / koyu tema, klavyeyle kullanım, telefonda kaydırılabilir sahne.

## Yerelde çalıştırma
Node.js gerekir (derleme adımı yok, bağımlılık yok):
```
node araclar/sunucu.js
```
Sonra tarayıcıda http://localhost:8765 adresini açın. `index.html`'e çift tıklayarak da açılır; o zaman
tarayıcı JSON dosyalarını okuyamaz ve "gömülü yedek" veri kullanılır (sonuç aynıdır).

Grafikler ve Verim sekmeleri Chart.js'i ilk açılışta internetten (jsDelivr) yükler; bağlantı yoksa
SVG çizimleri (güç üçgeni, fazör, dalga, güç akışı) yine çalışır. Ölçüm tablosundaki kayıtlar tarayıcıda (localStorage) saklanır.

## Klasörler
```
index.html            sayfa iskeleti ve metinler (konu anlatımı, model notları, yardım)
css/stil.css          tema ve yerleşim
js/yardimci.js        küçük yardımcılar (sayı biçimi, tablo, bildirim)
js/gomulu_veri.js     JSON'ların gömülü yedeği (araclar/gomulu_guncelle.js üretir)
js/veri.js            veri/*.json okuyucu, okunamazsa gömülü yedek
js/model.js           eşdeğer devre modeli (tarayıcı + Node), tahrik motoru modeli
js/durum.js           durum makinesi, korumalar, zaman adımı
js/sahne.js           SVG deney rafı
js/ekranlar.js        PM135EH ve konvertör ekranı emülatörleri
js/sekmeler.js        Model notları
js/kayitlar.js        Ölçüm tablosu
js/grafikler.js       Grafikler sekmesi
js/verim.js           Verim sekmesi
js/rehber.js          Nasıl kullanılır? ve rehberli deney
js/ana.js             döngü, sekmeler, tema, konsol
veri/                 kılavuz ölçümleri, model parametreleri, laboratuvar ölçümleri
araclar/              model oturtma, gömülü yedek üretme, yerel sunucu
kaynaklar/            kılavuz PDF'leri
```

## Veri
- `veri/kilavuz_olcumleri.json` — kılavuzdaki Edibon ölçümleri (sayfa numaralarıyla).
- `veri/model.json` — eşdeğer devre parametreleri; `node araclar/model_oturt.js` ile kılavuz ölçümlerinden yeniden üretilir.
- `veri/lab_olcumleri.json` — kendi laboratuvar ölçümleriniz için şablon. Doluysa grafiklerde "Lab ölçümü" serisi olarak çıkar.
  Alanlar: `n`, `tork_yuzde`, `V_LL`, `I`, `P`, `Q`, `S`, isteğe bağlı `bank`. Örnek:
  ```json
  "noktalar": [ { "n": 1578, "tork_yuzde": 78, "V_LL": 380, "I": 2.6, "P": 900, "Q": -1400, "S": 1670, "bank": 0 } ]
  ```
- JSON'u değiştirdikten sonra gömülü yedeği güncelleyin: `node araclar/gomulu_guncelle.js`

Dosya adları küçük harf ve Türkçe karaktersizdir (GitHub Pages büyük/küçük harf duyarlıdır).
Yeni sürüm yayınlarken `index.html`'deki `?v=` numarasını artırın; tarayıcılar eski dosyaları önbellekten getirmez.

## Kaynak
EDIBON AEL-WPPI Practical Exercises Manual (Ocak 2021) ve N-EALD (SATEC PM135EH) kılavuzu.
Model değerleri kılavuzdaki Edibon test ölçümlerine oturtulmuştur; varsayımlar ve sınırlamalar "Model notları" sekmesindedir.
Eğitim amaçlı bir simülasyondur.
