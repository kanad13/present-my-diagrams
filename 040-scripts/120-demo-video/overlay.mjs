/**
 * Draws everything that a tour adds on top of the recorded app: title cards, the
 * spotlight, step captions, the pointer, click ripples, and the drag ghost.
 *
 * Purpose: every video in every repository looks and reads the same, so clips
 * hold data only.
 *
 * Invariants:
 * - `overlay` runs inside the recorded page, and a shadow root keeps app styles out.
 * - Captions invert the app theme, and the ring pairs a light and a dark edge
 *   around the accent, so both stay visible on any surface.
 */

/** One set per app theme. */
export const THEMES = {
  light: {
    callBg: "#141a2b",
    callInk: "#ffffff",
    callMut: "#b8c1d9",
    accent: "#ffc043",
    ringOut: "#141a2b",
    ringIn: "#ffffff",
    dim: "rgba(10,14,28,.50)",
    cardBg: "#f7f8fb",
    cardInk: "#141a2b",
    cardMut: "#4a5470",
    chip: "#141a2b",
    chipInk: "#ffffff",
  },
  dark: {
    callBg: "#ffffff",
    callInk: "#141a2b",
    callMut: "#4a5470",
    accent: "#ffc043",
    ringOut: "#05070c",
    ringIn: "#ffffff",
    dim: "rgba(0,0,0,.42)",
    cardBg: "#0d1117",
    cardInk: "#f2f4fa",
    cardMut: "#aab4ca",
    chip: "#ffc043",
    chipInk: "#141a2b",
  },
};

