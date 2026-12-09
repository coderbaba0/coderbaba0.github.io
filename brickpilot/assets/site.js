(() => {
  // Mobile Navigation Drawer
  const menuBtn = document.querySelector('.menu-btn');
  const nav = document.getElementById('main-nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Screenshot Lightbox Dialog
  const lightbox = document.getElementById('shot-lightbox');
  if (lightbox) {
    const lbImg = lightbox.querySelector('img');
    const lbTitle = lightbox.querySelector('[data-lightbox-title]');
    const closeBtn = lightbox.querySelector('.lightbox-close');

    document.querySelectorAll('[data-lightbox]').forEach((card) => {
      card.addEventListener('click', () => {
        const src = card.getAttribute('data-lightbox');
        const title = card.getAttribute('data-title') || 'Brick Pilot Preview';
        if (src && lbImg) {
          lbImg.src = src;
          lbImg.alt = title;
          if (lbTitle) lbTitle.textContent = title;
          if (typeof lightbox.showModal === 'function') {
            lightbox.showModal();
          } else {
            lightbox.setAttribute('open', 'true');
          }
        }
      });
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        if (typeof lightbox.close === 'function') lightbox.close();
        else lightbox.removeAttribute('open');
      });
    }
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) {
        if (typeof lightbox.close === 'function') lightbox.close();
        else lightbox.removeAttribute('open');
      }
    });
  }

  // 3D Battlefield Sky Combat Canvas (Fighter Jets, Contrails, Plasma Tracers & Perspective Grid)
  const canvas = document.getElementById('bg-particles');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0;
  let h = 0;
  let gridOffset = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  // Preload 3 fighter jet sprites for authentic airborne silhouettes
  const jetSources = [
    'assets/images/omega_valkyrie.png',
    'assets/images/ion_falcon.png',
    'assets/images/apex_draco.png',
  ];
  const jetImages = jetSources.map((src) => {
    const img = new Image();
    img.src = src;
    return img;
  });

  // Active flying fighters
  const fighters = Array.from({ length: 5 }, (_, i) => ({
    x: (w || 1200) * (0.15 + i * 0.18),
    y: (h || 800) * (0.18 + (i % 3) * 0.28),
    vx: (i % 2 === 0 ? 1 : -1) * (0.75 + (i % 3) * 0.35),
    vy: -0.45 - (i % 3) * 0.22,
    size: 26 + (i % 3) * 9,
    imgIdx: i % jetImages.length,
    trail: [],
    fireTimer: 30 + i * 22,
  }));

  // Plasma bolts & volcanic embers
  const bolts = [];
  const embers = Array.from({ length: 34 }, () => ({
    x: Math.random() * (w || 1200),
    y: Math.random() * (h || 800),
    vy: -(0.35 + Math.random() * 0.85),
    vx: (Math.random() - 0.5) * 0.35,
    r: 1.0 + Math.random() * 1.8,
    alpha: 0.18 + Math.random() * 0.35,
    color: Math.random() > 0.45 ? '#22d3ee' : '#fb7185',
  }));

  function drawPerspectiveGrid() {
    const horizonY = h * 0.28;
    ctx.save();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.065)';
    ctx.lineWidth = 1;

    // Converging perspective sky-lanes
    const centerX = w * 0.5;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(centerX + i * 32, horizonY);
      ctx.lineTo(centerX + i * 195, h);
      ctx.stroke();
    }

    // Scrolling horizontal depth lines
    gridOffset = (gridOffset + 0.55) % 44;
    for (let k = 0; k < 12; k++) {
      const t = (k * 44 + gridOffset) / (12 * 44);
      const y = horizonY + Math.pow(t, 1.85) * (h - horizonY);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function frame() {
    ctx.clearRect(0, 0, w, h);
    drawPerspectiveGrid();

    // Embers & distant sparks
    for (const e of embers) {
      e.x += e.vx;
      e.y += e.vy;
      if (e.y < -10) {
        e.y = h + 10;
        e.x = Math.random() * w;
      }
      ctx.globalAlpha = e.alpha;
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Plasma bolts
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      b.x += b.vx;
      b.y += b.vy;
      b.life -= 1;
      if (b.life <= 0 || b.y < -40 || b.x < -40 || b.x > w + 40) {
        bolts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.min(0.65, b.life / 28);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - b.vx * 3.2, b.y - b.vy * 3.2);
      ctx.stroke();
      ctx.restore();
    }

    // Fighter Jets + Afterburner Contrails
    for (const f of fighters) {
      f.x += f.vx;
      f.y += f.vy;

      if (f.y < -60) {
        f.y = h + 50;
        f.x = w * (0.12 + Math.random() * 0.76);
        f.trail.length = 0;
      }
      if (f.x < -60) f.x = w + 50;
      if (f.x > w + 60) f.x = -50;

      f.trail.push({ x: f.x, y: f.y });
      if (f.trail.length > 20) f.trail.shift();

      if (f.trail.length > 2) {
        ctx.save();
        for (let t = 1; t < f.trail.length; t++) {
          const p0 = f.trail[t - 1];
          const p1 = f.trail[t];
          ctx.strokeStyle = `rgba(34, 211, 238, ${(t / f.trail.length) * 0.22})`;
          ctx.lineWidth = (t / f.trail.length) * 2.4;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      f.fireTimer -= 1;
      if (f.fireTimer <= 0) {
        f.fireTimer = 65 + Math.floor(Math.random() * 75);
        const speed = 6.2;
        const mag = Math.hypot(f.vx, f.vy) || 1;
        bolts.push({
          x: f.x,
          y: f.y,
          vx: (f.vx / mag) * speed,
          vy: (f.vy / mag) * speed,
          life: 48,
          color: Math.random() > 0.35 ? '#22d3ee' : '#facc15',
        });
      }

      const img = jetImages[f.imgIdx];
      const angle = Math.atan2(f.vy, f.vx) + Math.PI / 2;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(angle);
      ctx.globalAlpha = 0.34;
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -f.size / 2, -f.size / 2, f.size, f.size);
      } else {
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.moveTo(0, -f.size * 0.5);
        ctx.lineTo(f.size * 0.4, f.size * 0.4);
        ctx.lineTo(0, f.size * 0.2);
        ctx.lineTo(-f.size * 0.4, f.size * 0.4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    if (!reduceMotion) {
      requestAnimationFrame(frame);
    }
  }

  if (reduceMotion) {
    drawPerspectiveGrid();
  } else {
    requestAnimationFrame(frame);
  }
})();
