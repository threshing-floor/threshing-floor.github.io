/* Threshing Floor — shared interactions (all pages) */
(() => {
  const html = document.documentElement;
  html.classList.remove("no-js");
  html.classList.add("js");

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGSAP = typeof window.gsap !== "undefined";
  if (hasGSAP && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  // shared state the WebGL hero reads (scroll velocity drives the wind)
  const TF = (window.TF = { velocity: 0, scroll: 0, lenis: null });

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce && typeof window.Lenis !== "undefined") {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1, smoothWheel: true });
    TF.lenis = lenis;
    lenis.on("scroll", (e) => {
      TF.velocity = e.velocity;
      TF.scroll = e.scroll;
      if (window.ScrollTrigger) ScrollTrigger.update();
    });
    if (hasGSAP) {
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  } else {
    let last = window.scrollY;
    window.addEventListener("scroll", () => {
      TF.velocity = window.scrollY - last; last = window.scrollY; TF.scroll = last;
    }, { passive: true });
  }

  // in-page anchors go through Lenis
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href");
    if (id.length < 2) return;
    const el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    closeMenu();
    if (lenis) lenis.scrollTo(el, { offset: -20, duration: 1.6 });
    else el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  });

  /* ---------- nav ---------- */
  const nav = document.querySelector(".nav");
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    nav?.classList.toggle("scrolled", y > 40);
    nav?.classList.toggle("hidden", y > lastY && y > 400 && !html.classList.contains("menu-open"));
    lastY = y;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const menuBtn = document.querySelector(".menu-btn");
  function closeMenu() {
    if (!html.classList.contains("menu-open")) return;
    html.classList.remove("menu-open");
    menuBtn?.setAttribute("aria-expanded", "false");
    lenis?.start();
  }
  menuBtn?.addEventListener("click", () => {
    const open = !html.classList.contains("menu-open");
    html.classList.toggle("menu-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    open ? lenis?.stop() : lenis?.start();
  });
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeMenu());

  /* ---------- split text into words ---------- */
  document.querySelectorAll(".split").forEach((el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            const out = document.createElement("span"); out.className = "w-out";
            const inn = document.createElement("span"); inn.className = "w-in"; inn.style.setProperty("--i", i++);
            inn.textContent = part; out.appendChild(inn); frag.appendChild(out);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains("w-out")) walk(n);
      });
    };
    walk(el);
  });

  /* ---------- reveal on view ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
  // ?static shows everything already revealed (handy for screenshots / print)
  const staticMode = new URLSearchParams(location.search).has("static");
  const revealAll = () => document.querySelectorAll("[data-reveal], .split").forEach((el) => {
    if (staticMode) { el.classList.add("in"); return; }
    if (!el.closest(".hero") && !el.closest(".page-hero")) io.observe(el);
  });

  /* ---------- scroll-lit paragraph ---------- */
  document.querySelectorAll(".lit").forEach((p) => {
    const golds = (p.dataset.gold || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
    const words = [];
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            const s = document.createElement("span"); s.className = "w"; s.textContent = part;
            if (golds.includes(part.toLowerCase().replace(/[^a-z']/g, ""))) s.classList.add("gold");
            words.push(s); frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(p);
    const update = () => {
      const r = p.getBoundingClientRect();
      const vh = window.innerHeight;
      const prog = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
      const n = Math.round(prog * words.length);
      words.forEach((w, i) => w.classList.toggle("on", i < n || reduce));
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  });

  /* ---------- spotlight cards ---------- */
  document.querySelectorAll(".value, .s-card").forEach((c) => {
    c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", `${e.clientX - r.left}px`);
      c.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });

  /* ---------- cursor ---------- */
  if (fine && !reduce) {
    const dot = document.createElement("div"); dot.className = "cursor";
    const ring = document.createElement("div"); ring.className = "cursor-ring";
    document.body.append(dot, ring);
    let x = -100, y = -100, rx = -100, ry = -100;
    window.addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; }, { passive: true });
    const loop = () => {
      rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
      dot.style.transform = `translate3d(${x}px,${y}px,0)`;
      ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener("pointerover", (e) => {
      ring.classList.toggle("hover", !!e.target.closest("a, button, summary, input, textarea, select, label"));
    });
  }

  /* ---------- magnetic buttons ---------- */
  if (fine && !reduce) {
    document.querySelectorAll(".btn, .min-row .go").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        const dx = (e.clientX - r.left - r.width / 2) * 0.18;
        const dy = (e.clientY - r.top - r.height / 2) * 0.28;
        b.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      b.addEventListener("pointerleave", () => (b.style.transform = ""));
    });
  }

  /* ---------- curtain: loader + page transitions ---------- */
  const curtain = document.querySelector(".curtain");
  const heroIntro = () => {
    document.querySelectorAll(".hero .split, .hero [data-reveal], .page-hero .split, .page-hero [data-reveal]").forEach((el) => el.classList.add("in"));
    if (hasGSAP && !reduce) {
      gsap.from(".hero h1 .row > span", { yPercent: 110, duration: 1.6, ease: "expo.out", stagger: 0.12, delay: 0.05 });
    }
    revealAll();
  };
  const hideCurtain = () => {
    if (!curtain) return heroIntro();
    if (hasGSAP && !reduce) {
      const stroke = curtain.querySelector(".c-stroke");
      const tl = gsap.timeline({ onComplete: () => { curtain.style.display = "none"; } });
      if (stroke) tl.to(stroke, { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut" });
      tl.to(curtain.querySelector("svg"), { scale: 0.85, opacity: 0, duration: 0.45, ease: "power2.in" }, "+=0.05")
        .to(curtain, { scaleY: 0, transformOrigin: "top", duration: 1, ease: "expo.inOut" }, "-=0.15")
        .add(heroIntro, "-=0.6");
    } else {
      curtain.style.transition = "opacity .5s"; curtain.style.opacity = "0";
      setTimeout(() => (curtain.style.display = "none"), 520);
      heroIntro();
    }
  };
  if (document.readyState === "complete") hideCurtain();
  else window.addEventListener("load", hideCurtain, { once: true });
  // safety: never trap the page behind the curtain
  setTimeout(() => { if (curtain && curtain.style.display !== "none" && !curtain.dataset.leaving) { curtain.style.display = "none"; heroIntro(); } }, 6000);

  window.addEventListener("pageshow", (e) => {
    if (e.persisted && curtain) { curtain.style.display = "none"; curtain.dataset.leaving = ""; }
  });

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || !curtain || reduce || !hasGSAP) return;
    const href = a.getAttribute("href");
    if (!href || href.startsWith("#") || a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || /^(mailto|tel):/.test(href)) return;
    if (url.pathname === location.pathname && url.hash) return;
    e.preventDefault();
    curtain.dataset.leaving = "1";
    curtain.style.display = "grid";
    gsap.set(curtain.querySelector("svg"), { opacity: 1, scale: 1 });
    gsap.fromTo(curtain, { scaleY: 0, transformOrigin: "bottom" }, {
      scaleY: 1, duration: 0.8, ease: "expo.inOut", onComplete: () => (location.href = url.href),
    });
  });

  /* ---------- GSAP-driven scenes ---------- */
  if (hasGSAP && window.ScrollTrigger && !reduce) {
    // parallax images
    gsap.utils.toArray("[data-parallax]").forEach((img) => {
      const amt = parseFloat(img.dataset.parallax) || 12;
      gsap.fromTo(img, { yPercent: -amt }, {
        yPercent: amt * 0.2, ease: "none",
        scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: true },
      });
    });

    // horizontal journey (desktop only)
    const mm = gsap.matchMedia();
    mm.add("(min-width: 861px)", () => {
      const pin = document.querySelector(".journey-pin");
      const track = document.querySelector(".journey-track");
      if (!pin || !track) return;
      const dist = () => track.scrollWidth - window.innerWidth;
      const tween = gsap.to(track, {
        x: () => -dist(), ease: "none",
        scrollTrigger: {
          trigger: pin, start: "top top", end: () => "+=" + dist(), pin: true, scrub: 0.8, invalidateOnRefresh: true,
          onUpdate: (st) => gsap.set(".journey-progress span", { scaleX: st.progress }),
        },
      });
      gsap.utils.toArray(".step").forEach((s) => {
        gsap.fromTo(s, { "--glow": 0.12 }, {
          "--glow": s.dataset.i === "5" ? 0.65 : 0.5, ease: "none",
          scrollTrigger: { trigger: s, containerAnimation: tween, start: "left 85%", end: "left 35%", scrub: true },
        });
        gsap.from(s.querySelector(".num"), {
          xPercent: 30, opacity: 0, ease: "none",
          scrollTrigger: { trigger: s, containerAnimation: tween, start: "left 100%", end: "left 50%", scrub: true },
        });
      });
    });

    // timeline rail + dots
    const rail = document.querySelector(".timeline .rail span");
    if (rail) {
      gsap.to(rail, { scaleY: 1, ease: "none", scrollTrigger: { trigger: ".timeline", start: "top 70%", end: "bottom 60%", scrub: true } });
      gsap.utils.toArray(".t-item").forEach((t) => ScrollTrigger.create({ trigger: t, start: "top 62%", onEnter: () => t.classList.add("on"), onLeaveBack: () => t.classList.remove("on") }));
    }

    // marquee: constant drift, boosted and reversed by scroll velocity
    document.querySelectorAll(".marquee-track").forEach((track) => {
      const half = () => track.scrollWidth / 2;
      let x = 0, dir = -1;
      gsap.ticker.add((_, dt) => {
        const v = TF.velocity || 0;
        if (Math.abs(v) > 0.5) dir = v > 0 ? -1 : 1;
        x += dir * (0.045 + Math.min(Math.abs(v) * 0.02, 0.6)) * dt;
        const h = half();
        if (x <= -h) x += h; if (x > 0) x -= h;
        track.style.transform = `translate3d(${x}px,0,0)`;
      });
    });

    // big footer word rises
    gsap.from(".footer-word", { yPercent: 40, opacity: 0, ease: "none", scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: true } });

    window.addEventListener("load", () => ScrollTrigger.refresh());
  } else {
    document.querySelectorAll(".t-item").forEach((t) => t.classList.add("on"));
    const r = document.querySelector(".timeline .rail span"); if (r) r.style.transform = "scaleY(1)";
  }

  /* ---------- support page: giving + forms ---------- */
  document.querySelectorAll("[data-seg]").forEach((seg) => {
    seg.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      seg.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      const out = document.querySelector(seg.dataset.seg);
      if (out) out.textContent = b.dataset.label || b.textContent;
    });
  });
  document.querySelectorAll("[data-amounts]").forEach((group) => {
    const custom = document.querySelector(group.dataset.amounts);
    group.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      group.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (custom) custom.value = b.dataset.v || "";
    });
    custom?.addEventListener("input", () => group.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", "false")));
  });
  // Forms have no backend yet: they show a thank-you state only.
  // Connect them to your form service (e.g. set action="" to a Formspree / Netlify endpoint) before launch.
  document.querySelectorAll("form[data-demo]").forEach((f) => {
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!f.reportValidity()) return;
      f.classList.add("sent");
      f.nextElementSibling?.setAttribute("tabindex", "-1");
      f.nextElementSibling?.focus();
    });
  });

  /* ---------- year ---------- */
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
})();
