// Eşdeğer devre parametrelerini kılavuz ölçümlerine oturtur (en küçük kareler, Nelder–Mead).
// Kullanım (proje klasöründe):  node araclar/model_oturt.js
// Girdi: veri/kilavuz_olcumleri.json   Çıktı: veri/model.json (+ ekrana karşılaştırma tablosu)
// Sonra: node araclar/gomulu_guncelle.js  (gömülü yedeği güncellemek için)
"use strict";
const fs = require("fs");
const path = require("path");
const MODEL = require("../js/model.js");

const kok = path.join(__dirname, "..");
const K = JSON.parse(fs.readFileSync(path.join(kok, "veri/kilavuz_olcumleri.json"), "utf8"));
const O = K.olcumler;
const V_CAL = +(process.argv[2] || K.sebeke.V_LL_varsayilan);   // kalibrasyon gerilimi (L-L)

/* ---------- parametreler (log uzayında aranır) ---------- */
const AD = ["R1", "X1", "R2", "Xm0", "E0", "k", "Rfe", "Tsur"];
const BIRIM = { R1: "Ω", X1: "Ω", R2: "Ω", Xm0: "Ω", E0: "V", k: "", Rfe: "Ω", Tsur: "Nm" };
const ACIKLAMA = {
  R1: "stator sargı direnci (faz başına)",
  X1: "stator kaçak reaktansı (X2' = X1 varsayıldı)",
  R2: "rotor direnci, statora indirgenmiş (R2')",
  Xm0: "doymamış mıknatıslanma reaktansı",
  E0: "doyma eğrisinin dirsek gerilimi (faz)",
  k: "doyma eğrisinin dikliği",
  Rfe: "demir kaybı eşdeğer direnci",
  Tsur: "sürtünme + vantilasyon torku (tahrik motoru kayıpları dahil)",
};
const BASLANGIC = { R1: 8, X1: 8, R2: 6, Xm0: 220, E0: 200, k: 6, Rfe: 1500, Tsur: 0.4 };
const SINIR = { R1: [1, 30], X1: [1, 40], R2: [1, 30], Xm0: [60, 2000], E0: [80, 400], k: [1.5, 20], Rfe: [200, 20000], Tsur: [0.02, 3] };

function ac(x) {   // log vektörü → parametre nesnesi (sınırlara kırpılır)
  const p = {};
  AD.forEach((a, i) => { p[a] = Math.min(SINIR[a][1], Math.max(SINIR[a][0], Math.exp(x[i]))); });
  p.X2 = p.X1;
  return p;
}

/* ---------- hedef noktalar ---------- */
// her hedef: {ad, w (nokta ağırlığı), hesap(p) → {büyüklük: [model, ölçüm, ölçek, ağırlık]}}
const ort = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const HEDEF = [];

{ const s = O.senkronizasyon;
  HEDEF.push({ ad: `Senkronizasyon ${s.n_rpm} rpm, ${s.R_seri_ohm} Ω`, w: 1, hesap(p) {
    const r = MODEL.coz(p, { n: s.n_rpm, V_LL: V_CAL, R_seri: s.R_seri_ohm, bank: 0 }), a = MODEL.analizor(r);
    return { V_LN: [a.V_LN, s.V_LN, s.V_LN, 1], I: [a.I, ort(s.I_A), ort(s.I_A), 1], P: [a.P, s.P_toplam_W, 100, 0.3] };
  } }); }

function calismaNoktasi(ad, m, w) {
  return { ad, w, hesap(p) {
    const r = MODEL.coz(p, { n: m.n, V_LL: V_CAL, R_seri: 0, bank: 0 }), a = MODEL.analizor(r);
    return {
      P: [a.P, m.P, Math.max(Math.abs(m.P), 200), 1],
      Q: [a.Q, m.Q, Math.abs(m.Q), 1],
      I: [a.I, m.I, m.I, 0.5],           // akım 0,1 A çözünürlükle okunmuş
      T: [r.T_tahrik, m.T, Math.max(Math.abs(m.T), 2), 0.5],   // tork % tahrik motorunun tahmini
    };
  } };
}
O.senkronustu.satirlar.forEach((m) => HEDEF.push(calismaNoktasi(`Senkronüstü ${m.n} rpm (test ${m.test})`, m, 1)));
HEDEF.push(calismaNoktasi(`Verim ${O.verim.n} rpm (test ${O.verim.test})`, O.verim, 1));
// 1490 rpm: P = 307 W tahrik motoru/konvertör etkilerini de içeriyor olabilir → düşük ağırlık
HEDEF.push(calismaNoktasi(`Senkronaltı ${O.senkronalti.n} rpm`, O.senkronalti, 0.2));

O.kompanzasyon.satirlar.forEach((m) => HEDEF.push({ ad: `Kompanzasyon ${m.bank} bank, P = ${m.P} W`, w: 1, hesap(p) {
  const o = { V_LL: V_CAL, R_seri: 0, bank: m.bank };
  const n = MODEL.hizBul(p, m.P, o);
  const r = MODEL.coz(p, Object.assign(o, { n })), a = MODEL.analizor(r);
  return { Q: [a.Q, m.Q, Math.abs(m.Q), 1], I: [a.I, m.I, m.I, 0.5], n: [n, null] };
} }));

/* ---------- amaç fonksiyonu ---------- */
function maliyet(x) {
  const p = ac(x);
  let J = 0;
  for (const h of HEDEF) {
    const b = h.hesap(p);
    for (const k in b) {
      const [mo, ol, olcek, w] = b[k];
      if (ol == null) continue;
      const e = (mo - ol) / olcek;
      if (!isFinite(e)) return 1e9;
      J += h.w * w * e * e;
    }
  }
  return J;
}

