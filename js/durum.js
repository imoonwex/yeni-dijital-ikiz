/* durum.js — deney setinin durum makinesi, mekanik dinamik ve korumalar.
   Sıra kılavuzdaki gibidir (s.43–68): N-ALI01 → modül anahtarları → N-MPS → N-VVCA2K START + hız
   → N-ARS OPEN/CLOSE (KM1, dirençler devrede) → hemen START (CB1→CB2→CB3) → hız ↑ senkronüstü / ↓ senkronaltı.
   Ayırma: STOP → OPEN/CLOSE → N-VVCA2K STOP (s.68).
   Geçici durumlar eğitsel amaçlı birinci dereceden yaklaşımdır (bkz. Model notları). */
"use strict";

const AYAR = {
  tau_hiz: 0.5,          // s — tahrik hızının potansiyometreye oturması
  tau_serbest: 2.5,      // s — tahrik dururken ve şebekeye bağlı değilken yavaşlama
  tau_motorlama: 0.4,    // s — tahrik dururken şebekeye bağlı makinenin denge hızına oturması
  tau_darbe: 0.15,       // s — bağlama anı akım darbesinin sönümü
  cb_aralik: 0.5,        // s — START sonrası CB1, CB2, CB3 arası
  direnc_uyari: 10,      // s — dirençler bu süreden uzun devrede kalırsa uyarı
  direnc_asiri: 30,      // s — aşırı ısınma uyarısı
  senk_tolerans: 15,     // rpm — bağlarken |n − ns| bundan büyükse tork darbesi uyarısı
  ol_alt_rpm: 1480,      // rpm — bağlıyken bunun altında konvertör aşırı yük alarmı (s.100)
  ol_tork_yuzde: 150,    // % — konvertör akım sınırı (tork yüzdesi) aşılırsa da OL
  ol_sure: 1.5,          // s — OL koşulu bu kadar sürerse alarm
  mps_tau: 120,          // s — N-MPS termik zaman sabiti
  mps_esik: 1.05,        // × ayar akımı — sürekli bu akımın üstünde açar
  pot_max: 1800,         // rpm — potansiyometre tam açık (60 Hz)
};

const S = {
  t: 0, speed: 1, paused: false, V_LL: 380,
  // Enerji ölçüm penceresi (konsol): simülasyon zamanıyla şebekeye verilen enerji
  en: { run: false, t: 0, Wh: 0, VArh: 0 },
  // N-ALI01
  ali: { termik: false, acil: false, anahtar: false },
  // modüllerin kırmızı anahtarları
  mod: { eald: false, car: false, vvca: false, ars: false },
  // N-MPS: komütatör (dikey = kapalı devre), termik ayar, ısıl durum, açtı mı
  mps: { kapali: false, ayar: 2.6, isi: 0, acti: false },
  // N-VVCA2K
  vvca: { start: false, pot: 0 },
  konv: { alarm: null, olSayac: 0, sayfa: 0 },
  // N-EALD (PM135EH): ekran gezintisi, enerji sayaçları (Wh, VArh), min/max
  eald: { grup: 0, ekran: 1, menu: null, imp: { P: 0, Q: 0 }, exp: { P: 0, Q: 0 }, mm: null },
  car: [false, false, false],
  ars: { km1: false, cb: 0, seq: null, direncSure: 0 },
  n: 0,                      // gerçek mil hızı (rpm)
  darbe: { I0: 0, t0: -1 },  // bağlama darbesi
  out: null,                 // son elektriksel/mekanik sonuç
  olay: [],                  // kısa bildirimler (toast) kuyruğu
};

/* ---------- türetilmiş durumlar ---------- */
const besleme = () => S.ali.termik && !S.ali.acil && S.ali.anahtar;
const tahrikCalisiyor = () => besleme() && S.mod.vvca && S.vvca.start && !S.konv.alarm;
const nRef = () => S.vvca.pot * AYAR.pot_max;
const bankSayisi = () => (besleme() && S.mod.car ? S.car.filter(Boolean).length : 0);
const Rseri = () => [99, 66, 33, 0][S.ars.cb];
// jeneratör şebekeye bağlı mı: KM1 kapalı ve N-MPS kapalı (açmamış) ve besleme var
const bagli = () => besleme() && S.mod.ars && S.ars.km1 && S.mps.kapali && !S.mps.acti;
const ns = () => 1500;   // 50 Hz, p = 2

function bildir(metin, tur = "bilgi") { S.olay.push({ metin, tur }); }

