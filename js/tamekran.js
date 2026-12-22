/* Tam ekran: tarayıcının adres çubuğu/sekmeleri gizlenir, deney rafı ekran yüksekliğine
   büyütülür ve en üste kaydırılır. Tam ekrana <body> alınır ve kaydırma body'nin kendisine
   verilir (stil.css: body:fullscreen). <html> tam ekrana alınınca bazı tarayıcılar sayfa
   kaydırmasını kilitliyor; bu yüzden kök eleman kullanılmıyor.
   Tarayıcı tam ekranı desteklemiyorsa (ör. iPhone Safari) yalnızca raf büyütülür. */
const TAM = { acik: false };
const tamGercek = () => document.fullscreenElement || document.webkitFullscreenElement;

function tamGorunum(ac) {
  TAM.acik = ac;
  document.body.classList.toggle("tam-acik", ac);
  // tam ekrandayken üst bardaki simge gizlenir; çıkış yalnız "Tam ekrandan çık" düğmesiyle (ya da Esc)
  if (!ac && document.activeElement === $("#btnTamCik")) $("#btnTam").focus({ preventScroll: true });
  else if (ac) $("#btnTamCik").focus({ preventScroll: true });
  requestAnimationFrame(() => {
    if (ac) $(".sahne-sutun").scrollIntoView({ block: "start" });
    // rehber halkası ekran koordinatıyla çizildiği için yerleşim değişince yeniden hesaplansın
    if (typeof updateUi === "function") updateUi();
  });
}

async function tamEkran(ac = !TAM.acik) {
  const k = document.body;
  if (ac) {
    const iste = k.requestFullscreen || k.webkitRequestFullscreen;
    if (iste) { try { await iste.call(k); } catch (e) { /* izin verilmezse yalnız raf büyür */ } }
    tamGorunum(true);
    toast("Tam ekrandan çıkmak için sol alttaki düğmeye basın" + (matchMedia("(hover: hover)").matches ? " ya da Esc tuşuna." : "."));
  } else {
    if (tamGercek()) { const cik = document.exitFullscreen || document.webkitExitFullscreen; try { await cik.call(document); } catch (e) {} }
    tamGorunum(false);
  }
}

function tamEkranKur() {
  $("#btnTam").addEventListener("click", () => tamEkran(true));
  $("#btnTamCik").addEventListener("click", () => tamEkran(false));
  // Esc ile ya da tarayıcının kendi düğmesiyle tam ekrandan çıkılınca görünümü de kapat
  const degisti = () => { if (!tamGercek() && TAM.acik) tamGorunum(false); };
  document.addEventListener("fullscreenchange", degisti);
  document.addEventListener("webkitfullscreenchange", degisti);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && TAM.acik && !tamGercek() && !document.querySelector("dialog[open]")) tamEkran(false);
  });
}
