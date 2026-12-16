/* ekranlar.js — N-EALD (SATEC PM135EH) ve frekans konvertörü ekran emülatörleri.
   PM135EH gezintisi N-EALD kılavuzu Şekil 6'ya göre: TAB → sonraki grup, ▲ → sonraki ekran, ▼ → önceki ekran,
   ESC/MENU → ana menü (MEASUREMENTS / BASIC SETTINGS / DEVICE SETUP), ENTER → seç.
   Ekran yazıları gerçek cihazdaki gibi İngilizcedir. Model ideal sinüs kabul eder: THD ve dengesizlik 0.
   Konvertör: FUNC/DATA ile hız → akım → güç → tork → gerilim → yük faktörü (AEL-WPPI kılavuzu Şekil 59–64). */
"use strict";

/* ===================== PM135EH ===================== */
const EALD_GRUPLAR = [
  { ad: "Voltages", ekr: ["V L-L", "V L-N", "THD", "Ue", "Hz", "Phase"] },
  { ad: "Currents", ekr: ["Amps", "THD", "Unbalance"] },
  { ad: "Powers", ekr: ["Total", "L1", "L2", "L3"] },
  { ad: "Min/Max", ekr: ["V L-N", "Amps", "P", "PF"] },
  { ad: "Energy", ekr: ["Import", "Export"] },
  { ad: "Phasor", ekr: [""] },
  { ad: "Waveform", ekr: ["L1", "L2", "L3"] },
  { ad: "Basic Settings", ekr: ["Page1", "Page2"] },
  { ad: "Device Info", ekr: ["Info"] },
];
const EALD_MENU = ["MEASUREMENTS", "BASIC SETTINGS", "DEVICE SETUP"];

function ealdTus(t) {
  const E = S.eald;
  if (!(besleme() && S.mod.eald)) { toast("N-EALD kapalı: besleme ve kırmızı anahtar gerekli."); return; }
  if (E.menu) {                                   // ana menü ya da alt sayfa
    if (E.menu.alt) { if (t === "ESC") E.menu.alt = null; return; }
    if (t === "▲") E.menu.i = (E.menu.i + EALD_MENU.length - 1) % EALD_MENU.length;
    else if (t === "▼") E.menu.i = (E.menu.i + 1) % EALD_MENU.length;
    else if (t === "↵") {
      if (E.menu.i === 0) E.menu = null;
      else if (E.menu.i === 1) { E.menu = null; E.grup = 7; E.ekran = 0; }
      else E.menu.alt = "setup";
    } else if (t === "ESC") E.menu = null;
    return;
  }
  const G = EALD_GRUPLAR[E.grup];
  if (t === "⇥") { E.grup = (E.grup + 1) % EALD_GRUPLAR.length; E.ekran = 0; }
  else if (t === "▲") E.ekran = (E.ekran + 1) % G.ekr.length;
  else if (t === "▼") E.ekran = (E.ekran + G.ekr.length - 1) % G.ekr.length;
  else if (t === "ESC") E.menu = { i: 0, alt: null };
  else if (t === "↵" && G.ad === "Min/Max") { E.mm = null; toast("Min/Max kayıtları sıfırlandı."); }
}

