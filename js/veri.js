/* veri.js — kılavuz ölçümlerini veri/*.json'dan okur; okunamazsa gömülü yedeği (js/gomulu_veri.js) kullanır.
   Not: GitHub Pages büyük/küçük harf duyarlı; yollar dosya adlarıyla birebir aynı olmalı. */
"use strict";

const VERI = {
  kilavuz: null,      // veri/kilavuz_olcumleri.json
  lab: [],            // veri/lab_olcumleri.json → noktalar (boş olabilir)
  kaynak: "gomulu",   // "json" | "gomulu"
};

// Gömülü yedekle hemen başla: sayfa JSON gelmeden de çalışsın.
(function () {
  const g = window.GOMULU_VERI || {};
  VERI.kilavuz = g.kilavuz || null;
})();

function kilavuzGecerli(d) {
  const o = d && d.olcumler;
  return !!(o && o.kompanzasyon && Array.isArray(o.kompanzasyon.satirlar) && o.kompanzasyon.satirlar.length === 4 &&
    o.senkronustu && Array.isArray(o.senkronustu.satirlar) && o.senkronalti && o.verim && o.senkronizasyon &&
    d.makine && isFinite(d.makine.ns_rpm));
}

async function jsonOku(yol) {
  const res = await fetch(yol, { cache: "no-store" });
  if (!res.ok) throw new Error(yol + " → HTTP " + res.status);
  return res.json();
}

// Sonuç: true = JSON'dan okundu, false = gömülü yedek kullanılıyor
async function veriYukle() {
  let tamam = false;
  try {
    const d = await jsonOku("veri/kilavuz_olcumleri.json");
    if (!kilavuzGecerli(d)) throw new Error("kilavuz_olcumleri.json biçimi hatalı");
    VERI.kilavuz = d;
    VERI.kaynak = "json";
    tamam = true;
    console.info("[veri] kilavuz_olcumleri.json yüklendi");
  } catch (e) {
    VERI.kaynak = "gomulu";
    console.warn("[veri] JSON okunamadı, gömülü yedek kullanılıyor:", e.message);
  }
  // Kendi laboratuvar ölçümleri (isteğe bağlı; yoksa ya da boşsa sessizce geç)
  try {
    const l = await jsonOku("veri/lab_olcumleri.json");
    VERI.lab = Array.isArray(l.noktalar) ? l.noktalar.filter((p) => p && isFinite(p.n)) : [];
    if (VERI.lab.length) console.info("[veri] lab_olcumleri.json:", VERI.lab.length, "nokta");
  } catch (e) { VERI.lab = []; }
  return tamam;
}
