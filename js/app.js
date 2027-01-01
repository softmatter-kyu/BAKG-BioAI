/**
 * BAKG BioAI — Interactive Renderer, Tab Router & KO/EN Bilingual Switcher
 */
(function () {
  const data = window.BAKG_BIOAI_DATA;
  const i18n = window.BAKG_BIOAI_I18N;
  if (!data || !i18n) return;

  const root = document.documentElement;
  let currentLang = localStorage.getItem("bakg-bioai-lang") === "en" ? "en" : "ko";
  let currentCollabFilter = "all";
  let currentForumCat = "all";

  /** Resolve bilingual field ({ ko, en } or plain string) */
  function pick(val) {
    if (val && typeof val === "object" && ("ko" in val || "en" in val)) {
      return val[currentLang] ?? val.ko ?? val.en ?? "";
    }
    return val ?? "";
  }

  function t(key) {
    return (i18n[currentLang] && i18n[currentLang][key]) || i18n.ko[key] || key;
  }

  /* ------------------------------------------------------------------------
     1. Theme Toggle (Light / Dark + Logo Auto Swap)
     ------------------------------------------------------------------------ */
  const themeBtn = document.getElementById("theme-toggle");
  const savedTheme = localStorage.getItem("bakg-bioai-theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    localStorage.setItem("bakg-bioai-theme", theme);
  }

  applyTheme(savedTheme || (prefersDark ? "dark" : "light"));

  themeBtn?.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
  });

  /* ------------------------------------------------------------------------
     2. Tab-Based Navigation (Show Only Active Tab + Hash Sync)
     ------------------------------------------------------------------------ */
  const mobileBtn = document.getElementById("mobile-menu-btn");
  const mainNav = document.getElementById("main-nav");
  const navLinks = Array.from(document.querySelectorAll(".nav__link"));
  const tabPanels = Array.from(document.querySelectorAll("[data-tab-panel]"));
  const validTabs = new Set(tabPanels.map((p) => p.dataset.tabPanel));

  const tabAliases = {
    upcoming: { tab: "seminars", sub: "upcoming" },
    past: { tab: "seminars", sub: "past" },
    "collab-done": { tab: "collaborations", sub: "done" },
    "collab-open": { tab: "collaborations", sub: "open" }
  };

  function activateSubtab(group, subId) {
    document
      .querySelectorAll(`[data-subtab-group="${group}"]`)
      .forEach((btn) => btn.classList.toggle("is-active", btn.dataset.subtab === subId));
    document
      .querySelectorAll(`[data-subpanel-group="${group}"]`)
      .forEach((panel) => panel.classList.toggle("is-active-subpanel", panel.dataset.subpanel === subId));
  }

  function activateTab(rawId, updateHash = true) {
    const alias = tabAliases[rawId];
    const targetId = alias ? alias.tab : validTabs.has(rawId) ? rawId : "home";

    tabPanels.forEach((panel) => {
      panel.classList.toggle("is-active-panel", panel.dataset.tabPanel === targetId);
    });

    if (alias) {
      activateSubtab(alias.tab, alias.sub);
    }

    navLinks.forEach((link) => {
      const isCurrent = link.getAttribute("href") === `#${targetId}`;
      link.classList.toggle("is-active", isCurrent);
      link.setAttribute("aria-current", isCurrent ? "page" : "false");
    });

    mainNav?.classList.remove("is-open");
    mobileBtn?.setAttribute("aria-expanded", "false");

    const nextHash = alias ? `#${rawId}` : `#${targetId}`;
    if (updateHash && window.location.hash !== nextHash) {
      history.pushState(null, "", nextHash);
    }

    window.scrollTo({ top: 0, behavior: "instant" });
  }

  document.querySelectorAll("[data-subtab-group]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activateSubtab(btn.dataset.subtabGroup, btn.dataset.subtab);
    });
  });

  mobileBtn?.addEventListener("click", () => {
    const open = mainNav.classList.toggle("is-open");
    mobileBtn.setAttribute("aria-expanded", String(open));
  });

  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const rawId = link.getAttribute("href").slice(1);
    if (!validTabs.has(rawId) && !tabAliases[rawId]) return;
    e.preventDefault();
    activateTab(rawId, true);
  });

  window.addEventListener("hashchange", () => {
    const hashId = window.location.hash.replace("#", "");
    activateTab(hashId || "home", false);
  });

  /* ------------------------------------------------------------------------
     3. Dynamic Section Renderers (Language-Aware)
     ------------------------------------------------------------------------ */
  function renderRoadmap(elId, items) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.innerHTML = items
      .map(
        (item) =>
          `<li><span class="roadmap-list__key">${pick(item.key)}</span><span>${pick(item.text)}</span></li>`
      )
      .join("");
  }

  function renderSeminarList(elId, list) {
    const el = document.getElementById(elId);
    if (!el || !list) return;
    el.innerHTML = list
      .map((sem) => {
        const tagsHtml = sem.tags
          .map((tg) => `<span class="tag tag--${tg.type}">${pick(tg.label)}</span>`)
          .join("");

        const speakersHtml = sem.speakers
          .map((sp) => {
            const spName = pick(sp.name);
            const avatar = sp.photo
              ? `<img class="speaker-item__photo" src="${sp.photo}" alt="${spName}" loading="lazy" />`
              : `<div class="speaker-item__initials">${sp.initials || "SP"}</div>`;
            const primaryUrl = sp.linkedin || sp.website || "";
            const nameHtml = primaryUrl
              ? `<a class="speaker-item__name-link" href="${primaryUrl}" target="_blank" rel="noopener noreferrer">${spName}</a>`
              : `<span>${spName}</span>`;
            const linkedinBadge = sp.linkedin
              ? `<a class="social-pill social-pill--linkedin" href="${sp.linkedin}" target="_blank" rel="noopener noreferrer" aria-label="${spName} LinkedIn"><span class="social-pill__icon" aria-hidden="true">in</span>LinkedIn ↗</a>`
              : "";
            const websiteBadge = sp.website
              ? `<a class="social-pill" href="${sp.website}" target="_blank" rel="noopener noreferrer" aria-label="${spName} Website">Link ↗</a>`
              : "";
            return `
              <div class="speaker-item">
                ${avatar}
                <div>
                  <div class="speaker-item__name">${nameHtml} ${linkedinBadge} ${websiteBadge}</div>
                  <div class="speaker-item__affil">${sp.affiliation}</div>
                  <div class="speaker-item__talk">${sp.talk}</div>
                </div>
              </div>
            `;
          })
          .join("");

        const mediaHtml =
          sem.media && sem.media.length
            ? `<div class="seminar-media">
                ${sem.media
                  .map(
                    (m) =>
                      `<img class="seminar-media__img" src="${m.src}" alt="${pick(m.alt)}" loading="lazy" data-zoom-src="${m.src}" data-zoom-caption="${pick(m.alt)}" />`
                  )
                  .join("")}
              </div>`
            : "";

        const actionHtml = sem.rsvpUrl
          ? `<div style="display:flex; gap:8px; flex-wrap:wrap;">
              <a class="btn btn--primary btn--sm" href="${sem.rsvpUrl}" target="_blank" rel="noopener noreferrer">${pick(sem.rsvpLabel) || "Luma RSVP ↗"}</a>
            </div>`
          : "";

        return `
          <article class="card seminar-card">
            <div class="seminar-card__header">
              <div>
                <div class="seminar-card__date">${pick(sem.date)}</div>
                <h3 class="seminar-card__title">${sem.title}</h3>
                <div class="seminar-card__venue">${sem.venue}</div>
              </div>
              <div style="display:flex; flex-wrap:wrap; gap:6px;">${tagsHtml}</div>
            </div>
            <div class="speakers-grid">${speakersHtml}</div>
            ${mediaHtml}
            ${actionHtml}
          </article>
        `;
      })
      .join("");
  }

  function renderSeminars() {
    renderSeminarList("upcoming-seminars-list", data.upcomingSeminars);
    renderSeminarList("past-seminars-list", data.seminars);
  }

  function collabCardHtml(c) {
    const linksHtml = (c.links || [])
      .map((l) => {
        const isExternal = l.href.startsWith("http");
        return `<a class="btn btn--outline btn--sm" href="${l.href}" ${isExternal ? 'target="_blank" rel="noopener noreferrer"' : ""}>${pick(l.label)}</a>`;
      })
      .join("");

    // Open collaboration proposal card: 연구주제 · 제안자 · 모집 포지션 · 모집기간
    if (c.stage === "open") {
      const proposerName = pick(c.proposer?.name);
      const proposerHtml = c.proposer?.linkedin
        ? `<a class="author-chip" href="${c.proposer.linkedin}" target="_blank" rel="noopener noreferrer"><span class="author-chip__in" aria-hidden="true">in</span>${proposerName} ↗</a>`
        : `<span class="author-chip">${proposerName}</span>`;
      const positionsHtml = (c.positions || [])
        .map((pos) => `<span class="tag tag--${pos.type}">${pick(pos.label)}</span>`)
        .join("");

      return `
        <article class="card collab-card">
          <div style="display:flex; flex-direction:column; gap:12px;">
            <h3 class="collab-card__title">${pick(c.title)}</h3>
            <div class="proposal-fields">
              <div class="proposal-row">
                <span class="proposal-row__key">${t("propProposer")}</span>
                <div class="proposal-row__val">${proposerHtml}</div>
              </div>
              <div class="proposal-row">
                <span class="proposal-row__key">${t("propPositions")}</span>
                <div class="proposal-row__val">${positionsHtml}</div>
              </div>
              <div class="proposal-row">
                <span class="proposal-row__key">${t("propPeriod")}</span>
                <div class="proposal-row__val"><span class="tag tag--mono tag--bakg">${pick(c.period)}</span></div>
              </div>
            </div>
          </div>
          ${linksHtml ? `<div class="collab-card__links">${linksHtml}</div>` : ""}
        </article>
      `;
    }

    // Completed / Ongoing research card: 진행정도 / 성과 → 연구 제목 → 참여자(LinkedIn) → 연구 결과 링크
    const progressClass = c.stage === "done" ? "tag--bio" : "tag--ai";
    const authorsHtml = (c.participants || [])
      .map((p) => {
        const name = pick(p.name);
        if (p.linkedin) {
          return `<a class="author-chip" href="${p.linkedin}" target="_blank" rel="noopener noreferrer"><span class="author-chip__in" aria-hidden="true">in</span>${name} ↗</a>`;
        }
        return `<span class="author-chip">${name}</span>`;
      })
      .join("");

    return `
      <article class="card collab-card">
        <div style="display:flex; flex-direction:column; gap:10px;">
          <div class="collab-card__status">
            <span class="tag tag--mono ${progressClass}">${pick(c.progress)}</span>
            <span class="tag tag--mono">${pick(c.venue)}</span>
          </div>
          <h3 class="collab-card__title">${pick(c.title)}</h3>
          <div class="collab-card__authors">${authorsHtml}</div>
        </div>
        ${linksHtml ? `<div class="collab-card__links">${linksHtml}</div>` : ""}
      </article>
    `;
  }

  function renderCollabs() {
    const doneGrid = document.getElementById("collab-done-grid");
    const ongoingGrid = document.getElementById("collab-ongoing-grid");
    const openGrid = document.getElementById("collab-open-grid");
    if (doneGrid) {
      doneGrid.innerHTML = data.collaborations
        .filter((c) => c.stage === "done")
        .map(collabCardHtml)
        .join("");
    }
    if (ongoingGrid) {
      ongoingGrid.innerHTML = data.collaborations
        .filter((c) => c.stage === "ongoing")
        .map(collabCardHtml)
        .join("");
    }
    if (openGrid) {
      const openItems = data.collaborations.filter((c) => c.stage === "open");
      const filtered =
        currentCollabFilter === "all"
          ? openItems
          : openItems.filter((c) => c.domain === currentCollabFilter);
      openGrid.innerHTML = filtered.map(collabCardHtml).join("");
    }
  }

  function renderBoard() {
    const boardGrid = document.getElementById("board-grid");
    if (!boardGrid) return;
    boardGrid.innerHTML = data.boardMembers
      .map((m) => {
        const mName = pick(m.name);
        const media = m.photo
          ? `<img class="board-card__avatar" src="${m.photo}" alt="${mName}" loading="lazy" />`
          : `<div class="board-card__placeholder">${m.initials || "BA"}</div>`;
        const tags = m.keywords
          .map((k) => `<span class="tag tag--${k.type}">${pick(k.label)}</span>`)
          .join("");
        const contacts = m.contacts
          .map((c) => {
            const isLinkedIn = c.label.toLowerCase() === "linkedin" || c.href.includes("linkedin.com");
            if (isLinkedIn) {
              return `<a class="social-pill social-pill--linkedin" href="${c.href}" target="_blank" rel="noopener noreferrer"><span class="social-pill__icon" aria-hidden="true">in</span>LinkedIn ↗</a>`;
            }
            return `<a href="${c.href}" ${c.href.startsWith("http") ? 'target="_blank" rel="noopener noreferrer"' : ""}>${c.label} ↗</a>`;
          })
          .join("");
        return `
          <article class="card board-card">
            ${media}
            <div>
              <h3 class="board-card__name">${mName}</h3>
              <div class="board-card__affil">${m.affiliation}</div>
            </div>
            <div class="board-card__tags">${tags}</div>
            <div class="board-card__contacts">${contacts}</div>
          </article>
        `;
      })
      .join("");
  }

  function renderDigest() {
    const digestEl = document.getElementById("kakao-digest-list");
    if (!digestEl) return;
    digestEl.innerHTML = data.kakaoDigest
      .map(
        (d) => `
          <li class="digest-item">
            <span class="tag tag--${d.type}" style="flex-shrink:0;">${pick(d.tag)}</span>
            <span>${pick(d.text)}</span>
          </li>
        `
      )
      .join("");
  }

  function renderForum() {
    const forumEl = document.getElementById("forum-list");
    if (!forumEl) return;
    const posts =
      currentForumCat === "all"
        ? data.forumPosts
        : data.forumPosts.filter((p) => p.catKey === currentForumCat);
    forumEl.innerHTML = posts
      .map(
        (p) => `
          <div class="forum-row">
            <div>
              <span class="tag tag--mono" style="margin-right:6px;">${pick(p.category)}</span>
              <span class="forum-row__title">${pick(p.title)}</span>
            </div>
            <span class="forum-row__meta">${p.meta}</span>
          </div>
        `
      )
      .join("");
  }

  function renderPartnersAndFaq() {
    const partnersEl = document.getElementById("partners-grid");
    if (partnersEl && data.sponsors) {
      partnersEl.innerHTML = data.sponsors
        .map((s) => {
          const sName = pick(s.name);
          const sRole = pick(s.role);
          const visual = s.logo
            ? `<img class="sponsor-card__logo" src="${s.logo}" alt="${sName}" loading="lazy" />`
            : `<div class="sponsor-card__monogram">${s.monogram || sName}</div>`;
          return `
            <a class="sponsor-card" href="${s.url}" target="_blank" rel="noopener noreferrer">
              ${visual}
              <div class="sponsor-card__name">${sName} ↗</div>
              <div class="sponsor-card__role">${sRole}</div>
            </a>
          `;
        })
        .join("");
    }

    const faqEl = document.getElementById("faq-list");
    if (faqEl) {
      faqEl.innerHTML = data.faqs
        .map(
          (f, i) => `
            <details class="faq-item" ${i === 0 ? "open" : ""}>
              <summary>${pick(f.q)}</summary>
              <div class="faq-item__body">${pick(f.a)}</div>
            </details>
          `
        )
        .join("");
    }
  }

  /* ------------------------------------------------------------------------
     4. Language Switcher (KO / EN)
     ------------------------------------------------------------------------ */
  function applyLanguage(lang) {
    currentLang = lang === "en" ? "en" : "ko";
    localStorage.setItem("bakg-bioai-lang", currentLang);
    root.setAttribute("lang", currentLang);
    document.title = t("pageTitle");

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    document.querySelectorAll("[data-lang-opt]").forEach((opt) => {
      opt.classList.toggle("is-current", opt.dataset.langOpt === currentLang);
    });

    renderRoadmap("roadmap-2026", data.roadmap.past2026);
    renderRoadmap("roadmap-2027", data.roadmap.plan2027);
    renderSeminars();
    renderCollabs();
    renderBoard();
    renderDigest();
    renderForum();
    renderPartnersAndFaq();
  }

  document.getElementById("lang-toggle")?.addEventListener("click", () => {
    applyLanguage(currentLang === "ko" ? "en" : "ko");
  });

  /* ------------------------------------------------------------------------
     5. Filters, Newsletter Form & Image Lightbox
     ------------------------------------------------------------------------ */
  document.querySelectorAll("[data-collab-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document
        .querySelectorAll("[data-collab-filter]")
        .forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      currentCollabFilter = btn.dataset.collabFilter;
      renderCollabs();
    });
  });

  document.querySelectorAll("[data-forum-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document
        .querySelectorAll("[data-forum-cat]")
        .forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      currentForumCat = btn.dataset.forumCat;
      renderForum();
    });
  });

  const nlForm = document.getElementById("newsletter-form");
  const nlResult = document.getElementById("newsletter-result");

  nlForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = nlForm.email.value.trim();
    const affiliation = nlForm.affiliation.value.trim();
    if (!email || !affiliation) return;

    const interests = Array.from(nlForm.querySelectorAll('input[name="interest"]:checked'))
      .map((el) => el.value)
      .join(", ");
    const kakao = nlForm.kakao?.checked ? "Yes (오프라인 참석 후 초대 희망)" : "No";
    const speaker = nlForm.speaker?.checked ? "Yes (연사 추천/발표 의향)" : "No";

    const submitBtn = nlForm.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = t("nlSending");
    }

    try {
      const res = await fetch("https://formsubmit.co/ajax/softmatter.kyu@gmail.com", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          _subject: `[BAKG BioAI] 월간 세미나 뉴스레터 구독 신청 (${email})`,
          _template: "table",
          _captcha: "false",
          Email: email,
          Affiliation: affiliation,
          Interests: interests || "None selected",
          KakaoTalk_Offline_Invite: kakao,
          Speaker_Interest: speaker
        })
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      nlResult.innerHTML = `
        <strong>${t("nlSuccessTitle")} (${email}).</strong><br/>
        ${t("nlSuccessBody")}
        <a href="${data.links.luma}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline; font-weight:600;">
          ${data.links.luma} ↗
        </a>
      `;
      nlResult.classList.add("is-visible");
      nlForm.reset();
    } catch (_err) {
      const mailBody = encodeURIComponent(
        `Email: ${email}\nAffiliation: ${affiliation}\nInterests: ${interests || "-"}\nKakaoTalk (Offline): ${kakao}\nSpeaker Interest: ${speaker}`
      );
      const mailHref = `mailto:softmatter.kyu@gmail.com?subject=${encodeURIComponent(
        `[BAKG BioAI] 월간 세미나 구독 신청 (${email})`
      )}&body=${mailBody}`;

      nlResult.innerHTML = `
        ${t("nlErrorFallback")}<br/>
        <a href="${mailHref}" style="text-decoration:underline; font-weight:600;">softmatter.kyu@gmail.com ↗</a>
      `;
      nlResult.classList.add("is-visible");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = t("nlSubmit");
      }
    }
  });

  const modal = document.getElementById("zoom-modal");
  const modalImg = document.getElementById("zoom-modal-img");
  const modalCaption = document.getElementById("zoom-modal-caption");
  const modalClose = document.getElementById("zoom-modal-close");

  document.addEventListener("click", (e) => {
    const target = e.target.closest("[data-zoom-src]");
    if (!target) return;
    modalImg.src = target.dataset.zoomSrc;
    modalImg.alt = target.dataset.zoomCaption || "";
    modalCaption.textContent = target.dataset.zoomCaption || "";
    modal.classList.add("is-open");
  });

  function closeModal() {
    modal?.classList.remove("is-open");
  }
  modalClose?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  /* ------------------------------------------------------------------------
     6. Initial Render
     ------------------------------------------------------------------------ */
  applyLanguage(currentLang);
  const initialHash = window.location.hash.replace("#", "");
  activateTab(initialHash || "home", false);
})();