// LCD çizim yardımcıları (R.lcdKutu içine)
function lcdMetin(x, y, t, ek = {}) { return el("text", Object.assign({ class: "lcd-txt", x, y }, ek), R.lcdG, t); }
function ealdCiz(acik, o) {
  const g = R.lcdG, K = R.lcdKutu;
  g.innerHTML = "";
  g.classList.toggle("kapali", !acik);
  if (!acik) return;
  const x0 = K.x, y0 = K.y, w = K.w, h = K.h, sag = x0 + w - 4;
  const E = S.eald, r = S.out;
  const a = r ? MODEL.analizor(r) : { V_LN: 0, V_LL: 0, I: 0, P: 0, Q: 0, S: 0, cos_phi: 0 };
  const ust = (sol, orta) => {
    el("rect", { class: "lcd-bar", x: x0, y: y0, width: w, height: 17 }, g);
    lcdMetin(x0 + 4, y0 + 13, sol, { class: "lcd-txt ters kucuk" });
    lcdMetin(sag, y0 + 13, orta, { class: "lcd-txt ters kucuk", "text-anchor": "end" });
  };
  const alt = () => {
    el("line", { class: "lcd-cizgi", x1: x0, y1: y0 + h - 16, x2: x0 + w, y2: y0 + h - 16 }, g);
    const saat = new Date(S.t * 1000).toISOString().slice(11, 19);
    const yon = !r || a.I < 0.02 ? "" : r.P_in < 0 ? "◀" : "▶";      // güç akış yönü: ◀ export (şebekeye)
    lcdMetin(x0 + 3, y0 + h - 4, saat + " NORM", { class: "lcd-txt kucuk" });
    lcdMetin(sag, y0 + h - 4, (a.V_LN > 5 ? "123 " : "") + yon, { class: "lcd-txt kucuk", "text-anchor": "end" });
  };
  // satır: etiket solda, değer + birim sağda
  const satir = (i, n, etiket, deger, birim, buyuk) => {
    const y = y0 + 17 + (h - 33) * (i + 0.5) / n + (buyuk ? 8 : 5);
    lcdMetin(x0 + 5, y, etiket, { class: "lcd-txt " + (buyuk ? "" : "orta") });
    lcdMetin(sag - 30, y, deger, { class: "lcd-txt " + (buyuk ? "buyuk" : "orta"), "text-anchor": "end" });
    lcdMetin(sag, y, birim, { class: "lcd-txt kucuk", "text-anchor": "end" });
  };
  const d = (v, k) => (Math.abs(v) < 1e-9 ? 0 : v).toFixed(k);   // cihaz noktayla yazar

  if (E.menu) {
    ust("MENU", E.menu.alt ? "DEVICE SETUP" : "");
    if (E.menu.alt) {
      ["Programmed by", "EDIBON.", "Do not modify:", "settings would", "be lost.", "ESC = back"].forEach((t, i) => lcdMetin(x0 + 6, y0 + 36 + i * 19, t, { class: "lcd-txt orta" }));
    } else EALD_MENU.forEach((t, i) => {
      const y = y0 + 44 + i * 30;
      if (i === E.menu.i) el("rect", { class: "lcd-bar", x: x0 + 3, y: y - 16, width: w - 6, height: 22 }, g);
      lcdMetin(x0 + 10, y, t, { class: "lcd-txt orta" + (i === E.menu.i ? " ters" : "") });
    });
    alt(); return;
  }

  const G = EALD_GRUPLAR[E.grup], ekr = G.ekr[E.ekran];
  ust(G.ad, ekr);
  const V = a.V_LN, VL = a.V_LL, I = a.I, P = a.P, Q = a.Q, Sv = a.S, PF = a.cos_phi;
  const pfTur = !r || I < 0.02 ? "" : r.Q_in >= 0 ? "LAG" : "LEAD";   // makine reaktif çekiyorsa endüktif (LAG)
  const kW = (x) => d(x / 1000, 3);
  switch (G.ad + "/" + ekr) {
    case "Voltages/V L-L": ["V12", "V23", "V31"].forEach((e, i) => satir(i, 3, e, d(VL, 1), "V", true)); break;
    case "Voltages/V L-N": ["V1", "V2", "V3"].forEach((e, i) => satir(i, 3, e, d(V, 1), "V", true)); break;
    case "Voltages/THD": ["V1", "V2", "V3"].forEach((e, i) => satir(i, 3, e, d(0, 1), "%THD", true)); break;
    case "Voltages/Ue": satir(0, 1, "V Unb", d(0, 1), "%", true); break;
    case "Voltages/Hz": satir(0, 1, "Freq", V > 5 ? d(50, 2) : "0.00", "Hz", true); break;
    case "Voltages/Phase": ["V1", "V2", "V3"].forEach((e, i) => satir(i, 3, e, V > 5 ? d([0, -120, 120][i], 0) : "0", "°", true)); break;
    case "Currents/Amps": ["I1", "I2", "I3"].forEach((e, i) => satir(i, 3, e, d(I, 3), "A", true)); break;
    case "Currents/THD": ["I1", "I2", "I3"].forEach((e, i) => satir(i, 3, e, d(0, 1), "%THD", true)); break;
    case "Currents/Unbalance": satir(0, 1, "I Unb", d(0, 1), "%", true); break;
    case "Powers/Total":
      satir(0, 4, "P", kW(P), "kW"); satir(1, 4, "Q", kW(Q), "kvar"); satir(2, 4, "S", kW(Sv), "kVA"); satir(3, 4, "PF", d(PF, 3), pfTur); break;
    case "Powers/L1": case "Powers/L2": case "Powers/L3":
      satir(0, 4, "P", kW(P / 3), "kW"); satir(1, 4, "Q", kW(Q / 3), "kvar"); satir(2, 4, "S", kW(Sv / 3), "kVA"); satir(3, 4, "PF", d(PF, 3), pfTur); break;
    case "Min/Max/V L-N": { const m = E.mm; satir(0, 2, "Min", m && isFinite(m.vMin) ? d(m.vMin, 1) : "-", "V"); satir(1, 2, "Max", m ? d(m.vMax, 1) : "-", "V"); break; }
    case "Min/Max/Amps": satir(0, 1, "Max", E.mm ? d(E.mm.iMax, 3) : "-", "A", true); break;
    case "Min/Max/P": satir(0, 1, "Max", E.mm ? kW(E.mm.pMax) : "-", "kW", true); break;
    case "Min/Max/PF": satir(0, 1, "Min", E.mm && isFinite(E.mm.pfMin) ? d(E.mm.pfMin, 3) : "-", "", true); break;
    case "Energy/Import": case "Energy/Export": {
      const e = ekr === "Import" ? E.imp : E.exp;
      satir(0, 2, "kWh", d(e.P / 1000, 3), ""); satir(1, 2, "kvarh", d(e.Q / 1000, 3), ""); break;
    }
    case "Phasor/": fazorCiz(g, x0, y0 + 17, w, h - 33, r, a); break;
    case "Waveform/L1": case "Waveform/L2": case "Waveform/L3": dalgaCiz(g, x0, y0 + 17, w, h - 33, r, a, +ekr[1] - 1); break;
    case "Basic Settings/Page1":
      satir(0, 4, "Wiring", "4LN3", ""); satir(1, 4, "PT Ratio", "1", ""); satir(2, 4, "PT Mult", "X1", ""); satir(3, 4, "CT Prim", "10", "A"); break;
    case "Basic Settings/Page2":
      satir(0, 3, "Nom Freq", "50", "Hz"); satir(1, 3, "P Dmd", "15", "min"); satir(2, 3, "V/I Dmd", "900", "s"); break;
    case "Device Info/Info":
      lcdMetin(x0 + 6, y0 + 50, "SATEC PM135EH", { class: "lcd-txt orta" });
      lcdMetin(x0 + 6, y0 + 74, "N-EALD module", { class: "lcd-txt orta" });
      lcdMetin(x0 + 6, y0 + 98, "Edibon setup", { class: "lcd-txt orta" }); break;
  }
  alt();
}

