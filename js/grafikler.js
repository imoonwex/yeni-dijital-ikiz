/* grafikler.js — Grafikler sekmesi.
   Chart.js (CDN) ile: T–n karakteristiği, tahrik torku %, P/Q/I–n (küçük çoklu), kompanzasyon (Q, I, cos φ – kademe).
   SVG ile (anlık): güç üçgeni, fazör, üç faz dalga şekli.
   Seriler sabit sırada ve sabit renkte: model (--s1), kılavuz (--s2), kayıtlarım (--s3), lab (--s4).
   Çift eksen yok; her büyüklük kendi grafiğinde. Grafikler yalnız sekme açıkken ve saniyede bir güncellenir. */
"use strict";

const GR = { kuruldu: false, c: {}, son: 0, egri: null, yukleme: null };

// Chart.js yalnız Grafikler sekmesi ilk açıldığında CDN'den yüklenir (sayfanın açılışını bekletmesin)
const CHART_URL = "https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js";
function chartYukle() {
  if (window.Chart) return Promise.resolve(true);
  if (!GR.yukleme) GR.yukleme = new Promise((ok) => {
    const s = document.createElement("script");
    s.src = CHART_URL; s.async = true;
    s.onload = () => ok(!!window.Chart); s.onerror = () => ok(false);
    document.head.appendChild(s);
  });
  return GR.yukleme;
}

const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const sekmeAcik = () => !$("#tp2").hidden;
const TN_ARALIK = { min: -500, max: 2000, ic0: 1480, ic1: 1600, yMin: -40, yMax: 30 };
const parametre = () => VERI.model && VERI.model.parametreler;

/* ---------- veri hazırlama ---------- */
// Model eğrileri: şebeke gerilimi ve (T–n için) o anki yolverici direnci/kademe değişince yeniden hesaplanır
function egriHesapla() {
  const p = parametre(), V = S.V_LL;
  const bag = bagli(), R = bag ? Rseri() : 0, bank = bag ? bankSayisi() : 0;
  const key = [V, R, bank].join("|");
  if (GR.egri && GR.egri.key === key) return GR.egri;
  // T–n: model yalnız kılavuz ölçümlerinin aralığında (≈1480–1600 rpm) doğrulandı; dışı nitel (kesikli çizilir)
  const tn = [], tnDis = [], dar = [];
  for (let n = TN_ARALIK.min; n <= TN_ARALIK.max; n += 10) {
    const r = MODEL.coz(p, { n, V_LL: V, R_seri: R, bank }), nok = { x: n, y: r.T_em };
    const ic = n >= TN_ARALIK.ic0 && n <= TN_ARALIK.ic1;
    if (ic) tn.push(nok);
    if (!ic || n === TN_ARALIK.ic0 || n === TN_ARALIK.ic1) tnDis.push(nok);
    if (n === TN_ARALIK.ic0) tnDis.push({ x: n, y: null });   // kesikli çizgiyi iki parçaya ayır
  }
  for (let n = 1440; n <= 1620; n += 2) {
    const r = MODEL.coz(p, { n, V_LL: V, R_seri: 0, bank: 0 });
    dar.push({ n, tork: r.tork_yuzde, P: r.P_elek, Q: r.Q_mak, I: r.I });
  }
  const komp = [0, 1, 2, 3].map((b) => {
    const n = MODEL.hizBul(p, 400, { V_LL: V, R_seri: 0, bank: b });
    const r = MODEL.coz(p, { n, V_LL: V, R_seri: 0, bank: b }), a = MODEL.analizor(r);
    return { bank: b, n, Q: a.Q, I: a.I, pf: a.cos_phi, P: a.P };
  });
  GR.egri = { key, V, R, bank, tn, tnDis, dar, komp };
  return GR.egri;
}

