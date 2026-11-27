/* Behaviour for Lalab's anniversary site. Text and dates live in config.js. */
(() => {
  "use strict";

  const config = window.GIFT;
  const $ = (id) => document.getElementById(id);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const smooth = calm ? "auto" : "smooth";

  /* Small helper: create an element with a class and (safe) text. */
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const heart = (className) => {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    const use = document.createElementNS(ns, "use");
    svg.setAttribute("viewBox", "0 0 32 30");
    svg.setAttribute("aria-hidden", "true");
    if (className) svg.setAttribute("class", className);
    use.setAttribute("href", "#heart");
    svg.append(use);
    return svg;
  };

  const sparkle = () => {
    const svg = heart();
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M16 0C17.5 10 21 13.5 32 15 21 16.5 17.5 20 16 30 14.5 20 11 16.5 0 15 11 13.5 14.5 10 16 0Z");
    svg.replaceChildren(path);
    return svg;
  };

  const random = (min, max) => min + Math.random() * (max - min);

  /* ---------- Floating hearts ---------- */
  function startFloaters() {
    if (calm) return;
    const total = window.innerWidth < 620 ? 11 : 20;
    for (let i = 0; i < total; i++) {
      const isSpark = i % 4 === 3;
      const node = isSpark ? sparkle() : heart();
      node.setAttribute("class", isSpark ? "floater spark" : "floater");
      const duration = random(13, 24);
      node.style.left = `${(i / total) * 100 + random(0, 4)}%`;
      node.style.setProperty("--size", `${isSpark ? random(8, 15) : random(11, 26)}px`);
      node.style.setProperty("--dur", `${duration}s`);
      node.style.setProperty("--delay", `${-random(0, duration)}s`);
      node.style.setProperty("--sway", `${random(-50, 50)}px`);
      $("floaters").append(node);
    }
  }

  /* ---------- Celebration burst ---------- */
  function burst(x, y, count = 40, spread = 260) {
    if (calm) return;
    const colors = ["#b83d65", "#e4728f", "#f2b8c4", "#d3a566"];
    for (let i = 0; i < count; i++) {
      const node = i % 5 === 4 ? sparkle() : heart();
      node.classList.add("particle");
      const size = random(12, 32);
      Object.assign(node.style, {
        left: `${x - size / 2}px`, top: `${y - size / 2}px`,
        width: `${size}px`, height: `${size}px`, fill: colors[i % colors.length]
      });
      $("burstLayer").append(node);
      const angle = random(0, Math.PI * 2);
      const distance = random(spread * 0.3, spread);
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      node.animate([
        { transform: "translate(0,0) scale(.2)", opacity: 0 },
        { transform: `translate(${dx * 0.8}px, ${dy * 0.8}px) scale(1.1)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${dx}px, ${dy + 110}px) scale(.7) rotate(${random(-60, 60)}deg)`, opacity: 0 }
      ], { duration: random(1300, 2300), easing: "cubic-bezier(.2,.7,.3,1)", fill: "both" })
        .onfinish = () => node.remove();
    }
  }

  const burstFrom = (node, count, spread) => {
    const box = node.getBoundingClientRect();
    burst(box.left + box.width / 2, box.top + box.height / 2, count, spread);
  };

  /* ---------- Opening the surprise ---------- */
  function setupOpening() {
    let opening = false;
    const goToStory = () => {
      $("storyTitle").focus({ preventScroll: true });
      $("story").scrollIntoView({ behavior: smooth });
    };
    $("openBtn").addEventListener("click", () => {
      if (!document.documentElement.classList.contains("locked")) return goToStory();
      if (opening) return;
      opening = true;
      $("envelope").classList.add("open");
      burstFrom($("envelope"), 28, 220);
      setTimeout(() => {
        document.documentElement.classList.remove("locked");
        requestAnimationFrame(goToStory);
      }, calm ? 0 : 1500);
    });
  }

  /* ---------- Memory album ---------- */
  function setupAlbum() {
    const memories = config.memories || [];
    if (!memories.length) { $("story").hidden = true; return; }
    let current = 0;

    const emptyPhoto = () => {
      const box = el("div", "photo-empty");
      box.append(heart(), el("span", "", "our photo goes here"));
      return box;
    };

    const pages = memories.map((memory) => {
      const page = el("article", "page");
      if (memory.photo === undefined) {
        page.classList.add("no-photo");
      } else {
        const frame = el("div", "polaroid");
        const photo = el("div", "photo");
        if (memory.photo) {
          const img = el("img");
          img.alt = memory.title;
          img.decoding = "async";
          img.addEventListener("error", () => photo.replaceChildren(emptyPhoto()));
          img.src = memory.photo;
          photo.append(img);
        } else {
          photo.append(emptyPhoto());
        }
        frame.append(photo);
        page.append(frame);
      }
      const words = el("div");
      words.append(el("span", "date", memory.date), el("h3", "", memory.title), el("p", "", memory.message));
      page.append(words);
      $("pages").append(page);
      return page;
    });

    const dots = memories.map((memory, i) => {
      const item = el("li");
      const button = el("button");
      button.type = "button";
      button.setAttribute("aria-label", `Memory ${i + 1}: ${memory.title}`);
      const dot = el("span", "dot");
      dot.append(heart());
      button.append(dot, el("small", "", memory.date));
      button.addEventListener("click", () => show(i));
      item.append(button);
      $("rail").append(item);
      return button;
    });

    function show(index) {
      if (index < 0 || index >= pages.length) return;
      const direction = index > current ? "turn-next" : index < current ? "turn-prev" : "";
      current = index;
      pages.forEach((page, i) => {
        page.classList.remove("current", "turn-next", "turn-prev");
        page.setAttribute("aria-hidden", String(i !== current));
      });
      pages[current].classList.add("current");
      if (direction) {
        void pages[current].offsetWidth; // restart the animation
        pages[current].classList.add(direction);
      }
      dots.forEach((dot, i) => {
        if (i === current) dot.setAttribute("aria-current", "step");
        else dot.removeAttribute("aria-current");
      });
      $("prevBtn").disabled = current === 0;
      $("nextBtn").disabled = current === pages.length - 1;
      $("pageCount").textContent = `${current + 1} of ${pages.length}`;
    }

    $("prevBtn").addEventListener("click", () => show(current - 1));
    $("nextBtn").addEventListener("click", () => show(current + 1));
    $("story").addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") show(current - 1);
      if (event.key === "ArrowRight") show(current + 1);
    });

    let start = null;
    $("album").addEventListener("pointerdown", (e) => { start = { x: e.clientX, y: e.clientY }; });
    $("album").addEventListener("pointerup", (e) => {
      if (!start) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      start = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
    });
    $("album").addEventListener("pointercancel", () => { start = null; });
    $("album").addEventListener("dragstart", (e) => e.preventDefault());

    show(0);
  }

  /* ---------- Reason cards ---------- */
  function setupCards() {
    const opened = new Set();
    const reasons = config.reasons || [];
    reasons.forEach((reason, i) => {
      const card = el("button", "card");
      card.type = "button";
      const inner = el("span", "card-inner");
      const front = el("span", "face front");
      front.append(heart(), el("span", "", reason.front), el("small", "", "tap to open"));
      const back = el("span", "face back");
      back.append(el("span", "", reason.back), heart());
      back.setAttribute("aria-hidden", "true");
      inner.append(front, back);
      card.append(inner);
      card.setAttribute("aria-pressed", "false");
      card.setAttribute("aria-label", `${reason.front}. Tap to open.`);
      card.addEventListener("click", () => {
        const flipped = card.getAttribute("aria-pressed") !== "true";
        card.setAttribute("aria-pressed", String(flipped));
        card.setAttribute("aria-label", flipped ? reason.back : `${reason.front}. Tap to open.`);
        front.setAttribute("aria-hidden", String(flipped));
        back.setAttribute("aria-hidden", String(!flipped));
        if (flipped) opened.add(i);
        if (opened.size === reasons.length && !$("cardsDone").textContent) {
          $("cardsDone").textContent = "You found them all. There are plenty more, Lalab ♡";
          burstFrom($("cardsDone"), 24, 180);
        }
      });
      $("cards").append(card);
    });
  }

  /* ---------- Typewriter letter ---------- */
  function setupLetter() {
    const paragraphs = config.letter || [];
    const signature = $("signature");
    signature.textContent = config.signature;

    const lines = paragraphs.map((text) => {
      $("letterFull").append(el("p", "", text));
      const p = el("p");
      const typed = el("span");
      // Untyped text stays in place but invisible, so the paper never jumps.
      const rest = el("span", "untyped", text);
      p.append(typed, rest);
      $("letterTyped").append(p);
      return { chars: Array.from(text), typed, rest };
    });
    $("letterFull").append(el("p", "", config.signature));
    signature.setAttribute("aria-hidden", "true");

    const caret = el("span", "caret");
    let line = 0, position = 0, timer = null, started = false, done = false;

    const paint = (item, n) => {
      item.typed.textContent = item.chars.slice(0, n).join("");
      item.rest.textContent = item.chars.slice(n).join("");
    };

    function finish() {
      clearTimeout(timer);
      done = true;
      lines.forEach((item) => paint(item, item.chars.length));
      caret.remove();
      signature.classList.remove("waiting");
      $("skipBtn").hidden = true;
    }

    function type() {
      if (done) return;
      const item = lines[line];
      if (!item) return finish();
      position++;
      paint(item, position);
      item.rest.before(caret);
      const char = item.chars[position - 1];
      let wait = config.typingSpeed || 32;
      if (/[.!?]/.test(char)) wait *= 9;
      else if (char === ",") wait *= 5;
      if (position >= item.chars.length) { line++; position = 0; wait = 550; }
      timer = setTimeout(type, wait);
    }

    $("skipBtn").addEventListener("click", finish);
    if (calm || !("IntersectionObserver" in window)) return finish();

    signature.classList.add("waiting");
    new IntersectionObserver((entries, observer) => {
      if (started || !entries[0].isIntersecting) return;
      started = true;
      observer.disconnect();
      timer = setTimeout(type, 500);
    }, { rootMargin: "0px 0px -35% 0px" }).observe($("paper"));
  }

  /* ---------- The important question ---------- */
  function setupQuestion() {
    const yes = $("yesBtn"), no = $("noBtn"), arena = $("arena"), verdict = $("verdict");
    const pleas = [
      "Are you sure? Think about the handsome developer!",
      "Hmm, that looks like a bug. Try the other button?",
      "He made you a whole website, Lalab...",
      "Error 404: \"NOPE\" not found ♡"
    ];
    let dodges = 0, tries = 0, lastDodge = 0, answered = false;

    function dodge() {
      if (answered) return;
      // Hop between spots below the YES button, always inside the box.
      const room = Math.max(0, (arena.clientWidth - no.offsetWidth) / 2);
      const spots = [[-1, 0], [1, -0.1], [-0.6, 1], [0.8, 0.9], [0, 0.35]];
      const [sx, sy] = spots[dodges % spots.length];
      no.style.setProperty("--x", `${sx * room}px`);
      no.style.setProperty("--y", `${sy * 24}px`);
      dodges++;
      lastDodge = Date.now();
    }

    // Mouse only: after a few hops it gives up so she can read the button.
    no.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse" && dodges < 6 && Date.now() - lastDodge > 250) dodge();
    });

    no.addEventListener("click", () => {
      no.textContent = pleas[tries % pleas.length];
      tries++;
      yes.style.scale = String(1 + Math.min(tries, 4) * 0.045);
      requestAnimationFrame(dodge);
    });

    yes.addEventListener("click", () => {
      if (!answered) {
        answered = true;
        arena.classList.add("answered");
        yes.textContent = "I knew it ♡";
        yes.style.scale = "1";
        verdict.textContent = "CORRECT ANSWER! You just passed the girlfriend happiness verification. ♡";
        verdict.classList.add("pop");
      }
      requestAnimationFrame(() => {
        burstFrom(yes, 60, Math.min(window.innerWidth * 0.55, 340));
      });
    });
  }

  /* ---------- Love counter ---------- */
  function setupCounter() {
    const start = new Date(config.startDate);
    if (Number.isNaN(start.getTime())) {
      $("since").textContent = "Check startDate in config.js (format: 2025-01-01T00:00:00+08:00).";
      return;
    }
    // Show the date as written in config.js, whatever time zone the viewer is in.
    const [y, m, d] = String(config.startDate).slice(0, 10).split("-").map(Number);
    const written = new Date(y, m - 1, d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    $("since").textContent = `Choosing each other since ${written}`;

    const nodes = [...document.querySelectorAll("[data-unit]")];
    function update() {
      const total = Math.max(0, Math.floor((Date.now() - start.getTime()) / 1000));
      const values = {
        days: Math.floor(total / 86400),
        hours: Math.floor(total / 3600) % 24,
        minutes: Math.floor(total / 60) % 60,
        seconds: total % 60
      };
      nodes.forEach((node) => {
        const unit = node.dataset.unit;
        const text = unit === "days" ? values[unit].toLocaleString("en-US") : String(values[unit]).padStart(2, "0");
        if (node.textContent === text) return;
        node.textContent = text;
        node.classList.remove("tick");
        void node.offsetWidth;
        node.classList.add("tick");
      });
    }
    update();
    setInterval(update, 1000);
  }

  /* ---------- One last hug ---------- */
  function setupHug() {
    let timers = [];
    $("hugBtn").addEventListener("click", () => {
      const big = $("bigHeart"), message = $("hugMsg");
      timers.forEach(clearTimeout);
      big.classList.remove("hugging");
      message.classList.remove("pop");
      void big.offsetWidth;
      big.classList.add("hugging");
      message.textContent = "Sending you the biggest virtual hug! MWA! ♡";
      message.classList.add("pop");
      $("hugBtn").textContent = "One more hug ♡";
      const w = window.innerWidth, h = window.innerHeight;
      burstFrom($("hugBtn"), 45, 300);
      timers = [
        setTimeout(() => burst(w * 0.25, h * 0.35, 28, 220), 350),
        setTimeout(() => burst(w * 0.75, h * 0.3, 28, 220), 700),
        setTimeout(() => big.classList.remove("hugging"), 2900)
      ];
    });
  }

  /* ---------- Gentle heading reveal ---------- */
  function setupReveal() {
    const heads = document.querySelectorAll(".head");
    if (!("IntersectionObserver" in window)) return heads.forEach((h) => h.classList.add("seen"));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("seen");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.2 });
    heads.forEach((h) => observer.observe(h));
  }

  if (!config) {
    // A typo in config.js: show the page rather than leaving it locked.
    document.documentElement.classList.remove("js", "locked");
    console.error("config.js did not load. Look for a missing quote or comma.");
    return;
  }

  startFloaters();
  setupOpening();
  setupAlbum();
  setupCards();
  setupLetter();
  setupQuestion();
  setupCounter();
  setupHug();
  setupReveal();
})();
