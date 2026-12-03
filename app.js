(() => {
  const data = window.SITE_DATA;
  if (!data) return;

  document.documentElement.classList.add("js");
  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const pad = (value) => String(value).padStart(2, "0");
  const escapeHTML = (value) =>
    String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  const artMarkup = (item, eager = false) => {
    const tone = String(item?.tone || "mist").replace(/[^a-z0-9-]/gi, "");
    const label = item?.title || item?.name || "";
    const image = item?.image
      ? `<img src="${escapeHTML(item.image)}" alt="${escapeHTML(label)}" loading="${eager ? "eager" : "lazy"}" decoding="async"${eager ? ' fetchpriority="high"' : ""} />`
      : "";
    return `<span class="art-surface tone-${tone}">${image}</span>`;
  };

  document.title = `${data.name} — AIGC 动画设计师 / 高级 AI 视觉设计师`;
  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription) {
    metaDescription.content = `${data.name} — ${data.role}。专注 AIGC 全流程、IP × 3D 开发、商业视觉与动态叙事。`;
  }
  $$("[data-site-brand]").forEach((node) => {
    node.textContent = data.brand;
  });
  $$("[data-site-role]").forEach((node) => {
    node.textContent = data.role;
  });
  $$("[data-year]").forEach((node) => {
    node.textContent = data.year;
  });

  const emailLink = $("#contactEmail");
  const phoneLink = $("#contactPhone");
  const mailLink = $("#contactMailLink");
  const locationNode = $("#contactLocation");
  if (emailLink) {
    emailLink.textContent = data.email;
    emailLink.href = `mailto:${data.email}`;
  }
  if (phoneLink) {
    phoneLink.textContent = data.phone;
    phoneLink.href = `tel:${String(data.phone).replace(/\s+/g, "")}`;
  }
  if (mailLink) mailLink.href = `mailto:${data.email}`;
  if (locationNode) locationNode.textContent = data.location;

  const portraitArt = $("#portraitArt");
  if (portraitArt) portraitArt.innerHTML = artMarkup(data.portrait);

  /* Hero carousel */
  const heroStage = $("#heroStage");
  const heroCounter = $("#heroCounter");
  const heroCategory = $("#heroCategory");
  const heroCurrentTitle = $("#heroCurrentTitle");
  const heroProgressLine = $("#heroProgressLine");
  const heroProgressTotal = $("#heroProgressTotal");
  const heroFilters = $$(".hero-filter");
  let heroFilter = "all";
  let heroIndex = 0;

  const heroItems = () =>
    heroFilter === "all"
      ? data.heroWorks
      : data.heroWorks.filter((item) => item.category === heroFilter);

  const heroCardMarkup = (item, position, index) => `
    <button class="hero-card ${position}" type="button" data-index="${index}" aria-label="${position === "active" ? "打开" : "切换至"}${escapeHTML(item.title)}">
      ${artMarkup(item, true)}
      <span class="hero-card-top">
        <span>${escapeHTML(item.category)} / ${escapeHTML(item.year)}</span>
        <span>${position === "active" ? "SELECTED" : "ARCHIVE"}</span>
      </span>
      <span class="hero-card-title">${escapeHTML(item.title)}</span>
      <span class="hero-card-open" aria-hidden="true">↗</span>
    </button>
  `;

  const renderHero = () => {
    const items = heroItems();
    if (!items.length) return;

    heroIndex = (heroIndex + items.length) % items.length;
    const previousIndex = (heroIndex - 1 + items.length) % items.length;
    const nextIndex = (heroIndex + 1) % items.length;
    const active = items[heroIndex];

    heroStage.innerHTML = [
      heroCardMarkup(items[previousIndex], "prev", previousIndex),
      heroCardMarkup(active, "active", heroIndex),
      heroCardMarkup(items[nextIndex], "next", nextIndex)
    ].join("");

    heroCounter.textContent = `${pad(heroIndex + 1)} / ${pad(items.length)}`;
    heroCategory.textContent = active.category;
    heroCurrentTitle.textContent = active.title;
    heroProgressTotal.textContent = pad(items.length);
    heroProgressLine.innerHTML = items
      .map((_, index) => `<span class="progress-tick${index === heroIndex ? " is-active" : ""}"></span>`)
      .join("");

    $$(".hero-card", heroStage).forEach((card) => {
      card.addEventListener("click", () => {
        const index = Number(card.dataset.index);
        if (card.classList.contains("active")) {
          openWorkDialog(items[index], index, items.length);
          return;
        }
        heroIndex = index;
        renderHero();
      });
    });
    bindSheenCards(heroStage);
  };

  heroFilters.forEach((button) => {
    button.addEventListener("click", () => {
      heroFilter = button.dataset.heroFilter;
      heroIndex = 0;
      heroFilters.forEach((item) => item.classList.toggle("is-active", item === button));
      renderHero();
    });
  });

  $("#heroPrevious")?.addEventListener("click", () => {
    heroIndex -= 1;
    renderHero();
  });

  $("#heroNext")?.addEventListener("click", () => {
    heroIndex += 1;
    renderHero();
  });

  renderHero();

  /* Selected projects */
  const workGrid = $("#workGrid");
  const workFilterButtons = $$("[data-work-filter]");

  data.works.forEach((work, index) => {
    const article = document.createElement("article");
    article.className = "work-card";
    article.dataset.category = work.category;
    article.dataset.reveal = "";
    article.style.setProperty("--reveal-delay", `${(index % 2) * 90}ms`);
    article.innerHTML = `
      <button class="work-media" type="button" aria-label="查看项目：${escapeHTML(work.title)}">
        ${artMarkup(work)}
        <span class="work-tag">${escapeHTML(work.category)} / ${escapeHTML(work.year)}</span>
        <span class="work-arrow" aria-hidden="true">↗</span>
      </button>
      <div class="work-copy">
        <div>
          <h3>${escapeHTML(work.title)}</h3>
          <p>${escapeHTML(work.subtitle || "")}</p>
        </div>
        <span class="work-number">${pad(index + 1)} / ${escapeHTML(work.category)}</span>
      </div>
    `;
    $(".work-media", article).addEventListener("click", () => {
      openWorkDialog(work, index, data.works.length);
    });
    workGrid.appendChild(article);
  });

  const applyWorkFilter = (filter) => {
    workFilterButtons.forEach((item) => {
      item.classList.toggle("is-active", item.dataset.workFilter === filter);
    });
    $$(".work-card", workGrid).forEach((card) => {
      card.classList.toggle("is-filtered", filter !== "all" && card.dataset.category !== filter);
    });
    workGrid.classList.toggle("is-filtered", filter !== "all");
  };

  workFilterButtons.forEach((button) => {
    button.addEventListener("click", () => applyWorkFilter(button.dataset.workFilter));
  });

  /* Archive */
  const archiveArt = $("#archiveArt");
  const archiveIndexNode = $("#archiveIndex");
  const archiveDimensions = $("#archiveDimensions");
  const archiveCategory = $("#archiveCategory");
  const archiveDial = $("#archiveDial");
  const archiveFocus = $("#archiveFocus");
  const archiveGrid = $("#archiveGrid");
  const archiveToggle = $("#archiveToggle");
  const archiveCount = $("#archiveCount");
  let archiveIndex = 0;
  let archiveTimer = null;
  let archivePaused = false;

  if (archiveCount) archiveCount.textContent = pad(data.archive.length);

  const renderArchiveGrid = () => {
    archiveGrid.innerHTML = data.archive
      .map(
        (item, index) => `
          <button class="archive-cell" type="button" data-index="${index}" data-reveal style="--reveal-delay:${(index % 3) * 55}ms" aria-label="查看${escapeHTML(item.title)}">
            ${artMarkup(item)}
            <span class="archive-cell-number">${pad(index + 1)}</span>
          </button>
        `
      )
      .join("");

    $$(".archive-cell", archiveGrid).forEach((cell) => {
      cell.addEventListener("click", () => {
        archiveIndex = Number(cell.dataset.index);
        setArchiveView("focus");
        setArchive(archiveIndex);
      });
    });
  };

  const setArchive = (index) => {
    const total = data.archive.length;
    archiveIndex = (index + total) % total;
    const item = data.archive[archiveIndex];
    archiveArt.innerHTML = artMarkup(item);
    archiveIndexNode.textContent = `${pad(archiveIndex + 1)} / ${pad(total)}`;
    archiveDimensions.textContent = item.dimensions;
    archiveCategory.textContent = item.category;
    archiveDial.innerHTML = data.archive
      .map((_, dotIndex) => `<span class="dial-tick${dotIndex === archiveIndex ? " is-active" : ""}"></span>`)
      .join("");
    if (!reduceMotionQuery.matches && typeof archiveArt.animate === "function") {
      archiveArt.animate(
        [
          { opacity: 0.42, transform: "scale(0.992)" },
          { opacity: 1, transform: "scale(1)" }
        ],
        { duration: 680, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      );
    }
  };

  const updateArchiveToggle = () => {
    archiveToggle.setAttribute("aria-pressed", String(!archivePaused));
    archiveToggle.setAttribute("aria-label", archivePaused ? "继续自动切换" : "暂停自动切换");
    archiveToggle.innerHTML = archivePaused
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 10 7-10 7V5Z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6v12M16 6v12"/></svg>';
  };

  const stopArchiveAuto = () => {
    if (archiveTimer) window.clearInterval(archiveTimer);
    archiveTimer = null;
  };

  const startArchiveAuto = () => {
    stopArchiveAuto();
    if (archivePaused || archiveGrid.hidden === false) return;
    archiveTimer = window.setInterval(() => setArchive(archiveIndex + 1), 5600);
  };

  const setArchiveView = (view) => {
    $$("[data-view]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.view === view);
    });
    const showGrid = view === "grid";
    archiveFocus.hidden = showGrid;
    archiveGrid.hidden = !showGrid;
    if (showGrid) stopArchiveAuto();
    else startArchiveAuto();
  };

  $("#archivePrevious")?.addEventListener("click", () => {
    setArchive(archiveIndex - 1);
    startArchiveAuto();
  });

  $("#archiveNext")?.addEventListener("click", () => {
    setArchive(archiveIndex + 1);
    startArchiveAuto();
  });

  archiveToggle?.addEventListener("click", () => {
    archivePaused = !archivePaused;
    updateArchiveToggle();
    if (archivePaused) stopArchiveAuto();
    else startArchiveAuto();
  });

  archiveArt?.addEventListener("click", () => {
    openWorkDialog(data.archive[archiveIndex], archiveIndex, data.archive.length);
  });

  $$("[data-view]").forEach((button) => {
    button.addEventListener("click", () => setArchiveView(button.dataset.view));
  });

  renderArchiveGrid();
  setArchive(0);
  updateArchiveToggle();
  startArchiveAuto();

  /* Capability matrix */
  const capabilityGrid = $("#capabilityGrid");
  data.capabilities.forEach((capability, index) => {
    const link = document.createElement("a");
    link.className = "social-card";
    link.href = "#selected";
    link.dataset.filter = capability.filter;
    link.dataset.reveal = "";
    link.style.setProperty("--reveal-delay", `${(index % 2) * 90}ms`);
    link.setAttribute("aria-label", `查看${capability.name}相关项目`);
    link.innerHTML = `
      ${artMarkup(capability)}
      <span class="social-top">
        <span class="social-code">${escapeHTML(capability.code)} / CAPABILITY</span>
        <span class="social-arrow" aria-hidden="true">↗</span>
      </span>
      <span class="social-copy">
        <h3>${escapeHTML(capability.name)}</h3>
        <p>${escapeHTML(capability.subtitle)}</p>
      </span>
    `;
    link.addEventListener("click", () => applyWorkFilter(capability.filter));
    capabilityGrid.appendChild(link);
  });

  const capabilityCount = $("#capabilityCount");
  if (capabilityCount) capabilityCount.textContent = pad(data.capabilities.length);

  /* Project detail dialog */
  const dialog = $("#workDialog");
  const dialogArt = $("#dialogArt");
  const dialogTitle = $("#dialogTitle");
  const dialogCategory = $("#dialogCategory");
  const dialogNumber = $("#dialogNumber");
  const dialogDescription = $("#dialogDescription");
  let lastFocused = null;

  function openWorkDialog(work, index, total) {
    lastFocused = document.activeElement;
    dialogArt.innerHTML = artMarkup(work);
    dialogTitle.textContent = work.title;
    dialogCategory.textContent = work.category;
    dialogNumber.textContent = `${pad(index + 1)} / ${pad(total)}`;
    dialogDescription.textContent = work.description || "";
    dialog.hidden = false;
    document.body.classList.add("dialog-open");
    $(".dialog-close", dialog)?.focus();
  }

  function closeWorkDialog() {
    dialog.hidden = true;
    document.body.classList.remove("dialog-open");
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  $$("[data-close-dialog]", dialog).forEach((node) => {
    node.addEventListener("click", closeWorkDialog);
  });

  document.addEventListener("keydown", (event) => {
    if (dialog.hidden) return;
    if (event.key === "Escape") {
      closeWorkDialog();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = $$(
      'button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      dialog
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  /* Mobile menu */
  const menuToggle = $(".menu-toggle");
  const mobileMenu = $("#mobileMenu");

  const closeMenu = () => {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute("aria-expanded", "false");
    mobileMenu.hidden = true;
  };

  menuToggle?.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    mobileMenu.hidden = isOpen;
  });

  $$("a", mobileMenu).forEach((link) => link.addEventListener("click", closeMenu));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) closeMenu();
  });

  /* Motion system */
  const root = document.documentElement;
  const header = $("#siteHeader");
  const homeSection = $("#home");
  const cursorGlow = $("#cursorGlow");
  const cursorRing = $("#cursorRing");
  const cursorDot = $("#cursorDot");

  function bindSheenCards(scope = document) {
    $$(".hero-card, .work-media, .social-card, .archive-art, .archive-cell", scope).forEach((card) => {
      if (card.dataset.sheenBound === "true") return;
      card.dataset.sheenBound = "true";
      card.addEventListener("pointermove", (event) => {
        if (!finePointerQuery.matches || reduceMotionQuery.matches) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--card-x", `${((event.clientX - rect.left) / rect.width) * 100}%`);
        card.style.setProperty("--card-y", `${((event.clientY - rect.top) / rect.height) * 100}%`);
      });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--card-x", "50%");
        card.style.setProperty("--card-y", "50%");
      });
    });
  }

  function bindMagneticNodes() {
    $$(".round-button, .primary-link").forEach((node) => {
      if (node.dataset.magneticBound === "true") return;
      node.dataset.magneticBound = "true";
      node.classList.add("is-magnetic");
      node.addEventListener("pointermove", (event) => {
        if (!finePointerQuery.matches || reduceMotionQuery.matches) return;
        const rect = node.getBoundingClientRect();
        const strength = node.classList.contains("round-button") ? 7 : 10;
        const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
        const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
        node.style.setProperty("--mag-x", `${(x * strength).toFixed(2)}px`);
        node.style.setProperty("--mag-y", `${(y * strength).toFixed(2)}px`);
      });
      const resetMagnet = () => {
        node.style.setProperty("--mag-x", "0px");
        node.style.setProperty("--mag-y", "0px");
      };
      node.addEventListener("pointerleave", resetMagnet);
      node.addEventListener("blur", resetMagnet);
    });
  }

  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let glowX = 0;
  let glowY = 0;
  let ringX = 0;
  let ringY = 0;
  let dotX = 0;
  let dotY = 0;
  let pointerFrame = 0;
  let cursorStarted = false;

  const renderCursor = () => {
    const ease = (value, target, amount) => value + (target - value) * amount;
    glowX = ease(glowX, pointerTargetX, 0.1);
    glowY = ease(glowY, pointerTargetY, 0.1);
    ringX = ease(ringX, pointerTargetX, 0.2);
    ringY = ease(ringY, pointerTargetY, 0.2);
    dotX = ease(dotX, pointerTargetX, 0.44);
    dotY = ease(dotY, pointerTargetY, 0.44);

    if (cursorGlow) cursorGlow.style.transform = `translate3d(${glowX.toFixed(2)}px, ${glowY.toFixed(2)}px, 0)`;
    if (cursorRing) cursorRing.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0)`;
    if (cursorDot) cursorDot.style.transform = `translate3d(${dotX.toFixed(2)}px, ${dotY.toFixed(2)}px, 0)`;

    const moving =
      Math.abs(pointerTargetX - glowX) > 0.08 ||
      Math.abs(pointerTargetY - glowY) > 0.08 ||
      Math.abs(pointerTargetX - ringX) > 0.08 ||
      Math.abs(pointerTargetY - ringY) > 0.08;
    pointerFrame = moving ? window.requestAnimationFrame(renderCursor) : 0;
  };

  const handlePointerMove = (event) => {
    if (!finePointerQuery.matches || reduceMotionQuery.matches) return;
    pointerTargetX = event.clientX;
    pointerTargetY = event.clientY;
    if (!cursorStarted) {
      cursorStarted = true;
      glowX = ringX = dotX = pointerTargetX;
      glowY = ringY = dotY = pointerTargetY;
      document.body.classList.add("cursor-enabled");
    }
    root.style.setProperty("--pointer-x", ((event.clientX / window.innerWidth) * 2 - 1).toFixed(3));
    root.style.setProperty("--pointer-y", ((event.clientY / window.innerHeight) * 2 - 1).toFixed(3));
    document.body.classList.toggle(
      "cursor-hover",
      Boolean(event.target.closest("a, button, [role='button']"))
    );
    if (!pointerFrame) pointerFrame = window.requestAnimationFrame(renderCursor);
  };

  const resetCursor = () => {
    if (pointerFrame) window.cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    document.body.classList.remove("cursor-enabled", "cursor-hover", "cursor-press", "cursor-away");
    root.style.setProperty("--pointer-x", "0");
    root.style.setProperty("--pointer-y", "0");
    cursorStarted = false;
  };

  window.addEventListener("pointermove", handlePointerMove, { passive: true });
  document.addEventListener("mouseleave", () => document.body.classList.add("cursor-away"));
  document.addEventListener("mouseenter", () => document.body.classList.remove("cursor-away"));
  document.addEventListener("pointerdown", () => document.body.classList.add("cursor-press"));
  document.addEventListener("pointerup", () => document.body.classList.remove("cursor-press"));
  document.addEventListener("pointercancel", () => document.body.classList.remove("cursor-press"));

  const syncPointerPreference = () => {
    if (!finePointerQuery.matches || reduceMotionQuery.matches) resetCursor();
  };
  reduceMotionQuery.addEventListener?.("change", syncPointerPreference);
  finePointerQuery.addEventListener?.("change", syncPointerPreference);

  let scrollFrame = 0;
  const updateScrollMotion = () => {
    scrollFrame = 0;
    const scrollTop = window.scrollY || root.scrollTop || 0;
    const heroHeight = Math.max(homeSection?.offsetHeight || window.innerHeight, 1);
    const maxScroll = Math.max(root.scrollHeight - window.innerHeight, 1);
    const heroProgress = Math.min(Math.max(scrollTop / heroHeight, 0), 1);
    const pageProgress = Math.min(Math.max(scrollTop / maxScroll, 0), 1);
    root.style.setProperty("--hero-progress", heroProgress.toFixed(4));
    root.style.setProperty("--scroll-progress", pageProgress.toFixed(4));
    header?.classList.toggle("is-scrolled", scrollTop > 24);
  };
  const requestScrollMotion = () => {
    if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateScrollMotion);
  };
  window.addEventListener("scroll", requestScrollMotion, { passive: true });
  window.addEventListener("resize", requestScrollMotion);
  updateScrollMotion();

  const animateCounter = (node) => {
    const target = Number(node.dataset.count);
    if (!Number.isFinite(target)) return;
    const suffix = node.dataset.suffix || "";
    if (reduceMotionQuery.matches) {
      node.textContent = `${target}${suffix}`;
      return;
    }
    const duration = 1150;
    const start = window.performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      node.textContent = `${Math.round(target * eased)}${suffix}`;
      if (progress < 1) window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  };

  const revealNode = (node) => {
    node.classList.add("is-visible");
    if (node.classList.contains("stats")) {
      $$("[data-count]", node).forEach(animateCounter);
    }
  };
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          revealNode(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -36px" }
    );
    $$("[data-reveal]").forEach((node) => observer.observe(node));
  } else {
    $$("[data-reveal]").forEach(revealNode);
  }

  const navLinks = $$('.desktop-nav a[href^="#"]');
  const navByHash = new Map(navLinks.map((link) => [link.getAttribute("href"), link]));
  if ("IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((link) => {
            const isCurrent = link === navByHash.get(`#${entry.target.id}`);
            link.classList.toggle("is-current", isCurrent);
            if (isCurrent) link.setAttribute("aria-current", "page");
            else link.removeAttribute("aria-current");
          });
        });
      },
      { rootMargin: "-36% 0px -54% 0px", threshold: 0 }
    );
    $$("main section[id]").forEach((section) => navObserver.observe(section));
  }

  bindMagneticNodes();
  bindSheenCards();
  window.requestAnimationFrame(() => {
    root.classList.add("motion-ready");
    updateScrollMotion();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopArchiveAuto();
    else if (!archivePaused && archiveGrid.hidden) startArchiveAuto();
  });
})();
