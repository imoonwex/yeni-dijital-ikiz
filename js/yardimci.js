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