// Fazör: V1–V3 ve I1–I3 (I, V'ye göre yük yönü açısıyla; ölçek en büyük değere göre)
function fazorCiz(g, x, y, w, h, r, a) {
  const cx = x + w / 2, cy = y + h / 2, R0 = Math.min(w, h) / 2 - 8;
  el("circle", { class: "lcd-cizgi", cx, cy, r: R0, fill: "none" }, g);
  if (!r || a.V_LN < 5) { lcdMetin(cx, cy + 4, "no signal", { class: "lcd-txt kucuk", "text-anchor": "middle" }); return; }
  const phi = Math.atan2(r.Q_in, r.P_in);                       // akım, gerilimden phi kadar geride (yük yönü)
  const ok = (ang, uz, cls, et) => {
    const ex = cx + uz * Math.cos(ang), ey = cy - uz * Math.sin(ang);
    el("line", { class: "lcd-fazor " + cls, x1: cx, y1: cy, x2: ex, y2: ey }, g);
    lcdMetin(ex + 4 * Math.cos(ang) - 6, ey - 4 * Math.sin(ang) + 4, et, { class: "lcd-txt mini" });
  };
  const iUz = R0 * 0.75 * Math.min(1, a.I / 3);                 // akım ölçeği: 3 A = %75 yarıçap
  [0, -120, 120].forEach((d0, k) => {
    const v = d0 * Math.PI / 180 + Math.PI / 2;                 // V1 yukarıda
    ok(v, R0, "v", "V" + (k + 1));
    if (a.I > 0.02) ok(v - phi, iUz, "i", "I" + (k + 1));
  });
}
// Dalga şekli: fazın gerilimi ve akımı, iki periyot
function dalgaCiz(g, x, y, w, h, r, a, faz) {
  const cy = y + h / 2;
  el("line", { class: "lcd-cizgi", x1: x + 2, y1: cy, x2: x + w - 2, y2: cy }, g);
  if (!r || a.V_LN < 5) return;
  const phi = Math.atan2(r.Q_in, r.P_in), kay = -faz * 2 * Math.PI / 3;
  const yol = (genlik, gec) => {
    let d = "";
    for (let i = 0; i <= 80; i++) { const t = i / 80 * 4 * Math.PI; d += (i ? "L" : "M") + (x + 2 + (w - 4) * i / 80).toFixed(1) + " " + (cy - genlik * Math.sin(t + kay - gec)).toFixed(1); }
    return d;
  };
  el("path", { class: "lcd-dalga", d: yol(h * 0.42, 0) }, g);
  if (a.I > 0.02) el("path", { class: "lcd-dalga i", d: yol(h * 0.42 * Math.min(1, a.I / 3), phi) }, g);
  lcdMetin(x + 4, y + 11, "V", { class: "lcd-txt mini" });
  lcdMetin(x + 16, y + 11, "- - I", { class: "lcd-txt mini" });
}