// Kılavuz noktaları (N-EALD gösterimi → şebeke yönlü P, makinenin çektiği Q)
function kilavuzNoktalari() {
  const K = VERI.kilavuz; if (!K) return { hiz: [], komp: [] };
  const o = K.olcumler;
  const cevir = (r, et) => {
    const gen = r.n > 1500;
    return { n: r.n, tork: r.tork_yuzde, Pe: gen ? r.P : -r.P, Qm: gen ? -r.Q : r.Q, I: r.I, et };
  };
  const hiz = [
    ...o.senkronustu.satirlar.map((r) => cevir(r, `s.${o.senkronustu.sayfa}` + (r.test === "teorik" ? " (teorik hız)" : ` (test ${r.test})`))),
    cevir(o.verim, `s.${o.verim.sayfa.split("-")[0]} (test ${o.verim.test})`),
    cevir(o.senkronalti, `s.${o.senkronalti.sayfa}`),
  ];
  const komp = o.kompanzasyon.satirlar.map((r) => ({ bank: r.bank, Q: r.Q, I: r.I, pf: r.cos_phi, et: `s.${o.kompanzasyon.sayfa}` }));
  return { hiz, komp };
}
// Kendi kayıtları: hız grafikleri yalnız dirençler kısa devre ve aynı şebeke gerilimindeki kayıtlar
function kayitNoktalari() {
  const V = S.V_LL;
  const hiz = KAYITLAR.filter((k) => k.R === 0 && k.Vs === V && !k.darbe)
    .map((k) => ({ n: k.n, tork: k.tork, Pe: k.Pe, Qm: k.Qm, I: k.I, bank: k.bank, et: "kayıt " + k.no }));
  const komp = KAYITLAR.filter((k) => k.R === 0 && k.Vs === V && !k.darbe && Math.abs(k.Pe - 400) <= 30)
    .map((k) => ({ bank: k.bank, Q: k.Q, I: k.I, pf: k.pf, et: `kayıt ${k.no} (P ${fmt(k.P)} W)` }));
  return { hiz, komp };
}
// Laboratuvar ölçümleri (veri/lab_olcumleri.json; kademe yazılmamışsa 0 sayılır)
function labNoktalari() {
  const hiz = (VERI.lab || []).map((l, i) => {
    const gen = l.n > 1500, P = +l.P, Q = +l.Q;
    return { n: +l.n, tork: l.tork_yuzde != null ? +l.tork_yuzde : null, Pe: isFinite(P) ? (gen ? P : -P) : null,
      Qm: isFinite(Q) ? (gen ? -Q : Q) : null, I: l.I != null ? +l.I : null, bank: +l.bank || 0, et: "lab " + (i + 1) };
  });
  return { hiz };
}

/* ---------- Chart.js ortak ayarlar ---------- */
function temaRenk() {
  return { s1: css("--s1"), s2: css("--s2"), s3: css("--s3"), s4: css("--s4"), fg: css("--fg"), muted: css("--muted"),
    line: css("--line"), surface: css("--surface"), surface2: css("--surface-2"), font: css("--font-body") };
}
function eksen(baslik, R, ek) {
  return Object.assign({
    type: "linear",
    title: { display: true, text: baslik, color: R.muted, font: { size: 12 } },
    grid: { color: R.line, drawTicks: false }, border: { color: R.line },
    ticks: { color: R.muted, padding: 6, callback: (v) => fmt(v, Math.abs(v) < 10 && v % 1 ? 1 : 0) },
  }, ek || {});
}
function temelAyar(R, xBas, yBas, ek) {
  return {
    responsive: true, maintainAspectRatio: false, animation: false, parsing: false,
    interaction: { mode: "nearest", intersect: false, axis: "xy" },
    scales: { x: eksen(xBas, R, ek && ek.x), y: eksen(yBas, R, ek && ek.y) },
    plugins: {
      legend: { position: "top", align: "start", labels: { color: R.fg, usePointStyle: true, boxWidth: 8, boxHeight: 8, padding: 12, font: { size: 12 } } },
      tooltip: {
        backgroundColor: R.surface, titleColor: R.fg, bodyColor: R.fg, borderColor: R.line, borderWidth: 1, padding: 8,
        usePointStyle: true, boxPadding: 4,
        callbacks: ek && ek.tooltip,
      },
    },
  };
}
// Seri tanımları (renk serinin kimliğine bağlı, sırası sabit)
const seriModel = (R, ad, veri) => ({ type: "line", label: ad, data: veri, borderColor: R.s1, backgroundColor: R.s1, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: 0, order: 4 });
const seriNokta = (R, renk, sekil, ad, veri) => ({ type: "scatter", label: ad, data: veri, backgroundColor: renk, borderColor: R.surface, borderWidth: 2, pointStyle: sekil, pointRadius: 6, pointHoverRadius: 8, order: 2 });
const seriCalisma = (R) => ({ type: "scatter", label: "Çalışma noktası (şimdi)", data: [], backgroundColor: R.surface, borderColor: R.fg, borderWidth: 2.5, pointStyle: "circle", pointRadius: 7, pointHoverRadius: 9, order: 1 });