/* ---------- kullanıcı eylemleri (sahnedeki butonlar) ---------- */
const EYLEM = {
  aliTermik() { S.ali.termik = !S.ali.termik; if (!besleme()) kesBesleme(); },
  acilStop() {
    S.ali.acil = !S.ali.acil;
    if (S.ali.acil) { kesBesleme(); bildir("ACİL STOP: tüm çıkışlar kesildi.", "kotu"); }
    else bildir("Acil stop serbest bırakıldı. Anahtarı yeniden ON yapın.");
    if (S.ali.acil) S.ali.anahtar = false;
  },
  anahtar() {
    if (!S.ali.anahtar && S.ali.acil) { bildir("Önce acil stop mantarını serbest bırakın.", "uyari"); return; }
    if (!S.ali.anahtar && !S.ali.termik) { bildir("Önce termik-manyetik şalteri kaldırın.", "uyari"); return; }
    S.ali.anahtar = !S.ali.anahtar; if (!besleme()) kesBesleme();
  },
  modul(ad) {
    S.mod[ad] = !S.mod[ad];
    if (ad === "ars" && !S.mod.ars) { S.ars.km1 = false; S.ars.cb = 0; S.ars.seq = null; }
    if (ad === "vvca" && !S.mod.vvca) { S.vvca.start = false; S.konv.alarm = null; }
    if (ad === "vvca" && !S.mod.vvca && bagli()) bildir("Tahrik kapandı: şebeke jeneratörü motor gibi döndürüyor.", "uyari");
  },
  mpsKomutator() {
    if (S.mps.acti) {
      if (S.mps.isi > 1) { bildir("N-MPS hâlâ sıcak; soğumasını bekleyin.", "uyari"); return; }
      S.mps.acti = false; S.mps.kapali = true; bildir("N-MPS sıfırlandı.");
    } else S.mps.kapali = !S.mps.kapali;
    // BREAKER kapalıyken N-MPS'yi kapatmak jeneratörü o anki hızda (dirençler kısa devreyse doğrudan) şebekeye bağlar
    if (S.mps.kapali && bagli()) baglamaDarbesi();
  },
  mpsAyar(d) { S.mps.ayar = Math.round(Math.min(2.6, Math.max(1.6, S.mps.ayar + d)) * 10) / 10; },
  vvcaStart() {
    if (S.vvca.start && bagli()) bildir("Jeneratör şebekeye bağlıyken tahrik durduruldu: şebeke makineyi motorluyor! Önce STOP → OPEN/CLOSE.", "kotu");
    S.vvca.start = !S.vvca.start;
    if (S.vvca.start && !besleme()) bildir("Besleme yok: N-ALI01'i açın.", "uyari");
    else if (S.vvca.start && !S.mod.vvca) bildir("N-VVCA2K'nın kırmızı anahtarı kapalı.", "uyari");
  },
  pot(v) { S.vvca.pot = Math.min(1, Math.max(0, v)); },
  potRpm(d) { EYLEM.pot((nRef() + d) / AYAR.pot_max); },
  bank(i) {
    S.car[i] = !S.car[i];
    if (S.car[i] && (!besleme() || !S.mod.car)) bildir("N-CAR19T3 beslemesiz: kademe anahtarı etkisiz.", "uyari");
  },
  arsOpenClose() {
    if (!besleme() || !S.mod.ars) { bildir("N-ARS beslemesiz: önce N-ALI01 ve modül anahtarı.", "uyari"); return; }
    if (S.ars.km1) {                       // aç: BREAKER açılır, CB1–CB3 bırakılır (s.42)
      S.ars.km1 = false; S.ars.cb = 0; S.ars.seq = null; S.darbe.t0 = -1;
      return;
    }
    S.ars.km1 = true; S.ars.direncSure = 0;
    if (!S.mps.kapali || S.mps.acti) { bildir("BREAKER kapandı ama N-MPS açık: jeneratör şebekeye bağlanmadı.", "uyari"); return; }
    baglamaDarbesi();
  },
  arsStart() {
    if (!S.ars.km1) { bildir("START etkisiz: önce OPEN/CLOSE ile BREAKER kapatılmalı (s.41).", "uyari"); return; }
    if (S.ars.cb < 3 && !S.ars.seq) S.ars.seq = { t: 0 };
  },
  arsStop() { S.ars.seq = null; S.ars.cb = 0; S.ars.direncSure = 0; },
  prgReset() {
    if (!S.konv.alarm) return;
    if (bagli()) { bildir("Alarmı sıfırlamadan önce N-ARS OPEN/CLOSE ile jeneratörü ayırın (s.100).", "uyari"); return; }
    S.konv.alarm = null; S.konv.olSayac = 0; bildir("Konvertör alarmı sıfırlandı.");
  },
};

