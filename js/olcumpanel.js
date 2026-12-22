/* olcumpanel.js — "📟 Ölçümler" yüzen paneli.
   Sayfa nerede olursa olsun anlık değerler (hız, gerilim, frekans, üç faz akım, P/Q/S, cos φ, kondansatör, tork, şebeke)
   ve doğrudan hız girişi tek küçük pencerede görünür. Başlığından sürüklenir; yeri ve açık/kapalı durumu saklanır. */
"use strict";

const OP_KEY = "ruzgarikiz-olcumpanel";
const OP = { acik: false, x: null, y: null };

function opSakla() { try { localStorage.setItem(OP_KEY, JSON.stringify(OP)); } catch (e) {} }
function opYukle() { try { Object.assign(OP, JSON.parse(localStorage.getItem(OP_KEY) || "{}")); } catch (e) {} }

function opKonum() {
  const p = $("#olcumPanel");
  if (OP.x == null || innerWidth <= 640) { p.style.left = p.style.top = ""; return; }   // varsayılan: sağ alt köşe
  // pencere küçülünce ekranın dışında kalmasın
  const x = Math.min(Math.max(8, OP.x), innerWidth - p.offsetWidth - 8);
  const y = Math.min(Math.max(8, OP.y), innerHeight - 60);
  p.style.left = x + "px"; p.style.top = y + "px"; p.style.right = "auto"; p.style.bottom = "auto";
}
function opAcKapa(ac) {
  OP.acik = ac;
  $("#olcumPanel").hidden = !ac;
  $("#btnOlcum").setAttribute("aria-expanded", ac);
  $("#btnOlcum").classList.toggle("on", ac);
  $("#btnOlcum").textContent = ac ? "📟 Ölçümler açık ✕" : "📟 Ölçümler";
  $("#btnOlcum").title = ac ? "Ölçüm penceresini kapat" : "Anlık ölçümleri küçük pencerede göster";
  if (ac) { opKonum(); olcumPanelGuncelle(ozet()); }
  opSakla();
}

const opYaz = (id, v) => { const e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; };

function olcumPanelGuncelle(o) {
  if (!OP.acik) return;
  const b = o.bagli, ana = b && S.mod.eald && besleme();
  opYaz("opMod", o.mod); $("#opMod").className = "mode-tag " + o.modSinif;
  opYaz("opN", fmt(o.n)); opYaz("opS", o.n > 1 ? fmtIsaret(100 * o.s, 2) : "—");
  opYaz("opRef", fmt(nRef()) + " rpm · konvertör " + fmt(nRef() / 30, 1) + " Hz" + (tahrikCalisiyor() ? "" : " (tahrik durdu)"));
  opYaz("opVll", ana ? fmt(o.V_LL) : "—"); opYaz("opVln", ana ? fmt(o.V_LN) : "—"); opYaz("opF", ana ? "50,0" : "—");
  // üç faz akım: model dengeli olduğundan üç faz eşittir; çubuk N-MPS ayarına göre doluluk
  const dolu = ana ? Math.min(1.2, o.I / S.mps.ayar) : 0;
  [1, 2, 3].forEach((k) => {
    opYaz("opI" + k, ana ? fmt(o.I, 2) : "—");
    const bar = document.getElementById("opIb" + k);
    bar.style.width = (100 * Math.min(1, dolu)) + "%";
    bar.classList.toggle("asim", dolu > 1);
  });
  opYaz("opIayar", `N-MPS ayarı ${fmt(S.mps.ayar, 1)} A` + (ana && o.I > S.mps.ayar ? " · AŞILDI" : ""));
  opYaz("opP", ana ? fmt(o.P) : "—"); opYaz("opQ", ana ? fmtIsaret(o.Q, 0) : "—");
  opYaz("opSS", ana ? fmt(o.S) : "—"); opYaz("opPf", ana ? fmt(o.cos_phi, 2) : "—");
  opYaz("opBank", o.bank + " / 3"); opYaz("opQc", fmt(o.Qc));
  const art = (s) => s.replace(/^\+/, "");               // + işareti yalnız yön anlatan yerlerde
  opYaz("opT", art(fmtIsaret(o.T, 2))); opYaz("opTy", art(fmtIsaret(o.tork_yuzde, 0))); opYaz("opPm", art(fmtIsaret(o.P_mek, 0)));
  opYaz("opPg", b ? fmtIsaret(o.P_elek - (o.r ? o.r.kayip.seri : 0), 0) : "—"); opYaz("opQg", b ? fmtIsaret(o.Q_in, 0) : "—");
  const inp = $("#opHiz"); if (document.activeElement !== inp) inp.value = Math.round(nRef());
}

function olcumPanelKur() {
  opYukle();
  $("#btnOlcum").addEventListener("click", () => opAcKapa(!OP.acik));
  $("#opKapat").addEventListener("click", () => opAcKapa(false));
  hizGirisBagla($("#opHizForm"));
  // başlıktan sürükleme (masaüstü)
  const bas = $("#opBaslik"), p = $("#olcumPanel");
  let s = null;
  bas.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button") || innerWidth <= 640) return;
    const r = p.getBoundingClientRect();
    s = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    bas.setPointerCapture(e.pointerId); p.classList.add("suruk");
  });
  bas.addEventListener("pointermove", (e) => { if (!s) return; OP.x = e.clientX - s.dx; OP.y = e.clientY - s.dy; opKonum(); });
  ["pointerup", "pointercancel"].forEach((t) => bas.addEventListener(t, () => { if (s) { s = null; p.classList.remove("suruk"); opSakla(); } }));
  bas.addEventListener("dblclick", () => { OP.x = OP.y = null; opKonum(); opSakla(); });   // çift tık: köşeye geri
  addEventListener("resize", opKonum);
  opAcKapa(!!OP.acik);
}
