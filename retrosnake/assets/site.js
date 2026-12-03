(() => {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Mobile nav drawer
  const menuBtn = document.querySelector(".menu-btn");
  const navLinks = document.querySelector(".nav-links");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
  }

  // Filterable cards (Worlds / Levels / Heroes / Media)
  document.querySelectorAll("[data-filter-group]").forEach((group) => {
    const targetSelector = group.getAttribute("data-filter-target");
    const buttons = group.querySelectorAll("[data-filter]");
    const items = targetSelector ? document.querySelectorAll(targetSelector) : [];
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const value = btn.getAttribute("data-filter") || "all";
        buttons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        items.forEach((item) => {
          const cat = item.getAttribute("data-category") || "";
          const show = value === "all" || cat.split(" ").includes(value);
          item.classList.toggle("is-hidden", !show);
        });
      });
    });
  });

  // Scroll Reveal Observer (auto-apply smoothly to cards, rows, legal blocks, FAQ items)
  const revealTargets = Array.from(
    document.querySelectorAll("[data-reveal], .card, .level-card, .legal-box, .faq-list details, .cta-banner")
  );
  if (revealTargets.length) {
    revealTargets.forEach((el, idx) => {
      el.setAttribute("data-reveal", "");
      if (el.classList.contains("card") || el.classList.contains("level-card")) {
        el.style.transitionDelay = `${(idx % 6) * 45}ms`;
      }
    });
    if ("IntersectionObserver" in window && !prefersReduced) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.06, rootMargin: "0px 0px -24px 0px" }
      );
      revealTargets.forEach((el) => obs.observe(el));
    } else {
      revealTargets.forEach((el) => el.classList.add("is-visible"));
    }
  }

  // Animated Stat Counters
  const counterEls = document.querySelectorAll("[data-count]");
  if (counterEls.length && !prefersReduced) {
    const animateCount = (el) => {
      const target = Number(el.getAttribute("data-count"));
      if (!Number.isFinite(target)) return;
      const suffix = el.getAttribute("data-suffix") || "";
      const start = performance.now();
      const duration = 900;
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = String(Math.round(target * eased)) + suffix;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if ("IntersectionObserver" in window) {
      const cObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              animateCount(e.target);
              cObs.unobserve(e.target);
            }
          });
        },
        { threshold: 0.4 }
      );
      counterEls.forEach((el) => cObs.observe(el));
    }
  }

  // Lightbox Screenshot Modal
  const dialog = document.getElementById("shot-lightbox");
  const openLightbox = (src, title) => {
    if (!dialog || !src) return;
    const dlgImg = dialog.querySelector("img");
    const dlgTitle = dialog.querySelector("[data-lightbox-title]");
    if (dlgImg) dlgImg.src = src;
    if (dlgTitle) dlgTitle.textContent = title || "Retro Snake Preview";
    dialog.showModal();
  };

  if (dialog) {
    const closeBtn = dialog.querySelector(".lightbox-close");
    document.querySelectorAll("[data-lightbox-src]").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        openLightbox(
          trigger.getAttribute("data-lightbox-src"),
          trigger.getAttribute("data-lightbox-caption")
        );
      });
    });
    if (closeBtn) closeBtn.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });
  }

  // Interactive Poster Deck Carousel (no nested double-phone glitch!)
  document.querySelectorAll("[data-poster-reel]").forEach((stage) => {
    const slides = Array.from(stage.querySelectorAll(".reel-slide"));
    const dotsWrap = stage.querySelector(".reel-dots");
    const thumbsWrap = stage.querySelector(".reel-thumbs");
    const prevBtn = stage.querySelector("[data-reel-prev]");
    const nextBtn = stage.querySelector("[data-reel-next]");
    const toggleBtn = stage.querySelector("[data-reel-toggle]");
    const mainCard = stage.querySelector(".poster-card");
    const ghostLeft = stage.querySelector(".poster-ghost-left img");
    const ghostRight = stage.querySelector(".poster-ghost-right img");
    if (!slides.length) return;

    let idx = 0;
    let playing = !prefersReduced;
    let timer = null;

    const dots = [];
    const thumbs = [];
    if (dotsWrap) dotsWrap.innerHTML = "";
    if (thumbsWrap) thumbsWrap.innerHTML = "";

    slides.forEach((s, i) => {
      const imgEl = s.querySelector("img");
      if (dotsWrap) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "reel-dot" + (i === 0 ? " active" : "");
        b.setAttribute("aria-label", `Show screenshot ${i + 1}`);
        b.addEventListener("click", () => {
          go(i);
          restart();
        });
        dotsWrap.appendChild(b);
        dots.push(b);
      }
      if (thumbsWrap && imgEl) {
        const t = document.createElement("button");
        t.type = "button";
        t.className = "reel-thumb" + (i === 0 ? " active" : "");
        t.setAttribute("aria-label", imgEl.alt || `Preview ${i + 1}`);
        const ti = document.createElement("img");
        ti.src = imgEl.src;
        ti.alt = "";
        t.appendChild(ti);
        t.addEventListener("click", () => {
          go(i);
          restart();
        });
        thumbsWrap.appendChild(t);
        thumbs.push(t);
      }
    });

    const syncGhosts = () => {
      const prevIdx = (idx - 1 + slides.length) % slides.length;
      const nextIdx = (idx + 1) % slides.length;
      const prevImg = slides[prevIdx]?.querySelector("img");
      const nextImg = slides[nextIdx]?.querySelector("img");
      if (ghostLeft && prevImg) ghostLeft.src = prevImg.src;
      if (ghostRight && nextImg) ghostRight.src = nextImg.src;
    };

    const go = (nextIdx) => {
      idx = (nextIdx + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle("active", i === idx));
      dots.forEach((d, i) => d.classList.toggle("active", i === idx));
      thumbs.forEach((t, i) => t.classList.toggle("active", i === idx));
      syncGhosts();
    };

    const restart = () => {
      clearInterval(timer);
      if (playing) {
        timer = setInterval(() => go(idx + 1), 3200);
      }
    };

    syncGhosts();
    if (prevBtn) prevBtn.addEventListener("click", () => { go(idx - 1); restart(); });
    if (nextBtn) nextBtn.addEventListener("click", () => { go(idx + 1); restart(); });
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        playing = !playing;
        toggleBtn.setAttribute("aria-pressed", String(playing));
        toggleBtn.setAttribute("aria-label", playing ? "Pause showcase" : "Play showcase");
        toggleBtn.innerHTML = playing
          ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>'
          : '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M6 4l14 8-14 8z"/></svg>';
        restart();
      });
    }
    if (mainCard) {
      mainCard.addEventListener("click", () => {
        const activeSlide = slides[idx];
        const img = activeSlide && activeSlide.querySelector("img");
        const title = activeSlide && activeSlide.getAttribute("data-caption");
        if (img) openLightbox(img.src, title || img.alt);
      });
    }
    restart();
  });

  // Rising Fire Embers behind Device Mockup
  const fireCanvas = document.getElementById("device-fire");
  if (fireCanvas && !prefersReduced) {
    const fCtx = fireCanvas.getContext("2d");
    if (fCtx) {
      const fw = (fireCanvas.width = 460);
      const fh = (fireCanvas.height = 580);
      const firePalette = [
        [255, 107, 43],
        [255, 183, 3],
        [255, 59, 92],
        [182, 243, 107]
      ];
      const sparks = Array.from({ length: 42 }, () => ({
        x: fw * 0.2 + Math.random() * fw * 0.6,
        y: fh * (0.45 + Math.random() * 0.52),
        r: 1.4 + Math.random() * 2.8,
        vx: (Math.random() - 0.5) * 0.75,
        vy: -0.9 - Math.random() * 1.8,
        alpha: 0.4 + Math.random() * 0.6,
        col: firePalette[Math.floor(Math.random() * firePalette.length)],
        life: Math.random() * 100
      }));
      const drawFire = () => {
        fCtx.clearRect(0, 0, fw, fh);
        for (const s of sparks) {
          s.x += s.vx + Math.sin(s.life * 0.08) * 0.35;
          s.y += s.vy;
          s.life += 1;
          s.alpha -= 0.0055;
          if (s.alpha <= 0 || s.y < 30) {
            s.x = fw * 0.22 + Math.random() * fw * 0.56;
            s.y = fh - 26 - Math.random() * 70;
            s.alpha = 0.55 + Math.random() * 0.45;
            s.r = 1.4 + Math.random() * 2.8;
            s.vy = -0.9 - Math.random() * 1.8;
          }
          const [r, g, b] = s.col;
          const grad = fCtx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 3.4);
          grad.addColorStop(0, `rgba(${r},${g},${b},${s.alpha})`);
          grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
          fCtx.fillStyle = grad;
          fCtx.beginPath();
          fCtx.arc(s.x, s.y, s.r * 3.4, 0, Math.PI * 2);
          fCtx.fill();
        }
        requestAnimationFrame(drawFire);
      };
      drawFire();
    }
  }

  // Global Ambient Ember + Venom Particle Canvas
  const canvas = document.getElementById("bg-particles");
  if (canvas && !prefersReduced) {
    const ctx = canvas.getContext("2d");
    if (ctx) {
      let w = 0;
      let h = 0;
      const resize = () => {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
      };
      resize();
      window.addEventListener("resize", resize);

      const colors = [
        "rgba(182, 243, 107, 0.32)",
        "rgba(255, 107, 43, 0.28)",
        "rgba(77, 228, 208, 0.24)",
        "rgba(255, 183, 3, 0.22)"
      ];
      const dots = Array.from({ length: 34 }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.2 + (i % 3) * 0.85,
        vx: (Math.random() - 0.5) * 0.3,
        vy: -0.25 - Math.random() * 0.5,
        color: colors[i % colors.length]
      }));

      const tick = () => {
        ctx.clearRect(0, 0, w, h);
        for (const d of dots) {
          d.x += d.vx;
          d.y += d.vy;
          if (d.y < -12) {
            d.y = h + 12;
            d.x = Math.random() * w;
          }
          if (d.x < -12) d.x = w + 12;
          if (d.x > w + 12) d.x = -12;
          ctx.fillStyle = d.color;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
        requestAnimationFrame(tick);
      };
      tick();
    }
  }

  // Autonomous AI vs Player Concept Arena Preview (upcoming.html)
  const aiCanvas = document.getElementById("ai-preview-canvas");
  if (aiCanvas) {
    const aCtx = aiCanvas.getContext("2d");
    if (aCtx) {
      const cols = 22;
      const rows = 13;
      const cell = 24;
      aiCanvas.width = cols * cell;
      aiCanvas.height = rows * cell;

      let food = { x: 10, y: 6 };
      const p1 = {
        color: "#b6f36b",
        glow: "rgba(182,243,107,0.5)",
        body: [{ x: 4, y: 6 }, { x: 3, y: 6 }, { x: 2, y: 6 }, { x: 1, y: 6 }],
        dir: { x: 1, y: 0 }
      };
      const aiBot = {
        color: "#ff5c7a",
        glow: "rgba(255,92,122,0.5)",
        body: [{ x: 17, y: 6 }, { x: 18, y: 6 }, { x: 19, y: 6 }, { x: 20, y: 6 }],
        dir: { x: -1, y: 0 }
      };

      const spawnFood = () => {
        food = {
          x: 1 + Math.floor(Math.random() * (cols - 2)),
          y: 1 + Math.floor(Math.random() * (rows - 2))
        };
      };

      const stepBot = (snake, other) => {
        const head = snake.body[0];
        const dirs = [
          { x: 1, y: 0 },
          { x: -1, y: 0 },
          { x: 0, y: 1 },
          { x: 0, y: -1 }
        ].filter((d) => !(d.x === -snake.dir.x && d.y === -snake.dir.y));

        const occupied = new Set([
          ...snake.body.slice(0, -1).map((p) => `${p.x},${p.y}`),
          ...other.body.map((p) => `${p.x},${p.y}`)
        ]);

        let best = dirs[0];
        let bestScore = Infinity;
        for (const d of dirs) {
          const nx = (head.x + d.x + cols) % cols;
          const ny = (head.y + d.y + rows) % rows;
          if (occupied.has(`${nx},${ny}`)) continue;
          const dist = Math.abs(nx - food.x) + Math.abs(ny - food.y);
          if (dist < bestScore) {
            bestScore = dist;
            best = d;
          }
        }
        snake.dir = best;
        const nextHead = {
          x: (head.x + best.x + cols) % cols,
          y: (head.y + best.y + rows) % rows
        };
        snake.body.unshift(nextHead);
        if (nextHead.x === food.x && nextHead.y === food.y) {
          if (snake.body.length > 9) snake.body.pop();
          spawnFood();
        } else {
          snake.body.pop();
        }
      };

      const render = () => {
        aCtx.fillStyle = "#04080d";
        aCtx.fillRect(0, 0, aiCanvas.width, aiCanvas.height);

        aCtx.strokeStyle = "rgba(255,255,255,0.035)";
        aCtx.lineWidth = 1;
        for (let x = 0; x <= cols; x++) {
          aCtx.beginPath();
          aCtx.moveTo(x * cell, 0);
          aCtx.lineTo(x * cell, aiCanvas.height);
          aCtx.stroke();
        }
        for (let y = 0; y <= rows; y++) {
          aCtx.beginPath();
          aCtx.moveTo(0, y * cell);
          aCtx.lineTo(aiCanvas.width, y * cell);
          aCtx.stroke();
        }

        // Golden Orb Food
        const fx = food.x * cell + cell / 2;
        const fy = food.y * cell + cell / 2;
        const orb = aCtx.createRadialGradient(fx, fy, 1, fx, fy, 12);
        orb.addColorStop(0, "#ffe169");
        orb.addColorStop(1, "rgba(255, 183, 3, 0)");
        aCtx.fillStyle = orb;
        aCtx.beginPath();
        aCtx.arc(fx, fy, 12, 0, Math.PI * 2);
        aCtx.fill();

        [p1, aiBot].forEach((snk) => {
          snk.body.forEach((seg, idx) => {
            const pad = idx === 0 ? 2 : 3.5;
            aCtx.fillStyle = snk.color;
            aCtx.shadowColor = snk.glow;
            aCtx.shadowBlur = idx === 0 ? 12 : 4;
            aCtx.beginPath();
            aCtx.roundRect(seg.x * cell + pad, seg.y * cell + pad, cell - pad * 2, cell - pad * 2, 6);
            aCtx.fill();
          });
          aCtx.shadowBlur = 0;
        });
      };

      render();
      if (!prefersReduced) {
        setInterval(() => {
          stepBot(p1, aiBot);
          stepBot(aiBot, p1);
          render();
        }, 160);
      }
    }
  }
})();
