import { studies } from "./studies.js";
import { evidence, furtherReading } from "./evidence.js";
import { useState, useRef, useEffect, useMemo, useCallback, createContext, useContext, lazy, Suspense } from "react";
import { UI, CS, BIOUI } from "./content-cs.js";

var LangCtx = createContext("cs");
function useUI() { var l = useContext(LangCtx); return { lang: l, U: UI[l], cs: l === "cs" }; }
import Avatar2D from "./Avatar2D.jsx";
import AvatarPhoto from "./AvatarPhoto.jsx";
import { photoName } from "./avatar-params.js";
var Avatar3D = lazy(function () { return import("./Avatar3D.jsx"); });

/* The photo avatar is the default. The 3D figure loads only after a click, when the device can do it
   (WebGL 2, no reduced motion). The 2D one is the placeholder for 3D and the fallback for both. */
function canUse3D() {
  try {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    return !!document.createElement("canvas").getContext("webgl2");
  } catch { return false; }
}
var STYLE_KEY = "ll-avatar-style";
var STYLE_LABELS = {
  cs: { male: ["Sportovec", "Právník", "Gangster"], female: ["Sportovkyně", "Právnička", "Gangsterka"] },
  en: { male: ["Athlete", "Lawyer", "Gangster"], female: ["Athlete", "Lawyer", "Gangster"] },
};
var STYLE_IDS = ["sport", "lawyer", "gangster"];
function AvatarStage({ inputs, gained, cs }) {
  const [portrait, setPortrait] = useState(false);
  var ref = useRef(null);
  var [near, setNear] = useState(false);
  var [ok3d] = useState(canUse3D);
  var [want3d, setWant3d] = useState(false);
  var [ready, setReady] = useState(false);
  var [failed3d, setFailed3d] = useState(false);
  var [failedPhoto, setFailedPhoto] = useState(false);
  var onPhotoFail = useCallback(function () { setFailedPhoto(true); }, []);
  var [style, setStyle] = useState(function () {
    try { var v = localStorage.getItem(STYLE_KEY); return STYLE_IDS.indexOf(v) >= 0 ? v : "sport"; } catch { return "sport"; }
  });
  function pick(v) {
    setStyle(v);
    try { localStorage.setItem(STYLE_KEY, v); } catch { /* private mode: just don't remember */ }
  }
  useEffect(function () {
    if (near) return undefined;
    var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "600px" });
    io.observe(ref.current);
    return function () { io.disconnect(); };
  }, [near]);
  var show3d = want3d && !failed3d;
  var showPhoto = !show3d && !failedPhoto;
  var label = cs ? "Postava, která se mění podle tvých odpovědí" : "Figure that changes with your answers";
  var names = STYLE_LABELS[cs ? "cs" : "en"][inputs.sex === "female" ? "female" : "male"];
  var note = show3d
    ? (cs ? "Tažením otočíš postavu" : "Drag to rotate")
    : (cs ? "Vymyšlený člověk, obrázek vytvořila AI. Mění se podle věku, pohybu, stravy a pití." : "Invented person, AI-generated image. Changes with age, exercise, diet and drinking.");
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div role="radiogroup" aria-label={cs ? "Oblečení postavy" : "Figure's outfit"} style={{ display: "flex", gap: 6, justifyContent: "center", marginBottom: 6 }}>
        {STYLE_IDS.map(function (id, i) {
          var on = style === id;
          return (
            <button key={id} type="button" role="radio" aria-checked={on} onClick={function () { pick(id); }}
              style={{ fontFamily: T.sans, fontSize: 12, fontWeight: 600, padding: "6px 12px", minHeight: 32, borderRadius: 999, cursor: "pointer",
                border: "1px solid " + (on ? T.mid : T.glassBorderHover), background: on ? T.mid : T.white, color: on ? T.white : T.mid }}>
              {names[i]}
            </button>
          );
        })}
      </div>
      <button type="button" className="zoom" aria-pressed={portrait} onClick={() => setPortrait(!portrait)}>{portrait ? (cs ? "Celá postava" : "Full body") : (cs ? "Detail obličeje" : "Face close-up")}</button>
      {ok3d && !failed3d && <button type="button" className="zoom" aria-pressed={want3d} onClick={() => { setReady(false); setWant3d(!want3d); }}>{want3d ? (cs ? "Zpět na fotku" : "Back to photo") : (cs ? "Otočit ve 3D" : "Rotate in 3D")}</button>}
      {showPhoto && (near
        ? <AvatarPhoto name={photoName(inputs, gained, style)} portrait={portrait} label={label} onFail={onPhotoFail} />
        : <div className="avatar-photo" />)}
      {!showPhoto && !(show3d && ready) && <Avatar2D inputs={inputs} gained={gained} />}
      {show3d && (
        <div style={{ position: ready ? "relative" : "absolute", inset: 0, opacity: ready ? 1 : 0, pointerEvents: ready ? "auto" : "none", transition: "opacity .6s ease" }}>
          <Suspense fallback={null}>
            <Avatar3D inputs={inputs} gained={gained} style={style} portrait={portrait} height={440} label={label}
              onReady={function () { setReady(true); }} onFail={function () { setFailed3d(true); setReady(false); }} />
          </Suspense>
        </div>
      )}
      <div style={{ fontSize: 11, color: T.dim, marginTop: 8, fontStyle: "italic" }}>{note}</div>
    </div>
  );
}
import { DEFAULT_INPUTS, calcLifespan, r1, sanitizeInputs } from "./model.js";

/* ═══════════════════════════════════════════════════════════════
   LONGEVITY LAB v5 — Lifelike Avatar + A4 Deep-Dives
   Zero deps beyond React. Drop into Vite --template react.
   ═══════════════════════════════════════════════════════════════ */

var T = {
  bg: "#FFFFFF", bgAlt: "#F5F5F7", glass: "#FFFFFF",
  glassBorder: "#D2D2D7", glassBorderHover: "#86868B",
  deep: "#1D1D1F", mid: "#424245", accent: "#0071E3", accentSoft: "#2997FF",
  ice: "#E8F2FF", faint: "#F5F5F7", aurora: "#176B45", auroraLight: "#8FD8AF",
  warm: "#B64400", warmLight: "#E89B4C", text: "#1D1D1F", sub: "#6E6E73",
  dim: "#6E6E73", white: "#FFFFFF", shadow: "none", shadowLg: "0 12px 40px #0000000F",
  mono: "var(--font-body)", sans: "var(--font-body)",
  blur: "blur(20px)", blurLight: "blur(12px)", radius: 24, radiusSm: 16,
};

/* ════════════════════════ DEEP-DIVE CONTENT ════════════════════════ */
// Deep-dive articles live in details-en.js / details-cs.js and are loaded when a pillar is opened.
var PILLAR_COLOR = {"exercise": "#3B8CC4", "nutrition": "#2E8B6A", "social": "#17423A", "sleep": "#6BA3C7", "sauna": "#84E5B6", "cold": "#8AC4D0", "supplements": "#89CFF0"};

/* ══════════════ PILLAR CARD DATA ══════════════ */
var PILLARS = [
  { id: "exercise", icon: "\u{1F3CB}\uFE0F", title: "Exercise", dose: "150+ min/wk moderate or 75 min vigorous", minY: 3.4, maxY: 4.5, study: "Moore et al., PLOS Medicine 2012", desc: "150–299 minutes of brisk walking a week was associated with 3.4 more years of life after 40; the most active group gained 4.5.", insight: "Even 15 min a day was linked to 3 extra years (Wen et al., Lancet 2011)", url: "https://doi.org/10.1371/journal.pmed.1001335", est: false },
  { id: "nutrition", icon: "\u{1F96C}", title: "Nutrition", dose: "Plant-rich, Mediterranean-style", minY: 10, maxY: 13, study: "Fadnes et al., PLOS Medicine 2022", desc: "A modelling study estimates that switching from a typical Western diet to an optimised one at age 20 adds 10.7 years for women and 13.0 for men.", insight: "Biggest estimated gain — and it shrinks the later you start", url: "https://doi.org/10.1371/journal.pmed.1003889", est: false },
  { id: "social", icon: "\u{1F91D}", title: "Social Connection", dose: "Strong relationships and community", minY: 3, maxY: 7, study: "Holt-Lunstad et al., PLOS Medicine 2010", desc: "Across 148 studies, people with stronger social relationships had a 50% higher likelihood of survival — an effect the authors call comparable with quitting smoking.", insight: "An effect comparable with quitting smoking", url: "https://doi.org/10.1371/journal.pmed.1000316", est: true },
  { id: "sleep", icon: "\u{1F319}", title: "Sleep Regularity", dose: "7\u20138 hrs with consistent timing", minY: 2, maxY: 5, study: "Windred et al., SLEEP 2024", desc: "In 60,977 UK adults, the most regular sleepers had a 20–48% lower risk of death than the least regular. Regularity predicted mortality better than sleep duration.", insight: "Regularity predicted risk better than duration", url: "https://doi.org/10.1093/sleep/zsad253", est: true },
  { id: "sauna", icon: "\u{1F9D6}", title: "Sauna Bathing", dose: "4\u20137 sessions per week, 15\u201320 min", minY: 2, maxY: 3, study: "Laukkanen et al., JAMA Internal Med 2015", desc: "In 2,315 middle-aged Finnish men, 4–7 sauna sessions a week was associated with 50% lower cardiovascular mortality and 40% lower all-cause mortality than one session.", insight: "An association in one Finnish cohort, not proof of cause", url: "https://doi.org/10.1001/jamainternmed.2014.8187", est: true },
  { id: "cold", icon: "\u2744\uFE0F", title: "Cold Exposure", dose: "Cold showers, ice baths, winter swimming", minY: 1, maxY: 2, study: "\u0160r\u00e1mek et al., Eur J Appl Physiol 2000", desc: "One hour in 14 °C water raised noradrenaline by 530% and metabolic rate by 350% in a small study of young men. No study yet shows that cold exposure adds years of life.", insight: "Strong short-term response; long-term benefit unproven", url: "https://doi.org/10.1007/s004210050065", est: true },
  { id: "supplements", icon: "\u{1F48A}", title: "Supplements", dose: "D3, Omega-3, Magnesium (evidence-based)", minY: 0.5, maxY: 2, study: "Manson et al., VITAL Trial, NEJM 2019", desc: "In the VITAL trial (25,871 adults), omega-3 did not lower major cardiovascular events overall; heart attacks, a secondary outcome, were 28% lower.", insight: "Target real deficiencies, skip the hype", url: "https://doi.org/10.1056/NEJMoa1811403", est: true },
];

