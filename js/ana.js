/* ana.js — arayüz bağlantıları, zaman döngüsü (1×/10×/60×), kronometre, tema, sekmeler.
   Yapı h2-dijital-ikiz'deki tick/step/animate döngüsünden uyarlandı. */
"use strict";

const $ = (s) => document.querySelector(s);

/* ---------- sayı biçimi (Türkçe: ondalık virgül) ---------- */
function fmt(x, d = 0) {
  if (x == null || !isFinite(x)) return "—";
  return x.toLocaleString("tr-TR", { minimumFractionDigits: d, maximumFractionDigits: d });
}
function mmss(t) {
  const s = Math.floor(t), m = Math.floor(s / 60);
  return (m < 100 ? String(m).padStart(2, "0") : m) + ":" + String(s % 60).padStart(2, "0");
}
function toast(msg, ms = 2600) {
  const e = $("#toast"); e.textContent = msg; e.classList.add("show");
  clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.remove("show"), ms);
}

/* ---------- simülasyon durumu (Aşama 2–3'te model ve durum makinesi eklenecek) ---------- */
const S = {
  t: 0,               // simülasyon zamanı (s)
  speed: 1,           // zaman hızı
  paused: false,
  V_LL: 380,          // şebeke L-L gerilimi
  sw: { run: false, t: 0 },
};
function step(dt) {
  S.t += dt;
  if (S.sw.run) S.sw.t += dt;
}

/* ---------- arayüz güncelleme ---------- */
function updateUi() {
  $("#simTime").textContent = mmss(S.t);
  $("#swTime").textContent = mmss(S.sw.t);
  $("#btnSw").textContent = S.sw.run ? "⏸ Durdur" : "▶ Başlat";
  const dot = $("#liveDot");
  dot.className = "live-dot " + (S.paused ? "wait" : "on");
  $("#liveTxt").textContent = S.paused ? "Duraklatıldı" : "Canlı";
}

/* ---------- sahne yer tutucu: modüllerin gerçek setteki sırası ---------- */
const MODULLER = [
  ["N-ALI01", "Güç kaynağı"],
  ["N-EALD", "Şebeke analizörü (PM135EH)"],
  ["N-CAR19T3", "Kondansatör bankı"],
  ["N-VVCA2K", "Hız kontrolörü"],
  ["N-ARS", "Dirençli yolverici"],
  ["N-MPS", "Motor koruma"],
];
(function modYerTutucu() {
  const g = $("#modYer"), NS = "http://www.w3.org/2000/svg", w = 210, gap = 13, x0 = 40;
  MODULLER.forEach(([ad, alt], i) => {
    const x = x0 + i * (w + gap);
    const r = document.createElementNS(NS, "rect");
    Object.entries({ class: "mod-box", x, y: 40, width: w, height: 380, rx: 8 }).forEach(([k, v]) => r.setAttribute(k, v));
    const t1 = document.createElementNS(NS, "text");
    Object.entries({ class: "mod-title", x: x + w / 2, y: 75, "text-anchor": "middle" }).forEach(([k, v]) => t1.setAttribute(k, v));
    t1.textContent = ad;
    const t2 = document.createElementNS(NS, "text");
    Object.entries({ class: "mod-sub", x: x + w / 2, y: 98, "text-anchor": "middle" }).forEach(([k, v]) => t2.setAttribute(k, v));
    t2.textContent = alt;
    g.append(r, t1, t2);
  });
})();

/* ---------- Model notları: kılavuz ölçüm tabloları (veri yüklemesini görmek için) ---------- */
function tablo(baslik, basliklar, satirlar) {
  const th = basliklar.map((h) => `<th>${h}</th>`).join("");
  const tr = satirlar.map((r) => "<tr>" + r.map((c) => `<td>${c}</td>`).join("") + "</tr>").join("");
  return `<div class="tbl-wrap"><table class="tbl"><caption>${baslik}</caption><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`;
}
function renderKilavuz() {
  const K = VERI.kilavuz, kutu = $("#kilavuzTablolar");
  if (!K) { kutu.innerHTML = '<p class="src warn">Kılavuz verisi bulunamadı (gömülü yedek de yok).</p>'; return; }
  const o = K.olcumler, s = o.senkronizasyon, a = o.senkronalti, v = o.verim;
  const H = ["n (rpm)", "Tork", "T (Nm)", "S (VA)", "P (W)", "Q (VAr)", "I (A)", "cos φ"];
  const satir = (r) => [fmt(r.n), "%" + fmt(r.tork_yuzde), fmt(r.T, 2), fmt(r.S), fmt(r.P), fmt(r.Q), fmt(r.I, 1), fmt(r.cos_phi, 2)];
  kutu.innerHTML =
    tablo(`${s.baslik} — s.${s.sayfa}`, ["n (rpm)", "R seri (Ω/faz)", "V_LN (V)", "I (A)", "P/faz (W)", "P toplam (W)"],
      [[fmt(s.n_rpm), fmt(s.R_seri_ohm), fmt(s.V_LN), s.I_A.map((x) => fmt(x, 2)).join("–"), s.P_faz_W.join("–"), "≈ " + fmt(s.P_toplam_W)]]) +
    tablo(`${o.kompanzasyon.baslik} — s.${o.kompanzasyon.sayfa}`, ["Bank", "S (VA)", "P (W)", "Q (VAr)", "I (A)", "cos φ"],
      o.kompanzasyon.satirlar.map((r) => [fmt(r.bank), fmt(r.S), fmt(r.P), fmt(r.Q), fmt(r.I, 1), fmt(r.cos_phi, 2)])) +
    tablo(`${o.senkronustu.baslik} — s.${o.senkronustu.sayfa}`, H, o.senkronustu.satirlar.map(satir)) +
    tablo(`${a.baslik} — s.${a.sayfa}`, H, [satir(a)]) +
    tablo(`${v.baslik} — s.${v.sayfa}`, [...H, "P_mek (W)", "Kayıp (W)"], [[...satir(v), fmt(v.P_mek_W), fmt(v.kayip_W)]]);
}
function renderKaynak() {
  const json = VERI.kaynak === "json";
  const txt = json ? "Veri kaynağı: veri/kilavuz_olcumleri.json" : "Veri kaynağı: gömülü yedek (JSON okunamadı)";
  [$("#veriKaynak"), $("#notKaynak")].forEach((e) => { e.textContent = txt; e.classList.toggle("warn", !json); });
}