/* T–n grafiğinde bölge gölgeleri ve n_s çizgisi */
const bolgeEklenti = {
  id: "bolgeler",
  beforeDatasetsDraw(ch) {
    const { ctx, chartArea: a, scales: { x } } = ch; if (!a) return;
    const R = GR.R;
    const bolge = [[x.min, 0, "Fren (s > 1)"], [0, 1500, "Motor (0 < s < 1)"], [1500, x.max, "Jeneratör (s < 0)"]];
    ctx.save();
    bolge.forEach(([b, e, ad], i) => {
      const x0 = Math.max(a.left, x.getPixelForValue(b)), x1 = Math.min(a.right, x.getPixelForValue(e));
      if (x1 <= x0) return;
      if (i !== 1) { ctx.fillStyle = R.surface2; ctx.fillRect(x0, a.top, x1 - x0, a.bottom - a.top); }
      ctx.fillStyle = R.muted; ctx.font = "600 12px " + R.font; ctx.textAlign = "center";
      ctx.fillText(ad, (x0 + x1) / 2, a.top + 16);
    });
    const xs = x.getPixelForValue(1500);
    ctx.strokeStyle = R.muted; ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(xs, a.top + 22); ctx.lineTo(xs, a.bottom); ctx.stroke();
    ctx.setLineDash([]); ctx.textAlign = "left"; ctx.fillText("nₛ = 1500", xs + 4, a.bottom - 6);
    ctx.restore();
  },
};
const sifirCizgisi = {
  id: "sifir",
  beforeDatasetsDraw(ch) {
    const { ctx, chartArea: a, scales: { y, x } } = ch; if (!a || y.min > 0 || y.max < 0) return;
    ctx.save(); ctx.strokeStyle = GR.R.muted; ctx.lineWidth = 1;
    const yy = y.getPixelForValue(0); ctx.beginPath(); ctx.moveTo(a.left, yy); ctx.lineTo(a.right, yy); ctx.stroke();
    if (x.min < 1500 && x.max > 1500 && x.options.$ns) {
      const xs = x.getPixelForValue(1500); ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(xs, a.top); ctx.lineTo(xs, a.bottom); ctx.stroke();
    }
    ctx.restore();
  },
};

const ttN = (birim, d) => ({
  title: (it) => it.length ? (it[0].raw.et || it[0].dataset.label) : "",
  label: (c) => `${c.dataset.label.split(" (")[0]}: ${fmt(c.raw.x)} rpm (s = ${fmtIsaret(100 * (1500 - c.raw.x) / 1500, 2)} %) → ${fmtIsaret(c.raw.y, d)} ${birim}`,
});
const ttK = (birim, d) => ({
  title: (it) => it.length ? (it[0].raw.et || it[0].dataset.label) : "",
  label: (c) => `${c.dataset.label.split(" (")[0]}: ${fmt(c.raw.x)} kademe → ${d === 2 ? fmt(c.raw.y, 2) : fmtIsaret(c.raw.y, d)} ${birim}`,
});

