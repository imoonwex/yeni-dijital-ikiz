/* verim.js — Verim sekmesi.
   Anlık aktif güç akışı (Sankey, SVG): konvertör girişi → tahrik kayıpları → mil → jeneratör kayıpları → uçlar → yolverici → şebeke.
   Senkronaltında akış tersine döner (şebeke → makine → mil). Reaktif güç dengesi (makine = kondansatör + şebeke).
   Verim–hız grafiği (Chart.js, grafikler.js'teki ortak ayarlarla) ve kılavuzun verim hesabı (s.103–108).
   Kayıpların ayrımı modelden gelir; kılavuz yalnız toplam kaybı verir. */
"use strict";

const VR = { kuruldu: false, c: null, son: 0, R: null };
const verimAcik = () => !$("#tp4").hidden;

/* ---------- güç akışı: girişler, kayıplar (sırasıyla), çıkışlar ---------- */
function gucAkisi(o) {
  const r = o.r; if (!r) return null;
  const k = r.kayip, Pg = r.P_elek - k.seri;              // şebekeye giden (+) / şebekeden gelen (−)
  if (!TAHRIK && VERI.kilavuz) TAHRIK = MODEL.tahrikKur(VERI.kilavuz);
  const tahrikVar = tahrikCalisiyor() && r.P_mek > 0 && TAHRIK;
  const t = tahrikVar ? MODEL.tahrik(TAHRIK, r.P_mek, o.n) : null;
  const jen = [["Sürtünme ve vantilasyon", k.sur], ["Rotor bakır", k.cu2], ["Demir", k.fe], ["Stator bakır", k.cu1], ["Yolverici dirençleri", k.seri]];
  if (r.P_mek > 0 && Pg > 0) {                            // jeneratör: mil → şebeke
    return {
      tur: "jen",
      giris: t ? [["Konvertör girişi", t.P_in, "--grid"]] : [["Mil (tahrik motoru)", r.P_mek, "--mech"]],
      kayip: (t ? [["Tahrik motoru ve konvertör", t.P_in - r.P_mek]] : []).concat(jen),
      cikis: [["Şebekeye", Pg, "--p"]],
      renk: t ? [["--grid", 0], ["--mech", 0.2], ["--p", 0.75]] : [["--mech", 0], ["--p", 0.6]],
      Pmek: r.P_mek, Pg, Pkonv: t ? t.P_in : null,
    };
  }
  if (r.P_mek <= 0) {                                     // motor: şebeke → mil (tahrik frenler)
    return {
      tur: "mot",
      giris: [["Şebekeden", -Pg, "--grid"]],
      kayip: jen.slice().reverse(),
      cikis: -r.P_mek > 0.5 ? [["Mile (tahrik frenliyor)", -r.P_mek, "--mech"]] : [],
      renk: [["--grid", 0], ["--mech", 0.8]], Pmek: r.P_mek, Pg,
    };
  }
  // mil gücü kayıplara yetmiyor: hem mil hem şebeke kayıpları besliyor (ör. senkron civarı, dirençler devrede)
  return {
    tur: "kayip",
    giris: [["Mil (tahrik motoru)", r.P_mek, "--mech"], ["Şebekeden", -Pg, "--grid"]],
    kayip: jen, cikis: [], renk: [["--mech", 0], ["--grid", 0.5]], Pmek: r.P_mek, Pg,
  };
}

