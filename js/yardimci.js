/* yardimci.js — tüm dosyaların kullandığı küçük yardımcılar. İlk yüklenen uygulama dosyasıdır. */
"use strict";

const $ = (s) => document.querySelector(s);

// Sayı biçimi (Türkçe: ondalık virgül, binlik nokta)
function fmt(x, d = 0) {
  if (x == null || !isFinite(x)) return "—";
  return x.toLocaleString("tr-TR", { minimumFractionDigits: d, maximumFractionDigits: d });
}
// İşaretli sayı (+/−), hata yüzdeleri için
function fmtIsaret(x, d = 1) {
  if (x == null || !isFinite(x)) return "—";
  const m = fmt(Math.abs(x), d);
  if (Math.abs(x) < 0.5 * Math.pow(10, -d)) return m;          // yuvarlanınca sıfırsa işaret koyma
  return (x > 0 ? "+" : "−") + m;
}
function mmss(t) {
  const s = Math.floor(t), m = Math.floor(s / 60);
  return (m < 100 ? String(m).padStart(2, "0") : m) + ":" + String(s % 60).padStart(2, "0");
}
function toast(msg, ms = 2600) {
  const e = $("#toast"); e.textContent = msg; e.classList.add("show");
  clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.remove("show"), ms);
}
// Basit HTML tablo üretici: basliklar ve satirlar zaten biçimlenmiş metin/HTML
function tablo(baslik, basliklar, satirlar, sinif = "") {
  const th = basliklar.map((h) => `<th>${h}</th>`).join("");
  const tr = satirlar.map((r) => "<tr>" + r.map((c) => `<td>${c}</td>`).join("") + "</tr>").join("");
  return `<div class="tbl-wrap"><table class="tbl ${sinif}">${baslik ? `<caption>${baslik}</caption>` : ""}<thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`;
}

/* Doğrudan hız girişi: "1500", "1.578" ya da "1542,5" kabul edilir; 0–1800 rpm (potansiyometre aralığı) */
function hizAyarla(deger) {
  const v = parseFloat(String(deger).replace(/\s/g, "").replace(/\.(?=\d{3}$)/, "").replace(",", "."));
  if (!isFinite(v) || v < 0 || v > AYAR.pot_max) { toast(`Hız 0–${AYAR.pot_max} rpm arasında olmalı.`); return false; }
  EYLEM.pot(v / AYAR.pot_max);
  if (!tahrikCalisiyor()) toast(`Hedef hız ${fmt(v)} rpm. Tahrik çalışmıyor: N-VVCA2K START gerekli.`);
  if (typeof updateUi === "function") updateUi();
  return true;
}
function hizGirisBagla(form) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = form.querySelector("input");
    if (hizAyarla(inp.value)) inp.blur();
  });
  form.querySelectorAll("[data-rpm]").forEach((b) => b.addEventListener("click", () => hizAyarla(b.dataset.rpm)));
}
