# AEL-WPPI Dijital İkizi — İndüksiyon Jeneratörlü Rüzgâr Santrali

## Amaç
EDIBON AEL-WPPI "Wind Power Plants with Induction Generator" deney setinin
tarayıcıda çalışan dijital ikizi. Öğrenci, rüzgâr hızını (tahrik motorunun
hızı) ayarlar, jeneratörü şebekeye senkronize eder, senkronaltı / senkron /
senkronüstü çalışmayı ve kompanzasyonu gözlemler.

Referans proje: `../h2-dijital-ikiz` (Dr FuelCell dijital ikizi).
Arayüz dili, tema (Açık/Koyu), üst bar, "Nasıl kullanılır?", zaman hızı
(1×/10×/60×), kronometre, anlık özet şeridi, sekme yapısı, ölçüm tablosu,
Sankey verim diyagramı ve "veri JSON'dan okunur, okunamazsa gömülü yedek"
mantığı oradan alınacak. **Eski projeyi değiştirme, sadece referans.**

## Kaynaklar (kaynaklar/ klasörü)
- `WIND_EN_M7.pdf` — AEL-WPPI pratik kılavuzu (İngilizce, 108 s.) — ANA KAYNAK
- `asenkron_tr.pdf` — aynı kılavuzun Türkçe çevirisi (terimler için)
- `WIND_M7_N-EALD_English_Manual.pdf` — N-EALD şebeke analizörü (PM135EH) kılavuzu
Önemli sayfalar: devre şeması s.54, senkronizasyon s.55–68,
kompanzasyon tablosu s.74, senkronüstü s.81–93, senkronaltı s.94–101, verim s.102–108.

## Kurallar
- Arayüz dili Türkçe; teknik kısaltmalar (P, Q, S, cos φ, rpm) aynen kalır.
- Statik site, GitHub Pages'te yayınlanacak, derleme adımı yok.
- Model değerleri aşağıdaki kılavuz verilerine dayanmalı; uydurma değer
  kullanma. Emin olmadığında kullanıcıya sor.
- Ölçüm verisi `veri/` altında JSON'da tutulur, okunamazsa gömülü yedek.
  Dosya adları küçük harf, Türkçe karakter yok (GitHub Pages büyük/küçük
  harf duyarlı — eski projede "JSON okunamadı" hatası buydu).
- Her aşama sonunda tarayıcıda kontrol edilebilir halde bırak.

## Sistem zinciri
Rüzgâr (simüle) → N-VVCA2K hız potansiyometresi → frekans konvertörü →
1,5 kW tahrik motoru (türbin simülatörü) → mil kaplini → 1,1 kW sincap
kafesli indüksiyon jeneratörü → N-EALD analizör → N-ARS yumuşak yolverici
(3×33 Ω/faz, CB1–CB3) → N-MPS termik koruma → N-ALI01 → şebeke (400 V, 50 Hz).
N-CAR19T3 kondansatör bankları jeneratör uçlarına paralel bağlanır.

## Modüller ve teknik değerler
**N-ALI01 Güç kaynağı:** 3 faz 400 VAC, 1 faz 230 VAC. 4 kutuplu kaçak akım
240V/30mA/25A, termik-manyetik 16A/6kA. Acil stop mantarı, anahtar (ON/OFF),
"çıkışlar aktif" LED'i.

**N-EALD Şebeke analizörü (SATEC PM135EH):** V (L-L, L-N), I, P, Q, S, cos φ,
frekans, THD, harmonikler, fazör diyagramı. CT = 10/5. 10 A sigorta.
Butonlar: ESC/MENU, ▲/▼ (sayfa), TAB (grup değiştir), ENTER.
Gruplar arası TAB, grup içi ▲/▼. Yük bar grafiği (%).
İşaret kuralı: **Q negatif = jeneratör reaktif tüketiyor; P pozitif = üretiyor
(Q negatifken).** Motor modunda P ve Q pozitif görünür.
Not: Kılavuz fotoğraflarında Carlo Gavazzi EM26-96 analizör görünüyor;
setteki cihaz PM135EH. İkizde PM135EH arayüzü kullanılacak (kullanıcıya teyit ettir).