/* ---------- Nelder–Mead ---------- */
function nelderMead(f, x0, adim = 0.3, iter = 4000) {
  const n = x0.length;
  let P = [x0.slice()];
  for (let i = 0; i < n; i++) { const x = x0.slice(); x[i] += adim; P.push(x); }
  let F = P.map(f);
  for (let it = 0; it < iter; it++) {
    const sira = F.map((v, i) => i).sort((a, b) => F[a] - F[b]);
    P = sira.map((i) => P[i]); F = sira.map((i) => F[i]);
    if (Math.abs(F[n] - F[0]) < 1e-12 * (1 + Math.abs(F[0]))) break;
    const m = new Array(n).fill(0);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) m[j] += P[i][j] / n;
    const yol = (t) => m.map((v, j) => v + t * (P[n][j] - v));
    const xr = yol(-1), fr = f(xr);
    if (fr < F[0]) { const xe = yol(-2), fe = f(xe); if (fe < fr) { P[n] = xe; F[n] = fe; } else { P[n] = xr; F[n] = fr; } }
    else if (fr < F[n - 1]) { P[n] = xr; F[n] = fr; }
    else {
      const xc = fr < F[n] ? yol(-0.5) : yol(0.5), fc = f(xc);
      if (fc < Math.min(fr, F[n])) { P[n] = xc; F[n] = fc; }
      else { for (let i = 1; i <= n; i++) { P[i] = P[i].map((v, j) => P[0][j] + 0.5 * (v - P[0][j])); F[i] = f(P[i]); } }
    }
  }
  return { x: P[0], f: F[0] };
}

let x = AD.map((a) => Math.log(BASLANGIC[a]));
let en = { x, f: maliyet(x) };
for (let tur = 0; tur < 8; tur++) {                     // yeniden başlatmalar: yerel minimumdan kurtulmak için
  const r = nelderMead(maliyet, en.x, tur === 0 ? 0.5 : 0.15);
  if (r.f < en.f - 1e-10) en = r; else if (tur > 2) break;
}
const p = ac(en.x);

/* ---------- sonuç tablosu ---------- */
const BB = { V_LN: "V", I: "A", P: "W", Q: "VAr", T: "Nm", n: "rpm" };
const satirlar = [];
for (const h of HEDEF) {
  const b = h.hesap(p);
  for (const k in b) {
    const [mo, ol] = b[k];
    satirlar.push({ nokta: h.ad, agirlik: h.w, buyukluk: k, birim: BB[k], olcum: ol, model: +mo.toFixed(3),
      hata_yuzde: ol == null ? null : +(100 * (mo - ol) / Math.abs(ol)).toFixed(1) });
  }
}
console.log(`\nKalibrasyon gerilimi: ${V_CAL} V (L-L)   amaç = ${en.f.toFixed(4)}\n`);
console.log("Parametreler:");
AD.forEach((a) => console.log(`  ${a.padEnd(5)} = ${p[a].toFixed(3).padStart(9)} ${BIRIM[a].padEnd(3)}  ${ACIKLAMA[a]}`));
console.log("\nÖlçüm – model karşılaştırması:");
console.log("  " + "Nokta".padEnd(44) + "Büyük.".padEnd(7) + "Ölçüm".padStart(9) + "Model".padStart(10) + "Hata %".padStart(9));
for (const r of satirlar) {
  console.log("  " + r.nokta.padEnd(44) + r.buyukluk.padEnd(7) + (r.olcum == null ? "—" : String(r.olcum)).padStart(9) +
    r.model.toFixed(r.buyukluk === "I" || r.buyukluk === "T" ? 2 : 0).padStart(10) + (r.hata_yuzde == null ? "" : r.hata_yuzde.toFixed(1)).padStart(9));
}
// enerji dengesi denetimi (1578 rpm): P_mek = P_elek + kayıplar
{ const r = MODEL.coz(p, { n: 1578, V_LL: V_CAL, R_seri: 0, bank: 0 }); const k = r.kayip;
  const fark = r.P_mek - (r.P_elek + k.cu1 + k.cu2 + k.fe + k.sur + k.seri);
  console.log(`\nEnerji dengesi 1578 rpm: P_mek ${r.P_mek.toFixed(1)} W = P_elek ${r.P_elek.toFixed(1)} + Cu1 ${k.cu1.toFixed(1)} + Cu2 ${k.cu2.toFixed(1)} + Fe ${k.fe.toFixed(1)} + sürt ${k.sur.toFixed(1)}  (fark ${fark.toExponential(1)} W)`);
  console.log(`η = ${(100 * r.P_elek / r.P_mek).toFixed(1)} %`); }

const cikti = {
  surum: 1,
  olusturma: new Date().toISOString().slice(0, 10),
  aciklama: "araclar/model_oturt.js ile kilavuz_olcumleri.json'a oturtuldu. Elle değiştirmeyin; betiği yeniden çalıştırın.",
  V_LL_kalibrasyon: V_CAL,
  amac: +en.f.toFixed(5),
  parametreler: Object.fromEntries([...AD.map((a) => [a, +p[a].toPrecision(5)]), ["X2", +p.X2.toPrecision(5)]]),
  birimler: BIRIM,
  aciklamalar: ACIKLAMA,
  arama_sinirlari: SINIR,
  // arama sınırına dayanan parametreler: kılavuz verisi bunları belirleyemiyor
  sinirda: AD.filter((a) => Math.abs(Math.log(p[a] / SINIR[a][0])) < 0.01 || Math.abs(Math.log(p[a] / SINIR[a][1])) < 0.01),
  karsilastirma: satirlar,
};
fs.writeFileSync(path.join(kok, "veri/model.json"), JSON.stringify(cikti, null, 2) + "\n", "utf8");
console.log("\nyazıldı: veri/model.json");
