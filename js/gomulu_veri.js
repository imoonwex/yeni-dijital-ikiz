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
    "sayfa": "100"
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
 }
};
