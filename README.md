# yeni-dijital-ikiz

EDIBON AEL-WPPI (indüksiyon jeneratörlü rüzgâr santrali) deney setinin tarayıcıda çalışan dijital ikizi.

## Yerelde çalıştırma
```
node araclar/sunucu.js
```
Sonra tarayıcıda http://localhost:8765 adresini açın. (`index.html`'e çift tıklayarak da açılır; o zaman
JSON okunamaz ve "gömülü yedek" kullanılır.)

## Veri
- `veri/kilavuz_olcumleri.json` — kılavuzdaki Edibon ölçümleri (sayfa numaralarıyla).
- `veri/lab_olcumleri.json` — kendi laboratuvar ölçümleriniz için şablon.
- JSON'u değiştirdikten sonra gömülü yedeği güncelleyin: `node araclar/gomulu_guncelle.js`
