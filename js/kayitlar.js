/* kayitlar.js — Ölçüm tablosu: "Noktayı kaydet", CSV indir, kopyala, son satırı sil, temizle.
   Kayıtlar tarayıcıda (localStorage) saklanır. Değerler N-EALD'nin gösterdiği gibidir
   (P her zaman +, üretimde Q −); grafikler için şebeke yönlü P ve makinenin çektiği Q de saklanır. */
"use strict";

const KAYIT_KEY = "ruzgarikiz-kayitlar";
let KAYITLAR = [];

// Sütunlar: [anahtar, başlık, ondalık]
const KAYIT_SUTUN = [
  ["no", "#", 0], ["zaman", "Zaman", null], ["n", "n (rpm)", 0], ["s", "s (%)", 2],
  ["tork", "Tork (%)", 0], ["T", "T (Nm)", 2], ["Pmek", "P_mek (W)", 0],
  ["V", "V L-L (V)", 0], ["I", "I (A)", 2], ["P", "P (W)", 0], ["Q", "Q (VAr)", 0], ["S", "S (VA)", 0], ["pf", "cos φ", 2],
  ["bank", "Kademe", 0], ["Qc", "Qc (VAr)", 0], ["R", "R seri (Ω)", 0], ["Vs", "Şebeke (V)", 0], ["mod", "Mod", null],
];

function kayitYukle() {
  try {
    const d = JSON.parse(localStorage.getItem(KAYIT_KEY) || "[]");
    KAYITLAR = Array.isArray(d) ? d.filter((k) => k && isFinite(k.n)) : [];
  } catch (e) { KAYITLAR = []; }
}
function kayitSakla() { try { localStorage.setItem(KAYIT_KEY, JSON.stringify(KAYITLAR)); } catch (e) {} }

function noktayiKaydet() {
  const o = ozet();
  if (!o.bagli) { toast("Jeneratör şebekeye bağlı değil: N-EALD'de ölçülecek değer yok. Önce BREAKER'ı kapatın."); return; }
  if (!S.mod.eald) { toast("N-EALD kapalı: kırmızı anahtarını açın."); return; }
  const r = o.r;
  KAYITLAR.push({
    no: (KAYITLAR.length ? KAYITLAR[KAYITLAR.length - 1].no : 0) + 1,
    zaman: mmss(S.t), n: o.n, s: 100 * o.s, tork: o.tork_yuzde, T: o.T, Pmek: o.P_mek,
    V: o.V_LL, I: o.I, P: o.P, Q: o.Q, S: o.S, pf: o.cos_phi,
    bank: o.bank, Qc: o.Qc, R: Rseri(), Vs: S.V_LL, mod: o.mod,
    Pe: r.P_elek, Qm: r.Q_mak, darbe: !!r.I_darbe,
  });
  kayitSakla(); kayitCiz();
  toast(`Kayıt ${KAYITLAR.length}: ${fmt(o.n)} rpm · P ${fmt(o.P)} W · Q ${fmt(o.Q)} VAr` + (r.I_darbe ? " (geçici durum sürüyordu)" : ""));
  if (window.grafikVeriDegisti) grafikVeriDegisti();
}

function hucre(k, [a, , d]) {
  const v = k[a];
  if (d == null) return v;
  if (a === "s" || a === "tork" || a === "Q") return fmtIsaret(v, d);
  return fmt(v, d);
}

function kayitCiz() {
  $("#kayitSay").textContent = KAYITLAR.length;
  const kutu = $("#kayitTablo"); if (!kutu) return;
  ["#btnCsv", "#btnKopyala", "#btnSonSil", "#btnTemizle"].forEach((s) => { $(s).disabled = !KAYITLAR.length; });
  if (!KAYITLAR.length) {
    kutu.innerHTML = '<p class="yakinda">Henüz kayıt yok. Jeneratörü şebekeye bağlayın, hızı ya da kondansatör kademesini değiştirin ve her durumda <b>📌 Noktayı kaydet</b>\'e basın. ' +
      'Örnek: CB3 kapandıktan sonra 1500 → 1520 → 1540 → 1560 → 1578 rpm; ya da P ≈ 400 W\'ta 0, 1, 2, 3 kademe (kılavuz s.72–74).</p>';
    return;
  }
  kutu.innerHTML = tablo("", KAYIT_SUTUN.map((c) => c[1]),
    KAYITLAR.map((k) => KAYIT_SUTUN.map((c) => hucre(k, c) + (c[0] === "I" && k.darbe ? " *" : ""))), "kayit");
  if (KAYITLAR.some((k) => k.darbe)) kutu.insertAdjacentHTML("beforeend", '<p class="hint">* Kayıt anında bağlama darbesi sürüyordu; akım kararlı değerden yüksek.</p>');
}

/* CSV: Excel (Türkçe) uyumlu — ; ayraç, ondalık virgül, UTF-8 BOM */
function csvMetni() {
  const sayi = (v, d) => (d == null ? String(v) : Number(v).toFixed(d).replace(".", ","));
  const satirlar = [KAYIT_SUTUN.map((c) => c[1]).join(";")].concat(
    KAYITLAR.map((k) => KAYIT_SUTUN.map((c) => sayi(k[c[0]], c[2])).join(";")));
  return satirlar.join("\r\n");
}
function csvIndir() {
  const blob = new Blob(["﻿" + csvMetni()], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "ruzgar_olcumleri_" + new Date().toISOString().slice(0, 10) + ".csv";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function kopyala() {
  // Sekmeyle ayrılmış metin: Excel/Word'e yapıştırınca tablo olur
  const t = csvMetni().replace(/;/g, "\t");
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject())
    .then(() => toast("Tablo panoya kopyalandı (Excel'e yapıştırabilirsiniz)."))
    .catch(() => toast("Kopyalanamadı: tarayıcı panoya erişime izin vermedi. CSV indir'i kullanın."));
}

function kayitlarKur() {
  kayitYukle(); kayitCiz();
  $("#btnKaydet").addEventListener("click", noktayiKaydet);
  $("#btnKaydet2").addEventListener("click", noktayiKaydet);
  $("#btnKayitGit").addEventListener("click", () => { $("#tb3").click(); $("#tp3").scrollIntoView({ behavior: "smooth", block: "start" }); });
  $("#btnCsv").addEventListener("click", csvIndir);
  $("#btnKopyala").addEventListener("click", kopyala);
  $("#btnSonSil").addEventListener("click", () => { KAYITLAR.pop(); kayitSakla(); kayitCiz(); if (window.grafikVeriDegisti) grafikVeriDegisti(); });
  $("#btnTemizle").addEventListener("click", () => {
    if (!confirm(KAYITLAR.length + " kaydın tümü silinsin mi?")) return;
    KAYITLAR = []; kayitSakla(); kayitCiz(); if (window.grafikVeriDegisti) grafikVeriDegisti();
  });
}