function kesBesleme() {
  S.ars.km1 = false; S.ars.cb = 0; S.ars.seq = null; S.darbe.t0 = -1;
  S.konv.alarm = null; S.konv.olSayac = 0;
}

function baglamaDarbesi() {
  const p = VERI.model && VERI.model.parametreler;
  if (!p) return;
  // Uyarılmamış makine bağlandığı an: kilitli rotor empedansı + seri direnç üzerinden darbe (eğitsel yaklaşım)
  const Vg = S.V_LL / Math.sqrt(3), R = Rseri() + p.R1 + p.R2, X = p.X1 + p.X2;
  const dn = Math.abs(S.n - ns());
  S.darbe = { I0: Vg / Math.hypot(R, X) * (1 + Math.min(1, dn / 100)), t0: S.t };
  if (S.n < 100) bildir("Makine dururken bağlandı: şebeke onu motor olarak yol verdi (büyük akım).", "kotu");
  else if (dn > AYAR.senk_tolerans) bildir(`Senkron dışı bağlama (Δn = ${fmt(dn)} rpm): tork ve akım darbesi!`, "uyari");
  else bildir("BREAKER kapandı: jeneratör dirençler üzerinden şebekede. Hemen START!");
}

/* ---------- şebekeye bağlı ve tahriksiz makinenin denge hızı (T_tahrik = 0) ---------- */
const motorlamaOnbellek = new Map();   // anahtar: gerilim|direnç|bank (gerilim değişince temizlenir)
function motorlamaHizi(p) {
  const key = S.V_LL + "|" + Rseri() + "|" + bankSayisi();
  if (!motorlamaOnbellek.has(key)) motorlamaOnbellek.set(key, motorlamaAra(p));
  return motorlamaOnbellek.get(key);
}
function motorlamaAra(p) {
  let a = 1300, b = 1500;
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    const r = MODEL.coz(p, { n: m, V_LL: S.V_LL, R_seri: Rseri(), bank: bankSayisi() });
    if (r.T_tahrik < 0) a = m; else b = m;     // T_tahrik < 0: makine sürtünmeden fazla tork üretiyor → denge daha yukarıda
  }
  return (a + b) / 2;
}

