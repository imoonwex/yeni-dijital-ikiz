/* sahne.js — deney rafı (SVG): üstte panel modülleri, altta motor-jeneratör grubu.
   Butonlar gerçek setteki gibi tıklanır; klavyede Tab ile gezilir, Enter/Boşluk ile basılır.
   N-EALD ve konvertör ekranları burada basit gösterimdir; sayfa/buton gezintisi Aşama 4'te. */
"use strict";

const SVGNS = "http://www.w3.org/2000/svg";
const R = {};   // güncellenecek öğelere başvurular

function el(tag, attrs = {}, parent, text) {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}
// Tıklanabilir grup: fare, dokunma ve klavye
function tikla(g, etiket, fn) {
  g.classList.add("s-btn");
  g.setAttribute("role", "button");
  g.setAttribute("tabindex", "0");
  g.setAttribute("aria-label", etiket);
  el("title", {}, g, etiket);
  g.addEventListener("click", (e) => { e.preventDefault(); fn(e); sahneTepki(); });
  g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(e); sahneTepki(); } });
  return g;
}
const sahneTepki = () => { if (typeof updateUi === "function") updateUi(); };

/* ---------- ortak parçalar ---------- */
const MX = (i) => 40 + i * 223, MY = 40, MW = 210, MH = 380;
function modulCerceve(i, ad, alt) {
  const g = el("g", { class: "modul" }, R.ust);
  const x = MX(i);
  el("rect", { class: "mod-box", x, y: MY, width: MW, height: MH, rx: 8 }, g);
  el("rect", { class: "mod-band", x, y: MY, width: MW, height: 48, rx: 8 }, g);
  el("text", { class: "mod-title", x: x + MW / 2, y: MY + 22, "text-anchor": "middle" }, g, ad);
  el("text", { class: "mod-sub", x: x + MW / 2, y: MY + 40, "text-anchor": "middle" }, g, alt);
  return { g, x, y: MY };
}
function led(g, x, y, etiket, renk = "g") {
  const c = el("circle", { class: "led", cx: x, cy: y, r: 7, "data-renk": renk }, g);
  if (etiket) el("text", { class: "s-lbl", x, y: y + 22, "text-anchor": "middle" }, g, etiket);
  return c;
}
function ledYak(c, on) { c.classList.toggle("on-" + c.dataset.renk, !!on); }
// kırmızı modül anahtarı (rocker)
function kirmiziAnahtar(m, ad, etiket) {
  const g = el("g", {}, m.g), x = m.x + MW - 62, y = MY + 60;
  el("rect", { class: "rocker-yuva", x, y, width: 46, height: 28, rx: 4 }, g);
  const t = el("rect", { class: "rocker", x: x + 4, y: y + 4, width: 38, height: 20, rx: 3 }, g);
  el("text", { class: "s-lbl", x: x - 6, y: y + 19, "text-anchor": "end" }, g, "ON/OFF");
  tikla(g, etiket + " kırmızı anahtar", () => EYLEM.modul(ad));
  return t;
}
function dugme(g, x, y, w, h, metin, sinif, etiket, fn) {
  const b = el("g", {}, g);
  el("rect", { class: "dugme " + sinif, x, y, width: w, height: h, rx: 5 }, b);
  el("text", { class: "dugme-txt", x: x + w / 2, y: y + h / 2 + 5, "text-anchor": "middle" }, b, metin);
  return tikla(b, etiket, fn);
}

/* ---------- sahneyi kur ---------- */
function sahneKur() {
  const svg = $("#sahneSvg");
  svg.innerHTML = "";
  R.rack = el("rect", { class: "rack", x: 20, y: 20, width: 1360, height: 420, rx: 10 }, svg);
  R.ust = el("g", {}, svg);
  modAli(); modEald(); modCar(); modVvca(); modArs(); modMps();
  tezgah(el("g", {}, svg));
  sahneYerlesim();
  DAR_EKRAN.addEventListener("change", sahneYerlesim);
}

