/* rehber.js — "Nasıl kullanılır?" penceresi ve rehberli deney.
   Rehber açıkken sahnenin üstünde sıradaki adım yazar ve basılacak düğme sahnede yanıp sönen bir çerçeveyle gösterilir.
   Adımlar durum makinesinden gelir (durum.js → siradakiAdim), yani öğrenci sırayı bozsa da rehber doğru adımı gösterir. */
"use strict";

const REHBER = { acik: false, hedef: null, bitti: false };

function rehberHedefKutusu(hedef) {
  const svg = $("#sahneSvg");
  const t = svg.querySelector(`[aria-label^="${hedef}"]`); if (!t) return null;
  const b = t.getBBox();
  // öğenin kendi koordinatlarından sahne koordinatlarına (ebeveyn dönüşümleri dahil)
  const m = svg.getScreenCTM().inverse().multiply(t.getScreenCTM());
  const nok = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => {
    const p = svg.createSVGPoint(); p.x = x; p.y = y; return p.matrixTransform(m);
  });
  const xs = nok.map((p) => p.x), ys = nok.map((p) => p.y);
  return { el: t, x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}

function rehberGuncelle(adim) {
  const [metin, hedef] = adim;
  const serit = $("#rehberSerit");
  serit.hidden = !REHBER.acik;
  let kat = $("#rehberKatman");
  if (!REHBER.acik) { if (kat) kat.innerHTML = ""; return; }
  $("#rehberMetin").textContent = metin;
  $("#rehberGoster").hidden = !hedef;
  if (!kat) {   // en üstte çizilsin diye sahnenin sonuna eklenir; tıklamaları engellemez
    kat = document.createElementNS("http://www.w3.org/2000/svg", "g");
    kat.id = "rehberKatman"; kat.setAttribute("pointer-events", "none"); kat.setAttribute("aria-hidden", "true");
    $("#sahneSvg").appendChild(kat);
  }
  const k = hedef ? rehberHedefKutusu(hedef) : null;
  REHBER.hedef = k ? k.el : null;
  kat.innerHTML = k ? `<rect class="rehber-halka" x="${k.x - 6}" y="${k.y - 6}" width="${k.w + 12}" height="${k.h + 12}" rx="8"/>` : "";
  // son adıma gelindi: bir kez kutla
  if (!hedef && bagli() && S.ars.cb >= 3 && S.n >= 1501 && !REHBER.bitti) {
    REHBER.bitti = true;
    toast("Tebrikler: jeneratör senkronüstünde şebekeye güç veriyor. Şimdi ölçüm alın ve grafiklere bakın.", 5000);
  }
}

function rehberAc() {
  REHBER.acik = true; REHBER.bitti = false;
  $("#sahne").scrollIntoView({ behavior: "smooth", block: "start" });
  updateUi();
}
function rehberKapat() { REHBER.acik = false; updateUi(); }

function rehberKur() {
  const dlg = $("#yardim");
  $("#btnHelp").addEventListener("click", () => { dlg.showModal(); });
  $("#yardimKapat").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });   // arka plana tıklayınca kapan
  $("#rehberBaslat").addEventListener("click", () => { dlg.close(); rehberAc(); });
  $("#rehberKapat").addEventListener("click", rehberKapat);
  $("#rehberGoster").addEventListener("click", () => {
    if (!REHBER.hedef) return;
    REHBER.hedef.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
    REHBER.hedef.focus({ preventScroll: true });
  });
  // ilk ziyarette bir kez ipucu
  try {
    if (!localStorage.getItem("ruzgarikiz-ilk")) {
      localStorage.setItem("ruzgarikiz-ilk", "1");
      setTimeout(() => toast("İlk kez mi? Sağ üstteki ❓ Nasıl kullanılır? düğmesiyle rehberli deneyi başlatabilirsiniz.", 6000), 1200);
    }
  } catch (e) {}
}