/* ---------- bir zaman adımı ---------- */
function step(dt) {
  S.t += dt;
  const p = VERI.model && VERI.model.parametreler;
  const bag = bagli();

  // N-ARS START dizisi: CB1 → CB2 → CB3
  if (S.ars.seq) {
    S.ars.seq.t += dt;
    const hedef = Math.min(3, 1 + Math.floor(S.ars.seq.t / AYAR.cb_aralik));
    if (hedef > S.ars.cb) S.ars.cb = hedef;
    if (S.ars.cb >= 3) { S.ars.seq = null; if (bag) bildir("CB1–CB3 kapandı: jeneratör doğrudan şebekede."); }
  }
  // Dirençlerin devrede kalma süresi (yalnız akım akarken)
  if (bag && S.ars.cb < 3) {
    const once = S.ars.direncSure;
    S.ars.direncSure += dt;
    if (once < AYAR.direnc_uyari && S.ars.direncSure >= AYAR.direnc_uyari) bildir("Yolverici dirençleri uzun süredir devrede: ısınıyor. START'a basın.", "uyari");
    if (once < AYAR.direnc_asiri && S.ars.direncSure >= AYAR.direnc_asiri) bildir("Yolverici dirençleri aşırı ısındı!", "kotu");
  } else if (S.ars.direncSure > 0) S.ars.direncSure = Math.max(0, S.ars.direncSure - dt * 0.5);

  // Mekanik hız
  const tahrik = tahrikCalisiyor();
  let hedefN, tau;
  if (tahrik) { hedefN = nRef(); tau = AYAR.tau_hiz; }
  else if (bag && p) { hedefN = motorlamaHizi(p); tau = AYAR.tau_motorlama; }
  else { hedefN = 0; tau = AYAR.tau_serbest; }
  S.n += (hedefN - S.n) * (1 - Math.exp(-dt / tau));
  if (S.n < 0.5 && hedefN === 0) S.n = 0;

  // Elektriksel çözüm
  let r = null;
  if (bag && p) {
    r = MODEL.coz(p, { n: Math.max(S.n, 1), V_LL: S.V_LL, R_seri: Rseri(), bank: bankSayisi() });
    if (S.darbe.t0 >= 0) {
      const ek = S.darbe.I0 * Math.exp(-(S.t - S.darbe.t0) / AYAR.tau_darbe);
      if (ek < 0.01) S.darbe.t0 = -1; else r.I_darbe = ek;
    }
  }
  S.out = r;
  if (S.en.run) {
    S.en.t += dt;
    if (r) { S.en.Wh += r.P_elek * dt / 3600; S.en.VArh += r.Q_in * dt / 3600; }
  }

  // N-EALD sayaçları: yalnız analizör beslemeliyken
  if (besleme() && S.mod.eald) {
    const a = r ? MODEL.analizor(r) : null;
    if (r) {
      const yon = r.P_in >= 0 ? S.eald.imp : S.eald.exp;        // import: şebekeden makineye
      yon.P += Math.abs(r.P_in) * dt / 3600; yon.Q += Math.abs(r.Q_in) * dt / 3600;
    }
    const v = a ? a.V_LN : 0, i = a ? a.I : 0, p = a ? a.P : 0, pf = a ? a.cos_phi : 0;
    const mm = S.eald.mm || (S.eald.mm = { vMin: Infinity, vMax: 0, iMax: 0, pMax: 0, pfMin: Infinity });
    if (a) { mm.vMin = Math.min(mm.vMin, v); mm.vMax = Math.max(mm.vMax, v); mm.iMax = Math.max(mm.iMax, i); mm.pMax = Math.max(mm.pMax, p); if (pf > 0.01) mm.pfMin = Math.min(mm.pfMin, pf); }
  }

  // N-MPS termik (ters zamanlı, birinci derece): ısı → (I/I_ayar)², eşik 1,05²
  const I = r ? r.I + (r.I_darbe || 0) : 0;
  S.mps.isi += ((I / S.mps.ayar) ** 2 - S.mps.isi) * (1 - Math.exp(-dt / AYAR.mps_tau));
  if (bag && S.mps.isi >= AYAR.mps_esik ** 2) {
    S.mps.acti = true; S.mps.kapali = false;
    bildir(`N-MPS açtı: akım ${fmt(I, 2)} A uzun süre ${fmt(S.mps.ayar, 1)} A ayarının üstünde kaldı. Jeneratör ayrıldı.`, "kotu");
  }

  // Konvertör aşırı yük (OL): bağlıyken çok düşük hız ya da tork sınırı
  if (tahrik && bag && r && (S.n < AYAR.ol_alt_rpm || Math.abs(r.tork_yuzde) > AYAR.ol_tork_yuzde)) {
    S.konv.olSayac += dt;
    if (S.konv.olSayac >= AYAR.ol_sure) {
      S.konv.alarm = "OL";
      bildir("Konvertör AŞIRI YÜK alarmı (OL): tahrik durdu, şebeke makineyi motorluyor. OPEN/CLOSE ile ayırın, sonra PRG/RESET.", "kotu");
    }
  } else S.konv.olSayac = Math.max(0, S.konv.olSayac - dt);
}

/* ---------- özet: arayüzün okuduğu tek nesne ---------- */
function ozet() {
  const r = S.out, a = r ? MODEL.analizor(r) : null;
  const wr = 2 * Math.PI * S.n / 60;
  const p = VERI.model && VERI.model.parametreler;
  // bağlı değilken tahrik yalnız sürtünmeyi karşılar
  const T = r ? r.T_tahrik : (tahrikCalisiyor() && S.n > 1 && p ? p.Tsur : 0);
  const s = (ns() - S.n) / ns();
  let mod = "Duruyor", modSinif = "";
  if (r) {
    if (r.s < -0.0007) { mod = "Senkronüstü"; modSinif = "gen"; }
    else if (r.s > 0.0007) { mod = "Senkronaltı"; modSinif = "mot"; }
    else { mod = "Senkron"; modSinif = "sync"; }
  } else if (S.n > 1) mod = "Ayrık · dönüyor";
  const Id = r && r.I_darbe ? r.I_darbe : 0;
  return {
    n: S.n, s, mod, modSinif, bagli: !!r,
    T, tork_yuzde: 100 * T / 10.16, P_mek: T * wr,
    V_LN: a ? a.V_LN : 0, V_LL: a ? a.V_LL : 0,
    I: a ? a.I + Id : 0, P: a ? a.P : 0, Q: a ? a.Q : 0, S: a ? a.S : 0, cos_phi: a ? a.cos_phi : 0,
    P_elek: r ? r.P_elek : 0,         // şebekeye verilen (jeneratör yönü +)
    Q_mak: r ? r.Q_mak : 0, Qc: r ? r.Qc : 0, Q_in: r ? r.Q_in : 0,
    bank: bankSayisi(), r,
  };
}

