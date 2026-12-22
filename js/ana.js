/* ana.js — arayüz bağlantıları, zaman döngüsü (1×/10×/60×), enerji ölçümü, duraklat, tema, sekmeler.
   Yapı h2-dijital-ikiz'deki tick/step/animate döngüsünden uyarlandı. */
"use strict";

/* Durum (S), adım (step) ve eylemler js/durum.js'de; sahne js/sahne.js'de. */

/* ---------- arayüz güncelleme ---------- */
let sonUyari = "";
function updateUi() {
  $("#simTime").textContent = mmss(S.t);
  $("#enSure").textContent = mmss(S.en.t);
  $("#enP").textContent = fmt(S.en.Wh, 1) + " Wh";
  $("#enQ").textContent = fmt(S.en.VArh, 1) + " VArh";
  $("#enOrt").textContent = S.en.t > 0.5 ? fmt(S.en.Wh * 3600 / S.en.t) + " W" : "— W";
  $("#btnEn").textContent = S.en.run ? "⏸ Durdur" : "▶ Başlat";
  // Duraklat/Sürdür: nokta simülasyonun durumunu gösterir (yeşil çalışıyor, sarı duraklatıldı, kırmızı alarm)
  const alarm = S.konv.alarm || S.mps.acti || S.ali.acil;
  $("#liveDot").className = "live-dot " + (S.paused ? "wait" : alarm ? "err" : "on");
  $("#liveTxt").textContent = S.paused ? "▶ Sürdür" : "⏸ Duraklat";
  $("#btnLive").setAttribute("aria-pressed", S.paused);
  $("#btnLive").title = (S.paused ? "Simülasyon duraklatıldı. Sürdürmek için tıklayın." : "Simülasyon çalışıyor" + (alarm ? " (alarm var)" : "") + ". Duraklatmak için tıklayın.");

  const o = ozet();
  // anlık özet şeridi
  $("#sN").textContent = fmt(o.n) + " rpm";
  $("#sS").textContent = "s = " + (o.n > 1 ? fmtIsaret(100 * o.s, 2) + " %" : "—") + " · " + fmt(o.n / 30, 1) + " Hz";
  const m = $("#sMode"); m.textContent = o.mod; m.className = "mode-tag " + o.modSinif;
  $("#sPm").textContent = fmt(o.P_mek) + " W";
  $("#sT").textContent = "T = " + fmt(o.T, 2) + " Nm · %" + fmt(o.tork_yuzde);
  $("#sP").textContent = "P " + fmt(o.P) + " W";
  $("#sQS").textContent = "Q " + fmt(o.Q) + " VAr · S " + fmt(o.S) + " VA";
  $("#sI").textContent = fmt(o.I, 2) + " A";
  $("#sPf").textContent = "cos φ = " + fmt(o.cos_phi, 2) + " · V " + fmt(o.V_LL) + " V";
  $("#sQc").textContent = fmt(o.Qc) + " VAr";
  $("#sBank").textContent = o.bank + " / 3 kademe";
  $("#sPg").textContent = "P " + fmt(o.P_elek) + " W";
  $("#sQg").textContent = "Q " + fmt(-o.Q_in || 0) + " VAr" + (o.bagli ? (o.Q_in > 0 ? " (şebekeden)" : " (şebekeye)") : "");

  // uyarılar ve sıradaki adım
  const u = etkinUyarilar(), adim = siradakiAdim();
  const html = u.map(([t, c]) => `<li class="${c === "kotu" ? "bad" : "warn"}">${t}</li>`).join("") + `<li class="ok"><b>Sıradaki adım:</b> ${adim[0]}</li>`;
  if (html !== sonUyari) { $("#alerts").innerHTML = html; sonUyari = html; }

  sahneGuncelle(o);
  rehberGuncelle(adim);
  olcumPanelGuncelle(o);
  grafikGuncelle(o); verimGuncelle(o);
  while (S.olay.length) { const b = S.olay.shift(); toast(b.metin, b.tur === "bilgi" ? 2600 : 4500); }
}

/* ---------- sekmeler ---------- */
document.querySelectorAll(".tab").forEach((tb) => tb.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach((x) => {
    const on = x === tb; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1;
    document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
  });
  if (tb.id === "tb2") grafikGoster();
  if (tb.id === "tb4") verimGoster();
}));

// Klavye: ← → Home End ile sekmeler arasında gezinme (WAI-ARIA sekme deseni)
const SEKMELER = [...document.querySelectorAll(".tab")];
SEKMELER.forEach((t, i) => { t.tabIndex = t.getAttribute("aria-selected") === "true" ? 0 : -1;
  t.addEventListener("keydown", (e) => {
    const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: SEKMELER.length - 1 }[e.key];
    if (j == null) return;
    e.preventDefault(); const h = SEKMELER[(j + SEKMELER.length) % SEKMELER.length]; h.click(); h.focus();
  });
});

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
  grafikTema(); verimTema();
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
  motorlamaOnbellek.clear();
  toast("Şebeke gerilimi: " + S.V_LL + " V (L-L)");
  grafikGoster(); verimGoster();
});
$("#btnEn").addEventListener("click", () => { S.en.run = !S.en.run; updateUi(); });
$("#btnEnReset").addEventListener("click", () => { S.en = { run: false, t: 0, Wh: 0, VArh: 0 }; updateUi(); });
$("#btnLive").addEventListener("click", () => { S.paused = !S.paused; updateUi(); toast(S.paused ? "Simülasyon duraklatıldı" : "Simülasyon sürüyor"); });
rehberKur();
olcumPanelKur(); tamEkranKur();

/* ---------- döngü ---------- */
let last = performance.now(), uiAcc = 0;
function tick(rdt) {
  if (!S.paused) {
    const simDt = rdt * S.speed;
    const n = Math.max(1, Math.ceil(simDt / 0.05)), h = simDt / n;   // 50 ms'lik alt adımlar
    for (let i = 0; i < n; i++) step(h);
  }
  sahneAnim(rdt);
  uiAcc += rdt;
  if (uiAcc > 0.2) { uiAcc = 0; updateUi(); }
}
function frame(now) {
  const rdt = Math.min(0.1, (now - last) / 1000); last = now;
  tick(rdt);
  requestAnimationFrame(frame);
}

window.__ikiz = { S, VERI, MODEL: window.MODEL, EYLEM, step, tick, ozet };

sahneKur();

renderModelNotlari(); kayitlarKur(); updateUi();
veriYukle().then(() => { renderModelNotlari(); grafikVeriDegisti(); });
requestAnimationFrame(frame);

/* ---------- adresle sekme açma: index.html#notlar gibi ---------- */
const SEKME_ADRES = { konu: "tb1", grafikler: "tb2", tablo: "tb3", verim: "tb4", notlar: "tb5" };
// Konu anlatımı içindeki bağlantılar (#k-…) sekme değiştirmez, yalnız kaydırır
function adrestenSekme() { const id = SEKME_ADRES[location.hash.slice(1)]; if (id) $("#" + id).click(); }
window.addEventListener("hashchange", adrestenSekme);
adrestenSekme();