/** Builds the overlay in the page and exposes it as `window.tour`. */
export function overlay(t) {
  document.getElementById("tour")?.remove();
  const host = document.createElement("div");
  host.id = "tour";
  host.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none";
  document.documentElement.append(host);
  const r = host.attachShadow({ mode: "open" });
  r.innerHTML = `<style>
 *{box-sizing:border-box;margin:0;font-family:system-ui,-apple-system,sans-serif}
 .spot{position:fixed;border-radius:10px;opacity:0;transition:left .45s,top .45s,width .45s,height .45s,opacity .25s,box-shadow .25s;border:3px solid ${t.accent};outline:2px solid ${t.ringOut};box-shadow:inset 0 0 0 2px ${t.ringIn},0 0 0 3000px ${t.dim}}
 .spot.nodim{box-shadow:inset 0 0 0 2px ${t.ringIn},0 0 0 3000px transparent}
 .call{position:fixed;width:360px;background:${t.callBg};color:${t.callInk};border-radius:14px;padding:16px 20px 18px;box-shadow:0 12px 40px rgba(0,0,0,.35);opacity:0;transition:opacity .25s}
 .top{display:flex;justify-content:space-between;align-items:center;font-size:14px;font-weight:600;color:${t.callMut};margin-bottom:8px}
 .dots{display:flex;gap:5px}.dots i{width:8px;height:8px;border-radius:9px;background:${t.callMut};opacity:.4}.dots i.on{background:${t.accent};opacity:1;width:18px}
 .say{font-size:24px;line-height:1.3;font-weight:650}
 kbd{display:inline-block;margin:10px 6px 0 0;padding:4px 12px;border:2px solid ${t.callMut};border-bottom-width:4px;border-radius:8px;font-size:20px;font-weight:700}
 .card{position:fixed;inset:0;background:${t.cardBg};color:${t.cardInk};display:none;flex-direction:column;justify-content:center;padding:0 170px;gap:18px}
 .eye{font-size:18px;font-weight:700;letter-spacing:.08em;color:${t.cardMut}}h1{font-size:52px;line-height:1.15;border-left:8px solid ${t.accent};padding-left:22px}
 .sub{font-size:26px;color:${t.cardMut}}ol{list-style:none;padding:0;display:flex;flex-direction:column;gap:14px;margin-top:10px}
 li{display:flex;gap:16px;align-items:center;font-size:24px}li b{width:34px;height:34px;border-radius:40px;background:${t.chip};color:${t.chipInk};display:grid;place-items:center;font-size:17px}
 .cur{position:fixed;left:0;top:0;width:28px;height:28px;opacity:0;transition:opacity .2s}
 .ripple{position:fixed;width:46px;height:46px;border-radius:50%;border:5px solid ${t.accent};outline:2px solid ${t.ringOut}}
 .ghost{position:fixed;opacity:.92;transform:rotate(2deg);box-shadow:0 14px 34px rgba(0,0,0,.4);border:2px solid ${t.accent};border-radius:8px}
 </style><div class="spot"></div><div class="call"></div><div class="card"></div><div class="gwrap"></div>
 <svg class="cur" viewBox="0 0 24 24"><path d="M4 2 L4 20 L9 15.5 L12 22 L15.5 20.5 L12.500 14 L19 14 Z" fill="#fff" stroke="#000" stroke-width="1.6"/></svg>`;
  const $ = (s) => r.querySelector(s);
  let gh, off;
  window.tour = {
    card(html) {
      $(".card").innerHTML = html;
      $(".card").style.display = html ? "flex" : "none";
    },
    spot(b) {
      const s = $(".spot");
      if (!b) {
        s.style.opacity = 0;
        return;
      }
      const p = 6;
      s.style.transition = s.style.opacity === "1" ? "" : "opacity .25s";
      Object.assign(s.style, {
        opacity: 1,
        left: b.x - p + "px",
        top: b.y - p + "px",
        width: b.width + p * 2 + "px",
        height: b.height + p * 2 + "px",
      });
      s.classList.remove("nodim");
    },
    undim() {
      $(".spot").classList.add("nodim");
    },
    call(o) {
      const c = $(".call");
      if (!o) {
        c.style.opacity = 0;
        return null;
      }
      c.innerHTML = `<div class="top"><span>${o.label}</span><span class="dots">${Array.from({ length: o.n > 1 ? o.n : 0 }, (_, i) => `<i class="${i === o.i ? "on" : ""}"></i>`).join("")}</span></div><div class="say"></div>`;
      c.querySelector(".say").textContent = o.say;
      for (const k of o.keys || []) {
        const key = document.createElement("kbd");
        key.textContent = k;
        c.append(key);
      }
      const w = c.offsetWidth,
        h = c.offsetHeight,
        G = 20,
        M = 12,
        b = o.box,
        cl = (v, a, z) => Math.max(a, Math.min(v, z));
      const area = (p, q) =>
        Math.max(0, Math.min(p.x + w, q.x + q.width) - Math.max(p.x, q.x)) *
        Math.max(0, Math.min(p.y + h, q.y + q.height) - Math.max(p.y, q.y));
      const W = innerWidth,
        H = innerHeight;
      const spots = [
        [b.x + b.width + G, b.y + b.height / 2 - h / 2],
        [b.x - w - G, b.y + b.height / 2 - h / 2],
        [b.x + b.width / 2 - w / 2, b.y + b.height + G],
        [b.x + b.width / 2 - w / 2, b.y - h - G],
        [W - w - M, H - h - M],
        [M, H - h - M],
        [W - w - M, M],
        [M, M],
      ].map(([x, y]) => ({ x: cl(x, M, innerWidth - w - M), y: cl(y, M, innerHeight - h - M) }));
      const soft = [
        ...document.querySelectorAll("button,input,select,a,h1,h2,h3,p,li,img,table,article,[draggable],[data-id]"),
      ]
        .map((e) => e.getBoundingClientRect())
        .filter((r) => r.width && r.height);
      const cand = spots.slice();
      for (let x = M; x <= W - w - M; x += 40) for (let y = M; y <= H - h - M; y += 40) cand.push({ x, y });
      const gap = (p) =>
        Math.hypot(Math.max(b.x - p.x - w, p.x - b.x - b.width, 0), Math.max(b.y - p.y - h, p.y - b.y - b.height, 0));
      const score = (p) => area(p, b) + o.avoid.reduce((a, q) => a + area(p, q), 0);
      const cost = (p) => score(p) * 1000 + soft.reduce((a, q) => a + area(p, q), 0) + Math.abs(gap(p) - G) * 60;
      let best = cand[0],
        bc = cost(best);
      for (const p of cand) {
        const v = cost(p);
        if (v < bc) {
          best = p;
          bc = v;
        }
      }
      c.style.left = best.x + "px";
      c.style.top = best.y + "px";
      c.style.opacity = 1;
      return {
        x: best.x,
        y: best.y,
        width: w,
        height: h,
        overlap: score(best),
        font: parseFloat(getComputedStyle(c.querySelector(".say")).fontSize),
      };
    },
    cursor(x, y, v = 1) {
      const c = $(".cur");
      c.style.opacity = v;
      c.style.transform = `translate(${x - 5}px,${y - 3}px)`;
      if (gh) {
        gh.style.left = x - off.x + "px";
        gh.style.top = y - off.y + "px";
      }
    },
    ripple(x, y) {
      const d = document.createElement("div");
      d.className = "ripple";
      d.style.left = x - 23 + "px";
      d.style.top = y - 23 + "px";
      r.append(d);
      d.animate(
        [
          { transform: "scale(.3)", opacity: 1 },
          { transform: "scale(1.5)", opacity: 0 },
        ],
        550
      ).onfinish = () => d.remove();
    },
    lift(e, x, y) {
      const b = e.getBoundingClientRect();
      gh = e.cloneNode(true);
      const cs = (n) => getComputedStyle(n);
      const paint = (a, z) => {
        const s = cs(a);
        for (const p of [
          "display",
          "gap",
          "padding",
          "margin",
          "font",
          "color",
          "background",
          "border",
          "border-radius",
          "justify-content",
          "align-items",
          "flex",
          "width",
          "height",
        ])
          z.style.setProperty(p, s.getPropertyValue(p));
        [...a.children].forEach((k, i) => paint(k, z.children[i]));
      };
      paint(e, gh);
      gh.removeAttribute("id");
      gh.className = "ghost";
      Object.assign(gh.style, { position: "fixed", margin: 0, width: b.width + "px", height: b.height + "px" });
      off = { x: x - b.x, y: y - b.y };
      $(".gwrap").append(gh);
      gh.style.left = b.x + "px";
      gh.style.top = b.y + "px";
    },
    drop() {
      gh?.remove();
      gh = null;
    },
  };
}