**N-CAR19T3 Kondansatör bankı:** 3 kademe, her biri 3×7 µF yıldız.
Kademe başı Qc = 3·V_LN²·ω·C ≈ 349 VAr (230 V'ta); toplam ≈ 1047–1050 VAr.
Her kademenin ayrı anahtarı ve LED'i var.

**N-VVCA2K Hız kontrolörü (2 kW):** ON/OFF, START/STOP, hız potansiyometresi
(saat yönü = hız artar = "rüzgâr artar").

**N-ARS Otomatik dirençli yolverici:** BREAKER (KM1) — OPEN/CLOSE butonu;
START → CB1, CB2, CB3 sırayla dirençleri kısa devre eder (toplam 99 Ω → 0);
STOP → dirençler geri gelir. 3×5 A sigorta.
Dirençler minimum sürede devrede kalmalı (OPEN/CLOSE'dan hemen sonra START).

**N-MPS Motor koruma:** Termik ayar 1,6–2,5 A kademeli tekerlek
(kılavuz deneylerde 2,6 A'ya ayarlatıyor — tutarsızlık, bkz. "Açık sorular").

**N-GMG1.25K3PH Motor-jeneratör grubu:**
| | Tahrik motoru | Jeneratör |
|---|---|---|
| Pn | 1,5 kW | 1,1 kW |
| n (motor modu) | 1410 rpm | 1405 rpm |
| Tn | 10,16 Nm | 7,48 Nm |
| η %50/%75/%100 | 78,1/80/79 % | 75,5/77,8/76,7 % |
| cos φ | 0,78 | 0,80 |
| In 230/380/400 V | 6,1/3,7/3,5 A | 4,5/2,7/2,6 A |
Kutup çifti p = 2 → ns = 60·f/p = 1500 rpm.
Konvertör ekranı FUNC/DATA ile döner: hız (rpm/Hz) → motor akımı →
motor aktif gücü (kW) → tork (% of 10,16 Nm) → besleme gerilimi → yük faktörü.
PRG/RESET alarm sıfırlar.

## Kılavuzdaki ölçüm verileri (Edibon testleri) — modeli bunlara kalibre et
**Senkronizasyon anı, ~1501 rpm, dirençler devrede (s.62–66):**
V_LN ≈ 183 V, I ≈ 1,17–1,19 A/faz, P ≈ 14–20 W/faz (toplam ≈ 50 W).
Senkronizasyondan önce jeneratör gerilimi ≈ 0 (kalıcı mıknatıslık dışında
uyarma yok).

**Kompanzasyon, P = 400 W sabit (s.72–74):**
| Bank | S (VA) | P (W) | Q (VAr) | I (A) | cos φ |
|---|---|---|---|---|---|
| 0 | 1270 | 400 | −1253 | 2,0 | 0,30 |
| 1 | 980 | 400 | −890 | 1,5 | 0,41 |
| 2 | 700 | 400 | −570 | 1,0 | 0,58 |
| 3 | 500 | 400 | −311 | 0,8 | 0,80 |

**Senkronüstü (s.87):**
| n (rpm) | Tork | S (VA) | P (W) | Q (VAr) | I (A) | cos φ |
|---|---|---|---|---|---|---|
| 1590 | %86 → 8,73 Nm | 1818 | 1003 | −1485 | 2,8 | 0,55 |
| 1578 | %77 → 7,8 Nm | 1680 | 908 | −1412 | 2,6 | 0,53 |
1578 rpm = nominal akımı (2,6 A) veren "doğru" generatör hızı.
Teorik 1590 rpm (s = −0,06) nominal akımı aşıyor.

**Senkronaltı, 1490 rpm (s.99):** Tork −%13, S = 1053 VA, P = 307 W,
Q = +1005 VAr, I = 1,6 A, cos φ = 0,32 → makine motor gibi çalışıyor.
1480 rpm altında konvertör aşırı yük alarmı verir (s.100).

**Verim, 1578 rpm (s.103–108):** Tork %80 → 8,13 Nm, P_elek = 879 W,
S = 1663 VA, Q = −1398 VAr, I = 2,6 A, cos φ = 0,53.
P_mek = T·ω = 8,13 · (2π·1578/60) ≈ 1343 W → kayıplar 464 W, η ≈ %65.

Gözlem: S/(√3·I) ölçümlerden ≈ 370–380 V çıkıyor; şebeke L-L gerilimini
parametre yap (varsayılan 380 V, seçilebilir 400 V) ve kalibrasyonda bunu dikkate al.

## Fiziksel model (önerilen)
- Kayma: s = (ns − n)/ns. s < 0 jeneratör, 0 < s < 1 motor.
- Kararlı hal T-eşdeğer devresi (R1, X1, Xm, R2', X2'). Parametreleri
  yukarıdaki ölçüm noktalarına en küçük kareler ile oturt, değerleri
  `veri/model.json`'a yaz ve "Model notları" sekmesinde göster.
- Kondansatör: Qc_kademe = 3·V_LN²·2πf·C, C = 7 µF.
  Q_şebeke = Q_jeneratör + Q_kondansatör (aşırı kompanzasyonu göster).
- Yolverici açıkken hat başına R_seri = 99 / 66 / 33 / 0 Ω (CB adımlarına göre).
- Mekanik: P_mek = T·ω; tork göstergesi % of 10,16 Nm.
- Geçici durumlar basit birinci dereceden yaklaşım yeterli (akım darbesi,
  hız oturması); amaç eğitsel görsellik.

## Durum makinesi ve korumalar
1. N-ALI01: termik açık + acil stop serbest + anahtar ON → "çıkışlar aktif".
2. Modüllerin kırmızı anahtarları ON.
3. N-MPS termik ayarı.
4. N-VVCA2K START, potansiyometre → hız ≈ 1500 rpm.
5. N-ARS OPEN/CLOSE → BREAKER kapalı, dirençler devrede (V ≈ 183 V).
6. Hemen START → CB1, CB2, CB3 sırayla → doğrudan şebeke.
7. Hız artır → senkronüstü üretim; azalt → senkronaltı motorlama.
8. Ayırma: STOP → OPEN/CLOSE → VVCA2K STOP.
Hata/uyarı senaryoları:
- Hız ≠ ns iken bağlama → büyük tork/akım darbesi uyarısı.
- Dirençler uzun süre devrede → aşırı ısınma uyarısı.
- I > termik ayar (süreli) → N-MPS açar.
- Bağlıyken n < 1480 rpm → konvertör OL alarmı, PRG/RESET.
- Bağlıyken VVCA2K STOP → şebeke jeneratörü motorlar, uyarı.
- Acil stop → her şey kesilir.

## Arayüz
**Üst bar:** başlık, tema, "Nasıl kullanılır?", Canlı göstergesi.
**Ana sahne (deney rafı):** Üstte panel modülleri (N-ALI01, N-EALD, N-CAR19T3,
N-VVCA2K, N-ARS, N-MPS); altta motor-jeneratör grubu (dönen mil animasyonu,
hız ile orantılı), konvertör ekranı; rüzgâr okları hızla yoğunlaşsın.
Butonlar sahnede tıklanabilir olsun (gerçek setteki sırayla).
**PM135EH ekran emülatörü:** TAB/▲/▼ ile gruplar (V, I, P/Q/S, PF, f, THD).
**Konvertör ekranı emülatörü:** FUNC/DATA ile parametre döngüsü.
**Anlık özet şeridi:** Rüzgâr/hız (rpm, s %), mekanik güç (Nm, W),
jeneratör (P, Q, S, I, cos φ), kondansatör (kademe, Qc), şebeke (P, Q),
mod etiketi (Senkronaltı / Senkron / Senkronüstü).
**Sekmeler:**
1. Konu anlatımı — asenkron makine, kayma, T-s eğrisi, kompanzasyon.
2. Grafikler — T–n eğrisi (motor/jeneratör/fren bölgeleri, çalışma noktası);
   P, Q, I – n; güç üçgeni; fazör diyagramı; 3 faz V/I dalga şekli;
   kompanzasyon: bank sayısına göre Q_şebeke / I / cos φ (kılavuz noktaları
   + kullanıcı ölçümleri).
3. Ölçüm tablosu — n, s, tork %, T, P_mek, V, I, P, Q, S, cos φ, bank;
   "Noktayı kaydet", CSV indir, Temizle.
4. Verim — Sankey: P_mek → kayıplar → P_elek; Q akışı (şebeke/kondansatör/jeneratör).
5. Deney föyü ve quiz — kılavuzdaki 8 uygulama (1–2 kısa kontrol,
   3–8 ana deneyler), her biri için adımlar + doldurulacak tablo + sorular.
6. Model notları — eşdeğer devre parametreleri, varsayımlar, kılavuz tutarsızlıkları.

## Açık sorular (kullanıcıya sor)
- N-MPS ayar aralığı 1,6–2,5 A yazıyor ama deneylerde 2,6 A isteniyor.
- Verim bölümünde bir yerde Tn = 10,6 Nm yazıyor; hesap 10,16 ile tutuyor → 10,16 kullan.
- 1578 rpm'de iki farklı test var (908 W/%77 ve 879 W/%80); ikisi de gösterilebilir.
- Kullanıcının kendi laboratuvar ölçümleri var mı? Varsa `veri/` altına eklenecek.