/* ---------- yerleşim: geniş ekran (yan yana) / telefon (2 sütun, alt alta) ---------- */
const DAR_EKRAN = matchMedia("(max-width: 760px)");
function sahneYerlesim() {
  const svg = $("#sahneSvg"), dar = DAR_EKRAN.matches;
  const moduller = [...R.ust.querySelectorAll(":scope > g.modul")];
  const gizle = (e, g) => e.setAttribute("display", g ? "none" : "inline");
  if (!dar) {
    // üstteki boşluk (y < 0) sol üstteki tam ekran düğmesi için
    svg.setAttribute("viewBox", "0 -40 1400 860");
    moduller.forEach((g) => g.removeAttribute("transform"));
    R.motorG.removeAttribute("transform"); R.konvG.removeAttribute("transform");
    Object.entries({ x: 20, y: 20, width: 1360, height: 420 }).forEach(([k, v]) => R.rack.setAttribute(k, v));
    gizle(R.benchGenis, false); gizle(R.benchM, true); gizle(R.benchK, true);
    return;
  }
  // 2 sütun × 3 satır modül; altında motor grubu (ölçekli) ve konvertör + güç akışı
  const W = 470, satir = 395;
  moduller.forEach((g, i) => {
    const c = i % 2, r = Math.floor(i / 2);
    g.setAttribute("transform", `translate(${20 + c * 230 - MX(i)} ${20 + r * satir - MY})`);
  });
  Object.entries({ x: 10, y: 10, width: W - 20, height: 3 * satir + 5 }).forEach(([k, v]) => R.rack.setAttribute(k, v));
  const s = (W - 20) / 950, yM = 3 * satir + 30;
  R.motorG.setAttribute("transform", `translate(${10 - 30 * s} ${yM - 470 * s}) scale(${s})`);
  const yK = yM + 330 * s + 15;
  R.konvG.setAttribute("transform", `translate(${(W - 385) / 2 - 980} ${yK - 505})`);
  gizle(R.benchGenis, true); gizle(R.benchM, false); gizle(R.benchK, false);
  svg.setAttribute("viewBox", `0 -44 ${W} ${yK + 300 + 10 + 44}`);
}

function modAli() {
  const m = modulCerceve(0, "N-ALI01", "Güç kaynağı · 3×400 V / 230 V");
  const x = m.x;
  R.aliLed = led(m.g, x + 30, MY + 80, "Besleme", "r");
  // termik-manyetik şalter (16 A, 6 kA) + kaçak akım (30 mA)
  const t = el("g", {}, m.g);
  el("rect", { class: "mcb", x: x + 70, y: MY + 62, width: 54, height: 74, rx: 4 }, t);
  R.mcbKol = el("rect", { class: "mcb-kol", x: x + 86, y: MY + 72, width: 22, height: 26, rx: 3 }, t);
  el("text", { class: "s-lbl", x: x + 97, y: MY + 152, "text-anchor": "middle" }, t, "16 A · 30 mA");
  tikla(t, "Termik-manyetik şalter", () => EYLEM.aliTermik());
  // anahtar
  const k = el("g", {}, m.g);
  el("circle", { class: "kilit", cx: x + 170, cy: MY + 100, r: 22 }, k);
  R.anahtar = el("rect", { class: "kilit-anahtar", x: x + 166, y: MY + 82, width: 8, height: 36, rx: 3 }, k);
  el("text", { class: "s-lbl", x: x + 147, y: MY + 140, "text-anchor": "middle" }, k, "OFF");
  el("text", { class: "s-lbl", x: x + 193, y: MY + 140, "text-anchor": "middle" }, k, "ON");
  tikla(k, "Anahtar (ON/OFF)", () => EYLEM.anahtar());
  // acil stop
  const a = el("g", {}, m.g);
  el("circle", { class: "acil-taban", cx: x + 105, cy: MY + 245, r: 52 }, a);
  R.acil = el("circle", { class: "acil", cx: x + 105, cy: MY + 245, r: 36 }, a);
  R.acilTxt = el("text", { class: "acil-txt", x: x + 105, y: MY + 250, "text-anchor": "middle" }, a, "ACİL STOP");
  tikla(a, "Acil stop mantarı", () => EYLEM.acilStop());
  R.cikisLed = led(m.g, x + 40, MY + 330, "Çıkışlar aktif", "g");
  ["L1", "L2", "L3", "N"].forEach((f, j) => {
    el("circle", { class: "soket", cx: x + 100 + j * 28, cy: MY + 330, r: 8 }, m.g);
    el("text", { class: "s-lbl", x: x + 100 + j * 28, y: MY + 355, "text-anchor": "middle" }, m.g, f);
  });
}

