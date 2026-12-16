/* sekmeler.js — sekme içerikleri: Model notları (veri kaynağı, kılavuz tabloları, parametreler, model deneme).
   Grafikler js/grafikler.js, Ölçüm tablosu js/kayitlar.js; Konu anlatımı ve Verim Aşama 6. */
"use strict";

/* ---------- veri kaynağı etiketi ---------- */
function renderKaynak() {
  const json = VERI.kaynak === "json" && VERI.modelKaynak === "json";
  const txt = json ? "Veri kaynağı: veri/kilavuz_olcumleri.json ve veri/model.json"
    : "Veri kaynağı: gömülü yedek (JSON okunamadı)";
  [$("#veriKaynak"), $("#notKaynak")].forEach((e) => { if (e) { e.textContent = txt; e.classList.toggle("warn", !json); } });
}

/* ---------- kılavuz ölçüm tabloları ---------- */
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
    tablo(`${v.baslik} — s.${v.sayfa}`, [...H, "P_mek (W)", "Kayıp (W)"], [[...satir(v), fmt(v.P_mek_W), fmt(v.kayip_W)]]) +
    (K.moduller.konvertor.ekran_ornegi ? (() => { const e = K.moduller.konvertor.ekran_ornegi;
      return tablo(`Konvertör ekranı örneği — ${e.kaynak}`, ["Hız (r/min)", "Akım (A)", "Güç (kW)", "Tork (%)", "Gerilim (V)", "Yük faktörü (%)"],
        [[fmt(e.n_rpm), fmt(e.I_A, 2), fmt(e.P_kW, 2), fmt(e.tork_yuzde), fmt(e.V), fmt(e.yuk_yuzde)]]); })() : "");
}

/* ---------- eşdeğer devre parametreleri ve karşılaştırma ---------- */
const BUYUKLUK_AD = { V_LN: "V_LN", I: "I", P: "P", Q: "Q", T: "T (tork)", n: "n (model)" };
function hataSinif(h, w) {
  if (h == null) return "";
  const a = Math.abs(h);
  return a <= 5 ? "iyi" : a <= 10 ? "orta" : w < 1 ? "dusuk-agirlik" : "kotu";
}
function renderModel() {
  const M = VERI.model, kutu = $("#modelParam");
  if (!M) { kutu.innerHTML = '<p class="src warn">Model parametreleri bulunamadı.</p>'; return; }
  const p = M.parametreler, sinirda = M.sinirda || [];
  const ondalik = (v) => (v >= 100 ? 0 : v >= 10 ? 2 : 3);
  const satirlar = ["R1", "X1", "R2", "Xm0", "E0", "k", "Rfe", "Tsur"].map((a) => [
    a === "R2" ? "R2'" : a === "X1" ? "X1 = X2'" : a,
    fmt(p[a], ondalik(p[a])) + (M.birimler[a] ? " " + M.birimler[a] : ""),
    M.aciklamalar[a],
    sinirda.includes(a) ? '<span class="rozet uyari" title="Arama sınırına dayandı: kılavuz verisi bu parametreyi belirleyemiyor">sınırda</span>' : "",
  ]);
  kutu.innerHTML =
    `<p class="hint">Kalibrasyon gerilimi ${fmt(M.V_LL_kalibrasyon)} V (L-L) · oturtma tarihi ${M.olusturma} · amaç fonksiyonu ${fmt(M.amac, 4)}. ` +
    `Doyma: X<sub>m</sub>(E) = X<sub>m0</sub> / (1 + (E/E<sub>0</sub>)<sup>k</sup>).</p>` +
    tablo("Eşdeğer devre parametreleri (faz başına, yıldız)", ["Parametre", "Değer", "Anlamı", ""], satirlar);

  const k = M.karsilastirma.filter((r) => r.olcum != null);
  $("#modelKars").innerHTML = tablo("Kılavuz ölçümü – model karşılaştırması (380 V)", ["Nokta", "Büyüklük", "Ölçüm", "Model", "Hata"],
    k.map((r) => {
      const d = r.buyukluk === "I" || r.buyukluk === "T" ? 2 : 0;
      return [r.nokta + (r.agirlik < 1 ? ' <span class="rozet">düşük ağırlık</span>' : ""), BUYUKLUK_AD[r.buyukluk] || r.buyukluk,
        fmt(r.olcum, d) + " " + r.birim, fmt(r.model, d) + " " + r.birim,
        `<span class="hata ${hataSinif(r.hata_yuzde, r.agirlik)}">${fmtIsaret(r.hata_yuzde)} %</span>`];
    }), "kars");
}

/* ---------- model deneme: hız, bank, seri direnç seç → kararlı hal ---------- */
function modelDeneme() {
  if (!VERI.model || !window.MODEL) return;
  const n = +$("#mdN").value, bank = +$("#mdBank").value, Rs = +$("#mdR").value, V = +$("#mdV").value;
  $("#mdNv").textContent = fmt(n) + " rpm";
  const r = MODEL.coz(VERI.model.parametreler, { n, V_LL: V, R_seri: Rs, bank }), a = MODEL.analizor(r);
  const eta = r.P_mek > 0 && r.P_elek > 0 ? 100 * r.P_elek / r.P_mek : null;
  const mod = r.s < -0.0005 ? "Senkronüstü (jeneratör)" : r.s > 0.0005 ? "Senkronaltı (motor)" : "Senkron";
  const k = r.kayip;
  $("#mdOut").innerHTML = tablo("", ["Büyüklük", "Değer"], [
    ["Kayma s", fmtIsaret(100 * r.s, 2) + " % · " + mod],
    ["N-EALD: V_LN / V_LL", fmt(a.V_LN, 1) + " V / " + fmt(a.V_LL, 0) + " V"],
    ["N-EALD: I", fmt(a.I, 2) + " A"],
    ["N-EALD: P · Q · S", fmt(a.P) + " W · " + fmt(a.Q) + " VAr · " + fmt(a.S) + " VA"],
    ["N-EALD: cos φ", fmt(a.cos_phi, 2)],
    ["Kondansatör Qc", fmt(r.Qc) + " VAr"],
    ["Tahrik torku", fmt(r.T_tahrik, 2) + " Nm (%" + fmt(r.tork_yuzde) + " / 10,16 Nm)"],
    ["P_mek (milden)", fmt(r.P_mek) + " W"],
    ["P_elek (şebekeye)", fmt(r.P_elek) + " W" + (eta != null ? " · η = %" + fmt(eta, 1) : "")],
    ["Kayıplar Cu1 · Cu2 · Fe · sürt.", [k.cu1, k.cu2, k.fe, k.sur].map((x) => fmt(x)).join(" · ") + " W" + (Rs ? " · yolverici " + fmt(k.seri) + " W" : "")],
  ]);
}

function renderModelNotlari() {
  renderKaynak();
  renderKilavuz();
  renderModel();
  modelDeneme();
}
["#mdN", "#mdBank", "#mdR", "#mdV"].forEach((s) => { const e = $(s); if (e) e.addEventListener("input", modelDeneme); });
