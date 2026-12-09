(() => {
  // =========================================================
  // 1. SLOW ECHOEY AMBIENT BGM + SOFT JET HUM + GENTLE CLICK SFX
  // =========================================================
  let audioMuted = localStorage.getItem('bp_sound_muted') === '1';
  let audioUnlocked = false;
  let lastSfxMs = 0;

  const bgmAudio = new Audio('assets/audio/bgm_battlefield.mp3');
  bgmAudio.loop = true;
  bgmAudio.playbackRate = 0.80;
  if ('preservesPitch' in bgmAudio) bgmAudio.preservesPitch = true;
  bgmAudio.volume = 0.06;

  // Web Audio API warm low-pass + spacious echo chain for slow ambient BGM
  let audioCtx = null;
  let echoSetupDone = false;
  function setupSlowEchoBgm() {
    if (echoSetupDone) {
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return;
    }
    echoSetupDone = true;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = new Ctx();
      const src = audioCtx.createMediaElementSource(bgmAudio);

      const warmFilter = audioCtx.createBiquadFilter();
      warmFilter.type = 'lowpass';
      warmFilter.frequency.value = 1150;

      const dryGain = audioCtx.createGain();
      dryGain.gain.value = 0.65;

      const delay = audioCtx.createDelay(2.0);
      delay.delayTime.value = 0.42;

      const echoFeedback = audioCtx.createGain();
      echoFeedback.gain.value = 0.38;

      const echoTone = audioCtx.createBiquadFilter();
      echoTone.type = 'lowpass';
      echoTone.frequency.value = 820;

      const wetGain = audioCtx.createGain();
      wetGain.gain.value = 0.50;

      const masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.72;

      // Bgm -> warmFilter -> dry -> master
      src.connect(warmFilter);
      warmFilter.connect(dryGain);
      dryGain.connect(masterGain);

      // Echo feedback loop -> wet -> master
      warmFilter.connect(delay);
      delay.connect(echoTone);
      echoTone.connect(echoFeedback);
      echoFeedback.connect(delay);
      delay.connect(wetGain);
      wetGain.connect(masterGain);

      masterGain.connect(audioCtx.destination);
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
    } catch (_) {}
  }

  const engineAudio = new Audio('assets/audio/jet_engine.wav');
  engineAudio.loop = true;
  engineAudio.volume = 0.018;

  function playOneShot(src, volume) {
    if (audioMuted || !audioUnlocked) return;
    try {
      const sfx = new Audio(src);
      sfx.volume = volume;
      sfx.play().catch(() => {});
    } catch (_) {}
  }

  function startAmbientLoops() {
    if (audioMuted) return;
    setupSlowEchoBgm();
    bgmAudio.play().then(() => {
      audioUnlocked = true;
      updateAudioBtn();
    }).catch(() => {});
    engineAudio.play().catch(() => {});
  }

  function playUiClick() {
    if (audioMuted) return;
    try {
      audioUnlocked = true;
      const sfx = new Audio('assets/audio/ui_click.mp3');
      sfx.volume = 0.11;
      sfx.play().catch(() => {});
      if (bgmAudio.paused || engineAudio.paused) {
        startAmbientLoops();
      }
    } catch (_) {}
    updateAudioBtn();
  }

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
      audioBtn.innerHTML = '<span class="audio-dot"></span> BGM · SFX ON';
    } else {
      audioBtn.classList.remove('active');
      audioBtn.innerHTML = '<span class="audio-dot"></span> TAP FOR BGM';
    }
  }
  updateAudioBtn();

  // Try immediate start + unlock on any first user interaction
  startAmbientLoops();
  ['pointerdown', 'click', 'keydown', 'touchstart'].forEach((evt) => {
    window.addEventListener(evt, startAmbientLoops, { once: true, passive: true, capture: true });
  });

  audioBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    audioMuted = !audioMuted;
    localStorage.setItem('bp_sound_muted', audioMuted ? '1' : '0');
    if (audioMuted) {
      bgmAudio.pause();
      engineAudio.pause();
    } else {
      audioUnlocked = true;
      startAmbientLoops();
      playUiClick();
    }
    updateAudioBtn();
  });

  // Play crisp click SFX on EVERY link, menu, button & card (with brief delay for internal nav so sound finishes!)
  document.querySelectorAll('a, button, .card, .poster-card, .shot-card').forEach((el) => {
    if (el === audioBtn) return;
    el.addEventListener('click', (e) => {
      playUiClick();
      if (
        el.tagName === 'A' &&
        !audioMuted &&
        el.target !== '_blank' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.shiftKey
      ) {
        const href = el.getAttribute('href');
        if (href && !href.startsWith('#') && !href.startsWith('mailto:')) {
          e.preventDefault();
          setTimeout(() => {
            window.location.href = href;
          }, 95);
        }
      }
    });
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
  // 3. SMOOTH INLINE SVG FIGHTER JET CURSOR + MOVE-ONLY FLAME TRAIL
  // =========================================================
  const cursorFlames = [];
  const isFinePointer = window.matchMedia('(pointer: fine)').matches;
  let cursorJet = null;
  let curX = -100;
  let curY = -100;
  let renderX = -100;
  let renderY = -100;
  let curAngle = -0.35;
  let renderAngle = -0.35;
  let isHoveringLink = false;
  let lastMoveTime = 0;

  if (isFinePointer) {
    document.body.classList.add('has-jet-cursor');
    cursorJet = document.createElement('div');
    cursorJet.className = 'jet-cursor';
    cursorJet.setAttribute('aria-hidden', 'true');
    cursorJet.innerHTML = `
      <svg viewBox="0 0 36 36" width="32" height="32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path class="jet-wing" d="M18 2L22.5 13L33 21.5L31.5 24.5L21.5 21L20 29L24.5 32.5V34.5L18 32.5L11.5 34.5V32.5L16 29L14.5 21L4.5 24.5L3 21.5L13.5 13L18 2Z" stroke-width="1.4" stroke-linejoin="round"/>
        <path class="jet-cockpit" d="M18 7.5L20 14.5L18 18L16 14.5L18 7.5Z"/>
        <path class="jet-trim" d="M18 2V11M11 18L15.5 19.5M25 18L20.5 19.5" stroke-width="1.2" stroke-linecap="round"/>
      </svg>`;
    document.body.appendChild(cursorJet);

    const interactiveSelector = 'a, button, .card, .poster-card, .shot-card, [data-lightbox], summary, .filter-pill, .reel-btn, .reel-dot';

    window.addEventListener('pointermove', (e) => {
      const dx = e.clientX - curX;
      const dy = e.clientY - curY;
      const dist = Math.hypot(dx, dy);

      const overInteractive = Boolean(e.target && e.target.closest && e.target.closest(interactiveSelector));
      if (overInteractive !== isHoveringLink) {
        isHoveringLink = overInteractive;
        cursorJet.classList.toggle('is-hover', isHoveringLink);
      }

      if (dist > 1.8 && curX > 0) {
        curAngle = Math.atan2(dy, dx) + Math.PI / 2;
        lastMoveTime = performance.now();

        // Emit exhaust flames ONLY while actively moving and NOT hovering over a link/button
        if (!isHoveringLink && dist > 2.4) {
          const tailAngle = curAngle - Math.PI / 2;
          for (let k = 0; k < 2; k++) {
            cursorFlames.push({
              x: e.clientX - Math.cos(tailAngle) * 14 + (Math.random() - 0.5) * 4,
              y: e.clientY - Math.sin(tailAngle) * 14 + (Math.random() - 0.5) * 4,
              vx: -Math.cos(tailAngle) * (1.3 + Math.random()) + (Math.random() - 0.5) * 0.5,
              vy: -Math.sin(tailAngle) * (1.3 + Math.random()) + (Math.random() - 0.5) * 0.5,
              r: 3.0 + Math.random() * 2.4,
              life: 18,
              color: Math.random() > 0.35 ? '#f97316' : '#22d3ee',
            });
          }
        }
      }

      if (curX < 0) {
        renderX = e.clientX;
        renderY = e.clientY;
        renderAngle = curAngle;
      }
      curX = e.clientX;
      curY = e.clientY;
      cursorJet.style.opacity = '1';
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      if (cursorJet) cursorJet.style.opacity = '0';
    });
  }

  // =========================================================
  // 4. BATTLEFIELD SKY DOGFIGHT CANVAS (3 Large Jets, Missiles, Bombs & Explosions)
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

  const fighters = [
    { x: (w || 1200) * 0.22, y: (h || 800) * 0.65, angle: -0.7, speed: 2.35, size: 112, imgIdx: 0, targetIdx: 1, trail: [], missileCd: 55, bombCd: 110, glow: '#22d3ee' },
    { x: (w || 1200) * 0.72, y: (h || 800) * 0.32, angle: 2.1, speed: 2.15, size: 104, imgIdx: 2, targetIdx: 0, trail: [], missileCd: 90, bombCd: 145, glow: '#fb7185' },
    { x: (w || 1200) * 0.50, y: (h || 800) * 0.80, angle: -1.4, speed: 2.45, size: 98, imgIdx: 1, targetIdx: 1, trail: [], missileCd: 72, bombCd: 130, glow: '#facc15' },
  ];

  const missiles = [];
  const bombs = [];
  const explosions = [];

  function spawnExplosion(x, y, scale = 1.0) {
    const now = performance.now();
    if (now - lastSfxMs > 2200) {
      lastSfxMs = now;
      playOneShot('assets/audio/explosion.ogg', 0.038);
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

    // Smoothly interpolate SVG jet cursor transform inside rAF for zero-jank 60/120fps motion
    // On link hover, align nose tip onto cursor hotspot in classic pointer-arrow direction (-0.48 rad)
    if (cursorJet && curX > 0) {
      const targetAngle = isHoveringLink ? -0.48 : curAngle;
      const targetX = isHoveringLink ? curX + 6.5 : curX;
      const targetY = isHoveringLink ? curY + 12.4 : curY;
      renderX += (targetX - renderX) * 0.55;
      renderY += (targetY - renderY) * 0.55;
      let aDiff = targetAngle - renderAngle;
      while (aDiff > Math.PI) aDiff -= Math.PI * 2;
      while (aDiff < -Math.PI) aDiff += Math.PI * 2;
      renderAngle += aDiff * 0.34;
      const hoverScale = isHoveringLink ? 1.08 : 1;
      cursorJet.style.transform = `translate3d(${renderX - 16}px, ${renderY - 16}px, 0) rotate(${renderAngle}rad) scale(${hoverScale})`;
    }

    // Draw cursor jet exhaust flames
    for (let i = cursorFlames.length - 1; i >= 0; i--) {
      const cf = cursorFlames[i];
      cf.x += cf.vx;
      cf.y += cf.vy;
      cf.life -= 1;
      if (cf.life <= 0) {
        cursorFlames.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = (cf.life / 20) * 0.78;
      ctx.fillStyle = cf.color;
      ctx.beginPath();
      ctx.arc(cf.x, cf.y, cf.r * (cf.life / 20), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Update & draw 3 dogfighting hero jets (loose wide-radius cursor magnetism, stay far from cursor)
    const keepAwayRadius = Math.max(280, Math.min(w, h) * 0.38);
    for (let idx = 0; idx < fighters.length; idx++) {
      const f = fighters[idx];
      const target = fighters[f.targetIdx];

      let desired = Math.atan2(target.y - f.y, target.x - f.x) + Math.sin(performance.now() * 0.001 + idx) * 0.35;

      if (curX > 0 && curY > 0) {
        const cdx = curX - f.x;
        const cdy = curY - f.y;
        const cDist = Math.hypot(cdx, cdy);
        const toCursor = Math.atan2(cdy, cdx);

        if (cDist < keepAwayRadius) {
          // Inside wide perimeter: gently peel away & orbit so jets stay far from cursor while fighting
          const awayAngle = toCursor + Math.PI + (idx % 2 === 0 ? 0.55 : -0.55);
          let ad = awayAngle - desired;
          while (ad > Math.PI) ad -= Math.PI * 2;
          while (ad < -Math.PI) ad += Math.PI * 2;
          desired += ad * 0.65;
        } else if (cDist > keepAwayRadius + 90) {
          // Very weak magnetic pull when far away so they loosely skirmish around the cursor's broad zone
          let md = toCursor - desired;
          while (md > Math.PI) md -= Math.PI * 2;
          while (md < -Math.PI) md += Math.PI * 2;
          desired += md * 0.14;
        }
      }

      let diff = desired - f.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      f.angle += Math.max(-0.032, Math.min(0.032, diff));

      f.x += Math.cos(f.angle) * f.speed;
      f.y += Math.sin(f.angle) * f.speed;

      const pad = 90;
      if (f.x < -pad) { f.x = w + pad; f.trail.length = 0; }
      if (f.x > w + pad) { f.x = -pad; f.trail.length = 0; }
      if (f.y < -pad) { f.y = h + pad; f.trail.length = 0; }
      if (f.y > h + pad) { f.y = -pad; f.trail.length = 0; }

      f.trail.push({ x: f.x, y: f.y });
      if (f.trail.length > 26) f.trail.shift();

      if (f.trail.length > 2) {
        ctx.save();
        for (let t = 1; t < f.trail.length; t++) {
          const p0 = f.trail[t - 1];
          const p1 = f.trail[t];
          ctx.strokeStyle = f.glow;
          ctx.globalAlpha = (t / f.trail.length) * 0.36;
          ctx.lineWidth = (t / f.trail.length) * 5.0;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Launch glowing homing missile (visual only — no repetitive gun/youn audio)
      f.missileCd -= 1;
      if (f.missileCd <= 0) {
        f.missileCd = 115 + Math.floor(Math.random() * 75);
        missiles.push({
          x: f.x + Math.cos(f.angle) * 36,
          y: f.y + Math.sin(f.angle) * 36,
          angle: f.angle,
          speed: 5.4,
          targetIdx: f.targetIdx,
          life: 110,
          trail: [],
        });
      }

      f.bombCd -= 1;
      if (f.bombCd <= 0) {
        f.bombCd = 165 + Math.floor(Math.random() * 90);
        bombs.push({
          x: f.x,
          y: f.y + 12,
          vx: Math.cos(f.angle) * 1.1,
          vy: 2.8,
          life: 62 + Math.floor(Math.random() * 25),
        });
      }

      const img = jetImages[f.imgIdx];
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle + Math.PI / 2);

      ctx.globalAlpha = 0.74;
      const flameLen = 18 + Math.random() * 10;
      const grad = ctx.createLinearGradient(0, f.size * 0.25, 0, f.size * 0.25 + flameLen);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, f.glow);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(-13, f.size * 0.34, 4.6, flameLen * 0.58, 0, 0, Math.PI * 2);
      ctx.ellipse(13, f.size * 0.34, 4.6, flameLen * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.72;
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -f.size / 2, -f.size / 2, f.size, f.size);
      }
      ctx.restore();
    }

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
      if (dist < 36 || m.life <= 0) {
        spawnExplosion(m.x, m.y, dist < 36 ? 1.25 : 0.9);
        missiles.splice(i, 1);
      }
    }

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