function modEald() {
  const m = modulCerceve(1, "N-EALD", "Şebeke analizörü · PM135EH");
  const x = m.x;
  R.ealdSw = kirmiziAnahtar(m, "eald", "N-EALD");
  // yük çubuğu (CT'ye göre tam yük yüzdesi) LCD'nin solunda dikey
  el("rect", { class: "bar-yuva", x: x + 10, y: MY + 98, width: 10, height: 156, rx: 3 }, m.g);
  R.yukBar = el("rect", { class: "bar-dolu", x: x + 10, y: MY + 254, width: 10, height: 0, rx: 3 }, m.g);
  el("text", { class: "s-lbl", x: x + 15, y: MY + 270, "text-anchor": "middle" }, m.g, "%");
  R.lcdKutu = { x: x + 26, y: MY + 96, w: MW - 36, h: 160 };
  el("rect", { class: "lcd", x: R.lcdKutu.x - 2, y: R.lcdKutu.y - 2, width: R.lcdKutu.w + 4, height: R.lcdKutu.h + 4, rx: 4 }, m.g);
  R.lcdG = el("g", { class: "lcd-g" }, m.g);
  [["ESC", "ESC/MENU"], ["▼", "Aşağı (önceki ekran)"], ["▲", "Yukarı (sonraki ekran)"], ["⇥", "TAB (sonraki grup)"], ["↵", "ENTER"]].forEach(([t, e], j) => {
    dugme(m.g, x + 14 + j * 37, MY + 272, 33, 28, t, "gri kucuk", "N-EALD " + e, () => ealdTus(t));
  });
  // üç faz akım şeridi (ikize özgü gösterge: analizör hangi sayfada olursa olsun akımlar görünür)
  el("rect", { class: "lcd", x: x + 12, y: MY + 308, width: MW - 24, height: 34, rx: 4 }, m.g);
  R.fazI = [0, 1, 2].map((k) => {
    const cx = x + 12 + (MW - 24) * (k + 0.5) / 3;
    el("text", { class: "lcd-txt mini", x: cx, y: MY + 320, "text-anchor": "middle" }, m.g, "I" + (k + 1) + " (A)");
    return el("text", { class: "lcd-txt faz-i", x: cx, y: MY + 337, "text-anchor": "middle" }, m.g, "");
  });
  el("text", { class: "s-lbl", x: x + MW / 2, y: MY + 360, "text-anchor": "middle" }, m.g, "CT 10/5 · 10 A sigorta");
}

function modCar() {
  const m = modulCerceve(2, "N-CAR19T3", "Kondansatör bankı · 3 × (3×7 µF)");
  const x = m.x;
  R.carSw = kirmiziAnahtar(m, "car", "N-CAR19T3");
  R.bank = [0, 1, 2].map((i) => {
    const y = MY + 120 + i * 78, g = el("g", {}, m.g);
    el("rect", { class: "toggle-yuva", x: x + 18, y, width: 30, height: 48, rx: 4 }, g);
    const kol = el("rect", { class: "toggle-kol", x: x + 22, y: y + 26, width: 22, height: 18, rx: 3 }, g);
    tikla(g, `Kondansatör kademesi ${i + 1}`, () => EYLEM.bank(i));
    const l = led(m.g, x + 70, y + 24, null, "y");
    // kondansatör sembolü
    el("path", { class: "kond", d: `M${x + 95} ${y + 24} h22 M${x + 117} ${y + 10} v28 M${x + 125} ${y + 10} v28 M${x + 125} ${y + 24} h22` }, m.g);
    el("text", { class: "s-lbl", x: x + 160, y: y + 20 }, m.g, `Kademe ${i + 1}`);
    el("text", { class: "s-lbl", x: x + 160, y: y + 36 }, m.g, "3×7 µF");
    return { kol, l, y };
  });
  R.qcTxt = el("text", { class: "s-val", x: x + MW / 2, y: MY + 362, "text-anchor": "middle" }, m.g, "Qc 0 VAr");
}