/* ══════════════ HOOKS ══════════════ */
const revealCallbacks = new Map();
let revealObserver;
function useReveal() {
  const ref = useRef(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.IntersectionObserver || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight - 24) return;
    if (!revealObserver) revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          revealCallbacks.get(entry.target)?.();
          revealObserver?.unobserve(entry.target);
          revealCallbacks.delete(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: "0px 0px -24px 0px" });
    // Only animate content that starts below the viewport.
    el.classList.add("reveal-pending");
    revealCallbacks.set(el, () => setVis(true));
    revealObserver.observe(el);
    return () => {
      el.classList.remove("reveal-pending");
      revealObserver?.unobserve(el);
      revealCallbacks.delete(el);
      if (revealObserver && !revealCallbacks.size) { revealObserver.disconnect(); revealObserver = undefined; }
    };
  }, []);
  return [ref, vis];
}

function useAnim(value, dec, dur) {
  if (dec === undefined) dec = 1; if (dur === undefined) dur = 700;
  var [d, setD] = useState(value);
  var raf = useRef(null); var prev = useRef(value);
  useEffect(function () {
    var from = prev.current, to = value, start = performance.now();
    function tick(now) { var t = Math.min((now - start) / dur, 1); setD(from + (to - from) * (1 - Math.pow(1 - t, 3))); if (t < 1) raf.current = requestAnimationFrame(tick); }
    raf.current = requestAnimationFrame(tick); prev.current = to;
    return function () { cancelAnimationFrame(raf.current); };
  }, [value, dur]);
  return d.toFixed(dec);
}


/* ══════════════ GAUGE ══════════════ */
function Gauge({ value, max }) {
  var u = useUI();
  if (max === undefined) max = 120;
  var dv = useAnim(value); var pct = Math.min(value / max, 1);
  var r = 86, cx = 100, cy = 100, circ = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 200 200" style={{ width: 200, height: 200, display: "block", margin: "0 auto" }}>
      <defs><linearGradient id="gG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor={T.accent} /><stop offset="100%" stopColor={T.aurora} /></linearGradient></defs>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={T.glassBorder} strokeWidth={8} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="url(#gG)" strokeWidth={8} strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)} strokeLinecap="round" transform={"rotate(-90 " + cx + " " + cy + ")"} style={{ transition: "stroke-dashoffset 0.7s cubic-bezier(.4,0,.2,1)" }} />
      <text x={cx} y={cy - 4} textAnchor="middle" fill={T.deep} fontFamily={T.mono} fontWeight="700" fontSize="34">{dv}</text>
      <text x={cx} y={cy + 16} textAnchor="middle" fill={T.sub} fontFamily={T.sans} fontSize="11" fontWeight="500">{u.U.calc.gaugeUnit}</text>
    </svg>
  );
}

/* ══════════════ BARS ══════════════ */
function Bars({ factors }) {
  var u = useUI();
  var mx = Math.max.apply(null, factors.map(function (f) { return Math.abs(f.years); }).concat([0.1]));
  return (<div style={{ display: "flex", flexDirection: "column", gap: 5 }}>{factors.map(function (f) { return (
    <div key={f.key} style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <span style={{ width: 76, textAlign: "right", fontSize: 11, color: T.sub, fontFamily: T.sans, fontWeight: 500 }}>{u.cs && CS.factors[f.key] ? CS.factors[f.key] : f.label}</span>
      <div style={{ flex: 1, height: 13, background: T.faint, borderRadius: 7, overflow: "hidden", position: "relative" }}>
        <div style={{ position: "absolute", left: f.years >= 0 ? "50%" : undefined, right: f.years < 0 ? "50%" : undefined, width: (Math.abs(f.years) / mx) * 50 + "%", height: "100%", background: f.years >= 0 ? f.color : T.warm, borderRadius: 7, transition: "width 0.5s cubic-bezier(.4,0,.2,1)" }} />
      </div>
      <span style={{ width: 48, fontSize: 11, fontWeight: 700, fontFamily: T.mono, color: f.years >= 0 ? T.deep : T.warm, textAlign: "right" }}>{f.years >= 0 ? "+" : ""}{f.years.toFixed(1)}{u.cs ? " r." : "y"}</span>
    </div>); })}</div>);
}

/* ══════════════ SLIDER ══════════════ */
function Sl({ min, max, step, value, onChange, label, dv }) {
  if (min === undefined) min = 0; if (max === undefined) max = 10; if (step === undefined) step = 1;
  var pct = ((value - min) / (max - min)) * 100;
  return (<div className="slider-field">
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 5 }}>
      <span style={{ fontSize: 13, fontWeight: 600, color: T.text, fontFamily: T.sans }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 700, color: T.accent, fontFamily: T.mono, minWidth: 56, textAlign: "right" }}>{dv !== undefined ? dv : value}</span>
    </div>
    <input type="range" aria-label={label} aria-valuetext={String(dv !== undefined ? dv : value)} min={min} max={max} step={step} value={value} onChange={function (e) { onChange(Number(e.target.value)); }} style={{ width: "100%", height: 5, appearance: "none", WebkitAppearance: "none", borderRadius: 99, outline: "none", cursor: "pointer", background: "linear-gradient(to right," + T.accent + " 0%," + T.accent + " " + pct + "%," + T.glassBorder + " " + pct + "%," + T.glassBorder + " 100%)" }} />
  </div>);
}

/* ══════════════ PILLAR CARD ══════════════ */
function PillarCard({ p, index, onOpen }) {
  const { cs, U } = useUI();
  const entry = evidence[p.id];
  const [type, text] = cs ? entry.cs : entry.en;
  return (
    <article className="paper">
      <div className="tag">0{index + 1} &nbsp; / &nbsp; {type}</div>
      <h3>{cs ? CS.pillars[p.id].title : p.title}</h3>
      <p>{text}</p>
      <a href={entry.url} target="_blank" rel="noopener noreferrer">{entry.source} ↗</a>
      <button onClick={() => onOpen(p.id)} aria-haspopup="dialog">{U.learnMore}</button>
    </article>
  );
}

/* ══════════════ DETAIL MODAL (scrollable overlay window) ══════════════ */
/* ══════════════ DIALOG BEHAVIOUR ══════════════ */
// Shared by both modals: locks page scroll, closes on Escape, moves focus into the
// dialog, keeps Tab inside it and returns focus to the card that opened it.
function useDialog(onClose) {
  var panelRef = useRef(null), closeRef = useRef(null), closeFn = useRef(onClose);
  closeFn.current = onClose;
  useEffect(function () {
    var opener = document.activeElement;
    document.body.style.overflow = "hidden";
    if (closeRef.current) closeRef.current.focus();
    function onKey(e) {
      if (e.key === "Escape") { closeFn.current(); return; }
      if (e.key !== "Tab" || !panelRef.current) return;
      var f = panelRef.current.querySelectorAll("button,a[href],input,[tabindex]:not([tabindex='-1'])");
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", onKey);
    return function () {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      if (opener && opener.focus) opener.focus();
    };
  }, []);
  return { panelRef: panelRef, closeRef: closeRef };
}

// Makes a non-button element (a card) work like a button for keyboard and screen readers.
function pressable(fn, label) {
  return {
    role: "button", tabIndex: 0, "aria-haspopup": "dialog", "aria-label": label, onClick: fn,
    onKeyDown: function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } },
  };
}

// Deep-dive bodies are stored as one long string; show them as short paragraphs (wording unchanged).
function paragraphs(text) {
  // sentence end = . ! ? followed by a space and a capital letter, unless the dot belongs to an abbreviation or a number
  var parts = text.split(/(?<=[.!?])\s+(?=[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ])/);
  var sentences = [];
  parts.forEach(function (p) {
    var prev = sentences[sentences.length - 1];
    if (prev && /(\bal|\be\.g|\bi\.e|\bvs|\bcca|\bnapř|\btzv|\btj|\bkol|\bDr|\bSt|\bapprox|\d)\.$/.test(prev)) sentences[sentences.length - 1] = prev + " " + p;
    else sentences.push(p);
  });
  // a few sentences are long semicolon-separated lists: break those at the semicolons
  var pieces = [];
  sentences.forEach(function (sn) {
    if (sn.length <= 700) { pieces.push(sn); return; }
    sn.split(/(?<=;)\s+/).forEach(function (part) { pieces.push(part); });
  });
  sentences = pieces;
  var out = [], cur = "";
  sentences.forEach(function (sn) {
    if (cur && (cur.length + sn.length > 520)) { out.push(cur); cur = sn; } else cur = cur ? cur + " " + sn : sn;
  });
  if (cur) out.push(cur);
  return out;
}