function sankeyCiz(o) {
  const kutu = $("#vSankey"), W = 1000, H = 400;
  const a = gucAkisi(o);
  if (!a) { kutu.innerHTML = `<svg viewBox="0 0 ${W} 120" role="img" aria-label="Güç akışı: bağlantı yok"><text x="${W / 2}" y="64" text-anchor="middle" class="ik">Jeneratör şebekeye bağlı değil: güç akışı yok.</text></svg>`; return; }
  const top = a.giris.reduce((s, g) => s + g[1], 0);
  const kayiplar = a.kayip.filter((k) => k[1] >= 0.5);
  const T = 120, k = T / Math.max(top, 1), y0 = 60, xL = 190, xR = 800;
  const kalin = (P) => Math.max(1.5, P * k);
  const yuzde = (P) => fmt(100 * P / top, 1);
  let s = "", yb = y0 + T;
  // gövde rengi: enerji biçimine göre geçiş (elektrik → mekanik → elektrik)
  s += `<defs><linearGradient id="vsg" x1="${xL}" x2="${xR}" gradientUnits="userSpaceOnUse">${a.renk.map(([v, f]) => `<stop offset="${f}" stop-color="${css(v)}"/>`).join("")}</linearGradient></defs>`;
  // girişler (solda üst üste)
  let yg = y0;
  a.giris.forEach(([ad, P, v]) => {
    const t = P * k;
    s += `<rect x="${xL - 30}" y="${yg}" width="30" height="${Math.max(t, 1.5)}" fill="${css(v)}"/>`;
    s += `<text x="${xL - 38}" y="${yg + t / 2 - 2}" text-anchor="end"><tspan font-weight="600">${ad}</tspan></text><text x="${xL - 38}" y="${yg + t / 2 + 14}" text-anchor="end">${fmt(P)} W</text>`;
    yg += t;
  });
  // kayıp dalları: gövdenin altından ayrılıp aşağı iner
  const n = kayiplar.length, xs = kayiplar.map((_, i) => xL + 50 + (xR - xL - 120) * (n > 1 ? i / (n - 1) : 0.5));
  let govde = `M${xL} ${y0} H${xR}`, alt = [];
  const yEnd = H - 74;
  let dallar = "";
  kayiplar.forEach(([ad, P], i) => {
    const t = Math.min(kalin(P), yb - y0), x = xs[i], R = t / 2 + 14, yc = yb - t / 2;
    alt.push([x, yb], [x, yb - t]);
    dallar += `<path d="M${x - 0.5} ${yc} H${x} Q${x + R} ${yc} ${x + R} ${yc + R} V${yEnd}" fill="none" stroke="${css("--muted")}" stroke-opacity=".5" stroke-width="${t}"/>`;
    const ad2 = ad.split(" ");
    const sat1 = ad2.length > 2 ? ad2.slice(0, 2).join(" ") : ad2[0], sat2 = ad2.length > 2 ? ad2.slice(2).join(" ") : (ad2[1] || "");
    dallar += `<text x="${x + R}" y="${yEnd + 16}" text-anchor="middle" font-weight="600">${sat1}</text>`;
    if (sat2) dallar += `<text x="${x + R}" y="${yEnd + 31}" text-anchor="middle" font-weight="600">${sat2}</text>`;
    dallar += `<text x="${x + R}" y="${yEnd + (sat2 ? 47 : 32)}" text-anchor="middle">${fmt(P)} W · %${yuzde(P)}</text>`;
    yb -= t;
  });
  // gövde: üst kenar düz, alt kenar her kayıpta basamakla yükselir
  govde += ` V${yb}`;
  for (let i = alt.length - 1; i >= 0; i -= 2) govde += ` H${alt[i][0]} V${alt[i - 1][1]}`;
  govde += ` H${xL} Z`;
  s += `<path d="${govde}" fill="url(#vsg)" fill-opacity=".85"/>` + dallar;
  // çıkışlar (sağda)
  let yc = y0;
  a.cikis.forEach(([ad, P, v]) => {
    const t = P * k;
    s += `<path d="M${xR} ${yc} L${xR + 30} ${yc} L${xR + 44} ${yc + t / 2} L${xR + 30} ${yc + t} L${xR} ${yc + t} Z" fill="${css(v)}"/>`;
    s += `<text x="${xR + 52}" y="${yc + t / 2 - 2}" font-weight="600">${ad}</text><text x="${xR + 52}" y="${yc + t / 2 + 14}">${fmt(P)} W · %${yuzde(P)}</text>`;
    yc += t;
  });
  if (!a.cikis.length) s += `<text x="${xR}" y="${y0 - 8}" text-anchor="end" class="ik">Çıkış yok: tüm güç kayıplara gidiyor</text>`;
  const ozetMetin = a.tur === "jen" ? "Jeneratör: mil gücü kayıplardan sonra şebekeye aktarılıyor." :
    a.tur === "mot" ? "Senkronaltı: makine motor gibi çalışıyor, güç şebekeden mile akıyor (tahrik motoru frenliyor)." :
    "Senkron civarı: mil gücü kayıpları karşılamaya yetmiyor, eksik şebekeden çekiliyor.";
  s += `<text x="8" y="22" class="ik">${ozetMetin} Çizgi kalınlığı güçle orantılı.</text>`;
  kutu.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Aktif güç akışı: ${a.giris.map((g) => g[0] + " " + fmt(g[1]) + " W").join(", ")}; ${a.cikis.map((g) => g[0] + " " + fmt(g[1]) + " W").join(", ")}">${s}</svg>`;
  verimKartlari(o, a);
}