function modVvca() {
  const m = modulCerceve(3, "N-VVCA2K", "Hız kontrolörü · 2 kW");
  const x = m.x;
  R.vvcaSw = kirmiziAnahtar(m, "vvca", "N-VVCA2K");
  // START/STOP döner anahtar
  const s = el("g", {}, m.g);
  el("circle", { class: "doner", cx: x + 50, cy: MY + 120, r: 24 }, s);
  R.startKol = el("rect", { class: "doner-kol", x: x + 46, y: MY + 98, width: 8, height: 44, rx: 3 }, s);
  el("text", { class: "s-lbl", x: x + 18, y: MY + 162, "text-anchor": "middle" }, s, "STOP");
  el("text", { class: "s-lbl", x: x + 86, y: MY + 162, "text-anchor": "middle" }, s, "START");
  tikla(s, "START/STOP anahtarı", () => EYLEM.vvcaStart());
  // potansiyometre
  const cx = x + 105, cy = MY + 250, r = 46;
  const p = el("g", {}, m.g);
  for (let i = 0; i <= 10; i++) {   // ölçek: −135° … +135°
    const a = (-135 + 27 * i - 90) * Math.PI / 180;
    el("line", { class: "pot-cizgi", x1: cx + (r + 6) * Math.cos(a), y1: cy + (r + 6) * Math.sin(a), x2: cx + (r + 13) * Math.cos(a), y2: cy + (r + 13) * Math.sin(a) }, p);
  }
  el("circle", { class: "pot", cx, cy, r }, p);
  R.potIbre = el("line", { class: "pot-ibre", x1: cx, y1: cy, x2: cx, y2: cy - r + 8 }, p);
  tikla(p, "Hız potansiyometresi: sürükleyin, tekerlekle ±1 rpm (Shift ±10), ok tuşları", () => {});
  p.addEventListener("wheel", (e) => { e.preventDefault(); EYLEM.potRpm((e.deltaY < 0 ? 1 : -1) * (e.shiftKey ? 10 : 1)); sahneTepki(); }, { passive: false });
  p.addEventListener("keydown", (e) => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (d) { e.preventDefault(); EYLEM.potRpm(d * (e.shiftKey ? 10 : 1)); sahneTepki(); }
  });
  // sürükleme: yukarı/sağa = artır (1 px ≈ 2 rpm)
  let surukle = null;
  p.addEventListener("pointerdown", (e) => { surukle = { x: e.clientX, y: e.clientY, v: nRef() }; p.setPointerCapture(e.pointerId); });
  p.addEventListener("pointermove", (e) => {
    if (!surukle) return;
    const d = (e.clientX - surukle.x) - (e.clientY - surukle.y);
    EYLEM.pot((surukle.v + d * 2) / AYAR.pot_max); sahneTepki();
  });
  ["pointerup", "pointercancel"].forEach((t) => p.addEventListener(t, () => { surukle = null; }));
  // ince ayar
  dugme(m.g, x + 14, MY + 314, 40, 24, "−10", "gri kucuk", "Hız −10 rpm", () => EYLEM.potRpm(-10));
  dugme(m.g, x + 58, MY + 314, 34, 24, "−1", "gri kucuk", "Hız −1 rpm", () => EYLEM.potRpm(-1));
  dugme(m.g, x + 118, MY + 314, 34, 24, "+1", "gri kucuk", "Hız +1 rpm", () => EYLEM.potRpm(1));
  dugme(m.g, x + 156, MY + 314, 40, 24, "+10", "gri kucuk", "Hız +10 rpm", () => EYLEM.potRpm(10));
  // doğrudan hız girişi (ikize özgü kolaylık): rpm yazıp Enter ya da Ayarla
  const fo = el("foreignObject", { x: x + 8, y: MY + 343, width: MW - 16, height: 32 }, m.g);
  fo.innerHTML = `<form xmlns="http://www.w3.org/1999/xhtml" class="hiz-giris sahne-hiz" autocomplete="off">
    <input type="text" inputmode="numeric" aria-label="Hedef hız (rpm)" placeholder="rpm"/><span>rpm</span><button type="submit">Ayarla</button></form>`;
  hizGirisBagla(fo.querySelector("form"));
  R.hizKutu = fo.querySelector("input");
}

function modArs() {
  const m = modulCerceve(4, "N-ARS", "Dirençli yolverici · 3×33 Ω/faz");
  const x = m.x;
  R.arsSw = kirmiziAnahtar(m, "ars", "N-ARS");
  R.arsLed = ["BREAKER", "CB1", "CB2", "CB3"].map((t, j) => led(m.g, x + 30 + j * 50, MY + 122, t, "g"));
  // dirençler: 3 kademe (satır) × 3 faz (sütun)
  R.direnc = [0, 1, 2].map((k) => [0, 1, 2].map((f) =>
    el("rect", { class: "direnc", x: x + 40 + f * 52, y: MY + 180 + k * 24, width: 36, height: 14, rx: 2 }, m.g)));
  ["L1", "L2", "L3"].forEach((f, j) => el("text", { class: "s-lbl", x: x + 58 + j * 52, y: MY + 174, "text-anchor": "middle" }, m.g, f));
  [0, 1, 2].forEach((k) => el("text", { class: "s-lbl", x: x + 16, y: MY + 192 + k * 24 }, m.g, "R" + (k + 1)));
  dugme(m.g, x + 12, MY + 262, 84, 34, "OPEN/CLOSE", "siyah", "N-ARS OPEN/CLOSE (BREAKER)", () => EYLEM.arsOpenClose());
  dugme(m.g, x + 104, MY + 262, 46, 34, "START", "yesil", "N-ARS START", () => EYLEM.arsStart());
  dugme(m.g, x + 156, MY + 262, 42, 34, "STOP", "kirmizi", "N-ARS STOP", () => EYLEM.arsStop());
  R.arsTxt = el("text", { class: "s-val", x: x + MW / 2, y: MY + 330, "text-anchor": "middle" }, m.g, "");
  el("text", { class: "s-lbl", x: x + MW / 2, y: MY + 360, "text-anchor": "middle" }, m.g, "3×5 A sigorta");
}