function grafikKur() {
  if (!window.Chart) {
    const u = $("#grafUyari"); u.hidden = false;
    u.textContent = "Grafik kütüphanesi (Chart.js) yüklenemedi: internet bağlantısı gerekiyor. Güç üçgeni, fazör ve dalga şekli yine de çalışır.";
    GR.kuruldu = "yok"; return;
  }
  const R = GR.R = temaRenk();
  Chart.defaults.font.family = R.font;
  const yap = (id, cfg) => { const cv = $("#" + id), eski = Chart.getChart(cv); if (eski) eski.destroy(); return new Chart(cv, cfg); };
  const nX = { min: 1440, max: 1620, $ns: true, ticks: { color: R.muted, padding: 6, stepSize: 30, callback: (v) => fmt(v) } };
  const kX = { min: -0.3, max: 3.3, afterBuildTicks: (ax) => { ax.ticks = [0, 1, 2, 3].map((v) => ({ value: v })); }, ticks: { color: R.muted, padding: 6, callback: (v) => v } };
  const hizDs = () => [seriModel(R, "Model", []), seriNokta(R, R.s2, "rect", "Kılavuz (Edibon)", []), seriNokta(R, R.s3, "circle", "Kayıtlarım", []), seriNokta(R, R.s4, "triangle", "Lab ölçümü", []), seriCalisma(R)];

  GR.c.tn = yap("cTn", { data: { datasets: [seriModel(R, "Model, kılavuz ölçüm aralığı (1480–1600 rpm)", []),
      Object.assign(seriModel(R, "Model, aralık dışı (nitel, doğrulanmamış)", []), { borderDash: [6, 5], borderWidth: 1.5, spanGaps: false }), seriCalisma(R)] },
    options: temelAyar(R, "n (rpm)", "T_em (Nm) · motor yönü +", { x: { min: TN_ARALIK.min, max: TN_ARALIK.max, ticks: { color: R.muted, stepSize: 250, padding: 6, callback: (v) => fmt(v) } },
      y: { min: TN_ARALIK.yMin, max: TN_ARALIK.yMax }, tooltip: ttN("Nm", 2) }),
    plugins: [bolgeEklenti, sifirCizgisi] });
  GR.c.tork = yap("cTork", { data: { datasets: hizDs() }, options: temelAyar(R, "n (rpm)", "Tahrik torku (%)", { x: nX, tooltip: ttN("%", 0) }), plugins: [sifirCizgisi] });
  GR.c.P = yap("cP", { data: { datasets: hizDs() }, options: temelAyar(R, "n (rpm)", "P (W)", { x: nX, tooltip: ttN("W", 0) }), plugins: [sifirCizgisi] });
  GR.c.Q = yap("cQ", { data: { datasets: hizDs() }, options: temelAyar(R, "n (rpm)", "Q (VAr)", { x: nX, tooltip: ttN("VAr", 0) }), plugins: [sifirCizgisi] });
  GR.c.I = yap("cI", { data: { datasets: hizDs() }, options: temelAyar(R, "n (rpm)", "I (A)", { x: nX, y: { min: 0 }, tooltip: ttN("A", 2) }), plugins: [sifirCizgisi] });
  const kompDs = () => [Object.assign(seriModel(R, "Model", []), { pointRadius: 4, pointBackgroundColor: R.s1, pointBorderColor: R.surface }), seriNokta(R, R.s2, "rect", "Kılavuz (Edibon)", []), seriNokta(R, R.s3, "circle", "Kayıtlarım", []), seriCalisma(R)];
  GR.c.kQ = yap("cKQ", { data: { datasets: kompDs() }, options: temelAyar(R, "Kondansatör kademesi", "Q (VAr)", { x: kX, tooltip: ttK("VAr", 0) }), plugins: [sifirCizgisi] });
  GR.c.kI = yap("cKI", { data: { datasets: kompDs() }, options: temelAyar(R, "Kondansatör kademesi", "I (A)", { x: kX, y: { min: 0 }, tooltip: ttK("A", 2) }) });
  GR.c.kPf = yap("cKPf", { data: { datasets: kompDs() }, options: temelAyar(R, "Kondansatör kademesi", "cos φ", { x: kX, y: { min: 0, max: 1 }, tooltip: ttK("", 2) }) });
  // Küçük grafiklerde göstergeler kalabalık olmasın: lejant yalnız ilk grafikte tam, boş seriler gizli
  Object.values(GR.c).forEach((ch) => { ch.options.plugins.legend.labels.filter = (it, d) => d.datasets[it.datasetIndex].data.length > 0; });
  GR.kuruldu = true;
}

/* ---------- veri setlerini doldur ---------- */
function verileriYaz() {
  if (GR.kuruldu !== true || !parametre()) return;
  const e = egriHesapla(), kil = kilavuzNoktalari(), kay = kayitNoktalari(), lab = labNoktalari();
  GR.c.tn.data.datasets[0].data = e.tn;
  GR.c.tn.data.datasets[1].data = e.tnDis;
  $("#gTnAlt").textContent = `model, ${e.V} V` + (e.R ? `, yolverici ${e.R} Ω/faz` : ", dirençler kısa devre") + (e.R && e.bank ? `, ${e.bank} kademe` : "") + " · eğri o anki bağlantıya göre çizilir; kesikli kısım ölçüm aralığının dışı";
  const xy = (dizi, a) => dizi.filter((d) => d[a] != null && isFinite(d[a])).map((d) => ({ x: d.n, y: d[a], et: d.et }));
  [["tork", "tork"], ["P", "Pe"], ["Q", "Qm"], ["I", "I"]].forEach(([k, a]) => {
    const ds = GR.c[k].data.datasets;
    ds[0].data = e.dar.map((d) => ({ x: d.n, y: d[a === "Pe" ? "P" : a === "Qm" ? "Q" : a] }));
    ds[1].data = xy(kil.hiz, a);
    // akım kondansatöre bağlı: I grafiğinde yalnız kademesiz kayıtlar
    ds[2].data = xy(k === "I" ? kay.hiz.filter((d) => d.bank === 0) : kay.hiz, a);
    ds[3].data = xy(k === "I" ? lab.hiz.filter((d) => d.bank === 0) : lab.hiz, a);
  });
  [["kQ", "Q"], ["kI", "I"], ["kPf", "pf"]].forEach(([k, a]) => {
    const ds = GR.c[k].data.datasets;
    ds[0].data = e.komp.map((d) => ({ x: d.bank, y: d[a], et: `Model (n = ${fmt(d.n)} rpm)` }));
    ds[1].data = kil.komp.map((d) => ({ x: d.bank, y: d[a], et: "Kılavuz " + d.et }));
    ds[2].data = kay.komp.map((d) => ({ x: d.bank + 0.12, y: d[a], et: d.et }));
  });
  calismaNoktasi(ozet());
  Object.values(GR.c).forEach((ch) => ch.update("none"));
  grafikTabloYaz(e, kil, kay);
}