/* ===================== Frekans konvertörü ===================== */
const KONV_SAYFA = ["hız", "akım", "güç", "tork", "gerilim", "yük"];
const KONV_AD = { "hız": "Hız (r/min)", "akım": "Motor akımı (A)", "güç": "Aktif güç (kW)", "tork": "Tork (% / 10,16 Nm)", "gerilim": "Besleme gerilimi (V)", "yük": "Yük faktörü (%)" };
let TAHRIK = null;
function konvTus(t) {
  if (!(besleme() && S.mod.vvca)) { toast("Konvertör beslemesiz."); return; }
  if (t === "FUNC") S.konv.sayfa = (S.konv.sayfa + 1) % KONV_SAYFA.length;
  else toast("Tahrik N-VVCA2K'nın START/STOP anahtarı ve potansiyometresiyle kumanda edilir (konvertör tuş takımı devre dışı).");
}
function konvCiz(acik, o) {
  const ledler = { Hz: false, A: false, kW: false };
  let metin = "", ad = "";
  if (acik) {
    if (!TAHRIK && VERI.kilavuz) TAHRIK = MODEL.tahrikKur(VERI.kilavuz);
    const calisiyor = tahrikCalisiyor();
    const t = MODEL.tahrik(TAHRIK, calisiyor ? o.P_mek : 0, calisiyor ? o.n : 0);
    S.konv.son = t;                                               // grafikler/tablolar için
    const sayfa = KONV_SAYFA[S.konv.sayfa];
    ad = KONV_AD[sayfa];
    if (S.konv.alarm) { metin = Math.floor(S.t * 2) % 2 ? "OL" : ""; ad = "Aşırı yük alarmı — PRG/RESET"; }
    else switch (sayfa) {
      case "hız": metin = String(Math.round(calisiyor ? o.n : 0)); ledler.Hz = ledler.A = true; break;
      case "akım": metin = t.I.toFixed(2); ledler.A = true; break;
      case "güç": metin = t.P_in < 0 ? "-" + (-t.P_in / 1000).toFixed(2) : (t.P_in / 1000).toFixed(2); ledler.kW = true; break;
      case "tork": metin = String(Math.round(calisiyor ? o.tork_yuzde : 0)); break;
      case "gerilim": metin = Math.round(t.V) + "U"; break;
      case "yük": metin = Math.round(Math.max(0, t.yuk)) + "L"; break;
    }
  }
  R.konvTxt.textContent = metin;
  R.konvBirim.textContent = ad;
  for (const k in R.konvLed) R.konvLed[k].classList.toggle("on", ledler[k]);
}