function modMps() {
  const m = modulCerceve(5, "N-MPS", "Motor koruma (termik)");
  const x = m.x;
  const k = el("g", {}, m.g);
  el("circle", { class: "doner", cx: x + 105, cy: MY + 112, r: 30 }, k);
  R.mpsKol = el("rect", { class: "doner-kol", x: x + 100, y: MY + 84, width: 10, height: 56, rx: 4 }, k);
  el("text", { class: "s-lbl", x: x + 155, y: MY + 117 }, k, "I / 0");
  tikla(k, "N-MPS komütatörü (dikey = kapalı)", () => EYLEM.mpsKomutator());
  // sarı ayar tekerleği
  el("circle", { class: "teker", cx: x + 105, cy: MY + 210, r: 34 }, m.g);
  R.mpsAyar = el("text", { class: "teker-txt", x: x + 105, y: MY + 216, "text-anchor": "middle" }, m.g, "2,6 A");
  el("text", { class: "s-lbl", x: x + 105, y: MY + 262, "text-anchor": "middle" }, m.g, "Termik ayar 1,6–2,6 A");
  dugme(m.g, x + 22, MY + 192, 34, 34, "−", "gri", "Termik ayar −0,1 A", () => EYLEM.mpsAyar(-0.1));
  dugme(m.g, x + 154, MY + 192, 34, 34, "+", "gri", "Termik ayar +0,1 A", () => EYLEM.mpsAyar(0.1));
  el("text", { class: "s-lbl", x: x + 14, y: MY + 298 }, m.g, "Isı");
  el("rect", { class: "bar-yuva", x: x + 44, y: MY + 288, width: MW - 58, height: 12, rx: 3 }, m.g);
  R.mpsBar = el("rect", { class: "bar-dolu", x: x + 44, y: MY + 288, width: 0, height: 12, rx: 3 }, m.g);
  R.mpsTxt = el("text", { class: "s-val", x: x + MW / 2, y: MY + 340, "text-anchor": "middle" }, m.g, "");
}

