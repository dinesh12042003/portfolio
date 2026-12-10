/* =========================================================
   Dinesh Paridala · Portfolio interactions (vanilla JS)
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

  /* ---------- Split headline text into animated words ---------- */
  function splitWords(el) {
    let i = 0;
    const frag = document.createDocumentFragment();
    const wrapWord = (text, wrapperTag) => {
      const word = document.createElement("span");
      word.className = "word";
      const inner = document.createElement("span");
      inner.style.setProperty("--i", i++);
      if (wrapperTag) {
        const w = document.createElement(wrapperTag);
        w.textContent = text;
        inner.appendChild(w);
      } else {
        inner.textContent = text;
      }
      word.appendChild(inner);
      return word;
    };
    [...el.childNodes].forEach((node) => {
      const isEl = node.nodeType === 1;
      const text = node.textContent;
      const parts = text.split(/(\s+)/);
      parts.forEach((p) => {
        if (!p) return;
        if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(" "));
        else frag.appendChild(wrapWord(p, isEl ? node.tagName.toLowerCase() : null));
      });
    });
    el.textContent = "";
    el.appendChild(frag);
  }
  $$("[data-split]").forEach(splitWords);

  /* ---------- Scroll-scrubbed statement ---------- */
  const scrub = $("[data-scrub]");
  let scrubWords = [];
  if (scrub) {
    const accent = new Set(["together.", "communities,"]);
    const words = scrub.textContent.trim().split(/\s+/);
    scrub.innerHTML = words
      .map((w) => `<span class="w${accent.has(w) ? " is-accent" : ""}">${w}</span>`)
      .join(" ");
    scrubWords = $$(".w", scrub);
  }

  /* ---------- Preloader ---------- */
  const loaderCount = $("[data-loader-count]");
  const loaderBar = $(".loader__bar span");
  let started = false;

  function startSite() {
    if (started) return;
    started = true;
    document.body.classList.add("is-loaded");
    setTimeout(() => {
      document.body.classList.remove("is-loading");
      initReveals();
    }, reduceMotion ? 0 : 450);
  }

  if (reduceMotion) {
    startSite();
  } else {
    const duration = 1400;
    const t0 = performance.now();
    const tick = (now) => {
      const p = clamp((now - t0) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const n = Math.round(eased * 100);
      loaderCount.textContent = n;
      loaderBar.style.width = n + "%";
      if (p < 1) requestAnimationFrame(tick);
      else setTimeout(startSite, 200);
    };
    requestAnimationFrame(tick);
    // Safety net in case rAF is throttled (background tab)
    setTimeout(startSite, 4000);
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveals() {
    const targets = $$(".reveal, [data-split], .project");
    if (!("IntersectionObserver" in window)) {
      targets.forEach((t) => t.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          // Stagger siblings that enter together
          const siblings = el.parentElement ? $$(":scope > .reveal", el.parentElement) : [];
          const idx = Math.max(0, siblings.indexOf(el));
          el.style.transitionDelay = el.classList.contains("reveal") ? `${Math.min(idx, 6) * 70}ms` : "";
          el.classList.add("is-in");
          if (el.querySelector("[data-count]") || el.matches("[data-count]")) countUp(el);
          io.unobserve(el);
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -6% 0px" }
    );
    targets.forEach((t) => io.observe(t));
  }

  /* ---------- Counters ---------- */
  function countUp(scope) {
    $$("[data-count]", scope).concat(scope.matches("[data-count]") ? [scope] : []).forEach((el) => {
      if (el.dataset.done) return;
      el.dataset.done = "1";
      const target = parseFloat(el.dataset.count);
      const decimals = parseInt(el.dataset.decimals || "0", 10);
      const suffix = el.dataset.suffix || "";
      if (reduceMotion) { el.textContent = target.toFixed(decimals) + suffix; return; }
      const dur = 1600;
      const t0 = performance.now();
      const step = (now) => {
        const p = clamp((now - t0) / dur, 0, 1);
        const v = target * (1 - Math.pow(1 - p, 4));
        el.textContent = v.toFixed(decimals) + (p === 1 ? suffix : "");
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  /* ---------- Navigation ---------- */
  const nav = $("[data-nav]");
  const burger = $("[data-burger]");
  const mobileMenu = $("[data-mobile-menu]");
  let lastY = window.scrollY;

  function toggleMenu(open) {
    const isOpen = open ?? !mobileMenu.classList.contains("is-open");
    mobileMenu.classList.toggle("is-open", isOpen);
    burger.setAttribute("aria-expanded", String(isOpen));
    burger.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    document.body.style.overflow = isOpen ? "hidden" : "";
  }
  burger.addEventListener("click", () => toggleMenu());
  $$("a", mobileMenu).forEach((a) => a.addEventListener("click", () => toggleMenu(false)));
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") toggleMenu(false); });

  // Active section highlighting
  const navLinks = $$("[data-link]");
  if ("IntersectionObserver" in window) {
    const sectionIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === "#" + entry.target.id));
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    navLinks.forEach((l) => { const s = $(l.getAttribute("href")); if (s) sectionIO.observe(s); });
  }

  /* ---------- Scroll-driven effects (one rAF loop) ---------- */
  const timeline = $("[data-timeline]");
  const timelineFill = $("[data-timeline-fill]");
  const roles = $$(".role");
  const projectMedia = $$(".project__media img");
  let ticking = false;

  function onScroll() {
    const y = window.scrollY;
    const vh = window.innerHeight;

    // nav state
    nav.classList.toggle("is-scrolled", y > 20);
    if (!mobileMenu.classList.contains("is-open")) {
      nav.classList.toggle("is-hidden", y > lastY && y > 300);
    }
    lastY = y;

    // statement words light up as you scroll through it
    if (scrub && scrubWords.length) {
      const r = scrub.getBoundingClientRect();
      const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35), 0, 1);
      const lit = Math.round(p * scrubWords.length);
      scrubWords.forEach((w, i) => w.classList.toggle("is-on", i < lit));
    }

    // timeline progress
    if (timeline) {
      const r = timeline.getBoundingClientRect();
      const center = vh * 0.6;
      const p = clamp((center - r.top) / r.height, 0, 1);
      timelineFill.style.height = p * 100 + "%";
      roles.forEach((role) => role.classList.toggle("is-lit", role.getBoundingClientRect().top < center));
    }

    // gentle parallax inside project images
    if (!reduceMotion) {
      projectMedia.forEach((img) => {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const p = (r.top + r.height / 2 - vh / 2) / vh; // -1..1
        img.style.setProperty("--py", (p * -24).toFixed(1) + "px");
      });
    }

    ticking = false;
  }
  window.addEventListener("scroll", () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ---------- Custom cursor ---------- */
  if (finePointer && !reduceMotion) {
    const ring = $(".cursor");
    const dot = $(".cursor-dot");
    const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
    const pos = { x: mouse.x, y: mouse.y };
    const darkZones = $$(".contact, .marquee, .loader");

    window.addEventListener("mousemove", (e) => {
      mouse.x = e.clientX; mouse.y = e.clientY;
      dot.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0)`;
      document.body.classList.add("has-cursor");
    }, { passive: true });
    document.addEventListener("mouseleave", () => document.body.classList.remove("has-cursor"));

    const loop = () => {
      pos.x = lerp(pos.x, mouse.x, 0.18);
      pos.y = lerp(pos.y, mouse.y, 0.18);
      ring.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      requestAnimationFrame(loop);
    };
    loop();

    document.addEventListener("mouseover", (e) => {
      const t = e.target;
      ring.classList.toggle("is-view", !!t.closest("[data-cursor='view']"));
      ring.classList.toggle("is-hover", !!t.closest("a, button, summary, .service, .chips span") && !t.closest("[data-cursor='view']"));
      ring.classList.toggle("is-light", darkZones.some((z) => z.contains(t)));
    });
  }

  /* ---------- Magnetic buttons ---------- */
  if (finePointer && !reduceMotion) {
    $$(".magnetic").forEach((btn) => {
      btn.addEventListener("mousemove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        btn.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;
      });
      btn.addEventListener("mouseleave", () => {
        btn.style.transition = "transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), color 0.45s";
        btn.style.transform = "";
        setTimeout(() => (btn.style.transition = ""), 600);
      });
    });
  }

  /* ---------- 3D tilt on portrait ---------- */
  const tilt = $("[data-tilt]");
  if (tilt && finePointer && !reduceMotion) {
    tilt.addEventListener("mousemove", (e) => {
      const r = tilt.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      tilt.style.transform = `perspective(900px) rotateY(${(px - 0.5) * 10}deg) rotateX(${(0.5 - py) * 10}deg)`;
      tilt.style.setProperty("--mx", px * 100 + "%");
      tilt.style.setProperty("--my", py * 100 + "%");
    });
    tilt.addEventListener("mouseleave", () => { tilt.style.transform = ""; });
  }

  /* ---------- Smooth FAQ accordion ---------- */
  $$(".qa").forEach((qa) => {
    const summary = $("summary", qa);
    const body = $(".qa__a", qa);
    let anim = null;
    summary.addEventListener("click", (e) => {
      if (reduceMotion || !body.animate) return;
      e.preventDefault();
      if (anim) anim.cancel();
      if (qa.open) {
        anim = body.animate([{ height: body.offsetHeight + "px", opacity: 1 }, { height: "0px", opacity: 0 }],
          { duration: 380, easing: "cubic-bezier(0.65, 0, 0.35, 1)" });
        anim.onfinish = () => { qa.open = false; anim = null; };
      } else {
        qa.open = true;
        const h = body.offsetHeight;
        anim = body.animate([{ height: "0px", opacity: 0 }, { height: h + "px", opacity: 1 }],
          { duration: 480, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
        anim.onfinish = () => { anim = null; };
      }
    });
  });

  /* ---------- Local time in Hyderabad ---------- */
  const clock = $("[data-clock]");
  if (clock) {
    const fmt = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
    const update = () => (clock.textContent = fmt.format(new Date()));
    update();
    setInterval(update, 30000);
  }

  const year = $("[data-year]");
  if (year) year.textContent = new Date().getFullYear();
})();
