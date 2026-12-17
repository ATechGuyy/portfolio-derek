/* ============================================================================
   DEREK ALLEN ORIOL — MOTEURS 3D & RESSORTS APPLE
   JavaScript Vanilla pur (sans dépendance externe)
   ============================================================================ */

(function () {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* --------------------------------------------------------------------------
     1. APPARITION 3D AU DÉFILEMENT
     -------------------------------------------------------------------------- */
  const revealEls = Array.from(document.querySelectorAll(".reveal"));
  if (!reducedMotion && "IntersectionObserver" in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: "0px 0px -10px 0px" }
    );
    revealEls.forEach((el) => {
      if (el.getBoundingClientRect().top <= window.innerHeight * 0.98) {
        el.classList.add("is-instant", "is-visible");
      } else {
        obs.observe(el);
      }
    });
  } else {
    revealEls.forEach((el) => el.classList.add("is-instant", "is-visible"));
  }

  /* --------------------------------------------------------------------------
     2. HERO 3D CANVAS : ICOSAÈDRE, ORBITES & PARTICULES EN PROFONDEUR
     -------------------------------------------------------------------------- */
  function initHero3D() {
    const canvas = document.getElementById("hero-3d");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0, h = 0;
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth || window.innerWidth;
      h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    const phi = (1 + Math.sqrt(5)) / 2;
    const verts = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
    ].map(([x, y, z]) => {
      const l = Math.hypot(x, y, z);
      return { x: x / l, y: y / l, z: z / l };
    });

    const edges = [];
    for (let i = 0; i < verts.length; i++) {
      for (let j = i + 1; j < verts.length; j++) {
        if (Math.hypot(verts[i].x - verts[j].x, verts[i].y - verts[j].y, verts[i].z - verts[j].z) < 1.15) {
          edges.push([i, j]);
        }
      }
    }

    const stars = Array.from({ length: 54 }, () => {
      const t = Math.random() * Math.PI * 2;
      const e = (Math.random() - 0.5) * Math.PI;
      const r = 190 + Math.random() * 210;
      return {
        x: Math.cos(t) * Math.cos(e) * r,
        y: Math.sin(e) * r * 0.75,
        z: Math.sin(t) * Math.cos(e) * r,
        s: 0.9 + Math.random() * 1.4,
        a: 0.14 + Math.random() * 0.36
      };
    });

    let mx = 0, my = 0, smx = 0, smy = 0, ry = 0.5, rx = 0.28;
    window.addEventListener("pointermove", (e) => {
      mx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      my = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    }, { passive: true });

    function rotate(p, ax, ay) {
      const cy = Math.cos(ay), sy = Math.sin(ay);
      const x1 = p.x * cy - p.z * sy;
      const z1 = p.x * sy + p.z * cy;
      const cx = Math.cos(ax), sx = Math.sin(ax);
      return { x: x1, y: p.y * cx - z1 * sx, z: p.y * sx + z1 * cx };
    }

    function frame() {
      ctx.clearRect(0, 0, w, h);
      smx += (mx - smx) * 0.06;
      smy += (my - smy) * 0.06;
      if (!reducedMotion) {
        ry += 0.0032;
        rx = 0.24 + smy * 0.24;
      }

      const sculptSlot = document.querySelector(".hero-sculpt-hint");
      const heroSection = canvas.parentElement;
      let cx = w > 920 ? w * 0.74 : w * 0.5;
      let cy = w > 920 ? h * 0.5 : h * 0.74;
      let scale = Math.min(w, h) * 0.31;

      if (sculptSlot && heroSection) {
        const sr = sculptSlot.getBoundingClientRect();
        const hr = heroSection.getBoundingClientRect();
        cx = sr.left - hr.left + sr.width * 0.5;
        cy = sr.top - hr.top + sr.height * 0.5;
        const mult = w > 920 ? 0.44 : 0.37;
        scale = Math.min(sr.width, sr.height) * mult;
      }
      const fov = 700;

      // Anneaux orbitaux
      [1.24, 1.52].forEach((mult, idx) => {
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          const pt = rotate(
            { x: Math.cos(a) * scale * mult, y: Math.sin(a) * scale * mult * (idx === 0 ? 0.3 : -0.22), z: Math.sin(a) * scale * mult },
            rx + (idx === 0 ? 0.48 : -0.34),
            ry * (idx === 0 ? 0.85 : -0.5) + smx * 0.3
          );
          const p = fov / (fov + pt.z + 250);
          const sx = cx + pt.x * p, sy = cy + pt.y * p;
          if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.strokeStyle = idx === 0 ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.055)";
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // Icosaèdre central
      const proj = verts.map((v) => {
        const pt = rotate({ x: v.x * scale, y: v.y * scale, z: v.z * scale }, rx, ry + smx * 0.35);
        const p = fov / (fov + pt.z + 230);
        return { x: cx + pt.x * p, y: cy + pt.y * p, z: pt.z };
      });

      edges.forEach(([i, j]) => {
        const a = proj[i], b = proj[j];
        const alpha = Math.max(0.06, Math.min(0.32, 0.2 - ((a.z + b.z) * 0.5) / (scale * 3.5)));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = "rgba(255, 255, 255, " + alpha.toFixed(3) + ")";
        ctx.lineWidth = 1.1;
        ctx.stroke();
      });

      // Particules spatiales
      stars.forEach((st) => {
        const pt = rotate(st, rx * 0.55, ry * 0.4 + smx * 0.25);
        const p = fov / (fov + pt.z + 300);
        if (p <= 0) return;
        ctx.beginPath();
        ctx.arc(cx + pt.x * p, cy + pt.y * p, Math.max(0.6, st.s * p), 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255," + (st.a * Math.min(1, p)).toFixed(3) + ")";
        ctx.fill();
      });

      if (!reducedMotion) requestAnimationFrame(frame);
    }
    frame();
  }
  initHero3D();

  /* --------------------------------------------------------------------------
     3. IPHONE 3D UNIFLOW : RESSORT PHYSIQUE & ROTATION AU DOIGT / SOURIS
     -------------------------------------------------------------------------- */
  function initPhone3D() {
    const zone = document.getElementById("iphone-zone");
    const phone = document.getElementById("iphone-3d");
    const sheen = document.getElementById("iphone-sheen");
    if (!zone || !phone || reducedMotion) return;

    let trx = 6, tryy = -13, crx = 6, cry = -13, vrx = 0, vry = 0;
    let dragging = false, sx = 0, sy = 0, brx = 6, bry = -13, t = 0;

    zone.addEventListener("pointerdown", (e) => {
      dragging = true;
      sx = e.clientX; sy = e.clientY;
      brx = crx; bry = cry;
      zone.setPointerCapture(e.pointerId);
    });

    zone.addEventListener("pointermove", (e) => {
      const r = zone.getBoundingClientRect();
      if (dragging) {
        tryy = Math.max(-42, Math.min(42, bry + (e.clientX - sx) * 0.34));
        trx = Math.max(-26, Math.min(26, brx - (e.clientY - sy) * 0.28));
      } else {
        const nx = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
        const ny = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
        tryy = -10 + nx * 24;
        trx = 5 - ny * 18;
      }
    });

    const reset = () => { dragging = false; trx = 6; tryy = -13; };
    zone.addEventListener("pointerup", reset);
    zone.addEventListener("pointercancel", reset);
    zone.addEventListener("pointerleave", () => { if (!dragging) reset(); });

    function tick() {
      t += 0.018;
      const floatY = dragging ? 0 : Math.sin(t) * 5;
      vrx = (vrx + (trx - crx) * 0.095) * 0.78;
      vry = (vry + (tryy - cry) * 0.095) * 0.78;
      crx += vrx;
      cry += vry;

      phone.style.transform =
        "translate3d(0," + floatY.toFixed(2) + "px,0) rotateX(" + crx.toFixed(2) + "deg) rotateY(" + cry.toFixed(2) + "deg)";
      if (sheen) {
        sheen.style.transform = "translate3d(" + (-cry * 1.4).toFixed(1) + "px," + (crx * 1.4).toFixed(1) + "px,0)";
      }
      requestAnimationFrame(tick);
    }
    tick();
  }
  initPhone3D();

  /* --------------------------------------------------------------------------
     4. CODGENI GLASS SLAB 3D + BENTO TILT 3D
     -------------------------------------------------------------------------- */
  if (!reducedMotion) {
    const slabZone = document.getElementById("slab-zone");
    const slab = document.getElementById("glass-slab");
    if (slabZone && slab) {
      let srx = 4, sry = 10, csrx = 4, csry = 10;
      slabZone.addEventListener("pointermove", (e) => {
        const r = slabZone.getBoundingClientRect();
        const nx = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
        const ny = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
        sry = nx * 18;
        srx = -ny * 14;
      });
      slabZone.addEventListener("pointerleave", () => { srx = 4; sry = 10; });

      (function loopSlab() {
        csrx += (srx - csrx) * 0.1;
        csry += (sry - csry) * 0.1;
        slab.style.transform = "rotateX(" + csrx.toFixed(2) + "deg) rotateY(" + csry.toFixed(2) + "deg)";
        requestAnimationFrame(loopSlab);
      })();
    }

    document.querySelectorAll(".tilt-3d").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const nx = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
        const ny = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
        card.style.transform =
          "perspective(900px) rotateY(" + (nx * 6).toFixed(2) + "deg) rotateX(" + (-ny * 6).toFixed(2) + "deg) translateY(-3px)";
      });
      card.addEventListener("pointerleave", () => {
        card.style.transform = "";
      });
    });
  }
})();