/* ---------- tezgâh: rüzgâr, tahrik motoru, kaplin, jeneratör, konvertör ekranı, güç akışı ---------- */
function tezgah(kok) {
  // Masaüstünde tek tezgâh; telefonda motor kısmı ve konvertör kısmı ayrı çerçevelerle alt alta dizilir (sahneYerlesim)
  R.benchGenis = el("rect", { class: "bench", x: 30, y: 470, width: 1340, height: 330, rx: 12 }, kok);
  const mg = R.motorG = el("g", {}, kok), kg = R.konvG = el("g", {}, kok);
  R.benchM = el("rect", { class: "bench", x: 30, y: 470, width: 950, height: 330, rx: 12, display: "none" }, mg);
  R.benchK = el("rect", { class: "bench", x: 980, y: 505, width: 385, height: 300, rx: 12, display: "none" }, kg);
  el("text", { class: "mod-title", x: 620, y: 500, "text-anchor": "middle" }, mg, "N-GMG1.25K3PH · Motor-jeneratör grubu");
  // rüzgâr okları ve türbin rotoru
  R.ruzgar = el("g", { class: "ruzgar" }, mg);
  R.oklar = [];
  for (let i = 0; i < 9; i++) {
    const y = 530 + i * 28;
    R.oklar.push({ e: el("path", { class: "ruzgar-ok", d: "M0 0 h34 l-7 -5 M34 0 l-7 5" }, R.ruzgar), y, faz: (i * 0.37) % 1 });
  }
  R.rotor = el("g", {}, mg);
  for (let i = 0; i < 3; i++) el("path", { class: "kanat", d: "M0 -6 L-7 -62 Q0 -70 7 -62 L0 -6 Z", transform: `rotate(${i * 120})` }, R.rotor);
  el("circle", { class: "gobek", r: 9 }, R.rotor);
  R.rotor.setAttribute("transform", "translate(190 640)");
  el("text", { class: "s-lbl", x: 140, y: 780, "text-anchor": "middle" }, mg, "Rüzgâr (simüle) ∝ hız");

  // makine gövdeleri
  const govde = (x, w, ad, alt) => {
    el("rect", { class: "govde", x, y: 568, width: w, height: 124, rx: 14 }, mg);
    for (let i = 1; i < 9; i++) el("line", { class: "kanatcik", x1: x + i * w / 9, y1: 574, x2: x + i * w / 9, y2: 686 }, mg);
    el("rect", { class: "klemens", x: x + w / 2 - 28, y: 548, width: 56, height: 22, rx: 3 }, mg);
    el("text", { class: "s-lbl kalin", x: x + w / 2, y: 720, "text-anchor": "middle" }, mg, ad);
    el("text", { class: "s-lbl", x: x + w / 2, y: 740, "text-anchor": "middle" }, mg, alt);
  };
  govde(290, 230, "Tahrik motoru 1,5 kW", "türbin simülatörü · 1410 rpm · 10,16 Nm");
  govde(700, 230, "İndüksiyon jeneratörü 1,1 kW", "sincap kafesli · p = 2 · ns = 1500 rpm");
  // mil ve kaplin (dönen bantlar)
  el("rect", { class: "mil", x: 520, y: 618, width: 180, height: 24 }, mg);
  const clip = el("clipPath", { id: "kaplinKes" }, mg);
  el("rect", { x: 585, y: 598, width: 50, height: 64, rx: 6 }, clip);
  el("rect", { class: "kaplin", x: 585, y: 598, width: 50, height: 64, rx: 6 }, mg);
  R.bantlar = el("g", {}, el("g", { "clip-path": "url(#kaplinKes)" }, mg));
  for (let i = 0; i < 4; i++) el("rect", { class: "bant", x: 585, y: 598 + i * 32, width: 50, height: 9 }, R.bantlar);
  el("text", { class: "s-lbl", x: 610, y: 690, "text-anchor": "middle" }, mg, "kaplin");
  R.hizTxt = el("text", { class: "s-val", x: 610, y: 590, "text-anchor": "middle" }, mg, "");

  // konvertör ekranı (pleksi panel)
  el("rect", { class: "pleksi", x: 990, y: 520, width: 360, height: 128, rx: 8 }, kg);
  el("text", { class: "s-lbl", x: 1006, y: 540 }, kg, "Frekans konvertörü");
  el("rect", { class: "yedi-seg-zemin", x: 1004, y: 550, width: 150, height: 56, rx: 4 }, kg);
  R.konvTxt = el("text", { class: "yedi-seg", x: 1146, y: 593, "text-anchor": "end" }, kg, "");
  // birim LED'leri gerçek tuş takımındaki gibi: Hz, A, kW; r/min = Hz ve A birlikte yanar
  R.konvLed = {};
  [["Hz", 556], ["r/min", 571], ["A", 586], ["m/min", 601], ["kW", 616]].forEach(([b, y]) => {
    if (["Hz", "A", "kW"].includes(b)) R.konvLed[b] = el("rect", { class: "birim-led", x: 1160, y: y - 7, width: 8, height: 6, rx: 1 }, kg);
    el("text", { class: "s-lbl kucuk", x: 1172, y }, kg, b);
  });
  dugme(kg, 1216, 548, 62, 28, "PRG/RESET", "gri kucuk", "Konvertör PRG/RESET (alarmı sıfırla)", () => EYLEM.prgReset());
  dugme(kg, 1216, 582, 62, 28, "FUNC/DATA", "gri kucuk", "Konvertör FUNC/DATA (sonraki parametre)", () => konvTus("FUNC"));
  dugme(kg, 1284, 548, 56, 28, "RUN", "yesil kucuk", "Konvertör RUN", () => konvTus("RUN"));
  dugme(kg, 1284, 582, 56, 28, "STOP", "kirmizi kucuk", "Konvertör STOP", () => konvTus("STOP"));
  R.konvRun = led(kg, 1296, 622, null, "g");
  el("text", { class: "s-lbl kucuk", x: 1306, y: 626 }, kg, "RUN");
  R.konvAlarm = led(kg, 1232, 622, null, "r");
  el("text", { class: "s-lbl kucuk", x: 1242, y: 626 }, kg, "ALARM");
  R.konvBirim = el("text", { class: "s-lbl", x: 1004, y: 626 }, kg, "");

  // güç akışı şeması
  const gy = 712;
  el("text", { class: "s-lbl kalin", x: 1000, y: gy - 30 }, kg, "Güç akışı");
  el("text", { class: "s-lbl kalin", x: 1010, y: gy + 5, "text-anchor": "middle" }, kg, "Jen.");
  el("text", { class: "s-lbl kalin", x: 1330, y: gy + 5, "text-anchor": "middle" }, kg, "Şebeke");
  el("text", { class: "s-lbl kalin", x: 1170, y: gy + 78, "text-anchor": "middle" }, kg, "Kondansatör");
  R.akP = el("line", { class: "akis p", x1: 1040, y1: gy - 10, x2: 1295, y2: gy - 10 }, kg);
  R.akQ = el("line", { class: "akis q", x1: 1040, y1: gy + 10, x2: 1295, y2: gy + 10 }, kg);
  R.akC = el("line", { class: "akis c", x1: 1170, y1: gy + 60, x2: 1170, y2: gy + 18 }, kg);
  R.akPt = el("text", { class: "s-val p", x: 1170, y: gy - 20, "text-anchor": "middle" }, kg, "");
  R.akQt = el("text", { class: "s-val q", x: 1182, y: gy + 38, "text-anchor": "start" }, kg, "");
  R.akCt = el("text", { class: "s-val c", x: 1110, y: gy + 50, "text-anchor": "middle" }, kg, "");
  // ok başları
  const defs = el("defs", {}, kg);
  [["okP", "p"], ["okQ", "q"], ["okC", "c"]].forEach(([id, s]) => {
    const mk = el("marker", { id, viewBox: "0 0 10 10", refX: 6, refY: 5, markerWidth: 4, markerHeight: 4, orient: "auto-start-reverse" }, defs);
    el("path", { class: "ok-bas " + s, d: "M0 0 L10 5 L0 10 Z" }, mk);
  });
}