/* ---------- sekmeler ---------- */
document.querySelectorAll(".tab").forEach((tb) => tb.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach((x) => {
    const on = x === tb; x.setAttribute("aria-selected", on);
    document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
  });
}));

/* ---------- menü: tema (seçim tarayıcıda saklanır) ---------- */
const TEMA_KEY = "ruzgarikiz-tema";
function curTheme() { const c = document.documentElement.getAttribute("data-theme"); return c || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); }
function syncMenu() {
  const th = curTheme();
  document.querySelectorAll("#themeSeg button").forEach((b) => { const on = b.dataset.th === th; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
}
function setMenu(open) { $("#menuPanel").hidden = !open; $("#btnMenu").setAttribute("aria-expanded", open); if (open) syncMenu(); }
try { const th = localStorage.getItem(TEMA_KEY); if (th === "light" || th === "dark") document.documentElement.setAttribute("data-theme", th); } catch (e) {}
$("#btnMenu").addEventListener("click", (e) => { e.stopPropagation(); setMenu($("#menuPanel").hidden); });
document.addEventListener("click", (e) => { if (!$("#menuPanel").hidden && !e.target.closest(".menu")) setMenu(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#menuPanel").hidden) { setMenu(false); $("#btnMenu").focus(); } });
$("#themeSeg").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b || b.dataset.th === curTheme()) return;
  document.documentElement.setAttribute("data-theme", b.dataset.th);
  try { localStorage.setItem(TEMA_KEY, b.dataset.th); } catch (e2) {}
  syncMenu();
});

/* ---------- konsol: zaman hızı, kronometre, şebeke gerilimi, Canlı ---------- */
$("#speedSeg").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  S.speed = +b.dataset.speed;
  document.querySelectorAll("#speedSeg button").forEach((x) => x.classList.toggle("on", x === b));
});
$("#vSeg").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  S.V_LL = +b.dataset.v;
  document.querySelectorAll("#vSeg button").forEach((x) => x.classList.toggle("on", x === b));
  toast("Şebeke gerilimi: " + S.V_LL + " V (L-L)");
});
$("#btnSw").addEventListener("click", () => { S.sw.run = !S.sw.run; updateUi(); });
$("#btnSwReset").addEventListener("click", () => { S.sw = { run: false, t: 0 }; updateUi(); });
$("#btnLive").addEventListener("click", () => { S.paused = !S.paused; updateUi(); toast(S.paused ? "Simülasyon duraklatıldı" : "Simülasyon sürüyor"); });
$("#btnHelp").addEventListener("click", () => {
  $("#tb1").click();
  $("#tp1").scrollIntoView({ behavior: "smooth", block: "start" });
  toast("Adım adım rehber Aşama 7'de eklenecek.");
});

/* ---------- döngü ---------- */
let last = performance.now(), uiAcc = 0;
function tick(rdt) {
  if (!S.paused) {
    const simDt = rdt * S.speed;
    const n = Math.max(1, Math.ceil(simDt / 0.05)), h = simDt / n;   // 50 ms'lik alt adımlar
    for (let i = 0; i < n; i++) step(h);
  }
  uiAcc += rdt;
  if (uiAcc > 0.2) { uiAcc = 0; updateUi(); }
}
function frame(now) {
  const rdt = Math.min(0.1, (now - last) / 1000); last = now;
  tick(rdt);
  requestAnimationFrame(frame);
}

window.__ikiz = { S, VERI, step, tick };

renderKilavuz(); renderKaynak(); updateUi();
veriYukle().then(() => { renderKilavuz(); renderKaynak(); });
requestAnimationFrame(frame);
