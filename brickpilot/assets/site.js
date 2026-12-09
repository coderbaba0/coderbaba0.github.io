(() => {
  // =========================================================
  // 1. REAL GAME AUDIO ENGINE (Jet Loop, Missiles, Explosions, UI Clicks)
  // =========================================================
  let audioMuted = localStorage.getItem('bp_sound_muted') === '1';
  let audioUnlocked = false;
  let lastSfxMs = 0;

  const engineAudio = new Audio('assets/audio/jet_engine.wav');
  engineAudio.loop = true;
  engineAudio.volume = 0.08;

  function playOneShot(src, volume) {
    if (audioMuted || !audioUnlocked) return;
    try {
      const sfx = new Audio(src);
      sfx.volume = volume;
      sfx.play().catch(() => {});
    } catch (_) {}
  }

  function playUiClick() {
    if (audioMuted) return;
    try {
      audioUnlocked = true;
      const sfx = new Audio('assets/audio/ui_click.mp3');
      sfx.volume = 0.24;
      sfx.play().catch(() => {});
      if (engineAudio.paused) {
        engineAudio.play().catch(() => {});
      }
    } catch (_) {}
    updateAudioBtn();
  }

  // Inject floating Tactical Audio HUD toggle button
  const audioBtn = document.createElement('button');
  audioBtn.type = 'button';
  audioBtn.className = 'audio-hud-btn';
  audioBtn.setAttribute('aria-label', 'Toggle Game Audio');
  document.body.appendChild(audioBtn);

  function updateAudioBtn() {
    if (audioMuted) {
      audioBtn.classList.remove('active');
      audioBtn.innerHTML = '<span class="audio-dot"></span> AUDIO OFF';
    } else if (audioUnlocked) {
      audioBtn.classList.add('active');
      audioBtn.innerHTML = '<span class="audio-dot"></span> AUDIO ON';
    } else {
      audioBtn.classList.remove('active');
      audioBtn.innerHTML = '<span class="audio-dot"></span> TAP FOR SFX';
    }
  }
  updateAudioBtn();

  function tryUnlockAudio() {
    if (audioMuted || audioUnlocked) return;
    engineAudio.play().then(() => {
      audioUnlocked = true;
      updateAudioBtn();
    }).catch(() => {});
  }

  // Attempt immediate playback on load + unlock on first interaction
  tryUnlockAudio();
  ['pointerdown', 'keydown', 'touchstart'].forEach((evt) => {
    window.addEventListener(evt, tryUnlockAudio, { once: true, passive: true });
  });

  audioBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    audioMuted = !audioMuted;
    localStorage.setItem('bp_sound_muted', audioMuted ? '1' : '0');
    if (audioMuted) {
      engineAudio.pause();
    } else {
      audioUnlocked = true;
      engineAudio.play().catch(() => {});
      playUiClick();
    }
    updateAudioBtn();
  });

  // Attach crisp click SFX to every menu link, button, card & mockup
  document.querySelectorAll('a, button, .card, .poster-card, .shot-card').forEach((el) => {
    if (el === audioBtn) return;
    el.addEventListener('click', () => playUiClick());
  });

  // =========================================================
  // 2. MOBILE NAVIGATION DRAWER & LIGHTBOX
  // =========================================================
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
          if (typeof lightbox.showModal === 'function') lightbox.showModal();
          else lightbox.setAttribute('open', 'true');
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

  // =========================================================
  // 3. BATTLEFIELD SKY DOGFIGHT CANVAS (2-3 Large Jets, Missiles, Bombs & Explosions)
  // =========================================================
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

  // 3 Large Hero Jets actively dogfighting & firing homing missiles + bombs
  const fighters = [
    { x: (w || 1200) * 0.22, y: (h || 800) * 0.65, angle: -0.7, speed: 2.35, size: 78, imgIdx: 0, targetIdx: 1, trail: [], missileCd: 55, bombCd: 110, glow: '#22d3ee' },
    { x: (w || 1200) * 0.72, y: (h || 800) * 0.32, angle: 2.1, speed: 2.15, size: 72, imgIdx: 2, targetIdx: 0, trail: [], missileCd: 90, bombCd: 145, glow: '#fb7185' },
    { x: (w || 1200) * 0.50, y: (h || 800) * 0.80, angle: -1.4, speed: 2.45, size: 68, imgIdx: 1, targetIdx: 1, trail: [], missileCd: 72, bombCd: 130, glow: '#facc15' },
  ];

  const missiles = [];
  const bombs = [];
  const explosions = [];

  function spawnExplosion(x, y, scale = 1.0) {
    const now = performance.now();
    if (now - lastSfxMs > 650) {
      lastSfxMs = now;
      playOneShot('assets/audio/explosion.mp3', 0.11);
    }
    const sparks = Array.from({ length: 14 }, () => {
      const a = Math.random() * Math.PI * 2;
      const spd = (1.5 + Math.random() * 3.8) * scale;
      return {
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: (2.2 + Math.random() * 3.4) * scale,
        color: Math.random() > 0.35 ? '#f97316' : '#facc15',
      };
    });
    explosions.push({ x, y, life: 28, maxLife: 28, scale, sparks });
  }

  function drawPerspectiveGrid() {
    const horizonY = h * 0.25;
    ctx.save();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.06)';
    ctx.lineWidth = 1;
    const centerX = w * 0.5;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(centerX + i * 32, horizonY);
      ctx.lineTo(centerX + i * 210, h);
      ctx.stroke();
    }
    gridOffset = (gridOffset + 0.65) % 44;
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

    // Update & draw 3 dogfighting hero jets
    for (let idx = 0; idx < fighters.length; idx++) {
      const f = fighters[idx];
      const target = fighters[f.targetIdx];

      // Smooth pursuit turn toward target + gentle wave dodge
      const desired = Math.atan2(target.y - f.y, target.x - f.x) + Math.sin(performance.now() * 0.001 + idx) * 0.35;
      let diff = desired - f.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      f.angle += Math.max(-0.032, Math.min(0.032, diff));

      f.x += Math.cos(f.angle) * f.speed;
      f.y += Math.sin(f.angle) * f.speed;

      // Wrap smoothly inside padded viewport bounds
      const pad = 70;
      if (f.x < -pad) { f.x = w + pad; f.trail.length = 0; }
      if (f.x > w + pad) { f.x = -pad; f.trail.length = 0; }
      if (f.y < -pad) { f.y = h + pad; f.trail.length = 0; }
      if (f.y > h + pad) { f.y = -pad; f.trail.length = 0; }

      f.trail.push({ x: f.x, y: f.y });
      if (f.trail.length > 24) f.trail.shift();

      // Glowing afterburner contrail
      if (f.trail.length > 2) {
        ctx.save();
        for (let t = 1; t < f.trail.length; t++) {
          const p0 = f.trail[t - 1];
          const p1 = f.trail[t];
          ctx.strokeStyle = f.glow;
          ctx.globalAlpha = (t / f.trail.length) * 0.34;
          ctx.lineWidth = (t / f.trail.length) * 4.2;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Launch large glowing homing missile
      f.missileCd -= 1;
      if (f.missileCd <= 0) {
        f.missileCd = 115 + Math.floor(Math.random() * 75);
        missiles.push({
          x: f.x + Math.cos(f.angle) * 26,
          y: f.y + Math.sin(f.angle) * 26,
          angle: f.angle,
          speed: 5.4,
          targetIdx: f.targetIdx,
          life: 110,
          trail: [],
        });
        const now = performance.now();
        if (now - lastSfxMs > 700) {
          lastSfxMs = now;
          playOneShot('assets/audio/missile_launch.mp3', 0.09);
        }
      }

      // Drop heavy air bomb
      f.bombCd -= 1;
      if (f.bombCd <= 0) {
        f.bombCd = 165 + Math.floor(Math.random() * 90);
        bombs.push({
          x: f.x,
          y: f.y + 10,
          vx: Math.cos(f.angle) * 1.1,
          vy: 2.8,
          life: 62 + Math.floor(Math.random() * 25),
        });
      }

      // Draw large jet + thruster flare
      const img = jetImages[f.imgIdx];
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle + Math.PI / 2);

      // Rear twin afterburner flames
      ctx.globalAlpha = 0.72;
      const flameLen = 14 + Math.random() * 8;
      const grad = ctx.createLinearGradient(0, f.size * 0.25, 0, f.size * 0.25 + flameLen);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, f.glow);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(-9, f.size * 0.34, 3.6, flameLen * 0.55, 0, 0, Math.PI * 2);
      ctx.ellipse(9, f.size * 0.34, 3.6, flameLen * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.68;
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -f.size / 2, -f.size / 2, f.size, f.size);
      }
      ctx.restore();
    }

    // Update & draw Homing Missiles (bold rocket body + orange exhaust!)
    for (let i = missiles.length - 1; i >= 0; i--) {
      const m = missiles[i];
      const tgt = fighters[m.targetIdx];
      if (tgt) {
        const aim = Math.atan2(tgt.y - m.y, tgt.x - m.x);
        let d = aim - m.angle;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        m.angle += Math.max(-0.075, Math.min(0.075, d));
      }
      m.x += Math.cos(m.angle) * m.speed;
      m.y += Math.sin(m.angle) * m.speed;
      m.life -= 1;

      m.trail.push({ x: m.x, y: m.y });
      if (m.trail.length > 14) m.trail.shift();

      // Smoke/fire trail
      if (m.trail.length > 1) {
        ctx.save();
        for (let k = 1; k < m.trail.length; k++) {
          ctx.strokeStyle = k > m.trail.length - 5 ? '#f97316' : 'rgba(255,255,255,0.4)';
          ctx.globalAlpha = (k / m.trail.length) * 0.72;
          ctx.lineWidth = (k / m.trail.length) * 4.5;
          ctx.beginPath();
          ctx.moveTo(m.trail[k - 1].x, m.trail[k - 1].y);
          ctx.lineTo(m.trail[k].x, m.trail[k].y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Missile body + flame nose
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-7, -2.5, 14, 5);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(7, -2.8);
      ctx.lineTo(13, 0);
      ctx.lineTo(7, 2.8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(-9, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const dist = tgt ? Math.hypot(tgt.x - m.x, tgt.y - m.y) : 999;
      if (dist < 28 || m.life <= 0) {
        spawnExplosion(m.x, m.y, dist < 28 ? 1.15 : 0.85);
        missiles.splice(i, 1);
      }
    }

    // Update & draw Heavy Air Bombs
    for (let i = bombs.length - 1; i >= 0; i--) {
      const b = bombs[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.04;
      b.life -= 1;

      ctx.save();
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (b.life <= 0 || b.y > h - 20) {
        spawnExplosion(b.x, b.y, 1.4);
        bombs.splice(i, 1);
      }
    }

    // Update & draw Fireball Explosions
    for (let i = explosions.length - 1; i >= 0; i--) {
      const ex = explosions[i];
      ex.life -= 1;
      const p = 1 - ex.life / ex.maxLife;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.78;
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3.2 * (1 - p);
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, (12 + p * 44) * ex.scale, 0, Math.PI * 2);
      ctx.stroke();

      for (const sp of ex.sparks) {
        sp.x += sp.vx;
        sp.y += sp.vy;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r * (1 - p * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (ex.life <= 0) explosions.splice(i, 1);
    }

    if (!reduceMotion) requestAnimationFrame(frame);
  }

  if (reduceMotion) drawPerspectiveGrid();
  else requestAnimationFrame(frame);
})();
