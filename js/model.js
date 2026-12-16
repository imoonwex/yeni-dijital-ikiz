/* model.js — indüksiyon makinesi kararlı hal modeli (faz başına T-eşdeğer devresi, yıldız).
   Hem tarayıcıda (window.MODEL) hem Node'da (require) çalışır; oturtma betiği aynı kodu kullanır.

   Devre (faz başına):  şebeke Vg ── R_seri (N-ARS) ──┬── Vt (analizör burada ölçer)
                                                      ├── C (N-CAR19T3, k kademe × 7 µF, yıldız)
                                                      └── R1 + jX1 ──┬── E ── Rfe ∥ jXm(E)
                                                                     └── R2'/s + jX2'
   Yük yönü kuralı (makineye giren pozitif): P_in > 0 motor, P_in < 0 jeneratör.
   Mekanik: T_em = P_hava/ω_s (motor yönü pozitif); tahrik motorunun verdiği tork
            T_tahrik = −T_em + T_sur (sürtünme+vantilasyon karşılanır).            */
(function (kok) {
  "use strict";

  /* ---- küçük kompleks sayı yardımcıları ---- */
  const C = (re, im = 0) => ({ re, im });
  const add = (a, b) => C(a.re + b.re, a.im + b.im);
  const sub = (a, b) => C(a.re - b.re, a.im - b.im);
  const mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const div = (a, b) => { const d = b.re * b.re + b.im * b.im; return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
  const inv = (a) => div(C(1), a);
  const abs = (a) => Math.hypot(a.re, a.im);
  const par = (a, b) => div(mul(a, b), add(a, b));          // paralel empedans
  const conj = (a) => C(a.re, -a.im);

  const SABIT = { p: 2, Tn_tahrik: 10.16, C_kademe_uF: 7, R_kademe: 33, f: 50 };

  // Mıknatıslanma reaktansı, hava aralığı gerilimine bağlı (basit doyma eğrisi)
  function Xm(p, E) { return p.Xm0 / (1 + Math.pow(Math.max(E, 0) / p.E0, p.k)); }

  /* ---- kararlı hal çözümü ----
     p: parametreler {R1, X1, X2, R2, Xm0, E0, k, Rfe, Tsur}
     o: {n (rpm), V_LL (V), f (Hz), R_seri (Ω/faz), bank (0–3)}                        */
  function coz(p, o) {
    const f = o.f || SABIT.f, w = 2 * Math.PI * f;
    const ns = 60 * f / SABIT.p, ws = 2 * Math.PI * ns / 60, wr = 2 * Math.PI * o.n / 60;
    let s = (ns - o.n) / ns;
    if (Math.abs(s) < 1e-6) s = s < 0 ? -1e-6 : 1e-6;      // tam senkronda R2'/s → ∞ (rotor akımı ≈ 0)
    const Vg = C(o.V_LL / Math.sqrt(3));
    const Rs = o.R_seri || 0;
    const Cf = (o.bank || 0) * SABIT.C_kademe_uF * 1e-6;
    const Yc = C(0, w * Cf);
    const X1 = p.X1 * f / 50, X2 = p.X2 * f / 50;             // reaktanslar frekansla orantılı
    const Z1 = C(p.R1, X1), Z2 = C(p.R2 / s, X2);

    // Doyma: Xm(E) sabit nokta yinelemesi (sönümlü)
    let xm = p.Xm0 / 2, E = C(0), Vt = C(0), I1 = C(0), Zm = C(1);
    for (let i = 0; i < 60; i++) {
      const Zmag = par(C(p.Rfe), C(0, xm * f / 50));
      Zm = add(Z1, par(Zmag, Z2));
      const Yt = add(inv(Zm), Yc);
      Vt = div(Vg, add(C(1), mul(C(Rs), Yt)));
      I1 = div(Vt, Zm);
      E = sub(Vt, mul(I1, Z1));
      const yeni = Xm(p, abs(E) * 50 / f);                    // V/f oranına göre doyma
      if (Math.abs(yeni - xm) < 1e-7 * xm) { xm = yeni; break; }
      xm = 0.5 * xm + 0.5 * yeni;
    }
    const Ic = mul(Vt, Yc);
    const I = add(I1, Ic);                                     // hat akımı (makine + kondansatör)
    const I2 = div(E, Z2), Ife = div(E, C(p.Rfe));
    const Sin = mul(C(3), mul(Vt, conj(I)));                   // analizör noktasında giren güç
    const Sm = mul(C(3), mul(Vt, conj(I1)));                   // yalnız makine
    const Phava = 3 * abs(I2) ** 2 * p.R2 / s;                 // hava aralığı gücü (motor yönü +)
    const Tem = Phava / ws;
    const Tsur = o.n > 0 ? p.Tsur : 0;
    const Ttahrik = -Tem + Tsur;                               // tahrik motorunun mil torku
    const kayip = {
      cu1: 3 * abs(I1) ** 2 * p.R1,
      cu2: 3 * abs(I2) ** 2 * p.R2,
      fe: 3 * abs(Ife) ** 2 * p.Rfe,
      sur: Tsur * wr,
      seri: 3 * abs(I) ** 2 * Rs,                              // N-ARS dirençlerinde ısı
    };
    const Iabs = abs(I), Sabs = 3 * abs(Vt) * Iabs;
    return {
      s, n: o.n, ns, f, V_LL: o.V_LL, bank: o.bank || 0, R_seri: Rs,
      Vt_LN: abs(Vt), Vt_LL: abs(Vt) * Math.sqrt(3), E: abs(E), Xm: xm,
      I: Iabs, I_mak: abs(I1), I2: abs(I2),
      P_in: Sin.re, Q_in: Sin.im, S: Sabs, cos_phi: Sabs > 0 ? Math.abs(Sin.re) / Sabs : 0,
      Q_mak: Sm.im, Q_kond: -3 * abs(Vt) ** 2 * w * Cf,        // kondansatör reaktif "tüketimi" (negatif = üretir)
      Qc: 3 * abs(Vt) ** 2 * w * Cf,                            // kondansatörün verdiği reaktif güç (pozitif)
      T_em: Tem, T_tahrik: Ttahrik, tork_yuzde: 100 * Ttahrik / SABIT.Tn_tahrik,
      P_mek: Ttahrik * wr,                                      // tahrik motorundan mile verilen güç
      P_elek: -Sin.re,                                          // şebekeye verilen aktif güç (jeneratör yönü +)
      kayip,
      faz: { Vt: Math.atan2(Vt.im, Vt.re), I: Math.atan2(I.im, I.re) },
    };
  }

  /* N-EALD (PM135EH) gösterimi: kılavuz s.72 ve s.99'a göre
     P her zaman pozitif okunur; Q, aktif güç makineye akıyorsa olduğu gibi, şebekeye akıyorsa işaret değiştirerek.
     → üretimde P > 0, Q < 0 (jeneratör reaktif tüketir); motor modunda P > 0, Q > 0.                       */
  function analizor(r) {
    const yon = r.P_in >= 0 ? 1 : -1;
    return { P: Math.abs(r.P_in), Q: yon * r.Q_in, S: r.S, I: r.I, cos_phi: r.cos_phi, V_LN: r.Vt_LN, V_LL: r.Vt_LL };
  }

  // Şebekeye istenen aktif gücü (P_elek) veren hızı bul (ikiye bölme; P_elek hızla artar)
  function hizBul(p, Phedef, o) {
    let a = 1500.05, b = 1660;
    for (let i = 0; i < 60; i++) {
      const m = (a + b) / 2;
      if (coz(p, Object.assign({}, o, { n: m })).P_elek < Phedef) a = m; else b = m;
    }
    return (a + b) / 2;
  }

  /* ---- tahrik motoru + konvertör (konvertör ekranı için) ----
     Kayıp = a + b·(P_mil/Pn)²: a, b etiket verimlerinden (%50/%75/%100 yük) en küçük karelerle.
     Gerilim V/f: 230 V·f/50, üstü kılavuz fotoğrafındaki 216 V ile sınırlı (Şekil 63).
     Akım = √(I_aktif² + I_m²): I_m fotoğraftaki noktadan (Şekil 60–61: 3,97 A, 0,86 kW, 216 V).
     Yük faktörü = P / konvertör gücü (Şekil 64: 0,86 kW / 2 kW = %43).                                  */
  function tahrikKur(K) {
    const tm = K.makine.tahrik_motoru, ek = K.moduller.konvertor.ekran_ornegi;
    const x = [0.5, 0.75, 1], kayip = x.map((xi, i) => { const P = xi * tm.Pn_W; return P / (tm.eta_yuzde[i] / 100) - P; });
    // kayip = a + b·x²  (en küçük kareler)
    const u = x.map((xi) => xi * xi), n = u.length;
    const su = u.reduce((s, v) => s + v, 0), sk = kayip.reduce((s, v) => s + v, 0);
    const suu = u.reduce((s, v) => s + v * v, 0), suk = u.reduce((s, v, i) => s + v * kayip[i], 0);
    const b = (n * suk - su * sk) / (n * suu - su * su), a = (sk - b * su) / n;
    const Ia = ek.P_kW * 1000 / (Math.sqrt(3) * ek.V);
    return { a, b, Pn: tm.Pn_W, Im: Math.sqrt(Math.max(0, ek.I_A ** 2 - Ia ** 2)), Vmax: ek.V, Pkonv: K.moduller.konvertor.guc_W || 2000 };
  }
  function tahrik(tk, Pmil, n) {
    if (!tk || n <= 0) return { P_in: 0, I: 0, V: 0, f: 0, yuk: 0 };
    const f = n / 30;                                         // çıkış frekansı ≈ hız / 30 (p = 2)
    const P_in = Pmil + tk.a + tk.b * (Pmil / tk.Pn) ** 2;
    const V = Math.min(230 * f / 50, tk.Vmax);
    const Ia = V > 1 ? P_in / (Math.sqrt(3) * V) : 0;
    return { P_in, I: Math.hypot(Ia, tk.Im), V, f, yuk: 100 * P_in / tk.Pkonv };
  }

  const MODEL = { coz, analizor, hizBul, Xm, SABIT, tahrikKur, tahrik };
  if (typeof module !== "undefined" && module.exports) module.exports = MODEL;
  else kok.MODEL = MODEL;
})(typeof window !== "undefined" ? window : globalThis);
