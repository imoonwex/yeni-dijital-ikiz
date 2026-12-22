/* Tam ekran: deney rafını (rehber şeridiyle birlikte) ekranın tamamına yayar.
   Tarayıcı destekliyorsa gerçek tam ekran (Fullscreen API) kullanılır; desteklemiyorsa
   (ör. iPhone Safari) sahne sayfanın üstüne sabitlenerek pencereyi kaplar.
   Tam ekranda yalnız sahne görüneceği için Ölçümler düğmesi/penceresi ve bildirimler
   sahnenin içine taşınır, çıkınca yerlerine döner. */
const TAM = { acik: false };
const tamKutu = () => $(".sahne-sutun");
const tamGercek = () => document.fullscreenElement || document.webkitFullscreenElement;

function tamTasi(icine) {
  const hedef = icine ? tamKutu() : document.body;
  ["#toast", "#btnOlcum", "#olcumPanel"].forEach((s) => { const e = $(s); if (e) hedef.appendChild(e); });
}

function tamGorunum(ac) {
  TAM.acik = ac;
  tamKutu().classList.toggle("tam", ac);
  document.body.classList.toggle("tam-acik", ac);
  tamTasi(ac);
  const b = $("#btnTam");
  b.setAttribute("aria-pressed", String(ac));
  b.setAttribute("aria-label", ac ? "Tam ekrandan çık" : "Tam ekran");
  // rehber halkası ekran koordinatıyla çizildiği için yerleşim değişince yeniden hesaplansın
  if (typeof updateUi === "function") requestAnimationFrame(() => updateUi());
}

async function tamEkran(ac = !TAM.acik) {
  const k = tamKutu();
  if (ac) {
    tamGorunum(true);
    const iste = k.requestFullscreen || k.webkitRequestFullscreen;
    if (iste) { try { await iste.call(k); } catch (e) { /* izin verilmezse sabitlenmiş görünüm kalır */ } }
    toast("Tam ekrandan çıkmak için sol alttaki düğmeye basın" + (matchMedia("(hover: hover)").matches ? " ya da Esc tuşuna." : "."));
  } else {
    if (tamGercek()) { const cik = document.exitFullscreen || document.webkitExitFullscreen; try { await cik.call(document); } catch (e) {} }
    tamGorunum(false);
  }
}

function tamEkranKur() {
  $("#btnTam").addEventListener("click", () => tamEkran());
  $("#btnTamCik").addEventListener("click", () => tamEkran(false));
  // Esc ile ya da tarayıcının kendi düğmesiyle gerçek tam ekrandan çıkılınca görünümü de kapat
  const degisti = () => { if (!tamGercek() && TAM.acik) tamGorunum(false); };
  document.addEventListener("fullscreenchange", degisti);
  document.addEventListener("webkitfullscreenchange", degisti);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && TAM.acik && !tamGercek() && !document.querySelector("dialog[open]")) tamEkran(false);
  });
}