/* ---------- durum → görünüm ---------- */
function okAyarla(cizgi, deger, olcek, ileri, geri) {
  const w = Math.abs(deger) < 1 ? 0 : 2 + 12 * Math.min(1, Math.abs(deger) / olcek);
  cizgi.style.strokeWidth = w;
  cizgi.style.opacity = w ? 1 : 0.15;
  cizgi.setAttribute("marker-end", w && deger > 0 ? ileri : "");
  cizgi.setAttribute("marker-start", w && deger < 0 ? geri : "");
}
function sahneGuncelle(o) {
  const bes = besleme();
  // N-ALI01
  ledYak(R.aliLed, S.ali.termik);
  R.mcbKol.setAttribute("y", S.ali.termik ? MY + 72 : MY + 102);
  R.anahtar.setAttribute("transform", S.ali.anahtar ? `rotate(90 ${MX(0) + 170} ${MY + 100})` : "");
  R.acil.setAttribute("r", S.ali.acil ? 30 : 36);
  R.acil.classList.toggle("basili", S.ali.acil);
  R.acilTxt.textContent = S.ali.acil ? "BASILI" : "ACİL STOP";
  ledYak(R.cikisLed, bes);
  // kırmızı anahtarlar
  [[R.ealdSw, "eald"], [R.carSw, "car"], [R.vvcaSw, "vvca"], [R.arsSw, "ars"]].forEach(([e, k]) => e.classList.toggle("on", S.mod[k] && bes));
  [[R.ealdSw, "eald"], [R.carSw, "car"], [R.vvcaSw, "vvca"], [R.arsSw, "ars"]].forEach(([e, k]) => e.classList.toggle("acik", S.mod[k]));
  // N-EALD (basit gösterim; sayfalar Aşama 4'te)
  const ekran = bes && S.mod.eald;
  ealdCiz(ekran, o);
  const yuk = ekran ? Math.min(1, o.I / 10) : 0;                // tam yük = CT primeri 10 A
  R.yukBar.setAttribute("height", 156 * yuk); R.yukBar.setAttribute("y", MY + 254 - 156 * yuk);
  // N-CAR19T3
  R.bank.forEach((b, i) => {
    b.kol.setAttribute("y", S.car[i] ? b.y + 4 : b.y + 26);
    ledYak(b.l, S.car[i] && bes && S.mod.car);
  });
  R.qcTxt.textContent = "Qc " + fmt(o.Qc) + " VAr";
  // N-VVCA2K
  R.startKol.setAttribute("transform", S.vvca.start ? `rotate(60 ${MX(3) + 50} ${MY + 120})` : `rotate(-60 ${MX(3) + 50} ${MY + 120})`);
  R.potIbre.setAttribute("transform", `rotate(${-135 + 270 * S.vvca.pot} ${MX(3) + 105} ${MY + 250})`);
  if (document.activeElement !== R.hizKutu) R.hizKutu.value = Math.round(nRef());
  // üç faz akım şeridi: dengeli model, üç faz eşit
  R.fazI.forEach((t) => { t.textContent = ekran && o.bagli ? fmt(o.I, 2) : "—"; });
  // N-ARS
  ledYak(R.arsLed[0], S.ars.km1 && bes && S.mod.ars);
  [1, 2, 3].forEach((k) => ledYak(R.arsLed[k], S.ars.cb >= k && S.ars.km1 && bes));
  const akim = o.bagli && S.ars.cb < 3;
  R.direnc.forEach((satir, k) => satir.forEach((d) => {
    const devrede = S.ars.cb <= k;
    d.classList.toggle("kisa", !devrede);
    d.classList.toggle("sicak", devrede && akim);
    d.style.opacity = devrede && akim ? 0.6 + 0.4 * Math.min(1, S.ars.direncSure / AYAR.direnc_asiri) : "";
  }));
  R.arsTxt.textContent = S.ars.km1 ? `Seri R = ${Rseri()} Ω/faz` : "BREAKER açık";
  // N-MPS
  R.mpsKol.setAttribute("transform", S.mps.kapali ? "" : `rotate(90 ${MX(5) + 105} ${MY + 112})`);
  R.mpsAyar.textContent = fmt(S.mps.ayar, 1) + " A";
  const isiOran = Math.min(1, S.mps.isi / AYAR.mps_esik ** 2);
  R.mpsBar.setAttribute("width", (MW - 58) * isiOran);
  R.mpsBar.classList.toggle("sicak", isiOran > 0.9);
  R.mpsTxt.textContent = S.mps.acti ? "AÇTI!" : S.mps.kapali ? "Kapalı devre" : "Açık";
  R.mpsTxt.classList.toggle("kotu", S.mps.acti);
  // konvertör ekranı (FUNC/DATA sayfaları Aşama 4'te)
  const konvVar = bes && S.mod.vvca;
  konvCiz(konvVar, o);
  ledYak(R.konvAlarm, konvVar && !!S.konv.alarm);
  ledYak(R.konvRun, tahrikCalisiyor());
  R.hizTxt.textContent = fmt(o.n) + " rpm";
  // güç akışı (jeneratör → şebeke pozitif)
  okAyarla(R.akP, o.P_elek, 1100, "url(#okP)", "url(#okP)");
  okAyarla(R.akQ, -o.Q_in, 1500, "url(#okQ)", "url(#okQ)");   // −Q_in > 0: şebekeye reaktif verilir
  okAyarla(R.akC, o.Qc, 1100, "url(#okC)", "url(#okC)");
  R.akPt.textContent = o.bagli ? `P ${fmt(o.P_elek)} W` : "";
  R.akQt.textContent = o.bagli ? `Q şebeke ${fmt(-o.Q_in)} VAr` : "";
  R.akCt.textContent = o.bagli && o.Qc > 1 ? `Qc ${fmt(o.Qc)} VAr` : "";
}

/* ---------- her karede: dönen rotor, kaplin bantları, rüzgâr okları ---------- */
let animFaz = 0, ruzgarFaz = 0;
function sahneAnim(rdt) {
  const azHareket = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const oran = S.n / 1500;
  if (!azHareket) {
    animFaz += rdt * oran * 0.9;          // görsel dönüş (gerçek hızla değil; stroboskop etkisini önlemek için)
    ruzgarFaz += rdt * oran * 0.6;
  }
  R.rotor.setAttribute("transform", `translate(190 640) rotate(${(animFaz * 360) % 360})`);
  R.bantlar.setAttribute("transform", `translate(0 ${-((animFaz * 4 * 32) % 32)})`);
  R.oklar.forEach((k, i) => {
    const gor = i < Math.round(9 * Math.min(1, oran));
    const x = 50 + ((k.faz + ruzgarFaz) % 1) * 180;
    k.e.setAttribute("transform", `translate(${x} ${k.y})`);
    k.e.style.opacity = gor ? 0.35 + 0.55 * Math.min(1, oran) : 0;
  });
}