/* ---------- sıradaki adım ve etkin uyarılar (konsolda listelenir) ---------- */
/* Sıradaki adım: [metin, sahnedeki hedef öğenin aria-label başlangıcı] — rehber bu öğeyi vurgular */
function siradakiAdim() {
  const A = (m, h = null) => [m, h];
  if (S.ali.acil) return A("Acil stop basılı: mantarı tıklayarak serbest bırakın.", "Acil stop");
  if (!S.ali.termik) return A("N-ALI01: termik-manyetik şalteri kaldırın.", "Termik-manyetik");
  if (!S.ali.anahtar) return A("N-ALI01: anahtarı ON konumuna çevirin.", "Anahtar (ON/OFF)");
  const kapali = [["eald", "N-EALD"], ["car", "N-CAR19T3"], ["vvca", "N-VVCA2K"], ["ars", "N-ARS"]].filter(([k]) => !S.mod[k]).map(([, a]) => a);
  if (kapali.length) return A("Modüllerin kırmızı anahtarlarını açın: " + kapali.join(", ") + ".", kapali[0] + " kırmızı anahtar");
  if (S.mps.acti) return A("N-MPS açmış: soğuyunca komütatöre tıklayarak sıfırlayın.", "N-MPS komütatörü");
  if (!S.mps.kapali) return A("N-MPS: komütatörü kapatın (dikey); termik ayar 2,6 A.", "N-MPS komütatörü");
  if (S.konv.alarm) return bagli() ? A("Konvertör alarmda: önce N-ARS OPEN/CLOSE ile ayırın.", "N-ARS OPEN/CLOSE") : A("Konvertör alarmda: PRG/RESET'e basın.", "Konvertör PRG/RESET");
  if (!S.vvca.start) return A("N-VVCA2K: START/STOP anahtarını START yapın.", "START/STOP anahtarı");
  if (!S.ars.km1) {
    if (Math.abs(S.n - 1500) > 3 || Math.abs(nRef() - 1500) > 3) return A("Potansiyometreyle hızı 1500 rpm'ye (50 Hz) getirin.", "Hız potansiyometresi");
    return A("N-ARS: OPEN/CLOSE ile BREAKER'ı kapatın.", "N-ARS OPEN/CLOSE");
  }
  if (S.ars.cb < 3) return S.ars.seq ? A("CB1 → CB2 → CB3 kapanıyor…") : A("Hemen N-ARS START: dirençleri kısa devre edin.", "N-ARS START");
  if (S.n < 1501) return A("Hızı yavaşça artırın: senkronüstünde jeneratör şebekeye güç verir.", "Hız potansiyometresi");
  return A("Ölçüm alın; kondansatör kademelerini devreye alıp Q'yu gözleyin. Ayırma: STOP → OPEN/CLOSE → N-VVCA2K STOP.");
}
function etkinUyarilar() {
  const u = [];
  const o = S.out;
  if (S.ali.acil) u.push(["ACİL STOP basılı", "kotu"]);
  if (S.konv.alarm) u.push(["Konvertör alarmı: " + S.konv.alarm, "kotu"]);
  if (S.mps.acti) u.push(["N-MPS açtı (termik)", "kotu"]);
  if (bagli() && !tahrikCalisiyor()) u.push(["Tahrik yok: şebeke makineyi motorluyor", "uyari"]);
  if (bagli() && S.ars.cb < 3 && S.ars.direncSure > AYAR.direnc_uyari) u.push([`Yolverici dirençleri ${fmt(S.ars.direncSure)} saniyedir devrede`, S.ars.direncSure > AYAR.direnc_asiri ? "kotu" : "uyari"]);
  if (o && o.I > S.mps.ayar) u.push([`Akım ${fmt(o.I, 2)} A > termik ayar ${fmt(S.mps.ayar, 1)} A (ısı %${fmt(100 * S.mps.isi / AYAR.mps_esik ** 2)})`, "uyari"]);
  if (o && o.s > 0.0007) u.push(["Senkronaltı: makine şebekeden güç çekiyor", "uyari"]);
  if (o && o.Q_in < -1) u.push(["Aşırı kompanzasyon: şebekeye reaktif güç veriliyor", "uyari"]);
  return u;
}
