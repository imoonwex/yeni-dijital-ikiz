// OTOMATİK ÜRETİLDİ — elle düzenlemeyin. Kaynak: veri/*.json
// Güncellemek için: node araclar/gomulu_guncelle.js
window.GOMULU_VERI = {
 "kilavuz": {
  "surum": 1,
  "kaynak": "EDIBON AEL-WPPI Practical Exercises Manual (Ocak 2021), kaynaklar/WIND_EN_M7.pdf",
  "aciklama": "Edibon mühendislerinin test ölçümleri. Sayfa numaraları kılavuzdaki 'Pg.' değerleridir. Güçler üç faz toplamıdır; işaret kuralı N-EALD: üretimde P > 0 ve Q < 0, motor modunda P > 0 ve Q > 0.",
  "sebeke": {
   "V_LL_varsayilan": 380,
   "V_LL_secenekler": [
    380,
    400
   ],
   "f_Hz": 50
  },
  "makine": {
   "kutup_cifti": 2,
   "ns_rpm": 1500,
   "tahrik_motoru": {
    "Pn_W": 1500,
    "n_rpm": 1410,
    "Tn_Nm": 10.16,
    "eta_yuzde": [
     78.1,
     80,
     79
    ],
    "cos_phi": 0.78,
    "In_A": {
     "230": 6.1,
     "380": 3.7,
     "400": 3.5
    }
   },
   "jenerator": {
    "Pn_W": 1100,
    "n_rpm": 1405,
    "Tn_Nm": 7.48,
    "eta_yuzde": [
     75.5,
     77.8,
     76.7
    ],
    "cos_phi": 0.8,
    "In_A": {
     "230": 4.5,
     "380": 2.7,
     "400": 2.6
    }
   }
  },
  "moduller": {
   "N-CAR19T3": {
    "kademe": 3,
    "C_uF": 7,
    "baglanti": "yildiz",
    "sayfa": "74"
   },
   "N-ARS": {
    "R_kademe_ohm": 33,
    "kademe": 3,
    "sigorta_A": 5,
    "sayfa": "40-42, 63-68"
   },
   "N-MPS": {
    "aralik_A": [
     1.6,
     2.6
    ],
    "varsayilan_A": 2.6,
    "not": "Modül etiketi 1,6–2,5 A; deneyler 2,6 A istiyor (s.44, 82, 95, 103)."
   },
   "konvertor": {
    "OL_alt_rpm": 1480,
    "sayfa": "100",
    "ekran_ornegi": {
     "kaynak": "Kılavuz Şekil 59–64 (FUNC/DATA ile gezilen konvertör ekranı fotoğrafları, aynı çalışma noktası)",
     "n_rpm": 1541,
     "I_A": 3.97,
     "P_kW": 0.86,
     "tork_yuzde": 41,
     "V": 216,
     "yuk_yuzde": 43,
     "not": "Yük faktörü = P / 2 kW (N-VVCA2K gücü) ile tutuyor: 0,86/2 = %43. Tork %41 × 10,16 Nm × ω = 672 W mil gücü → η ≈ %78 (etiket: %50 yükte %78,1)."
    },
    "guc_W": 2000
   }
  },
  "olcumler": {
   "senkronizasyon": {
    "baslik": "Senkronizasyon anı, dirençler devrede (99 Ω/faz)",
    "sayfa": "62-66",
    "n_rpm": 1501,
    "R_seri_ohm": 99,
    "V_LN": 183,
    "I_A": [
     1.17,
     1.19
    ],
    "P_faz_W": [
     14,
     20
    ],
    "P_toplam_W": 50,
    "not": "Bağlamadan önce jeneratör gerilimi ≈ 0 (yalnız kalıcı mıknatıslık)."
   },
   "kompanzasyon": {
    "baslik": "Kompanzasyon, P = 400 W sabit",
    "sayfa": "72-74",
    "P_hedef_W": 400,
    "satirlar": [
     {
      "bank": 0,
      "S": 1270,
      "P": 400,
      "Q": -1253,
      "I": 2,
      "cos_phi": 0.3
     },
     {
      "bank": 1,
      "S": 980,
      "P": 400,
      "Q": -890,
      "I": 1.5,
      "cos_phi": 0.41
     },
     {
      "bank": 2,
      "S": 700,
      "P": 400,
      "Q": -570,
      "I": 1,
      "cos_phi": 0.58
     },
     {
      "bank": 3,
      "S": 500,
      "P": 400,
      "Q": -311,
      "I": 0.8,
      "cos_phi": 0.8
     }
    ]
   },
   "senkronustu": {
    "baslik": "Senkronüstü çalışma",
    "sayfa": "87",
    "satirlar": [
     {
      "test": "teorik",
      "n": 1590,
      "tork_yuzde": 86,
      "T": 8.73,
      "S": 1818,
      "P": 1003,
      "Q": -1485,
      "I": 2.8,
      "cos_phi": 0.55,
      "not": "Teorik nominal hız (s = −0,06); akım nominali (2,6 A) aşıyor."
     },
     {
      "test": "A",
      "n": 1578,
      "tork_yuzde": 77,
      "T": 7.82,
      "S": 1680,
      "P": 908,
      "Q": -1412,
      "I": 2.6,
      "cos_phi": 0.53,
      "not": "Nominal akımı veren doğru jeneratör hızı."
     }
    ]
   },
   "senkronalti": {
    "baslik": "Senkronaltı çalışma (makine motor gibi)",
    "sayfa": "99",
    "n": 1490,
    "tork_yuzde": -13,
    "T": -1.32,
    "S": 1053,
    "P": 307,
    "Q": 1005,
    "I": 1.6,
    "cos_phi": 0.32,
    "not": "1480 rpm altında konvertör aşırı yük alarmı (s.100)."
   },
   "verim": {
    "baslik": "Verim çalışması",
    "sayfa": "103-108",
    "test": "B",
    "n": 1578,
    "tork_yuzde": 80,
    "T": 8.13,
    "S": 1663,
    "P": 879,
    "Q": -1398,
    "I": 2.6,
    "cos_phi": 0.53,
    "P_mek_W": 1343,
    "kayip_W": 464,
    "not": "Kılavuz bir yerde Tn = 10,6 Nm yazıyor; hesap 10,16 Nm ile tutuyor."
   }
  }
 },
 "model": {
  "surum": 1,
  "olusturma": "2026-12-16",
  "aciklama": "araclar/model_oturt.js ile kilavuz_olcumleri.json'a oturtuldu. Elle değiştirmeyin; betiği yeniden çalıştırın.",
  "V_LL_kalibrasyon": 380,
  "amac": 0.04558,
  "parametreler": {
   "R1": 14.294,
   "X1": 1,
   "R2": 7.4948,
   "Xm0": 271.89,
   "E0": 208.02,
   "k": 1.5,
   "Rfe": 9444,
   "Tsur": 0.02,
   "X2": 1
  },
  "birimler": {
   "R1": "Ω",
   "X1": "Ω",
   "R2": "Ω",
   "Xm0": "Ω",
   "E0": "V",
   "k": "",
   "Rfe": "Ω",
   "Tsur": "Nm"
  },
  "aciklamalar": {
   "R1": "stator sargı direnci (faz başına)",
   "X1": "stator kaçak reaktansı (X2' = X1 varsayıldı)",
   "R2": "rotor direnci, statora indirgenmiş (R2')",
   "Xm0": "doymamış mıknatıslanma reaktansı",
   "E0": "doyma eğrisinin dirsek gerilimi (faz)",
   "k": "doyma eğrisinin dikliği",
   "Rfe": "demir kaybı eşdeğer direnci",
   "Tsur": "sürtünme + vantilasyon torku (tahrik motoru kayıpları dahil)"
  },
  "arama_sinirlari": {
   "R1": [
    1,
    30
   ],
   "X1": [
    1,
    40
   ],
   "R2": [
    1,
    30
   ],
   "Xm0": [
    60,
    2000
   ],
   "E0": [
    80,
    400
   ],
   "k": [
    1.5,
    20
   ],
   "Rfe": [
    200,
    20000
   ],
   "Tsur": [
    0.02,
    3
   ]
  },
  "sinirda": [
   "X1",
   "k",
   "Tsur"
  ],
  "karsilastirma": [
   {
    "nokta": "Senkronizasyon 1501 rpm, 99 Ω",
    "agirlik": 1,
    "buyukluk": "V_LN",
    "birim": "V",
    "olcum": 183,
    "model": 177.389,
    "hata_yuzde": -3.1
   },
   {
    "nokta": "Senkronizasyon 1501 rpm, 99 Ω",
    "agirlik": 1,
    "buyukluk": "I",
    "birim": "A",
    "olcum": 1.18,
    "model": 1.145,
    "hata_yuzde": -3
   },
   {
    "nokta": "Senkronizasyon 1501 rpm, 99 Ω",
    "agirlik": 1,
    "buyukluk": "P",
    "birim": "W",
    "olcum": 50,
    "model": 57.795,
    "hata_yuzde": 15.6
   },
   {
    "nokta": "Senkronüstü 1590 rpm (test teorik)",
    "agirlik": 1,
    "buyukluk": "P",
    "birim": "W",
    "olcum": 1003,
    "model": 1059.895,
    "hata_yuzde": 5.7
   },
   {
    "nokta": "Senkronüstü 1590 rpm (test teorik)",
    "agirlik": 1,
    "buyukluk": "Q",
    "birim": "VAr",
    "olcum": -1485,
    "model": -1501.243,
    "hata_yuzde": -1.1
   },
   {
    "nokta": "Senkronüstü 1590 rpm (test teorik)",
    "agirlik": 1,
    "buyukluk": "I",
    "birim": "A",
    "olcum": 2.8,
    "model": 2.792,
    "hata_yuzde": -0.3
   },
   {
    "nokta": "Senkronüstü 1590 rpm (test teorik)",
    "agirlik": 1,
    "buyukluk": "T",
    "birim": "Nm",
    "olcum": 8.73,
    "model": 9.015,
    "hata_yuzde": 3.3
   },
   {
    "nokta": "Senkronüstü 1578 rpm (test A)",
    "agirlik": 1,
    "buyukluk": "P",
    "birim": "W",
    "olcum": 908,
    "model": 887.607,
    "hata_yuzde": -2.2
   },
   {
    "nokta": "Senkronüstü 1578 rpm (test A)",
    "agirlik": 1,
    "buyukluk": "Q",
    "birim": "VAr",
    "olcum": -1412,
    "model": -1429.424,
    "hata_yuzde": -1.2
   },
   {
    "nokta": "Senkronüstü 1578 rpm (test A)",
    "agirlik": 1,
    "buyukluk": "I",
    "birim": "A",
    "olcum": 2.6,
    "model": 2.556,
    "hata_yuzde": -1.7
   },
   {
    "nokta": "Senkronüstü 1578 rpm (test A)",
    "agirlik": 1,
    "buyukluk": "T",
    "birim": "Nm",
    "olcum": 7.82,
    "model": 7.57,
    "hata_yuzde": -3.2
   },
   {
    "nokta": "Verim 1578 rpm (test B)",
    "agirlik": 1,
    "buyukluk": "P",
    "birim": "W",
    "olcum": 879,
    "model": 887.607,
    "hata_yuzde": 1
   },
   {
    "nokta": "Verim 1578 rpm (test B)",
    "agirlik": 1,
    "buyukluk": "Q",
    "birim": "VAr",
    "olcum": -1398,
    "model": -1429.424,
    "hata_yuzde": -2.2
   },
   {
    "nokta": "Verim 1578 rpm (test B)",
    "agirlik": 1,
    "buyukluk": "I",
    "birim": "A",
    "olcum": 2.6,
    "model": 2.556,
    "hata_yuzde": -1.7
   },
   {
    "nokta": "Verim 1578 rpm (test B)",
    "agirlik": 1,
    "buyukluk": "T",
    "birim": "Nm",
    "olcum": 8.13,
    "model": 7.57,
    "hata_yuzde": -6.9
   },
   {
    "nokta": "Senkronaltı 1490 rpm",
    "agirlik": 0.2,
    "buyukluk": "P",
    "birim": "W",
    "olcum": 307,
    "model": 248.326,
    "hata_yuzde": -19.1
   },
   {
    "nokta": "Senkronaltı 1490 rpm",
    "agirlik": 0.2,
    "buyukluk": "Q",
    "birim": "VAr",
    "olcum": 1005,
    "model": 1034.853,
    "hata_yuzde": 3
   },
   {
    "nokta": "Senkronaltı 1490 rpm",
    "agirlik": 0.2,
    "buyukluk": "I",
    "birim": "A",
    "olcum": 1.6,
    "model": 1.617,
    "hata_yuzde": 1.1
   },
   {
    "nokta": "Senkronaltı 1490 rpm",
    "agirlik": 0.2,
    "buyukluk": "T",
    "birim": "Nm",
    "olcum": -1.32,
    "model": -0.755,
    "hata_yuzde": 42.8
   },
   {
    "nokta": "Kompanzasyon 0 bank, P = 400 W",
    "agirlik": 1,
    "buyukluk": "Q",
    "birim": "VAr",
    "olcum": -1253,
    "model": -1243.849,
    "hata_yuzde": 0.7
   },
   {
    "nokta": "Kompanzasyon 0 bank, P = 400 W",
    "agirlik": 1,
    "buyukluk": "I",
    "birim": "A",
    "olcum": 2,
    "model": 1.985,
    "hata_yuzde": -0.7
   },
   {
    "nokta": "Kompanzasyon 0 bank, P = 400 W",
    "agirlik": 1,
    "buyukluk": "n",
    "birim": "rpm",
    "olcum": null,
    "model": 1542.255,
    "hata_yuzde": null
   },
   {
    "nokta": "Kompanzasyon 1 bank, P = 400 W",
    "agirlik": 1,
    "buyukluk": "Q",
    "birim": "VAr",
    "olcum": -890,
    "model": -926.297,
    "hata_yuzde": -4.1
   },
   {
    "nokta": "Kompanzasyon 1 bank, P = 400 W",
    "agirlik": 1,
    "buyukluk": "I",
    "birim": "A",
    "olcum": 1.5,
    "model": 1.533,
    "hata_yuzde": 2.2
   },
   {
    "nokta": "Kompanzasyon 1 bank, P = 400 W",
    "agirlik": 1,
    "buyukluk": "n",
    "birim": "rpm",
    "olcum": null,
    "model": 1542.255,
    "hata_yuzde": null
   },
   {
    "nokta": "Kompanzasyon 2 bank, P = 400 W",
    "agirlik": 1,
    "buyukluk": "Q",
    "birim": "VAr",
    "olcum": -570,
    "model": -608.744,
    "hata_yuzde": -6.8
   },
   {
    "nokta": "Kompanzasyon 2 bank, P = 400 W",
    "agirlik": 1,
    "buyukluk": "I",
    "birim": "A",
    "olcum": 1,
    "model": 1.107,
    "hata_yuzde": 10.7
   },
   {
    "nokta": "Kompanzasyon 2 bank, P = 400 W",
    "agirlik": 1,
    "buyukluk": "n",
    "birim": "rpm",
    "olcum": null,
    "model": 1542.255,
    "hata_yuzde": null
   },
   {
    "nokta": "Kompanzasyon 3 bank, P = 400 W",
    "agirlik": 1,
    "buyukluk": "Q",
    "birim": "VAr",
    "olcum": -311,
    "model": -291.192,
    "hata_yuzde": 6.4
   },
   {
    "nokta": "Kompanzasyon 3 bank, P = 400 W",
    "agirlik": 1,
    "buyukluk": "I",
    "birim": "A",
    "olcum": 0.8,
    "model": 0.752,
    "hata_yuzde": -6
   },
   {
    "nokta": "Kompanzasyon 3 bank, P = 400 W",
    "agirlik": 1,
    "buyukluk": "n",
    "birim": "rpm",
    "olcum": null,
    "model": 1542.255,
    "hata_yuzde": null
   }
  ]
 }
};
