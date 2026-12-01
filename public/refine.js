// Portfolio enhancements: scroll-driven robot guide and the AI video showcase.

(() => {
  // Featured (self-hosted) AI videos: play inline with native controls.
  document.querySelectorAll(".featured-play").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".featured-card");
      const video = card && card.querySelector("video");
      if (!video) return;
      document.querySelectorAll(".featured-card.is-playing video").forEach((other) => {
        if (other !== video) other.pause();
      });
      card.classList.add("is-playing");
      video.controls = true;
      if (video.loop && video.muted) video.loop = false;
      video.play().catch(() => {});
      video.focus({ preventScroll: true });
    });
  });

  // Featured video category filter: pills show only the cards tagged with that category.
  const filterBar = document.querySelector(".video-filter");
  if (filterBar) {
    const pills = filterBar.querySelectorAll(".filter-pill");
    const cards = document.querySelectorAll(".featured-grid .featured-card");
    const lead = document.querySelector(".featured-grid .featured-lead");
    pills.forEach((pill) => {
      pill.addEventListener("click", () => {
        const filter = pill.dataset.filter;
        pills.forEach((other) => {
          other.classList.toggle("is-active", other === pill);
          other.setAttribute("aria-pressed", other === pill ? "true" : "false");
        });
        let leadVisible = false;
        cards.forEach((card) => {
          const categories = (card.dataset.category || "").split(/\s+/);
          const show = filter === "all" || categories.includes(filter);
          card.hidden = !show;
          const video = card.querySelector("video");
          if (!show) {
            card.classList.remove("is-playing");
            if (video) video.pause();
          } else if (lead && card.closest(".featured-lead") === lead) {
            leadVisible = true;
          }
        });
        if (lead) lead.hidden = !leadVisible;
      });
    });
  }

  /* ---------------- Scroll-driven robot guide ---------------- */
  const bot = document.querySelector(".bot-companion");
  const anchor = document.querySelector(".hero-bot-anchor");
  if (!bot || !anchor) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const bubbleText = bot.querySelector(".bot-bubble-text");
  const eyes = bot.querySelector(".bot-eyes");
  const SECTION_LINES = {
    about: "meet the engineer",
    experience: "reviewing experience",
    projects: "shipping projects",
    videos: "editing AI videos",
    skills: "checking the toolkit",
    learning: "studying up",
    contact: "let’s build together",
  };
  const SECTION_NAMES = {
    about: "About", experience: "Experience", projects: "Projects", videos: "Videos",
    skills: "Skills", learning: "Education", contact: "Contact",
  };
  const sections = Object.keys(SECTION_LINES).map((id) => document.getElementById(id)).filter(Boolean);

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const cur = { x: 0, y: 0, w: 0, r: 0, lag: 0, eye: 0 };
  let lastScroll = scrollY;
  let velocity = 0;
  let started = false;
  let docked = false;

  const roamSize = () => (innerWidth < 768 ? 66 : innerWidth < 1100 ? 92 : 112);

  // Reduced motion: park in the bottom-right corner instead of roaming.
  const dock = () => {
    const w = roamSize();
    const margin = innerWidth < 768 ? 12 : 26;
    return { x: innerWidth - w - margin, y: innerHeight - w * 1.2 - margin, w };
  };

  // Roaming flight path. Every scroll position maps to a spot on screen, so
  // scrolling sends the robot across the whole viewport along a looping,
  // never-repeating-looking curve (two sine waves at unrelated frequencies).
  const roam = () => {
    const w = roamSize();
    const h = w * 1.2;
    const top = innerWidth < 768 ? 84 : 104;
    const margin = innerWidth < 768 ? 10 : 24;
    const t = scrollY / (innerWidth < 768 ? 420 : 560);
    const nx = clamp(0.5 + 0.42 * Math.sin(t) + 0.08 * Math.sin(t * 2.7 + 1), 0, 1);
    const ny = clamp(0.5 + 0.38 * Math.sin(t * 0.73 + 2.1) + 0.12 * Math.sin(t * 1.9), 0, 1);
    return {
      x: margin + nx * (innerWidth - w - margin * 2),
      y: top + ny * (innerHeight - h - top - margin),
      w,
    };
  };

  let facing = 1;
  const frame = () => {
    const still = reduce.matches;
    const rect = anchor.getBoundingClientRect();
    const goal = still ? dock() : roam();

    // Takeoff progress: the robot leaves its hero spot as the hero scrolls away.
    const p = clamp((innerHeight * 0.45 - rect.top) / (innerHeight * 0.55), 0, 1);
    const e = ease(p);

    const delta = scrollY - lastScroll;
    lastScroll = scrollY;
    velocity = lerp(velocity, delta, 0.2);

    const prevX = cur.x;
    const prevY = cur.y;
    const target = {
      x: lerp(rect.left, goal.x, e),
      y: lerp(rect.top, goal.y, e),
      w: lerp(rect.width, goal.w, e),
      eye: still ? 0 : clamp(velocity * 0.25, -4, 4),
    };

    // Low follow rate gives the flight a weighty, cinematic glide.
    const k = still || !started ? 1 : 0.075;
    for (const key in target) cur[key] = lerp(cur[key], target[key], key === "w" ? 0.12 : k);
    started = true;

    const dx = cur.x - prevX;
    const dy = cur.y - prevY;
    const speed = Math.hypot(dx, dy);
    // Bank into horizontal motion, pitch slightly with vertical motion.
    cur.r = still ? 0 : lerp(cur.r, clamp(dx * 1.5 + dy * 0.3, -24, 24), 0.15);
    if (!still && Math.abs(dx) > 1.2) facing = dx < 0 ? -1 : 1;

    bot.style.width = `${cur.w.toFixed(2)}px`;
    bot.style.transform = `translate3d(${cur.x.toFixed(2)}px, ${cur.y.toFixed(2)}px, 0) rotate(${cur.r.toFixed(2)}deg)`;
    bot.style.setProperty("--thrust", still ? 0 : clamp(speed / 7, 0, 1).toFixed(3));
    bot.classList.toggle("is-facing-left", facing < 0);
    bot.classList.toggle("is-left-half", cur.x + cur.w / 2 < innerWidth / 2);
    if (eyes) eyes.style.transform = `translateY(${cur.eye.toFixed(2)}px)`;

    const isDocked = p > 0.97;
    if (isDocked !== docked) {
      docked = isDocked;
      bot.classList.toggle("is-roaming", docked);
      if (!docked && bubbleText) bubbleText.textContent = "build passing";
    }
    bot.classList.toggle("is-flying", p > 0.02 && p < 0.97);
    if (document.visibilityState === 'visible') {
      rafId = requestAnimationFrame(frame);
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !rafId) rafId = requestAnimationFrame(frame);
  });

  let talkTimer = 0;
  let waveTimer = 0;
  let rafId = 0;
  const say = (line, wave = true) => {
    if (bubbleText) bubbleText.textContent = line;
    bot.classList.add("is-talking");
    clearTimeout(talkTimer);
    talkTimer = setTimeout(() => bot.classList.remove("is-talking"), 2600);
    if (wave && !reduce.matches) {
      bot.classList.remove("is-waving");
      void bot.offsetWidth;
      bot.classList.add("is-waving");
      clearTimeout(waveTimer);
      waveTimer = setTimeout(() => bot.classList.remove("is-waving"), 1300);
    }
  };

  let current = "";
  const nextSection = () => sections.find((s) => s.getBoundingClientRect().top > 90);
  const updateLabel = () => {
    const next = nextSection();
    bot.setAttribute("aria-label", next ? `Robot guide: go to ${SECTION_NAMES[next.id]}` : "Robot guide: back to top");
  };

  const observer = new IntersectionObserver((entries) => {
    const hit = entries.find((entry) => entry.isIntersecting);
    if (!hit || hit.target.id === current) return;
    current = hit.target.id;
    updateLabel();
    if (docked) say(SECTION_LINES[current]);
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach((s) => observer.observe(s));

  bot.addEventListener("click", () => {
    const next = nextSection();
    const behavior = reduce.matches ? "auto" : "smooth";
    if (next) next.scrollIntoView({ behavior, block: "start" });
    else scrollTo({ top: 0, behavior });
  });
  const preview = () => {
    if (!docked) return;
    const next = nextSection();
    say(next ? `next → ${SECTION_NAMES[next.id].toLowerCase()}` : "back to top", false);
  };
  bot.addEventListener("pointerenter", preview);
  bot.addEventListener("focus", preview);

  updateLabel();
  requestAnimationFrame(() => {
    frame();
    bot.classList.add("is-ready");
  });
  addEventListener('pagehide', (e) => { if (!e.persisted && rafId) cancelAnimationFrame(rafId); });
})();
