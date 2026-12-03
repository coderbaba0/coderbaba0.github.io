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

  // Happy Slithering Snake Title Writer ("RETRO SNAKE" written & celebrated repeatedly)
  const titleWriter = document.getElementById("snake-title-writer");
  if (titleWriter) {
    const word = titleWriter.getAttribute("data-text") || "RETRO SNAKE";
    const lettersWrap = titleWriter.querySelector(".snake-letters");
    const walker = titleWriter.querySelector(".snake-walker");

    if (lettersWrap) {
      lettersWrap.innerHTML = "";
      const chars = Array.from(word).map((ch) => {
        const span = document.createElement("span");
        span.className = ch === " " ? "snake-ch space" : "snake-ch";
        span.textContent = ch === " " ? "\u00a0" : ch;
        lettersWrap.appendChild(span);
        return span;
      });

      if (prefersReduced) {
        chars.forEach((c) => c.classList.add("lit"));
      } else {
        let step = 0;
        let phase = "writing"; // writing -> celebrate -> pauseReset
        let tickCount = 0;

        const moveWalkerTo = (span) => {
          if (!walker || !span) return;
          const x = span.offsetLeft + span.offsetWidth * 0.5;
          walker.style.left = `${Math.max(0, x - 6)}px`;
          walker.style.opacity = "1";
        };

        // Initialize lit first frame so title is immediately readable on load
        chars.forEach((c) => c.classList.add("lit"));
        setTimeout(() => {
          step = 0;
          chars.forEach((c) => c.classList.remove("lit", "happy"));

          setInterval(() => {
            if (phase === "writing") {
              if (step < chars.length) {
                const c = chars[step];
                c.classList.add("lit", "happy");
                moveWalkerTo(c);
                setTimeout(() => c.classList.remove("happy"), 520);
                step += 1;
              } else {
                phase = "celebrate";
                tickCount = 0;
                if (walker) walker.style.opacity = "0";
                chars.forEach((c, i) => {
                  setTimeout(() => {
                    c.classList.add("happy");
                    setTimeout(() => c.classList.remove("happy"), 480);
                  }, i * 45);
                });
              }
            } else if (phase === "celebrate") {
              tickCount += 1;
              if (tickCount >= 22) {
                phase = "pauseReset";
                tickCount = 0;
                chars.forEach((c) => c.classList.remove("lit", "happy"));
              }
            } else {
              tickCount += 1;
              if (tickCount >= 4) {
                step = 0;
                phase = "writing";
              }
            }
          }, 145);
        }, 1200);
      }
    }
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

  // Scroll Reveal Observer
  const revealTargets = Array.from(
    document.querySelectorAll("[data-reveal], .card, .level-card, .legal-box, .faq-list details, .cta-banner")
  );
  if (revealTargets.length) {
    revealTargets.forEach((el, idx) => {
      el.setAttribute("data-reveal", "");
      if (el.classList.contains("card") || el.classList.contains("level-card")) {
        el.style.transitionDelay = `${(idx % 6) * 40}ms`;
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
        { threshold: 0.06, rootMargin: "0px 0px -20px 0px" }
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
      const duration = 850;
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
        { threshold: 0.35 }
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

  // Clean Uncluttered Poster Reel (captions placed safely BELOW screenshot)
  document.querySelectorAll("[data-poster-reel]").forEach((stage) => {
    const slides = Array.from(stage.querySelectorAll(".reel-slide"));
    const dotsWrap = stage.querySelector(".reel-dots");
    const captionTitle = stage.querySelector("[data-reel-title]");
    const captionSub = stage.querySelector("[data-reel-sub]");
    const prevBtn = stage.querySelector("[data-reel-prev]");
    const nextBtn = stage.querySelector("[data-reel-next]");
    const toggleBtn = stage.querySelector("[data-reel-toggle]");
    const mainCard = stage.querySelector(".poster-card");
    if (!slides.length) return;

    let idx = 0;
    let playing = !prefersReduced;
    let timer = null;

    const dots = [];
    if (dotsWrap) {
      dotsWrap.innerHTML = "";
      slides.forEach((_, i) => {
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
      });
    }

    const syncCaption = () => {
      const s = slides[idx];
      if (!s) return;
      if (captionTitle) captionTitle.textContent = s.getAttribute("data-title") || "";
      if (captionSub) captionSub.textContent = s.getAttribute("data-sub") || "";
    };

    const go = (nextIdx) => {
      idx = (nextIdx + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle("active", i === idx));
      dots.forEach((d, i) => d.classList.toggle("active", i === idx));
      syncCaption();
    };

    const restart = () => {
      clearInterval(timer);
      if (playing) {
        timer = setInterval(() => go(idx + 1), 3300);
      }
    };

    syncCaption();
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

  // Rising Fire Embers Behind Featured Poster
  const fireCanvas = document.getElementById("device-fire");
  if (fireCanvas && !prefersReduced) {
    const fCtx = fireCanvas.getContext("2d");
    if (fCtx) {
      const fw = (fireCanvas.width = 420);
      const fh = (fireCanvas.height = 540);
      const firePalette = [
        [255, 107, 43],
        [255, 183, 3],
        [255, 59, 92],
        [182, 243, 107]
      ];
      const sparks = Array.from({ length: 34 }, () => ({
        x: fw * 0.22 + Math.random() * fw * 0.56,
        y: fh * (0.45 + Math.random() * 0.5),
        r: 1.3 + Math.random() * 2.5,
        vx: (Math.random() - 0.5) * 0.65,
        vy: -0.85 - Math.random() * 1.5,
        alpha: 0.35 + Math.random() * 0.55,
        col: firePalette[Math.floor(Math.random() * firePalette.length)],
        life: Math.random() * 100
      }));
      const drawFire = () => {
        fCtx.clearRect(0, 0, fw, fh);
        for (const s of sparks) {
          s.x += s.vx + Math.sin(s.life * 0.08) * 0.3;
          s.y += s.vy;
          s.life += 1;
          s.alpha -= 0.0052;
          if (s.alpha <= 0 || s.y < 36) {
            s.x = fw * 0.24 + Math.random() * fw * 0.52;
            s.y = fh - 32 - Math.random() * 65;
            s.alpha = 0.45 + Math.random() * 0.45;
            s.r = 1.3 + Math.random() * 2.4;
            s.vy = -0.85 - Math.random() * 1.5;
          }
          const [r, g, b] = s.col;
          const grad = fCtx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 3.2);
          grad.addColorStop(0, `rgba(${r},${g},${b},${s.alpha})`);
          grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
          fCtx.fillStyle = grad;
          fCtx.beginPath();
          fCtx.arc(s.x, s.y, s.r * 3.2, 0, Math.PI * 2);
          fCtx.fill();
        }
        requestAnimationFrame(drawFire);
      };
      drawFire();
    }
  }

  // Global Living Slithering Happy Snake + Ambient Embers Canvas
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
        "rgba(182, 243, 107, 0.25)",
        "rgba(255, 107, 43, 0.22)",
        "rgba(77, 228, 208, 0.18)"
      ];
      const dots = Array.from({ length: 24 }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.1 + (i % 3) * 0.75,
        vx: (Math.random() - 0.5) * 0.26,
        vy: -0.22 - Math.random() * 0.42,
        color: colors[i % colors.length]
      }));

      // Ambient Happy Roaming Serpent
      const segCount = 16;
      const segDist = 11;
      const snakeSegs = Array.from({ length: segCount }, (_, i) => ({
        x: w * 0.65 - i * segDist,
        y: h * 0.68
      }));
      let target = { x: w * 0.82, y: h * 0.35 };
      let heading = 0;
      let happyPulse = 0;
      let eatBursts = [];

      const pickTarget = () => {
        target = {
          x: Math.max(80, Math.min(w - 80, w * (0.18 + Math.random() * 0.68))),
          y: Math.max(95, Math.min(h - 90, h * (0.18 + Math.random() * 0.66)))
        };
      };

      let frame = 0;
      const tick = () => {
        frame += 1;
        ctx.clearRect(0, 0, w, h);

        // Soft drifting embers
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

        // Steering happy snake toward glowing orb
        const head = snakeSegs[0];
        const dx = target.x - head.x;
        const dy = target.y - head.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 22) {
          happyPulse = 18;
          eatBursts.push({ x: target.x, y: target.y, r: 4, alpha: 0.7 });
          pickTarget();
        }

        const desired = Math.atan2(dy, dx);
        let diff = desired - heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        heading += diff * 0.055;

        const slither = Math.sin(frame * 0.14) * 0.24;
        const speed = happyPulse > 0 ? 3.2 : 2.35;
        if (happyPulse > 0) happyPulse -= 1;

        head.x += Math.cos(heading + slither) * speed;
        head.y += Math.sin(heading + slither) * speed;

        for (let i = 1; i < segCount; i++) {
          const prev = snakeSegs[i - 1];
          const cur = snakeSegs[i];
          const sdx = prev.x - cur.x;
          const sdy = prev.y - cur.y;
          const sdist = Math.hypot(sdx, sdy) || 1;
          cur.x = prev.x - (sdx / sdist) * segDist;
          cur.y = prev.y - (sdy / sdist) * segDist;
        }

        // Golden Orb
        const orbPulse = 1 + Math.sin(frame * 0.1) * 0.16;
        const orbGrad = ctx.createRadialGradient(target.x, target.y, 1, target.x, target.y, 18 * orbPulse);
        orbGrad.addColorStop(0, "rgba(255, 214, 74, 0.78)");
        orbGrad.addColorStop(1, "rgba(255, 183, 3, 0)");
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(target.x, target.y, 18 * orbPulse, 0, Math.PI * 2);
        ctx.fill();

        // Eat Ripple Ring
        eatBursts = eatBursts.filter((b) => b.alpha > 0.03);
        for (const b of eatBursts) {
          b.r += 1.6;
          b.alpha *= 0.92;
          ctx.strokeStyle = `rgba(182, 243, 107, ${b.alpha})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Draw smooth body tail to head
        const baseAlpha = happyPulse > 0 ? 0.36 : 0.24;
        for (let i = segCount - 1; i >= 0; i--) {
          const seg = snakeSegs[i];
          const t = 1 - i / segCount;
          const r = 3.2 + t * 4.8;
          ctx.fillStyle = i === 0
            ? `rgba(182, 243, 107, ${baseAlpha + 0.14})`
            : `rgba(77, 228, 208, ${baseAlpha * (0.45 + 0.55 * t)})`;
          ctx.beginPath();
          ctx.arc(seg.x, seg.y, r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Smiling bright eyes on the happy serpent head
        const ex1 = head.x + Math.cos(heading - 0.6) * 4.5;
        const ey1 = head.y + Math.sin(heading - 0.6) * 4.5;
        const ex2 = head.x + Math.cos(heading + 0.6) * 4.5;
        const ey2 = head.y + Math.sin(heading + 0.6) * 4.5;
        ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
        ctx.beginPath();
        ctx.arc(ex1, ey1, 1.5, 0, Math.PI * 2);
        ctx.arc(ex2, ey2, 1.5, 0, Math.PI * 2);
        ctx.fill();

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
