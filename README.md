# yeni-dijital-ikiz

EDIBON AEL-WPPI (indüksiyon jeneratörlü rüzgâr santrali) deney setinin tarayıcıda çalışan dijital ikizi.

## Yerelde çalıştırma
```
node araclar/sunucu.js
```
Sonra tarayıcıda http://localhost:8765 adresini açın. (`index.html`'e çift tıklayarak da açılır; o zaman
JSON okunamaz ve "gömülü yedek" kullanılır.)

Grafikler sekmesi Chart.js'i ilk açılışta internetten (jsDelivr) yükler; bağlantı yoksa
yalnız güç üçgeni, fazör ve dalga şekli çizilir. Ölçüm tablosundaki kayıtlar tarayıcıda (localStorage) saklanır.

## Veri
- `veri/kilavuz_olcumleri.json` — kılavuzdaki Edibon ölçümleri (sayfa numaralarıyla).
- `veri/lab_olcumleri.json` — kendi laboratuvar ölçümleriniz için şablon (doluysa grafiklerde "Lab ölçümü" serisi olarak çıkar;
  alanlar: `n`, `tork_yuzde`, `V_LL`, `I`, `P`, `Q`, `S`, isteğe bağlı `bank`).
- JSON'u değiştirdikten sonra gömülü yedeği güncelleyin: `node araclar/gomulu_guncelle.js`
