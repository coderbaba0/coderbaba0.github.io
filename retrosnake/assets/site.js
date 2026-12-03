(() => {
  // Mobile nav drawer
  const menuBtn = document.querySelector(".menu-btn");
  const navLinks = document.querySelector(".nav-links");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
  }

  // Filterable cards (Worlds / Levels / Heroes)
  const filterGroups = document.querySelectorAll("[data-filter-group]");
  filterGroups.forEach((group) => {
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

  // Lightbox screenshot modal
  const dialog = document.getElementById("shot-lightbox");
  if (dialog) {
    const dlgImg = dialog.querySelector("img");
    const dlgTitle = dialog.querySelector("[data-lightbox-title]");
    const closeBtn = dialog.querySelector(".lightbox-close");
    document.querySelectorAll("[data-lightbox-src]").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const src = trigger.getAttribute("data-lightbox-src");
        const title = trigger.getAttribute("data-lightbox-caption") || "Retro Snake Preview";
        if (dlgImg && src) dlgImg.src = src;
        if (dlgTitle) dlgTitle.textContent = title;
        dialog.showModal();
      });
    });
    if (closeBtn) {
      closeBtn.addEventListener("click", () => dialog.close());
    }
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });
  }

  // Subtle ambient firefly / plasma particles
  const canvas = document.getElementById("bg-particles");
  if (canvas && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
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

      const colors = ["rgba(182, 243, 107, 0.35)", "rgba(88, 217, 200, 0.3)", "rgba(255, 183, 3, 0.25)"];
      const dots = Array.from({ length: 26 }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.2 + (i % 3) * 0.7,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -0.18 - Math.random() * 0.35,
        color: colors[i % colors.length],
      }));

      const tick = () => {
        ctx.clearRect(0, 0, w, h);
        for (const d of dots) {
          d.x += d.vx;
          d.y += d.vy;
          if (d.y < -10) {
            d.y = h + 10;
            d.x = Math.random() * w;
          }
          if (d.x < -10) d.x = w + 10;
          if (d.x > w + 10) d.x = -10;
          ctx.fillStyle = d.color;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }
})();