function calismaNoktasi(o) {
  if (GR.kuruldu !== true) return;
  const r = o.r, R0 = r && r.R_seri === 0;
  const tek = (kosul, x, y) => (kosul ? [{ x, y, et: "Çalışma noktası (şimdi)" }] : []);
  GR.c.tn.data.datasets[2].data = tek(!!r, o.n, r && r.T_em);
  GR.c.tork.data.datasets[4].data = tek(R0, o.n, o.tork_yuzde);
  GR.c.P.data.datasets[4].data = tek(R0, o.n, r && r.P_elek);
  GR.c.Q.data.datasets[4].data = tek(R0, o.n, r && r.Q_mak);
  GR.c.I.data.datasets[4].data = tek(R0 && o.bank === 0, o.n, o.I);
  const k400 = R0 && Math.abs(r.P_elek - 400) <= 30;
  GR.c.kQ.data.datasets[3].data = tek(k400, o.bank, o.Q);
  GR.c.kI.data.datasets[3].data = tek(k400, o.bank, o.I);
  GR.c.kPf.data.datasets[3].data = tek(k400, o.bank, o.cos_phi);
}

/* ---------- tablo görünümü (grafiklerin verisi) ---------- */
function grafikTabloYaz(e, kil, kay) {
  const p = parametre(), V = e.V;
  const ns = [1480, 1490, 1500, 1510, 1520, 1540, 1560, 1578, 1590, 1600, 1620];
  const model = ns.map((n) => { const r = MODEL.coz(p, { n, V_LL: V, R_seri: 0, bank: 0 });
    return [fmt(n), fmtIsaret(100 * r.s, 2), fmtIsaret(r.tork_yuzde, 0), fmtIsaret(r.T_em, 2), fmtIsaret(r.P_elek, 0), fmt(r.Q_mak), fmt(r.I, 2)]; });
  const nokta = (d, kaynak) => [kaynak + " · " + d.et, fmt(d.n), d.tork != null ? fmtIsaret(d.tork, 0) : "—", fmtIsaret(d.Pe, 0), fmt(d.Qm), fmt(d.I, 2)];
  const labH = labNoktalari().hiz;
  $("#grafTablo").innerHTML =
    tablo(`Model (${V} V, kondansatörsüz, dirençler kısa devre)`, ["n (rpm)", "s (%)", "Tahrik torku (%)", "T_em (Nm)", "P şebekeye (W)", "Q makine (VAr)", "I (A)"], model, "sayisal") +
    tablo("Ölçüm noktaları (hız grafikleri)", ["Kaynak", "n (rpm)", "Tork (%)", "P şebekeye (W)", "Q makine (VAr)", "I (A)"],
      [...kil.hiz.map((d) => nokta(d, "Kılavuz")), ...kay.hiz.map((d) => nokta(d, "Kayıt")), ...labH.map((d) => nokta(d, "Lab"))], "sayisal") +
    tablo(`Kompanzasyon, P = 400 W (${V} V)`, ["Kademe", "Model n (rpm)", "Model Q (VAr)", "Kılavuz Q (VAr)", "Model I (A)", "Kılavuz I (A)", "Model cos φ", "Kılavuz cos φ"],
      e.komp.map((m, i) => { const k = kil.komp[i] || {}; return [m.bank, fmt(m.n), fmtIsaret(m.Q, 0), k.Q != null ? fmtIsaret(k.Q, 0) : "—", fmt(m.I, 2), fmt(k.I, 1), fmt(m.pf, 2), fmt(k.pf, 2)]; }), "sayisal") +
    (kay.komp.length ? tablo("Kompanzasyon kayıtlarım (P ≈ 400 W)", ["Kayıt", "Kademe", "Q (VAr)", "I (A)", "cos φ"], kay.komp.map((d) => [d.et, d.bank, fmtIsaret(d.Q, 0), fmt(d.I, 2), fmt(d.pf, 2)]), "sayisal") : "") +
    '<p class="hint">P şebekeye: + jeneratör, − motor (analizör P\'yi her iki durumda + gösterir). Q makine: makinenin şebekeden ya da kondansatörden çektiği reaktif güç (analizörde üretimde − görünür). Hız grafiklerindeki kayıtlar yalnız dirençler kısa devreyken ve seçili şebeke geriliminde alınanlardır; akım grafiğinde ayrıca kademesiz olanlar.</p>';
}