function DetailModal({ pillarId, onClose }) {
  var u = useUI();
  var color = PILLAR_COLOR[pillarId];
  var [loaded, setLoaded] = useState(null);
  var key = u.lang + ":" + pillarId;
  useEffect(function () {
    var alive = true;
    (u.cs ? import("./details-cs.js") : import("./details-en.js"))
      .then(function (m) { if (alive) setLoaded({ key: key, detail: m.default[pillarId] }); })
      .catch(function () { if (alive) setLoaded({ key: key, detail: null, failed: true }); });
    return function () { alive = false; };
  }, [key, u.cs, pillarId]);
  var cur = loaded && loaded.key === key ? loaded : null;
  var data = cur && cur.detail;
  var secs = data ? data.sections : [];
  var title = data ? data.title : ((u.cs && CS.pillars[pillarId] && CS.pillars[pillarId].title) || (PILLARS.filter(function (p) { return p.id === pillarId; })[0] || {}).title);
  var study = PILLARS.filter(function (p) { return p.id === pillarId; })[0];
  var dlg = useDialog(onClose);
  if (!color) return null;
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={onClose}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(12,45,72,0.45)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }} />
      <div className="detail-dialog" ref={dlg.panelRef} role="dialog" aria-modal="true" aria-labelledby="detail-title" onClick={function (e) { e.stopPropagation(); }} style={{ position: "relative", textAlign: "left", background: T.white, borderRadius: 22, maxWidth: 720, width: "100%", maxHeight: "88vh", overflow: "auto", boxShadow: "0 40px 100px rgba(12,45,72,0.25), 0 0 0 1px rgba(140,170,200,0.15)", padding: 0 }}>
        {/* header */}
        <div style={{ padding: "28px 36px 20px", borderBottom: "1px solid " + T.glassBorder, position: "sticky", top: 0, background: "rgba(255,255,255,0.95)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", borderRadius: "22px 22px 0 0", zIndex: 2 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: 0.3, textTransform: "uppercase", color: "color-mix(in srgb, " + color + " 35%, " + T.deep + ")", marginBottom: 4 }}>{u.U.modal.deepDive}</div>
              <h2 id="detail-title" style={{ fontFamily: T.sans, fontSize: 24, fontWeight: 700, color: T.deep, letterSpacing: -0.5 }}>{title}</h2>
              {study && <a href={study.url} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: 6, fontSize: 12.5, fontWeight: 600, color: T.accent }}>{u.cs ? "Hlavní studie: " : "Main study: "}{(u.cs && CS.pillars[pillarId] && CS.pillars[pillarId].study) || study.study} ↗</a>}
            </div>
            <button ref={dlg.closeRef} type="button" aria-label={u.cs ? "Zavřít" : "Close"} onClick={onClose} style={{ width: 44, height: 44, borderRadius: 12, border: "1px solid " + T.glassBorder, background: T.faint, cursor: "pointer", fontSize: 20, color: T.sub, display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1, flexShrink: 0 }}>&times;</button>
          </div>
        </div>
        {/* sections */}
        <div style={{ padding: "28px 36px 40px" }} aria-live="polite" aria-busy={!cur}>
          {!cur && <p style={{ fontSize: 14.5, color: T.sub }}>{u.cs ? "Načítám rozbor…" : "Loading the deep dive…"}</p>}
          {cur && cur.failed && <p style={{ fontSize: 14.5, color: T.warm }}>{u.cs ? "Rozbor se nepodařilo načíst. Zkontroluj připojení a zkus to znovu." : "The deep dive could not be loaded. Check your connection and try again."}</p>}
          <div className="reading">{[[evidence[pillarId].source, evidence[pillarId].url], ...(furtherReading[pillarId] || [])].map(([label, url]) => <a key={url} href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a>)}</div>
          {secs.map(function (sec, i) {
            return (
              <div key={i} style={{ marginBottom: i < secs.length - 1 ? 36 : 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                  <div style={{ width: 5, height: 32, borderRadius: 3, background: color, flexShrink: 0 }} />
                  <h3 style={{ fontFamily: T.sans, fontSize: 18, fontWeight: 700, color: T.deep, letterSpacing: -0.3 }}>{sec.heading}</h3>
                </div>
                {paragraphs(sec.body).map(function (para, k) { return <p key={k} style={{ fontSize: 14.5, lineHeight: 1.8, color: T.sub, paddingLeft: 17, marginBottom: 14, maxWidth: "68ch" }}>{para}</p>; })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ══════════════ EVIDENCE ══════════════ */


var LBL = { intensity: ["", "Light walk", "", "", "Moderate", "", "", "Vigorous", "", "", "Elite"], cold: ["None", "", "Occasional", "", "", "Regular", "", "", "", "", "Daily"], diet: ["Fast food", "", "", "", "Average", "", "", "", "Plant-rich", "", "Optimal"], sleep: ["Chaotic", "", "", "", "Irregular", "", "", "", "Consistent", "", "Perfect"], supps: ["None", "", "", "Basics", "", "", "", "Targeted", "", "", "Optimised"], social: ["Isolated", "", "", "", "Some", "", "", "", "Strong", "", "Thriving"], smoking: ["Never", "Former", "Current"], alcohol: ["None", "", "", "Light", "", "Moderate", "", "", "Heavy", "", "Excessive"] };
function lb(a, v) { return a[v] || String(v); }

/* ══════════════ NEW KNOWLEDGE CONTENT ══════════════ */

var PROTOCOL = [
  { week: "Week 1", theme: "Foundation", color: "#3B8CC4", items: [
    "Fix a consistent sleep window (same bedtime and wake time, ±30 min — regularity beats duration)",
    "Walk 10 minutes daily after one meal (post-prandial glucose control starts here)",
    "Cut liquid sugar: sodas, juices, sweetened coffee drinks",
    "Write down questions about screening for your next check-up.",
  ]},
  { week: "Week 2", theme: "Movement", color: "#2E8B6A", items: [
    "3 × 30 min Zone 2 cardio (you can hold a conversation; build the aerobic base first)",
    "2 × 20 min basic strength: squats, push-ups, rows — bodyweight is enough to start",
    "Include a protein source such as beans in a meal.",
    "Notice how late coffee affects your sleep.",
  ]},
  { week: "Week 3", theme: "Plate & people", color: "#17423A", items: [
    "Add one cup of legumes daily — the most consistent food across all Blue Zones",
    "Swap refined seed oils for olive oil; minimize ultra-processed foods",
    "Schedule two real social touchpoints per week (calls count, in-person counts double)",
    "Add 7–10 servings of vegetables across the day, anchored to existing meals",
  ]},
  { week: "Week 4", theme: "Consolidate", color: "#2BA87D", items: [
    "Choose a weekly activity you enjoy and can comfortably repeat.",
    "Plan a walk with someone you want to see more often.",
    "Discuss any recent lab results with your clinician.",
    "Choose one habit to keep next month.",
  ]},
];

var BIOMARKERS = [
  { name: "ApoB", optimal: "< 80 mg/dL", why: "Counts every atherogenic particle — a better predictor of cardiovascular risk than LDL-C alone.", freq: "Yearly",
    what: "Every particle capable of depositing cholesterol into your artery wall — LDL, VLDL, IDL, and Lp(a) — carries exactly one ApoB protein. Measuring ApoB therefore counts the actual number of artery-damaging particles, while standard LDL-C only weighs their cargo. Two people with identical LDL-C can differ two-fold in particle count, and it is the particle number that drives atherosclerosis.",
    improve: ["Replace saturated fat with olive oil, nuts, and fatty fish", "Add 10g+ of soluble fiber daily (oats, legumes, psyllium)", "Lose visceral fat — even 5% body weight moves ApoB meaningfully", "If lifestyle isn't enough, modern lipid-lowering therapy is cheap and well-studied — discuss with your physician"],
    test: "An inexpensive add-on to any standard lipid panel — you usually have to ask for it explicitly." },
  { name: "HbA1c", optimal: "< 5.4%", why: "Three-month average blood glucose. Tracks glycation — sugar damage to proteins that accelerates aging.", freq: "Yearly",
    what: "Red blood cells live about 120 days, and glucose gradually sticks to their hemoglobin in proportion to average blood sugar. HbA1c is the percentage that's been 'sugar-coated' — a 3-month moving average of glycemic control, and a direct window into glycation, the same protein-damaging process that stiffens arteries and skin with age.",
    improve: ["Walk 10–15 minutes after meals — post-prandial spikes drive the average", "Front-load protein and vegetables, eat refined carbs last", "Build muscle: it's your largest glucose disposal site", "Protect sleep — one bad night measurably worsens next-day glucose control"],
    test: "Standard panel item. Note: anemia and altitude can skew results; fasting insulin adds context." },
  { name: "hs-CRP", optimal: "< 1.0 mg/L", why: "High-sensitivity inflammation marker. Chronic low-grade inflammation drives most age-related disease.", freq: "Yearly",
    what: "C-reactive protein is produced by the liver in response to inflammatory signals (mainly IL-6). The high-sensitivity assay detects the chronic low-grade smolder — 'inflammaging' — that accelerates atherosclerosis, dementia, and frailty. Values above 3 mg/L roughly double cardiovascular risk versus values below 1.",
    improve: ["Regular Zone 2 exercise is the most reliable CRP-lowerer known", "Lose visceral fat — adipose tissue is an inflammation factory", "Fix oral health: gum disease quietly elevates CRP", "Prioritize omega-3 intake (fatty fish 2–3×/week)"],
    test: "Skip testing within 2–3 weeks of any infection, injury, or hard race — acute spikes swamp the baseline signal." },
  { name: "Fasting insulin", optimal: "< 6 mIU/L", why: "Rises years before glucose does — the earliest practical warning of insulin resistance.", freq: "Yearly",
    what: "When cells grow numb to insulin, the pancreas compensates by secreting more — keeping glucose normal while insulin quietly climbs. That compensation phase can run 10+ years before glucose ever looks abnormal, which makes fasting insulin the earliest practical alarm for metabolic disease. Combined with fasting glucose it yields HOMA-IR, a standard insulin-resistance index.",
    improve: ["Strength training — more muscle means more insulin-independent glucose uptake", "Zone 2 cardio improves insulin sensitivity for 24–48h per session", "Reduce refined carbohydrate load and liquid sugar to zero", "A 12-hour overnight eating pause is a gentle, sustainable start"],
    test: "Cheap but rarely included by default — ask for it with your annual panel." },
  { name: "VO2 max", optimal: "Top 25% for age", why: "Strongest single predictor of all-cause mortality. Low-to-high fitness cuts mortality risk up to 4-fold.", freq: "1–2×/yr",
    what: "The maximum volume of oxygen your body can transport and use per minute, integrating heart, lungs, blood, and mitochondria into one number. In the JAMA cohort of 122,000 patients, moving from the bottom to the top fitness quartile was associated with a ~4-fold mortality difference — a bigger effect than smoking, diabetes, or hypertension.",
    improve: ["Base: 3–4 weekly Zone 2 sessions of 45–60 minutes", "Sharpen: 1–2 weekly interval sessions (4×4 min hard / 3 min easy is the classic)", "Expect 10–25% improvement within 4–6 months from a low base", "Decline is ~10%/decade if untrained — but trainable at any age"],
    test: "Gold standard is a lab ramp test with a mask; good-enough estimates come from a Cooper 12-min run test or a sports watch." },
  { name: "Vitamin D", optimal: "40–60 ng/mL", why: "Hormone-like regulator of immune function and bone health. Most office workers run low.", freq: "Yearly",
    what: "Technically a steroid hormone, not a vitamin: it regulates 200+ genes involved in immune function, calcium handling, and muscle. Synthesized in skin under UVB — which is why indoor lifestyles and northern winters leave a large share of adults below 30 ng/mL.",
    improve: ["Midday sun on arms and legs, 10–20 minutes several times weekly (no burn)", "D3 supplementation 1000–2000 IU/day if tested low; take with a fat-containing meal", "Fatty fish and egg yolks contribute modestly", "Retest after 3 months — response varies several-fold between people"],
    test: "Ask for 25-hydroxyvitamin D. Mind the units: ng/mL × 2.5 = nmol/L." },
  { name: "Blood pressure", optimal: "< 120/80", why: "Each 20/10 mmHg above 115/75 roughly doubles cardiovascular mortality risk. Measure at home, rested.", freq: "Monthly",
    what: "The force your blood exerts on artery walls — and the most underrated longevity number you can measure for free. Risk scales continuously: there is no safe 'high-normal.' Office readings mislead in both directions (white-coat and masked hypertension), so home measurement is the standard of care.",
    improve: ["Sodium down, potassium up (vegetables, legumes, dairy)", "Aerobic exercise lowers systolic 5–8 mmHg — comparable to a first-line drug", "Alcohol reduction has a dose-dependent effect", "Snoring + high BP? Get screened for sleep apnea — it's a major hidden driver"],
    test: "Validated upper-arm cuff, seated, 5 minutes rest, feet flat, average of 2–3 readings, morning and evening for a week." },
  { name: "Lp(a)", optimal: "< 50 mg/dL", why: "Genetically set cholesterol particle, elevated in ~20% of people. High values warrant aggressive ApoB control.", freq: "Once in life",
    what: "An LDL-like particle with an extra protein tail that makes it both more artery-damaging and more clot-promoting. Levels are ~90% genetically determined and barely respond to lifestyle — which is exactly why everyone should measure it once: one in five people carries elevated levels, usually without knowing.",
    improve: ["Lifestyle barely moves Lp(a) itself — so lower everything around it", "Drive ApoB well below standard targets to compensate", "Be aggressive on blood pressure and never smoke", "Targeted therapies (e.g. pelacarsen) are in late-stage trials — worth following if you're elevated"],
    test: "Once in a lifetime is enough unless treatment changes. If high, siblings and children should test too." },
  { name: "Grip strength", optimal: "Above age median", why: "Simple proxy for total muscle mass and neuromuscular health — robustly predicts late-life independence.", freq: "Quarterly",
    what: "A 10-second squeeze of a dynamometer turns out to predict all-cause mortality, cardiovascular events, and future disability with surprising power — not because hands matter per se, but because grip is an honest census of total muscle mass, motor-neuron health, and protein status.",
    improve: ["Progressive resistance training 2–3×/week — compound pulls especially (rows, deadlifts)", "Dead hangs and farmer carries train grip directly", "Protein ~1.6 g/kg/day, spread across meals", "It responds within weeks at any age — including your 90s"],
    test: "A dynamometer costs ~€25. Test both hands, best of three. Men <40: aim 45+ kg; women: 27+ kg; targets decline gently with age." },
];

var MYTHS = [
  { myth: "Longevity is mostly genetic", truth: "Twin and adoption studies put genes at 20–30% of lifespan variance. Habits dominate until your 90s — genetics mostly decides who gets to play overtime." },
  { myth: "A daily glass of red wine protects your heart", truth: "The famous J-curve largely dissolves once 'sick quitters' are removed from the data. Resveratrol doses in wine are biologically trivial. Less alcohol is simply better; zero is fine." },
  { myth: "Running destroys your knees", truth: "Recreational runners show lower rates of knee osteoarthritis (~3.5%) than sedentary people (~10%). Cartilage adapts to load — it weakens without it." },
  { myth: "You can't build muscle after 60", truth: "Resistance-training studies in 70- and even 90-year-olds show 30–170% strength gains within months. Sarcopenia is the default, not the destiny." },
  { myth: "Supplements can replace a good diet", truth: "The VITAL trial and most mega-studies show isolated nutrients rarely replicate whole-food benefits. Supplements fix deficiencies; they don't fix eating patterns." },
  { myth: "8 hours of sleep is all that matters", truth: "Sleep regularity predicts mortality better than duration (Windred 2024). A consistent 7 h beats a chaotic 8 h — timing is a longevity lever of its own." },
];

var FAQS = [
  { q: "What single change has the biggest impact?", a: "If you are sedentary: exercise — going from nothing to 150 minutes a week is the steepest part of the benefit curve and improves nearly every other pillar (sleep, mood, insulin sensitivity). If you already train, diet quality carries the largest total potential at up to ~13 years." },
  { q: "Are biological-age tests (epigenetic clocks) worth it?", a: "They are scientifically fascinating but not yet clinical-grade: the same sample sent twice can differ by several years. For now, functional markers — VO2 max, grip strength, ApoB, fasting insulin — tell you more, are cheaper, and are directly actionable. Our avatar's bio-age estimate is a habit-based approximation, not a diagnosis." },
  { q: "Do I need supplements if I eat well?", a: "Daily multivitamins have not been linked to lower mortality in three large US cohorts. Discuss specific needs and medication interactions with a clinician or pharmacist." },
  { q: "Is intermittent fasting required for longevity?", a: "No. Controlled trials show time-restricted eating performs about the same as ordinary calorie control when calories match. It is a useful adherence tool for some people, not a magic mechanism. Pick the eating pattern you can sustain for decades." },
  { q: "How much alcohol is actually safe?", a: "The honest answer: the protective association of light drinking is heavily confounded, and recent Mendelian-randomization studies find no safe threshold for some outcomes. Practically — less is better, zero is fine, and keeping it light and social captures whatever benefit exists." },
  { q: "What about longevity drugs like rapamycin or metformin?", a: "Rapamycin is the most robust life-extending compound in animal studies, and the TAME trial is testing metformin in humans — but neither has human longevity data yet, and both have real side-effect profiles. They are experiments, not protocols. Everything on this site outperforms them on current human evidence." },
  { q: "If my family dies young, am I doomed? (Or: if they live long, am I safe?)", a: "Neither. Genetics explain 20–30% of lifespan variance. Bad family history makes the seven pillars more valuable, not less — you are compensating for a worse baseline. Good family history is a tailwind you can still squander." },
  { q: "When is it too late to start?", a: "Never, and this is one of the best-replicated findings in the field. Quitting smoking at 60 still adds ~3 years. Starting exercise after 70 still cuts mortality. Muscle responds to training in your 90s. The best time was 20 years ago; the second-best time is genuinely today." },
  { q: "Cardio or strength — which matters more?", a: "Both, for different reasons. VO2 max is the strongest mortality predictor; muscle mass and strength protect independence, bones, and metabolic health late in life. The evidence-based split: ~80% easy Zone 2 volume, 1–2 HIIT sessions, and 2–3 strength sessions per week." },
    { q: "How accurate is the calculator?", a: "This model has not been validated for individual predictions. Compare scenarios only. The interval is illustrative and has no statistical confidence level." },
];

/* ══════════════ DEEP CONTENT: HALLMARKS & GLOSSARY ══════════════ */
var HALLMARKS = [
  { icon: "\u{1F9EC}", name: "Genomic instability", desc: "DNA damage accumulates faster than repair can keep up. Exercise and sleep boost repair pathways; smoking and excess UV overwhelm them.", pillars: "Exercise · Sleep" },
  { icon: "⏳", name: "Telomere attrition", desc: "Protective chromosome caps shorten with each cell division. Chronic stress accelerates loss; fitness correlates with longer telomeres.", pillars: "Exercise · Social" },
  { icon: "\u{1F39B}️", name: "Epigenetic alterations", desc: "The software layer on your DNA drifts with age — genes switch on and off wrongly. Diet, exercise, and sleep measurably reshape methylation patterns.", pillars: "Nutrition · Sleep" },
  { icon: "\u{1F4E6}", name: "Loss of proteostasis", desc: "Misfolded proteins aggregate (think amyloid). Heat-shock proteins from sauna and exercise help refold or clear them.", pillars: "Sauna · Exercise" },
  { icon: "♻️", name: "Disabled macroautophagy", desc: "Cellular recycling slows, junk accumulates. Fasting periods, exercise, and deep sleep are the strongest known autophagy activators.", pillars: "Nutrition · Sleep" },
  { icon: "\u{1F37D}️", name: "Deregulated nutrient sensing", desc: "Insulin/mTOR/AMPK pathways lose calibration under constant caloric surplus. Time between meals and muscle mass restore sensitivity.", pillars: "Nutrition · Exercise" },
  { icon: "\u{1F50B}", name: "Mitochondrial dysfunction", desc: "Cellular power plants decline in number and efficiency. Zone 2 training is the single best stimulus for building new mitochondria.", pillars: "Exercise · Cold" },
  { icon: "\u{1F9DF}", name: "Cellular senescence", desc: "Damaged 'zombie cells' refuse to die and secrete inflammatory signals. Exercise reduces senescent cell burden in humans.", pillars: "Exercise · Nutrition" },
  { icon: "\u{1F331}", name: "Stem cell exhaustion", desc: "Tissue repair capacity dwindles. Sleep is when stem cell pools regenerate; chronic inflammation drains them.", pillars: "Sleep · Nutrition" },
  { icon: "\u{1F4E1}", name: "Altered communication", desc: "Hormonal and neural signaling degrades between organs. Social connection and exercise maintain neuroendocrine signaling.", pillars: "Social · Exercise" },
  { icon: "\u{1F525}", name: "Chronic inflammation", desc: "'Inflammaging' — low-grade systemic inflammation that drives nearly every age-related disease. Tracked by hs-CRP; lowered by all seven pillars.", pillars: "All pillars" },
  { icon: "\u{1F9A0}", name: "Dysbiosis", desc: "Gut microbiome diversity collapses with poor diet and age, weakening the intestinal barrier. Fiber and fermented foods rebuild it.", pillars: "Nutrition" },
];

var GLOSSARY = [
  { term: "Autophagy", def: "The cell's recycling program — damaged components are broken down and reused. Activated by fasting, exercise, and deep sleep." },
  { term: "AMPK", def: "An energy-sensing enzyme that switches cells into 'repair and recycle' mode. Activated by exercise and caloric deficit." },
  { term: "mTOR", def: "The growth switch — builds muscle when stimulated, but chronic activation suppresses cellular cleanup. The art is cycling it, not silencing it." },
  { term: "NAD+", def: "A coenzyme essential for energy production and DNA repair that declines ~50% by midlife. Exercise raises it naturally; supplements remain unproven." },
  { term: "Telomeres", def: "Protective caps on chromosome ends that shorten with each cell division — one of several biological 'clocks'." },
  { term: "Senescent cells", def: "Old, damaged cells that stop dividing but refuse to die, leaking inflammatory signals. Nicknamed zombie cells." },
  { term: "VO2 max", def: "The maximum oxygen your body can use per minute — the single strongest fitness predictor of lifespan." },
  { term: "Zone 2", def: "Easy-conversational cardio intensity (~60–70% max HR). The foundation layer that builds mitochondria and fat-burning capacity." },
  { term: "HRV", def: "Heart-rate variability — beat-to-beat timing variation reflecting nervous-system recovery. Higher generally = better recovered." },
  { term: "ApoB", def: "The protein tag on every artery-clogging particle. Counting particles (ApoB) beats weighing cargo (LDL-C)." },
  { term: "Glycation / AGEs", def: "Sugar molecules sticking to proteins, forming Advanced Glycation End-products that stiffen tissues and accelerate aging." },
  { term: "BDNF", def: "Brain-derived neurotrophic factor — 'fertilizer for neurons.' Spikes with intense exercise; supports memory and mood." },
  { term: "Sarcopenia", def: "Age-related muscle loss, ~3–8% per decade after 30. The main reversible cause of late-life frailty." },
  { term: "Epigenetic clock", def: "An age estimate read from DNA methylation patterns. Research-grade for now — interesting, not yet actionable." },
  { term: "Hormesis", def: "Beneficial stress: a dose of heat, cold, or exertion that triggers adaptation and leaves you stronger. The mechanism behind sauna and ice baths." },
  { term: "Mitochondrial biogenesis", def: "Creating new cellular power plants — the key adaptation to Zone 2 training, driven by the master regulator PGC-1α." },
  { term: "Insulin resistance", def: "Cells stop responding to insulin, forcing the pancreas to over-produce. The silent root of most metabolic disease." },
  { term: "Blue Zones", def: "Five regions (Okinawa, Sardinia, Nicoya, Ikaria, Loma Linda) where living past 100 is ~10× more common than in the West." },
  { term: "Inflammaging", def: "Chronic low-grade inflammation that rises with age and drives cardiovascular disease, dementia, and frailty. Tracked via hs-CRP." },
  { term: "Polarized training", def: "The 80/20 split: most cardio easy, a little very hard, nothing in the dead middle. How endurance elites — and longevity-minded amateurs — train." },
];

/* ══════════════ MOTION PRIMITIVES ══════════════ */
function Reveal({ children, delay = 0, style }) {
  const [ref, vis] = useReveal();
  return <div ref={ref} className={"reveal" + (vis ? " is-visible" : "")} style={{ "--reveal-delay": Math.min(delay, 0.15) + "s", ...style }}>{children}</div>;
}


function Eyebrow({ children, light }) {
  return <div className={"eyebrow" + (light ? " on-dark" : "")}>{children}</div>;
}

function PillBtn({ children, onClick, primary, big, style }) {
  return <button onClick={onClick} className={"pill-button" + (primary ? " primary" : "") + (big ? " large" : "")} style={style}>{children}</button>;
}

function SectionHead({ eyebrow, title, sub, light }) {
  return (
    <Reveal><header className={"section-head" + (light ? " on-dark" : "")}>
      <Eyebrow light={light}>{eyebrow}</Eyebrow>
      <h2>{title}</h2>
      {sub && <p>{sub}</p>}
    </header></Reveal>
  );
}

function Faq({ q, a }) {
  var [open, setOpen] = useState(false);
  return (
    <div className="faq-item">
      <button aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{q}</span><span className="faq-toggle" aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      <div hidden={!open}><p>{a}</p></div>
    </div>
  );
}

/* ══════════════ BIOMARKER MODAL ══════════════ */
function BiomarkerModal({ marker, onClose }) {
  var u = useUI();
  var dlg = useDialog(onClose);
  if (!marker) return null;
  var c = (u.cs && CS.biomarkers[marker.name]) || {};
  var m = { name: c.name || marker.name, optimal: marker.optimal, freq: c.freq || marker.freq, what: c.what || marker.what, improve: c.improve || marker.improve, test: c.test || marker.test };
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={onClose}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(12,45,72,0.45)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }} />
      <div className="detail-dialog" ref={dlg.panelRef} role="dialog" aria-modal="true" aria-labelledby="bio-title" onClick={function (e) { e.stopPropagation(); }} style={{ position: "relative", textAlign: "left", background: T.white, borderRadius: 22, maxWidth: 620, width: "100%", maxHeight: "86vh", overflow: "auto", boxShadow: "0 40px 100px rgba(12,45,72,0.25)", padding: "32px 36px 36px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
          <div>
            <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: 0.3, textTransform: "uppercase", color: T.accent, marginBottom: 4 }}>{u.U.bio.mTitle}</div>
            <h2 id="bio-title" style={{ fontFamily: T.sans, fontSize: 26, fontWeight: 700, color: T.deep, letterSpacing: -0.6 }}>{m.name}</h2>
          </div>
          <button ref={dlg.closeRef} type="button" aria-label={u.cs ? "Zavřít" : "Close"} onClick={onClose} style={{ width: 44, height: 44, borderRadius: 99, border: "1px solid " + T.glassBorder, background: T.faint, cursor: "pointer", fontSize: 20, color: T.sub, lineHeight: 1, flexShrink: 0 }}>&times;</button>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
          <span style={{ fontFamily: T.mono, fontSize: 12, fontWeight: 700, color: T.aurora, background: "rgba(43,168,125,0.08)", border: "1px solid rgba(43,168,125,0.2)", borderRadius: 99, padding: "5px 14px" }}>{u.U.bio.mOptimal}: {m.optimal}</span>
          <span style={{ fontFamily: T.mono, fontSize: 12, fontWeight: 600, color: T.sub, background: T.faint, border: "1px solid " + T.glassBorder, borderRadius: 99, padding: "5px 14px" }}>{u.U.bio.mTest}: {m.freq}</span>
        </div>
        <h3 style={{ fontFamily: T.sans, fontSize: 15, fontWeight: 700, color: T.deep, marginBottom: 8 }}>{u.U.bio.mWhat}</h3>
        <p style={{ fontSize: 13.5, lineHeight: 1.8, color: T.sub, marginBottom: 20 }}>{m.what}</p>
        <h3 style={{ fontFamily: T.sans, fontSize: 15, fontWeight: 700, color: T.deep, marginBottom: 10 }}>{u.U.bio.mHow}</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
          {m.improve.map(function (it, i) { return (
            <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <span style={{ color: T.aurora, fontWeight: 700, flexShrink: 0, fontSize: 13 }}>✓</span>
              <span style={{ fontSize: 13, lineHeight: 1.65, color: T.sub }}>{it}</span>
            </div>); })}
        </div>
        <div style={{ padding: "14px 18px", borderRadius: 14, background: T.faint, border: "1px solid " + T.glassBorder }}>
          <span style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: 0.3, color: T.dim, textTransform: "uppercase", display: "block", marginBottom: 4 }}>{u.U.bio.mNotes}</span>
          <span style={{ fontSize: 12.5, lineHeight: 1.65, color: T.sub }}>{m.test}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════ GLOSSARY (searchable) ══════════════ */
function GlossarySection() {
  var u = useUI();
  var [q, setQ] = useState("");
  var items = GLOSSARY.map(function (g) { var c = u.cs && CS.glossary[g.term]; return { key: g.term, term: c ? c.t : g.term, def: c ? c.d : g.def }; });
  var filtered = items.filter(function (g) { return (g.term + " " + g.def).toLowerCase().indexOf(q.toLowerCase()) !== -1; });
  return (
    <section id="glossary" className="section section-gray">
      <div className="mx">
        <SectionHead eyebrow={u.U.glos.eyebrow} title={u.U.glos.title} sub={u.U.glos.sub} />
        <div style={{ maxWidth: 420, margin: "0 auto 32px", position: "relative" }}>
          <span style={{ position: "absolute", left: 20, top: "50%", transform: "translateY(-50%)", color: T.dim, fontSize: 14 }}>{"\u{1F50D}"}</span>
          <input type="search" aria-label={u.U.glos.search.replace("{n}", GLOSSARY.length)} value={q} onChange={function (e) { setQ(e.target.value); }} placeholder={u.U.glos.search.replace("{n}", GLOSSARY.length)} className="srch" style={{ width: "100%", padding: "13px 20px 13px 46px", borderRadius: 999, border: "1.5px solid " + T.glassBorder, fontFamily: T.sans, fontSize: 14, outline: "none", background: T.white, color: T.deep }} />
        </div>
        <div className="glossary-grid">
          {filtered.map(function (g) { return (
            <div key={g.key} className="glossary-card">
              <div style={{ fontFamily: T.sans, fontSize: 14.5, fontWeight: 700, color: T.accent, marginBottom: 6 }}>{g.term}</div>
              <p style={{ fontSize: 12.5, lineHeight: 1.7, color: T.sub }}>{g.def}</p>
            </div>); })}
        </div>
        {filtered.length === 0 && <p style={{ textAlign: "center", color: T.dim, fontSize: 13, marginTop: 10 }}>{u.U.glos.none} &ldquo;{q}&rdquo;</p>}
      </div>
    </section>
  );
}

const studyTopics = { all: ["Vše", "All"], exercise: ["Pohyb", "Exercise"], nutrition: ["Strava", "Nutrition"], sleep: ["Spánek", "Sleep"], social: ["Vztahy", "Relationships"], sauna: ["Sauna", "Sauna"], cold: ["Otužování", "Cold water"], supplements: ["Doplňky", "Supplements"], risk: ["Kouření a alkohol", "Smoking & alcohol"] };
const studyKinds = { meta: ["Metaanalýza", "Meta-analysis"], review: ["Systematický přehled", "Systematic review"], cohort: ["Kohortová studie", "Cohort study"], trial: ["Randomizovaná studie", "Randomized trial"] };
function StudiesSection() {
  const { cs, lang } = useUI();
  const [topic, setTopic] = useState("all");
  const filtered = studies.filter(s => topic === "all" || s.topic === topic);
  return <section id="evidence" className="section">
    <div className="mx">
      <SectionHead eyebrow={cs ? "Výzkum v souvislostech" : "Research in context"} title={cs ? "Přehled studií" : "What the studies say."} sub={cs ? "U 21 vybraných prací najdeš shrnutí výsledků i omezení. Odkaz tě zavede k původní publikaci." : "21 selected papers. Each includes a finding, a limitation and the original source."} />
      <div className="study-filters" role="group" aria-label={cs ? "Téma studií" : "Study topic"}>
        {Object.entries(studyTopics).map(([id, names]) => <button key={id} aria-pressed={topic === id} onClick={() => setTopic(id)}>{names[cs ? 0 : 1]}</button>)}
      </div>
      <p className="study-count" role="status">{cs ? "Zobrazeno" : "Showing"} {filtered.length} / {studies.length}</p>
      <p className="study-context">{cs ? "Souvislost není důkaz příčiny. Přehledy mohou zahrnovat stejné účastníky; počet prací tedy neznamená počet nezávislých potvrzení. Výsledky nepřevádíme na osobní roky života." : "Association is not proof of causation. Reviews can include overlapping participants, so paper counts are not counts of independent confirmations. Findings are not converted into personal years of life."}</p>
      <div className="study-grid">
        {filtered.map(s => <Reveal key={s.id}><article className="study-card">
          <div className="study-meta">{s.year} · {studyKinds[s.kind][cs ? 0 : 1]}</div>
          <h3>{s[lang].title}</h3><p>{s[lang].finding}</p>
          <p className="study-limitation"><strong>{cs ? "Omezení: " : "Limitation: "}</strong>{s[lang].limitation}</p>
          <a href={s.url} target="_blank" rel="noopener noreferrer">{cs ? "Původní studie" : "Original paper"} <span aria-hidden="true">↗</span></a>
        </article></Reveal>)}
      </div>
    </div>
  </section>;
}

/* ═══════════════════════════ MAIN APP ═══════════════════════════ */
export default function App() {
  // Calculator answers are remembered in this browser only (never sent anywhere).
  var [inputs, setInputs] = useState(function () {
    try { return sanitizeInputs(JSON.parse(localStorage.getItem("ll-inputs"))); } catch { return sanitizeInputs(null); }
  });
  useEffect(function () { try { localStorage.setItem("ll-inputs", JSON.stringify(inputs)); } catch { /* storage unavailable */ } }, [inputs]);
  var isDefault = JSON.stringify(inputs) === JSON.stringify(DEFAULT_INPUTS);
  var [modal, setModal] = useState(null);
  var [menuOpen, setMenuOpen] = useState(false);
  var menuButton = useRef(null);
  useEffect(() => {
    if (!menuOpen) return;
    function closeMenu(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    }
    document.addEventListener("keydown", closeMenu);
    return () => document.removeEventListener("keydown", closeMenu);
  }, [menuOpen]);
  var [bioModal, setBioModal] = useState(null);
  var [lang, setLang] = useState(function () { try { return localStorage.getItem("ll-lang") || "cs"; } catch { return "cs"; } });
  useEffect(function () {
    try { localStorage.setItem("ll-lang", lang); } catch { /* storage unavailable */ }
    document.documentElement.lang = lang;
    document.title = lang === "cs" ? "Longevity Lab — průvodce zdravým stárnutím" : "Longevity Lab — a guide to healthy ageing";
  }, [lang]);
  var U = UI[lang], cs = lang === "cs";
  var calcRef = useRef(null);
  // Deep links such as /#calculator: the section only exists after React renders, so jump once mounted.
  useEffect(function () {
    var id = window.location.hash.slice(1);
    var el = id && document.getElementById(id);
    if (el) el.scrollIntoView();
  }, []);
  var set = useCallback(function (k, v) { setInputs(function (p) { var n = {}; for (var x in p) n[x] = p[x]; n[k] = v; return n; }); }, []);
  var LB = cs ? CS.lbl : LBL;
  var BU = BIOUI[lang];
  var [bio, setBio] = useState({ apob: "", hba1c: "", crp: "", bp: "", vo2: "" });
  var [bioOpen, setBioOpen] = useState(false);
  var setB = function (k, v) { setBio(function (pv) { var n = {}; for (var x in pv) n[x] = pv[x]; n[k] = v; return n; }); };
  var result = useMemo(function () { return calcLifespan(inputs, bio); }, [inputs, bio]);
  var top3 = useMemo(function () { return result.factors.filter(f => f.years > 0).sort(function (a, b) { return b.years - a.years; }).slice(0, 3); }, [result]);
  var gained = r1(result.total - result.base);
  var gainedD = useAnim(gained);
  var scrollCalc = function () { setMenuOpen(false); calcRef.current && calcRef.current.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  function Div() { return <div style={{ height: 1, background: "linear-gradient(90deg, transparent, " + T.glassBorder + ", transparent)", margin: "0 auto", maxWidth: 600 }} />; }

  return (
    <LangCtx.Provider value={lang}>
    <>

      {modal && <DetailModal pillarId={modal} onClose={function () { setModal(null); }} />}
      {bioModal && <BiomarkerModal marker={bioModal} onClose={function () { setBioModal(null); }} />}

      <nav className="site-nav" aria-label={cs ? "Hlavní navigace" : "Main navigation"}>
        <a className="skip" href="#top">{cs ? "Přeskočit na obsah" : "Skip to content"}</a>
        <div className="mx navwrap">
          <a href="#top" className="brand" onClick={() => setMenuOpen(false)}>Longevity Lab</a>
          <div id="site-navigation" className={"navlinks" + (menuOpen ? " is-open" : "")}>
            {[[U.nav.science, "pillars"], [U.nav.protocol, "protocol"], [U.nav.biomarkers, "biomarkers"], [U.nav.glossary, "glossary"], [U.nav.faq, "faq"]].map(l => <a key={l[1]} href={"#" + l[1]} onClick={() => setMenuOpen(false)}>{l[0]}</a>)}
          </div>
          <div className="nav-tools">
            <div className="language-switch" aria-label={cs ? "Jazyk" : "Language"}>
              {["cs", "en"].map(l => <button key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>)}
            </div>
            <PillBtn primary onClick={scrollCalc}>{U.nav.calcNow}</PillBtn>
            <button ref={menuButton} className="menu-toggle" aria-label={menuOpen ? (cs ? "Zavřít menu" : "Close menu") : (cs ? "Otevřít menu" : "Open menu")} aria-expanded={menuOpen} aria-controls="site-navigation" onClick={() => setMenuOpen(!menuOpen)}>
              <span /><span />
            </button>
          </div>
        </div>
      </nav>

      <main id="top">
      <section className="cover">
        <div className="mx cover-copy">
          <div className="eyebrow">Longevity Lab</div>
          <h1>{cs ? "Jak stárnout" : "How to age"}<br/>{cs ? "ve zdraví." : "in good health."}</h1>
          <p>{cs ? "Co víme o pohybu, spánku a dalších návycích? Projdi si výzkum a vyzkoušej, jak se změny projeví v modelu." : "What do we know about movement, sleep and daily habits? Explore the evidence and try different routines in the simulator."}</p>
          <div className="actions">
            <PillBtn primary big onClick={scrollCalc}>{cs ? "Vyzkoušet kalkulačku" : "Try the calculator"}</PillBtn>
            <a href="#pillars">{cs ? "Prozkoumat studie" : "Explore studies"} <span aria-hidden="true">›</span></a>
          </div>
        </div>
        <div className="cover-image"><img src="/morning.webp" fetchPriority="high" alt="" /></div>
      </section>
      {/* PILLARS (clickable) */}
      <section id="pillars" className="section section-gray">
        <div className="mx">
          <SectionHead eyebrow={U.pillars.eyebrow} title={U.pillars.title} sub={U.pillars.sub} />
          <div className="papers">
            {PILLARS.map(function (p, i) { return <Reveal key={p.id} delay={(i % 2) * 0.06}><PillarCard p={p} index={i} onOpen={setModal} /></Reveal>; })}
            <aside className="reader"><h3>{cs ? "Jak číst výsledky" : "Reading the results"}</h3><p>{cs ? "Pozorovací studie sledují, co spolu souvisí. Lidé, kteří častěji sportují, se ale mohou lišit i stravou. Klinické studie porovnávají zásahy za předem určených podmínek. Vždy záleží na tom, koho studie sledovala a co měřila." : "Observational studies track associations. People who exercise more may also eat differently. Trials compare interventions under defined conditions. Always check who took part and what was measured."}</p></aside>
          </div>
        </div>
      </section>

      <Div />

      {/* CALCULATOR */}
      <section id="calculator" ref={calcRef} className="section">
        <div className="mx">
          <SectionHead eyebrow={U.calc.eyebrow} title={<span>{U.calc.titleA}<span>{U.calc.titleEm}</span>{U.calc.titleB}</span>} sub={U.calc.sub} />
          <p className="model-note">{cs ? "Výsledek je ilustrace, nikoli předpověď délky života. Výchozí věk dožití, váhy návyků i rozmezí jsou předpoklady modelu. Saunu, chlad ani doplňky na roky nepřepočítáváme." : "This is an illustration, not a lifespan prediction. The baseline, weights and range are model assumptions. Sauna, cold and supplements do not count towards years."}</p>
          <div className="calculator-grid">
            {/* INPUTS */}
            <div className="calc-controls">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
                <div style={{ fontFamily: T.mono, fontSize: 10, fontWeight: 700, color: T.dim, marginBottom: 16, letterSpacing: 2 }}>{U.calc.basics}</div>
                <button type="button" disabled={isDefault} onClick={function () { setInputs(sanitizeInputs(null)); setBio({ apob: "", hba1c: "", crp: "", bp: "", vo2: "" }); }} style={{ background: "none", border: "none", padding: "6px 0", fontFamily: T.sans, fontSize: 12.5, fontWeight: 600, color: isDefault ? T.dim : T.accent, cursor: isDefault ? "default" : "pointer", textDecoration: isDefault ? "none" : "underline", opacity: isDefault ? 0.75 : 1 }}>{cs ? "Začít znovu" : "Start over"}</button>
              </div>
              <Sl label={U.calc.age} value={inputs.age} onChange={function (v) { set("age", v); }} min={18} max={90} />
              <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
                {["male", "female"].map(function (s) { return (<button key={s} aria-pressed={inputs.sex === s} onClick={function () { set("sex", s); }} style={{ flex: 1, padding: "10px 0", borderRadius: 10, fontSize: 13, fontFamily: T.sans, fontWeight: 600, cursor: "pointer", transition: "all 0.2s", background: inputs.sex === s ? T.accent : T.glass, color: inputs.sex === s ? T.white : T.sub, border: "1.5px solid " + (inputs.sex === s ? T.accent : T.glassBorder), boxShadow: inputs.sex === s ? "0 2px 8px rgba(59,140,196,0.2)" : "none" }}>{s === "male" ? U.calc.male : U.calc.female}</button>); })}
              </div>
              <div style={{ height: 1, background: T.glassBorder, margin: "4px 0 20px" }} />
              <div style={{ fontFamily: T.mono, fontSize: 10, fontWeight: 700, color: T.dim, marginBottom: 16, letterSpacing: 2 }}>{U.calc.activity}</div>
              <Sl label={U.calc.exDays} value={inputs.exerciseDays} onChange={function (v) { set("exerciseDays", v); }} min={0} max={7} />
              <Sl label={U.calc.exInt} value={inputs.exerciseIntensity} onChange={function (v) { set("exerciseIntensity", v); }} min={1} max={10} dv={lb(LB.intensity, inputs.exerciseIntensity)} />
              <Sl label={U.calc.sauna} value={inputs.saunaSessions} onChange={function (v) { set("saunaSessions", v); }} min={0} max={7} />
              <Sl label={U.calc.cold} value={inputs.coldExposure} onChange={function (v) { set("coldExposure", v); }} min={0} max={10} dv={lb(LB.cold, inputs.coldExposure)} />
              <div style={{ height: 1, background: T.glassBorder, margin: "4px 0 20px" }} />
              <div style={{ fontFamily: T.mono, fontSize: 10, fontWeight: 700, color: T.dim, marginBottom: 16, letterSpacing: 2 }}>{U.calc.lifestyle}</div>
              <Sl label={U.calc.diet} value={inputs.dietScore} onChange={function (v) { set("dietScore", v); }} dv={lb(LB.diet, inputs.dietScore)} />
              <Sl label={U.calc.sleep} value={inputs.sleepScore} onChange={function (v) { set("sleepScore", v); }} dv={lb(LB.sleep, inputs.sleepScore)} />
              <Sl label={U.calc.supps} value={inputs.supplementScore} onChange={function (v) { set("supplementScore", v); }} dv={lb(LB.supps, inputs.supplementScore)} />
              <Sl label={U.calc.social} value={inputs.socialScore} onChange={function (v) { set("socialScore", v); }} dv={lb(LB.social, inputs.socialScore)} />
              <div style={{ height: 1, background: T.glassBorder, margin: "4px 0 20px" }} />
              <div style={{ fontFamily: T.mono, fontSize: 10, fontWeight: 700, color: T.dim, marginBottom: 16, letterSpacing: 2 }}>{U.calc.risk}</div>
              <Sl label={U.calc.smoking} value={inputs.smokingStatus} onChange={function (v) { set("smokingStatus", v); }} min={0} max={2} dv={lb(LB.smoking, inputs.smokingStatus)} />
              {inputs.smokingStatus === 1 && <Sl label={U.calc.yearsQuit} value={inputs.yearsQuit} onChange={function (v) { set("yearsQuit", v); }} min={0} max={30} />}
              <Sl label={U.calc.alcohol} value={inputs.alcoholScore} onChange={function (v) { set("alcoholScore", v); }} dv={lb(LB.alcohol, inputs.alcoholScore)} />

              <div style={{ height: 1, background: T.glassBorder, margin: "18px 0 14px" }} />
              <button aria-expanded={bioOpen} onClick={function () { setBioOpen(!bioOpen); }} style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                <span style={{ fontFamily: T.mono, fontSize: 10, fontWeight: 700, color: T.dim, letterSpacing: 0.3, textAlign: "left" }}>{BU.title}</span>
                <span style={{ fontSize: 11, color: T.accent, fontWeight: 600, whiteSpace: "nowrap", marginLeft: 8 }}>{bioOpen ? BU.hide : BU.show}</span>
              </button>
              {bioOpen && (
                <div style={{ marginTop: 14 }}>
                  <p style={{ fontSize: 11.5, color: T.dim, lineHeight: 1.6, marginBottom: 14 }}>{BU.hint}</p>
                  {[["apob", BU.apob, BU.uApob, "80"], ["hba1c", BU.hba1c, BU.uHba1c, "5.4"], ["crp", BU.crp, BU.uCrp, "1.0"], ["bp", BU.bp, BU.uBp, "120"], ["vo2", BU.vo2, BU.uVo2, "38"]].map(function (f) {
                    return (
                      <div key={f[0]} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 9 }}>
                        <span style={{ flex: 1, fontSize: 12.5, color: T.text, fontWeight: 500 }}>{f[1]}</span>
                        <input type="number" step="any" inputMode="decimal" aria-label={f[1] + " (" + f[2] + ")"} value={bio[f[0]]} placeholder={f[3]} onChange={function (e) { setB(f[0], e.target.value); }}
                          style={{ width: 78, padding: "7px 10px", borderRadius: 8, border: "1.5px solid " + T.glassBorder, background: T.white, color: T.deep, fontFamily: T.mono, fontSize: 13, textAlign: "right" }} />
                        <span style={{ width: 64, fontSize: 10.5, color: T.dim, fontFamily: T.mono }}>{f[2]}</span>
                      </div>
                    );
                  })}
                  <button onClick={function () { setBio({ apob: "", hba1c: "", crp: "", bp: "", vo2: "" }); }} style={{ marginTop: 4, background: "none", border: "none", color: T.dim, fontSize: 11, cursor: "pointer", padding: 0, textDecoration: "underline" }}>{BU.clear}</button>
                  {result.bioUsed && (
                    <div style={{ marginTop: 12, padding: "9px 12px", borderRadius: 10, background: result.bioAdj >= 0 ? "rgba(43,168,125,0.07)" : "rgba(217,88,67,0.07)", border: "1px solid " + (result.bioAdj >= 0 ? "rgba(43,168,125,0.20)" : "rgba(217,88,67,0.20)"), display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 11.5, color: T.sub }}>{BU.adj}</span>
                      <span style={{ fontFamily: T.mono, fontWeight: 700, fontSize: 12.5, color: result.bioAdj >= 0 ? T.aurora : T.warm }}>{result.bioAdj >= 0 ? "+" : ""}{result.bioAdj.toFixed(1)} {U.yrs}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* RESULTS */}
            <div className="calc-results">
              {/* character */}
              {/* no backdrop blur here: the browser would redo the blur under the animated 3D figure every frame */}
              <div className="avatar-card">
                <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: 0.3, color: T.dim, marginBottom: 8 }}>{U.calc.avatar}</div>
                <AvatarStage inputs={inputs} gained={gained} cs={cs} />
              </div>

              {/* gauge */}
              <div className="gauge-card">
                <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: 0.3, color: T.dim, marginBottom: 10 }}>{U.calc.estLifespan}</div>
                {result.canShowAge ? <>
                <Gauge value={result.total} />
                <div style={{ marginTop: 2, marginBottom: 4 }}>
                  <div style={{ fontFamily: T.mono, fontSize: 9.5, letterSpacing: 1.4, color: T.dim, textTransform: "uppercase" }}>{BU.range}</div>
                  <div style={{ fontFamily: T.mono, fontSize: 15, fontWeight: 700, color: T.mid }}>{result.low} &ndash; {result.high}</div>
                </div>
                </> : <p className="model-note">{cs ? "Rozmezí zasahuje pod zadaný věk. Pro tento scénář model neumí odhadnout délku života. Dole můžeš porovnat návyky." : "The range overlaps your current age. This model cannot estimate lifespan for this scenario. Compare habits below."}</p>}
                {result.canShowAge && <div style={{ marginTop: 12, display: "flex", justifyContent: "center", gap: 24 }}>
                  <div><div style={{ fontSize: 10, color: T.dim }}>{U.calc.baseline}</div><div style={{ fontFamily: T.mono, fontWeight: 700, color: T.deep, fontSize: 17 }}>{result.base}</div></div>
                  <div style={{ width: 1, background: T.glassBorder }} />
                  <div><div style={{ fontSize: 10, color: T.dim }}>{U.calc.yourGain}</div><div style={{ fontFamily: T.mono, fontWeight: 700, color: gained >= 0 ? T.aurora : T.warm, fontSize: 17 }}>{gained >= 0 ? "+" : ""}{gainedD}</div></div>
                </div>}
              </div>

              {top3.length > 0 && (
              <div className="gains-card">
                <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: 0.3, color: T.dim, marginBottom: 10 }}>{U.calc.top3}</div>
                {top3.map(function (f, i) { return (<div key={f.key} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: i < 2 ? 8 : 0 }}><div style={{ width: 24, height: 24, borderRadius: 7, background: f.color, display: "flex", alignItems: "center", justifyContent: "center", color: T.white, fontFamily: T.mono, fontWeight: 700, fontSize: 11 }}>{i + 1}</div><span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: T.deep }}>{cs && CS.factors[f.key] ? CS.factors[f.key] : f.label}</span><span style={{ fontFamily: T.mono, fontWeight: 700, color: T.aurora, fontSize: 13 }}>+{f.years.toFixed(1)}{cs ? " r." : " y"}</span></div>); })}
              </div>

              )}
              <div className="breakdown-card">
                <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: 0.3, color: T.dim, marginBottom: 10 }}>{U.calc.breakdown}</div>
                <Bars factors={result.factors} />
                <p style={{ fontSize: 13, color: T.dim, lineHeight: 1.6, marginTop: 12, paddingTop: 10, borderTop: "1px solid " + T.glassBorder }}>{BU.method} {BU.rangeNote}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 30-DAY PROTOCOL */}
      <section id="protocol" className="section section-gray">
        <div className="mx">
          <SectionHead eyebrow={U.protocol.eyebrow} title={U.protocol.title} sub={U.protocol.sub} />
          <div className="protocol-grid">
            {PROTOCOL.map(function (w, i) { return (
              <Reveal key={i} delay={i * 0.1}>
              <div className="protocol-card">
                <div>
                  <div style={{ fontFamily: T.mono, fontSize: 11, letterSpacing: 0.3, color: T.dim, textTransform: "uppercase" }}>{cs && CS.protocol[i] ? CS.protocol[i].week : w.week}</div>
                  <div style={{ fontFamily: T.sans, fontSize: 19, fontWeight: 700, color: w.color, letterSpacing: -0.4, marginTop: 2 }}>{cs && CS.protocol[i] ? CS.protocol[i].theme : w.theme}</div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  {(cs && CS.protocol[i] ? CS.protocol[i].items : w.items).map(function (it, j) { return (
                    <div key={j} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                      <span style={{ width: 18, height: 18, borderRadius: 99, background: w.color + "22", color: w.color, fontSize: 10.5, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 2, fontFamily: T.mono }}>{j + 1}</span>
                      <span style={{ fontSize: 13.5, color: T.sub, lineHeight: 1.65 }}>{it}</span>
                    </div>); })}
                </div>
              </div>
              </Reveal>); })}
          </div>
        </div>
      </section>

      {/* BIOMARKERS — deep band */}
      <section id="biomarkers" className="section section-dark">
        <div className="mx">
          <SectionHead light eyebrow={U.bio.eyebrow} title={U.bio.title} sub={U.bio.sub} />
          <div className="biomarker-grid">
            {BIOMARKERS.map(function (b, i) { return (
              <Reveal key={i} delay={(i % 3) * 0.1} style={{ height: "100%" }}>
                <div className="biomarker-card" {...pressable(function () { setBioModal(b); })}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                    <span style={{ fontFamily: T.sans, fontSize: 16, fontWeight: 700, color: T.white }}>{(cs && CS.biomarkers[b.name] ? CS.biomarkers[b.name].name : b.name)}</span>
                    <span style={{ fontFamily: T.mono, fontSize: 10, color: T.ice, opacity: 0.7 }}>{(cs && CS.biomarkers[b.name] ? CS.biomarkers[b.name].freq : b.freq)}</span>
                  </div>
                  <div style={{ display: "inline-block", fontFamily: T.mono, fontSize: 12, fontWeight: 700, color: T.auroraLight, background: "rgba(43,168,125,0.12)", border: "1px solid rgba(92,201,160,0.25)", borderRadius: 99, padding: "3px 12px", marginBottom: 10 }}>{b.optimal}</div>
                  <p style={{ fontSize: 12.5, lineHeight: 1.7, color: "rgba(214,232,243,0.75)", marginBottom: 10 }}>{(cs && CS.biomarkers[b.name] ? CS.biomarkers[b.name].why : b.why)}</p>
                  <span style={{ fontSize: 11.5, color: T.auroraLight, fontWeight: 600 }}>{U.bio.deepDive}</span>
                </div>
              </Reveal>); })}
          </div>
          <p style={{ textAlign: "center", fontSize: 11.5, color: "rgba(214,232,243,0.5)", marginTop: 28 }}>{U.bio.note}</p>
        </div>
      </section>

      {/* MYTHS */}
      <section id="myths" className="section">
        <div className="mx">
          <SectionHead eyebrow={U.myths.eyebrow} title={U.myths.title} sub={U.myths.sub} />
          <div className="myth-grid">
            {MYTHS.map(function (m, i) { return (
              <Reveal key={i} delay={(i % 2) * 0.12} style={{ height: "100%" }}>
              <div className="myth-card">
                <div style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 10 }}>
                  <span style={{ color: T.warm, fontWeight: 700, fontSize: 15, flexShrink: 0 }}>✗</span>
                  <span style={{ fontFamily: T.sans, fontSize: 15, fontWeight: 700, color: T.deep, lineHeight: 1.4, textDecoration: "line-through", textDecorationColor: "rgba(217,88,67,0.45)", textDecorationThickness: 2 }}>{cs && CS.myths[i] ? CS.myths[i].myth : m.myth}</span>
                </div>
                <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <span style={{ color: T.aurora, fontWeight: 700, fontSize: 14, flexShrink: 0 }}>✓</span>
                  <p style={{ fontSize: 13, lineHeight: 1.75, color: T.sub }}>{cs && CS.myths[i] ? CS.myths[i].truth : m.truth}</p>
                </div>
              </div>
              </Reveal>); })}
          </div>
        </div>
      </section>

      {/* HALLMARKS OF AGING */}
      <section id="hallmarks" className="section section-gray">
        <div className="mx">
          <SectionHead eyebrow={U.hall.eyebrow} title={U.hall.title} sub={U.hall.sub} />
          <div className="hallmark-grid">
            {HALLMARKS.map(function (h, i) { return (
              <Reveal key={i} delay={(i % 4) * 0.08} style={{ height: "100%" }}>
                <div className="hallmark-card">
                  <div style={{ fontSize: 22, marginBottom: 10 }}>{h.icon}</div>
                  <div style={{ fontFamily: T.sans, fontSize: 13.5, fontWeight: 700, color: T.deep, marginBottom: 6, letterSpacing: -0.2 }}>{(cs && CS.hallmarks[h.name] ? CS.hallmarks[h.name].name : h.name)}</div>
                  <p style={{ fontSize: 11.5, lineHeight: 1.65, color: T.sub, flex: 1, marginBottom: 10 }}>{(cs && CS.hallmarks[h.name] ? CS.hallmarks[h.name].desc : h.desc)}</p>
                  <div style={{ fontFamily: T.mono, fontSize: 9.5, color: T.aurora, letterSpacing: 0.5, paddingTop: 8, borderTop: "1px dashed " + T.glassBorder }}>↳ {(cs && CS.hallmarks[h.name] ? CS.hallmarks[h.name].pillars : h.pillars)}</div>
                </div>
              </Reveal>); })}
          </div>
        </div>
      </section>

      <StudiesSection />

      <GlossarySection />

      {/* FAQ */}
      <section id="faq" className="section">
        <div className="mx narrow">
          <SectionHead eyebrow={U.faq.eyebrow} title={U.faq.title} />
          {FAQS.map(function (f, i) { var o = cs && CS.faqs[i] ? CS.faqs[i] : f; return <Faq key={i} q={o.q} a={o.a} />; })}
        </div>
      </section>

      <section className="closing-section section-gray">
        <div className="mx">
          <h2>{U.cta.titleA}<br />{U.cta.titleB}</h2>
          <p>{U.cta.sub}</p>
          <PillBtn primary big onClick={scrollCalc}>{U.cta.btn}</PillBtn>
        </div>
      </section>

      </main>

      {/* FOOTER */}
      <footer className="site-footer">
        <div className="mx" style={{ padding: "56px 28px 0" }}>
          <div className="footer-grid">
            <div>
              <div style={{ fontFamily: T.sans, fontWeight: 700, fontSize: 16, color: T.deep, marginBottom: 10 }}>Longevity Lab</div>
              <p style={{ fontSize: 12.5, color: T.sub, lineHeight: 1.7, maxWidth: 280 }}>{U.footer.desc}</p>
            </div>
            <div>
              <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: 0.3, color: T.dim, textTransform: "uppercase", marginBottom: 14 }}>{U.footer.explore}</div>
              {[[U.footer.lPillars, "pillars"], [U.footer.lCalc, "calculator"], [U.footer.lProtocol, "protocol"], [U.footer.lBio, "biomarkers"]].map(function (l) { return <a key={l[1]} href={"#" + l[1]} className="flink" style={{ display: "block", fontSize: 13, color: T.sub, marginBottom: 9, fontWeight: 500 }}>{l[0]}</a>; })}
            </div>
            <div>
              <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: 0.3, color: T.dim, textTransform: "uppercase", marginBottom: 14 }}>{U.footer.knowledge}</div>
              {[[U.footer.lMyths, "myths"], [U.footer.lEvid, "evidence"], [U.footer.lFaq, "faq"]].map(function (l, i) { return <a key={i} href={"#" + l[1]} className="flink" style={{ display: "block", fontSize: 13, color: T.sub, marginBottom: 9, fontWeight: 500 }}>{l[0]}</a>; })}
            </div>
            <div>
              <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: 0.3, color: T.dim, textTransform: "uppercase", marginBottom: 14 }}>{U.footer.sources}</div>
              {["JAMA Internal Med", "PLOS Medicine", "NEJM", "SLEEP Journal"].map(function (j) { return <div key={j} style={{ fontSize: 13, color: T.sub, marginBottom: 9, fontWeight: 500 }}>{j}</div>; })}
            </div>
          </div>
          <div style={{ borderTop: "1px solid " + T.glassBorder, marginTop: 44, padding: "20px 0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <span style={{ fontSize: 11, color: T.dim }}>{U.footer.disclaimer}</span>
            <span style={{ fontSize: 10.5, color: T.dim, fontFamily: T.mono }}>{U.footer.science} &middot; {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </>
    </LangCtx.Provider>
  );
}