function verimKartlari(o, a) {
  const kart = (k, v, alt) => `<div class="node"><span class="k">${k}</span><span class="v">${v}</span><span class="s">${alt}</span></div>`;
  const kayip = a.kayip.reduce((s, k) => s + k[1], 0);
  const jen = a.tur === "jen";
  $("#verimKart").innerHTML =
    kart("Mil gücü P_mek", fmtIsaret(a.Pmek, 0) + " W", `T = ${fmtIsaret(o.T, 2)} Nm · ${fmt(o.n)} rpm`) +
    kart("Şebekeye P", fmtIsaret(a.Pg, 0) + " W", "yolverici sonrası") +
    kart("Jeneratör verimi", jen ? "%" + fmt(100 * a.Pg / a.Pmek, 1) : "—", jen ? "P_şebeke / P_mek" : "yalnız üretimde anlamlı") +
    kart("Toplam verim", jen && a.Pkonv ? "%" + fmt(100 * a.Pg / a.Pkonv, 1) : "—", jen && a.Pkonv ? `konvertör girişi ${fmt(a.Pkonv)} W'tan` : "tahrik çalışırken, üretimde") +
    kart("Toplam kayıp", fmt(kayip) + " W", jen && a.Pkonv ? "tahrik dahil" : "makine + yolverici");
}

/* ---------- reaktif güç dengesi ---------- */
function qDengeCiz(o) {
  const kutu = $("#vQ"), W = 1000, H = 120, r = o.r;
  if (!r) { kutu.innerHTML = ""; return; }
  const Qm = r.Q_mak, Qc = r.Qc, Qg = r.Q_in;           // Qm: makinenin çektiği; Qg = Qm − Qc: şebekeden çekilen
  const tam = Math.max(Qm, Qc, 1), x0 = 20, w = W - 40, sk = w / tam, y = 34, h = 30;
  const seg = (x, gen, v, et1) => gen > 0.5 ? `<rect x="${x}" y="${y}" width="${gen * sk}" height="${h}" rx="3" fill="${css(v)}"/>` +
    (gen * sk > 120 ? `<text x="${x + 8}" y="${y + h + 18}">${et1}</text>` : "") : "";
  let s = `<text x="${x0}" y="20" class="ik">Makinenin mıknatıslanması için çektiği reaktif güç: ${fmt(Qm)} VAr. Kaynağı:</text>`;
  if (Qg >= 0) {
    s += seg(x0, Qc, "--cap", `Kondansatör ${fmt(Qc)} VAr`) + seg(x0 + Qc * sk + (Qc > 0.5 ? 2 : 0), Qg, "--grid", `Şebeke ${fmt(Qg)} VAr`);
    s += `<text x="${x0}" y="${H - 6}" class="ik">${Qc > 0.5 ? `Kondansatörler ihtiyacın yüzde ${fmt(100 * Qc / Qm)} kadarını karşılıyor; kalanı şebekeden çekiliyor.` : "Kondansatör kademesi yok: reaktif gücün tamamı şebekeden çekiliyor."}</text>`;
  } else {
    s += seg(x0, Qm, "--cap", `Makineye ${fmt(Qm)} VAr`) + seg(x0 + Qm * sk + 2, -Qg, "--grid", `Şebekeye ${fmt(-Qg)} VAr`);
    s += `<text x="${x0}" y="${H - 6}" class="ik">Aşırı kompanzasyon: kondansatörler (${fmt(Qc)} VAr) makinenin ihtiyacından fazla üretiyor, fazlası şebekeye gidiyor.</text>`;
  }
  kutu.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Reaktif güç dengesi: makine ${fmt(Qm)} VAr, kondansatör ${fmt(Qc)} VAr, şebeke ${fmt(Qg)} VAr">${s}</svg>`;
}