/* ---------- SVG: güç üçgeni, fazör, dalga ---------- */
function svgYaz(kutu, w, h, icerik, etiket) {
  kutu.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${etiket}">${icerik}</svg>`;
}
const okBasi = (id, renk) => `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${renk}"/></marker>`;
const bosMesaj = (w, h, t) => `<text x="${w / 2}" y="${h / 2}" text-anchor="middle" class="ik">${t}</text>`;

function ucgenCiz(o) {
  const W = 360, H = 260, kutu = $("#gUcgen"), r = o.r;
  if (!r) { svgYaz(kutu, W, H, bosMesaj(W, H, "Jeneratör şebekeye bağlı değil"), "Güç üçgeni: bağlantı yok"); return; }
  // Şebeke yönlü P (+ üretim) yatay; makinenin çektiği Q yukarı; kondansatör Qc aşağı; şebekeden çekilen Q = sonuç
  const P = r.P_elek, Qm = r.Q_mak, Qc = r.Qc, Qg = r.Q_in;
  const pts = [[0, 0], [P, 0], [P, Qm], [P, Qm - Qc]];
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const xmin = Math.min(...xs), xmax = Math.max(...xs), ymin = Math.min(...ys), ymax = Math.max(...ys);
  const m = 46, sk = Math.min((W - 2 * m - 40) / Math.max(1, xmax - xmin), (H - 2 * m) / Math.max(1, ymax - ymin));
  const X = (v) => m + 20 + (v - xmin) * sk, Y = (v) => H - m - (v - ymin) * sk;   // eşit ölçek: açı doğru görünür
  const c = { p: css("--p"), q: css("--q"), cap: css("--cap"), fg: css("--fg") };
  const vek = (a, b, renk, id, kesik) => `<line class="vek" x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" stroke="${renk}" marker-end="url(#${id})"${kesik ? ' stroke-dasharray="6 4"' : ""}/>`;
  const yaz = (x, y, t, anc = "start") => `<text x="${x}" y="${y}" text-anchor="${anc}">${t}</text>`;
  const sag = P >= 0;
  let s = `<defs>${okBasi("ouP", c.p)}${okBasi("ouQ", c.q)}${okBasi("ouC", c.cap)}${okBasi("ouS", c.fg)}</defs>`;
  s += `<line class="eksen" x1="${X(Math.min(0, xmin))}" y1="${Y(0)}" x2="${X(Math.max(0, xmax))}" y2="${Y(0)}"/>`;
  s += vek(pts[0], pts[1], c.p, "ouP") + vek(pts[1], pts[2], c.q, "ouQ");
  if (Qc > 1) { const kay = (sag ? 9 : -9) / sk; s += vek([P + kay, Qm], [P + kay, Qm - Qc], c.cap, "ouC"); }
  s += vek(pts[0], pts[3], c.fg, "ouS", true);
  const dx = sag ? 16 : -16, anc = sag ? "start" : "end";
  s += yaz((X(0) + X(P)) / 2, Y(0) + (Qm > 0 ? 18 : -8), `P = ${fmtIsaret(P, 0)} W`, "middle");
  s += yaz(X(P) + dx, (Y(0) + Y(Qm)) / 2, `Q jen. = ${fmt(Qm)} VAr`, anc);
  if (Qc > 1) s += yaz(X(P) + dx, (Y(Qm) + Y(Qm - Qc)) / 2 + 14, `Qc = −${fmt(Qc)} VAr`, anc);
  s += `<text x="${(X(0) + X(P)) / 2 - (sag ? 14 : -14)}" y="${(Y(0) + Y(Qg)) / 2 - 6}" text-anchor="${sag ? "end" : "start"}">S = ${fmt(r.S)} VA</text>`;
  s += `<text x="8" y="16" class="ik">cos φ (analizör) = ${fmt(r.cos_phi, 2)} · Q şebekeden = ${fmtIsaret(Qg, 0)} VAr</text>`;
  s += `<text x="8" y="${H - 8}" class="ik">P → şebekeye (+) · Q ↑ makinenin çektiği · Qc ↓ kondansatörün verdiği</text>`;
  svgYaz(kutu, W, H, s, `Güç üçgeni: P ${fmt(P)} W, Q ${fmt(Qm)} VAr, S ${fmt(r.S)} VA`);
}

