// Portfolio enhancements: scroll-driven robot guide and the AI video showcase.

(() => {
  /* ---------------- AI video showcase ---------------- */
  // Snapshot of the channel used only if the live feed cannot be reached.
  const LONG_VIDEOS = [
    { id: "DZT5-1GVmpg", title: "I Do Love the Smiths… Made with Higgsfield Genjutsu", tag: "AI animation" },
    { id: "f1gazCPoVV0", title: "What If You Needed Surgery 30,000 Years Ago?", tag: "History explainer" },
    { id: "ofBQ4GtGRXw", title: "Why “Just One Video” Turns Into Midnight", tag: "Psychology explainer" },
    { id: "zNDnXmd9mQ8", title: "Why Were Spartans So Feared? The Dark Truth About Sparta", tag: "History explainer" },
    { id: "M91RkLhPvfk", title: "What Was Love & Pleasure Like in Ancient Times?", tag: "History explainer" },
  ];
  const SHORTS = [
    { id: "XWBJyQlJ1cY", title: "The Eiffel Tower Was Built to Be Torn Down?!" },
    { id: "Ja0MSAWnjus", title: "In This Town, You MUST Wave at the Yellow Bus…" },
    { id: "hSpqe-eIgb0", title: "The War That Saved the Leaning Tower of Pisa" },
    { id: "XtUCWNuxg_U", title: "Why You Can’t Stop Scrolling" },
    { id: "aShXOEXeKBk", title: "AI Short" },
    { id: "3_DP3rXeGJU", title: "Imagine Living Here Under This Beautiful Moon" },
    { id: "IainCCAYtW8", title: "The Hardest Working Office Cat" },
    { id: "N1rM1Ns0vpg", title: "Odysseus Survived Troy… But Couldn’t Get Home?!" },
    { id: "JjCn2Cb8f5s", title: "Cat Fires His Human For Being Late" },
    { id: "ozwmMqBYaf8", title: "Security Dog Enforces Strict Lobby Access" },
  ];
  // Curated labels for known uploads; newer uploads fall back to a relative date.
  const TAGS = {
    "DZT5-1GVmpg": "AI animation",
    "f1gazCPoVV0": "History explainer",
    "ofBQ4GtGRXw": "Psychology explainer",
    "zNDnXmd9mQ8": "History explainer",
    "M91RkLhPvfk": "History explainer",
  };

  const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const playIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor"/></svg>';

  const timeAgo = (iso) => {
    const then = Date.parse(iso || "");
    if (!then) return "";
    const days = Math.floor((Date.now() - then) / 86400000);
    if (days <= 0) return "New";
    if (days === 1) return "1 day ago";
    if (days < 7) return `${days} days ago`;
    if (days < 30) return `${Math.floor(days / 7)}w ago`;
    if (days < 365) return `${Math.floor(days / 30)}mo ago`;
    return `${Math.floor(days / 365)}y ago`;
  };

  // YouTube titles often end in hashtags; keep the readable part for the card.
  const displayTitle = (title) => {
    const cleaned = String(title).replace(/\s*#[\p{L}\p{N}_]+/gu, "").replace(/\s{2,}/g, " ").trim();
    return cleaned || String(title);
  };

  // Keep the rail free of identical re-uploads; the newest copy wins.
  const uniqueByTitle = (videos) => {
    const seen = new Set();
    return videos.filter((video) => {
      const key = displayTitle(video.title).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };

  const card = (video, kind) => {
    const tag = video.tag || TAGS[video.id] || timeAgo(video.published);
    const title = displayTitle(video.title);
    return `
    <article class="video-card video-card--${kind}">
      <button class="video-thumb" type="button" data-video="${esc(video.id)}" data-title="${esc(title)}" aria-label="Play video: ${esc(title)}">
        <img src="https://i.ytimg.com/vi/${esc(video.id)}/hqdefault.jpg" alt="" loading="lazy" decoding="async" width="480" height="360">
        <span class="video-play">${playIcon}</span>
        ${tag ? `<span class="video-tag">${esc(tag)}</span>` : ""}
      </button>
      <h4>${esc(title)}</h4>
    </article>`;
  };

  const longGrid = document.querySelector("#video-long");
  const shortsRail = document.querySelector("#video-shorts");
  const paint = (target, videos, kind) => {
    if (!target || !videos.length) return;
    target.innerHTML = videos.map((video) => card(video, kind)).join("");
  };

  // Paint the snapshot immediately, then replace both rails with live uploads.
  paint(longGrid, LONG_VIDEOS, "long");
  paint(shortsRail, SHORTS, "short");

  fetch("/api/youtube", { headers: { accept: "application/json" } })
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
    .then((data) => {
      const videos = Array.isArray(data.videos) ? data.videos : [];
      if (!videos.length) return;
      paint(longGrid, uniqueByTitle(videos.filter((video) => video.kind === "long")), "long");
      paint(shortsRail, uniqueByTitle(videos.filter((video) => video.kind === "short")), "short");
    })
    .catch(() => {});

  // Click-to-load player: no third-party iframe until the visitor asks for one.
  document.addEventListener("click", (event) => {
    const thumb = event.target.closest(".video-thumb");
    if (!thumb) return;
    const frame = document.createElement("iframe");
    frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(thumb.dataset.video)}?autoplay=1&rel=0&playsinline=1`;
    frame.title = thumb.dataset.title;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    frame.className = "video-frame";
    thumb.replaceWith(frame);
  });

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

  document.querySelectorAll(".rail-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!shortsRail) return;
      const dir = btn.dataset.rail === "next" ? 1 : -1;
      shortsRail.scrollBy({ left: dir * shortsRail.clientWidth * 0.8, behavior: "smooth" });
    });
  });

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
  let facing = 1;
  let raf = 0;
  let running = false;
  let compact = false;

  // Last values written to the DOM, so a resting robot does no layout work.
  let lastWidth = -1;
  let lastTransform = "";
  let lastThrust = "";
  let lastEye = "";
  let lastLeftHalf = null;
  let lastFacing = null;
  let lastFlying = null;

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

  // Cache the anchor's document-space geometry. Reading it inside the frame
  // loop forced a layout on every animation frame.
  let geo = { vw: innerWidth, vh: innerHeight, top: 0, left: 0, width: 0 };
  const measure = () => {
    const rect = anchor.getBoundingClientRect();
    geo = { vw: innerWidth, vh: innerHeight, top: rect.top + scrollY, left: rect.left, width: rect.width };
  };

  function frame() {
    raf = 0;
    if (compact || document.hidden) {
      running = false;
      return;
    }

    const still = reduce.matches;
    const goal = still ? dock() : roam();
    const rectTop = geo.top - scrollY;

    // Takeoff progress: the robot leaves its hero spot as the hero scrolls away.
    const p = clamp((innerHeight * 0.45 - rectTop) / (innerHeight * 0.55), 0, 1);
    const e = ease(p);

    const delta = scrollY - lastScroll;
    lastScroll = scrollY;
    velocity = lerp(velocity, delta, 0.2);

    const prevX = cur.x;
    const prevY = cur.y;
    const target = {
      x: lerp(geo.left, goal.x, e),
      y: lerp(rectTop, goal.y, e),
      w: lerp(geo.width, goal.w, e),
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

    const nextFacing = !still && Math.abs(dx) > 1.2 ? (dx < 0 ? -1 : 1) : facing;
    if (nextFacing !== lastFacing) {
      facing = nextFacing;
      bot.classList.toggle("is-facing-left", facing < 0);
      lastFacing = facing;
    }

    // Only touch the DOM when a value actually changed.
    if (Math.abs(cur.w - lastWidth) > 0.02) {
      bot.style.width = `${cur.w.toFixed(2)}px`;
      lastWidth = cur.w;
    }
    const transform = `translate3d(${cur.x.toFixed(2)}px, ${cur.y.toFixed(2)}px, 0) rotate(${cur.r.toFixed(2)}deg)`;
    if (transform !== lastTransform) {
      bot.style.transform = transform;
      lastTransform = transform;
    }
    const thrust = still ? "0.000" : clamp(speed / 7, 0, 1).toFixed(3);
    if (thrust !== lastThrust) {
      bot.style.setProperty("--thrust", thrust);
      lastThrust = thrust;
    }
    const leftHalf = cur.x + cur.w / 2 < geo.vw / 2;
    if (leftHalf !== lastLeftHalf) {
      bot.classList.toggle("is-left-half", leftHalf);
      lastLeftHalf = leftHalf;
    }
    if (eyes) {
      const eye = `translateY(${cur.eye.toFixed(2)}px)`;
      if (eye !== lastEye) {
        eyes.style.transform = eye;
        lastEye = eye;
      }
    }

    const isFlying = p > 0.02 && p < 0.97;
    if (isFlying !== lastFlying) {
      bot.classList.toggle("is-flying", isFlying);
      lastFlying = isFlying;
    }
    const isDocked = p > 0.97;
    if (isDocked !== docked) {
      docked = isDocked;
      bot.classList.toggle("is-roaming", docked);
      if (!docked && bubbleText) bubbleText.textContent = "build passing";
    }

    // Stop animating once the glide has settled; scroll/resize wakes the loop.
    const settled =
      Math.abs(cur.x - target.x) < 0.25 &&
      Math.abs(cur.y - target.y) < 0.25 &&
      Math.abs(cur.w - target.w) < 0.25 &&
      Math.abs(cur.r) < 0.05 &&
      Math.abs(cur.eye) < 0.05 &&
      Math.abs(velocity) < 0.05;
    if (settled) {
      running = false;
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (compact || running || document.hidden) return;
    running = true;
    lastScroll = scrollY;
    raf = requestAnimationFrame(frame);
  }

  measure();

  /* Small screens: the robot belongs to the hero composition. Moving it into
     the anchor lets it inherit the hero parallax and scroll away with the hero,
     so it can never float over project copy. Desktop keeps the roaming guide. */
  const compactQuery = matchMedia("(max-width: 900px)");
  const botHome = bot.parentNode;
  const setCompact = (next) => {
    if (next === compact) return;
    compact = next;
    if (compact) {
      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
      bot.classList.remove("is-flying", "is-roaming", "is-talking", "is-left-half", "is-waving");
      bot.classList.add("is-static", "is-ready");
      bot.style.transform = "";
      bot.style.width = "";
      bot.style.removeProperty("--thrust");
      if (eyes) eyes.style.transform = "";
      bot.tabIndex = -1;
      bot.setAttribute("aria-hidden", "true");
      anchor.appendChild(bot);
    } else {
      bot.classList.remove("is-static");
      bot.removeAttribute("aria-hidden");
      bot.removeAttribute("tabindex");
      botHome.appendChild(bot);
      started = false;
      lastTransform = "";
      lastWidth = -1;
      measure();
      wake();
    }
  };
  setCompact(compactQuery.matches);
  const onCompactChange = (event) => setCompact(event.matches);
  if (compactQuery.addEventListener) compactQuery.addEventListener("change", onCompactChange);
  else if (compactQuery.addListener) compactQuery.addListener(onCompactChange);

  let measureQueued = 0;
  const queueMeasure = () => {
    if (measureQueued) return;
    measureQueued = requestAnimationFrame(() => {
      measureQueued = 0;
      measure();
      wake();
    });
  };
  // The anchor moves when web fonts land, so re-measure and repaint then.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueMeasure).catch(() => {});
  addEventListener("resize", queueMeasure, { passive: true });
  if ("ResizeObserver" in window) new ResizeObserver(queueMeasure).observe(document.body);
  addEventListener("scroll", wake, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      lastScroll = scrollY;
      wake();
    }
  });

  let talkTimer = 0;
  let waveTimer = 0;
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
    wake();
    bot.classList.add("is-ready");
  });
})();