/* ---------- verim–hız grafiği ve kılavuz verim tablosu ---------- */
function kilavuzVerim() {
  const K = VERI.kilavuz; if (!K) return [];
  const o = K.olcumler, w = (n) => 2 * Math.PI * n / 60;
  const sat = (r, et) => ({ n: r.n, T: r.T, Pm: r.T * w(r.n), P: r.P, et });
  return [
    ...o.senkronustu.satirlar.map((r) => sat(r, `s.${o.senkronustu.sayfa}` + (r.test === "teorik" ? " (teorik hız)" : ` (test ${r.test})`))),
    sat(o.verim, `s.${o.verim.sayfa} (test ${o.verim.test})`),
  ].map((d) => Object.assign(d, { eta: 100 * d.P / d.Pm }));
}
function verimTabloYaz() {
  const p = VERI.model && VERI.model.parametreler; if (!p) return;
  const kil = kilavuzVerim();
  $("#vTablo").innerHTML = tablo(`Kılavuz verim hesabı ve model (${S.V_LL} V, dirençler kısa devre)`,
    ["Kaynak", "n (rpm)", "T (Nm)", "P_mek = T·ω (W)", "P (W)", "Kayıp (W)", "η (%)", "Model P_mek (W)", "Model P (W)", "Model η (%)"],
    kil.map((d) => { const r = MODEL.coz(p, { n: d.n, V_LL: S.V_LL, R_seri: 0, bank: 0 });
      return [d.et, fmt(d.n), fmt(d.T, 2), fmt(d.Pm), fmt(d.P), fmt(d.Pm - d.P), fmt(d.eta, 1), fmt(r.P_mek), fmt(r.P_elek), fmt(100 * r.P_elek / r.P_mek, 1)]; }), "sayisal");
}
function verimGrafikKur() {
  const R = VR.R = temaRenk();
  const cv = $("#cEta"), eski = Chart.getChart(cv); if (eski) eski.destroy();
  VR.c = new Chart(cv, {
    data: { datasets: [seriModel(R, "Model", []), seriNokta(R, R.s2, "rect", "Kılavuz (Edibon)", []), seriNokta(R, R.s3, "circle", "Kayıtlarım", []), seriCalisma(R)] },
    options: temelAyar(R, "n (rpm)", "Jeneratör verimi η (%)", { x: { min: 1505, max: 1620, ticks: { color: R.muted, stepSize: 15, padding: 6, callback: (v) => fmt(v) } }, y: { min: 0, max: 100 }, tooltip: ttN("%", 1) }),
  });
  VR.c.options.plugins.legend.labels.filter = (it, d) => d.datasets[it.datasetIndex].data.length > 0;
  VR.kuruldu = true;
}
function verimVeri() {
  if (VR.kuruldu !== true) return;
  const p = VERI.model.parametreler, ds = VR.c.data.datasets, egri = [];
  for (let n = 1505; n <= 1620; n += 1) { const r = MODEL.coz(p, { n, V_LL: S.V_LL, R_seri: 0, bank: 0 }); if (r.P_mek > 0) egri.push({ x: n, y: Math.max(0, 100 * r.P_elek / r.P_mek) }); }
  ds[0].data = egri;
  ds[1].data = kilavuzVerim().map((d) => ({ x: d.n, y: d.eta, et: "Kılavuz " + d.et }));
  ds[2].data = KAYITLAR.filter((k) => k.R === 0 && k.Vs === S.V_LL && !k.darbe && k.Pe > 0 && k.Pmek > 0).map((k) => ({ x: k.n, y: 100 * k.Pe / k.Pmek, et: "kayıt " + k.no }));
  verimNokta(ozet());
  VR.c.update("none");
}
function verimNokta(o) {
  if (VR.kuruldu !== true) return;
  const r = o.r, ok = r && r.R_seri === 0 && r.P_mek > 0 && r.P_elek > 0;
  VR.c.data.datasets[3].data = ok ? [{ x: o.n, y: 100 * r.P_elek / r.P_mek, et: "Çalışma noktası (şimdi)" }] : [];
}

/* ---------- kancalar ---------- */
function verimGoster() {
  if (!verimAcik() || !VERI.model) return;
  const o = ozet(); sankeyCiz(o); qDengeCiz(o); verimTabloYaz();
  VR.son = performance.now();
  if (VR.kuruldu === true) { verimVeri(); return; }
  if (VR.kuruldu === "bekliyor") return;
  VR.kuruldu = "bekliyor";
  chartYukle().then((ok) => {
    if (!ok) { VR.kuruldu = "yok"; $("#vEtaUyari").hidden = false; return; }
    verimGrafikKur(); verimVeri();
  });
}
function verimGuncelle(o) {
  if (!verimAcik() || performance.now() - VR.son < 1000) return;
  VR.son = performance.now();
  sankeyCiz(o); qDengeCiz(o);
  if (VR.kuruldu === true) { verimNokta(o); VR.c.update("none"); }
}
function verimTema() {
  if (VR.kuruldu === true) { VR.c.destroy(); VR.c = null; VR.kuruldu = false; }
  if (verimAcik()) verimGoster();
}
function verimVeriDegisti() { if (verimAcik()) verimGoster(); }