function fazorCizTab(o) {
  const W = 360, H = 260, kutu = $("#gFazor"), r = o.r;
  const cx = 150, cy = 130, R0 = 100;
  let s = `<circle class="eksen" cx="${cx}" cy="${cy}" r="${R0}"/><line class="eksen" x1="${cx - R0 - 8}" y1="${cy}" x2="${cx + R0 + 8}" y2="${cy}"/><line class="eksen" x1="${cx}" y1="${cy - R0 - 8}" x2="${cx}" y2="${cy + R0 + 8}"/>`;
  if (!r) { svgYaz(kutu, W, H, s + bosMesaj(W, H - 20, "Bağlantı yok"), "Fazör diyagramı: bağlantı yok"); return; }
  const c1 = css("--s1"), c2 = css("--s2"), mu = css("--muted");
  const phi = Math.atan2(r.Q_in, r.P_in);                  // akım gerilimden phi kadar geride (makineye giren yön)
  const iUz = R0 * Math.min(1, o.I / 3);                   // 3 A = tam yarıçap
  const ok = (ang, uz, renk, id, gen = 2.5, kesik) => { const x = cx + uz * Math.cos(ang), y = cy - uz * Math.sin(ang);
    return `<line class="vek" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${renk}" stroke-width="${gen}"${kesik ? ' stroke-dasharray="3 4"' : ""} marker-end="url(#${id})"/>`; };
  s = `<defs>${okBasi("ofV", c1)}${okBasi("ofI", c2)}${okBasi("ofM", mu)}</defs>` + s;
  s += ok(2 * Math.PI / 3, R0 * 0.95, mu, "ofM", 1, true) + ok(-2 * Math.PI / 3, R0 * 0.95, mu, "ofM", 1, true);
  s += ok(0, R0, c1, "ofV") + (o.I > 0.02 ? ok(-phi, iUz, c2, "ofI") : "");
  const derece = -phi * 180 / Math.PI;
  // açı yayı
  if (o.I > 0.02) {
    const ra = 28, a1 = -phi, buyuk = Math.abs(a1) > Math.PI ? 1 : 0, sweep = a1 > 0 ? 0 : 1;
    s += `<path d="M${cx + ra} ${cy} A${ra} ${ra} 0 ${buyuk} ${sweep} ${cx + ra * Math.cos(a1)} ${cy - ra * Math.sin(a1)}" fill="none" stroke="${mu}"/>`;
  }
  s += `<text x="${cx + R0 - 6}" y="${cy - 10}">V₁</text>`;
  if (o.I > 0.02) { const la = -phi + 0.22; s += `<text x="${cx + (iUz + 4) * Math.cos(la)}" y="${cy - (iUz + 4) * Math.sin(la) + 4}" text-anchor="middle">I₁</text>`; }
  s += `<text x="272" y="150">V₁ = ${fmt(o.V_LL / Math.sqrt(3))} V</text><text x="272" y="168">I₁ = ${fmt(o.I, 2)} A</text>`;
  s += `<text x="272" y="186">açı = ${fmtIsaret(derece, 0)}°</text>`;
  s += `<text x="272" y="208" class="ik">${Math.abs(derece) > 90 ? "|açı| > 90°:" : "|açı| < 90°:"}</text><text x="272" y="224" class="ik">${Math.abs(derece) > 90 ? "güç şebekeye" : "güç makineye"}</text>`;
  s += `<text x="8" y="${H - 8}" class="ik">Akım makineye giren yönde · 3 A = tam yarıçap · gri: V₂, V₃</text>`;
  svgYaz(kutu, W, H, s, `Fazör: V1 ${fmt(o.V_LL / Math.sqrt(3))} V, I1 ${fmt(o.I, 2)} A, açı ${fmt(derece)} derece`);
}

function dalgaCizTab(o) {
  const W = 360, H = 260, kutu = $("#gDalga"), r = o.r;
  if (!r) { svgYaz(kutu, W, H, bosMesaj(W, H, "Bağlantı yok"), "Dalga şekli: bağlantı yok"); return; }
  const renk = [css("--s1"), css("--s2"), css("--s3")];
  const phi = Math.atan2(r.Q_in, r.P_in);
  const x0 = 44, x1 = W - 10, Vp = Math.SQRT2 * o.V_LL / Math.sqrt(3), Ip = Math.SQRT2 * o.I;
  const panel = (yUst, yAlt, genlik, kay, birim, ad) => {
    const cy = (yUst + yAlt) / 2, A = (yAlt - yUst) / 2 - 4;
    let s = `<line class="eksen" x1="${x0}" y1="${cy}" x2="${x1}" y2="${cy}"/><line class="eksen" x1="${x0}" y1="${yUst}" x2="${x0}" y2="${yAlt}"/>`;
    s += `<text x="${x0 - 4}" y="${yUst + 10}" text-anchor="end" class="ik">${fmt(genlik, genlik < 10 ? 1 : 0)}</text><text x="${x0 - 4}" y="${yAlt}" text-anchor="end" class="ik">−${fmt(genlik, genlik < 10 ? 1 : 0)}</text>`;
    s += `<text x="${x0}" y="${yUst - 5}" class="ik">${ad} (${birim})</text>`;
    for (let k = 0; k < 3; k++) {
      let d = "";
      for (let i = 0; i <= 120; i++) { const t = i / 120 * 4 * Math.PI; d += (i ? "L" : "M") + (x0 + (x1 - x0) * i / 120).toFixed(1) + " " + (cy - A * Math.sin(t - k * 2 * Math.PI / 3 - kay)).toFixed(1); }
      s += `<path d="${d}" fill="none" stroke="${renk[k]}" stroke-width="2"/>`;
    }
    return s;
  };
  let s = panel(34, 128, Vp, 0, "V", "Faz gerilimi") + panel(152, 240, Ip, phi, "A", "Hat akımı");
  s += ["L1", "L2", "L3"].map((f, k) => `<rect x="${W - 150 + k * 48}" y="6" width="10" height="10" rx="2" fill="${renk[k]}"/><text x="${W - 136 + k * 48}" y="15">${f}</text>`).join("");
  s += `<text x="${x0}" y="${H - 4}" class="ik">0</text><text x="${x1}" y="${H - 4}" text-anchor="end" class="ik">40 ms</text>`;
  svgYaz(kutu, W, H, s, `Üç faz dalga şekli: tepe gerilim ${fmt(Vp)} V, tepe akım ${fmt(Ip, 2)} A`);
}

/* ---------- dışa açık kancalar (ana.js çağırır) ---------- */
function grafikGoster() {
  if (!sekmeAcik() || !parametre()) return;
  if (!GR.kuruldu) {
    if (!window.Chart) {
      // kütüphane gelene kadar SVG'ler çizilir, grafik kutularında "yükleniyor" yazar
      const o = ozet(); ucgenCiz(o); fazorCizTab(o); dalgaCizTab(o);
      if (!GR.bekliyor) { GR.bekliyor = true; $("#grafUyari").hidden = false; $("#grafUyari").textContent = "Grafik kütüphanesi yükleniyor…";
        chartYukle().then(() => { GR.bekliyor = false; $("#grafUyari").hidden = true; grafikKur(); grafikGoster(); }); }
      return;
    }
    grafikKur();
  }
  verileriYaz();
  const o = ozet(); ucgenCiz(o); fazorCizTab(o); dalgaCizTab(o);
  GR.son = performance.now();
}
function grafikGuncelle(o) {
  if (!sekmeAcik() || performance.now() - GR.son < 1000) return;
  GR.son = performance.now();
  if (!GR.kuruldu) { grafikGoster(); if (!GR.kuruldu) return; }
  ucgenCiz(o); fazorCizTab(o); dalgaCizTab(o);
  if (GR.kuruldu !== true) return;
  // bağlantı (direnç/kademe/gerilim) değiştiyse T–n eğrisi yeniden hesaplanır
  const key = [S.V_LL, bagli() ? Rseri() : 0, bagli() ? bankSayisi() : 0].join("|");
  if (!GR.egri || GR.egri.key !== key) { verileriYaz(); return; }
  calismaNoktasi(o);
  Object.values(GR.c).forEach((ch) => ch.update("none"));
}
function grafikTema() {
  if (GR.kuruldu === true) { Object.values(GR.c).forEach((ch) => ch.destroy()); GR.c = {}; GR.kuruldu = false; }
  if (sekmeAcik()) grafikGoster();
}
function grafikVeriDegisti() { GR.egri = null; if (sekmeAcik()) grafikGoster(); if (window.verimVeriDegisti) verimVeriDegisti(); }
window.grafikGoster = grafikGoster; window.grafikGuncelle = grafikGuncelle;
window.grafikTema = grafikTema; window.grafikVeriDegisti = grafikVeriDegisti;
