const state = {
  editions: [],
  currentEditionId: null,
  data: null,
  brasilInfo: null,
  worldPolitics: null,
  route: { type: "capa", id: null, sub: null, view: "noticias" },
  category: "Todas",
  search: "",
  guideSearch: "",
  openContinents: new Set(["america-do-sul"])
};

const BRAZIL_SECTION_LABELS = {
  executivo: "Poder Executivo",
  legislativo: "Poder Legislativo",
  judiciario: "Poder Judiciário",
  "porto-alegre": "Porto Alegre",
  "outras-cidades": "Outras Cidades"
};

const els = {
  sidebar: document.getElementById("sidebar"),
  sidebarBackdrop: document.getElementById("sidebarBackdrop"),
  openSidebarBtn: document.getElementById("openSidebarBtn"),
  closeSidebarBtn: document.getElementById("closeSidebarBtn"),
  navCapa: document.getElementById("navCapa"),
  capaCount: document.getElementById("capaCount"),
  continentTree: document.getElementById("continentTree"),
  searchInput: document.getElementById("searchInput"),
  editionSelect: document.getElementById("editionSelect"),
  editionDateLabel: document.getElementById("editionDateLabel"),
  topbarStats: document.getElementById("topbarStats"),
  mainContent: document.getElementById("mainContent"),
  footerUpdated: document.getElementById("footerUpdated"),
  themeToggle: document.getElementById("themeToggle"),
  themeIcon: document.getElementById("themeIcon"),
  themeLabel: document.getElementById("themeLabel"),
  articleModal: document.getElementById("articleModal"),
  modalKicker: document.getElementById("modalKicker"),
  modalBody: document.getElementById("modalBody"),
  closeModalBtn: document.getElementById("closeModalBtn")
};

function escapeHtml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function normalize(str = "") {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function initTheme() {
  const saved = localStorage.getItem("panorama-theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = saved || (prefersDark ? "dark" : "light");
  applyTheme(theme);

  els.themeToggle.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    localStorage.setItem("panorama-theme", next);
  });
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  els.themeIcon.textContent = theme === "dark" ? "☀" : "☾";
  els.themeLabel.textContent = theme === "dark" ? "Claro" : "Escuro";
}

function toggleSidebar(open) {
  els.sidebar.classList.toggle("open", open);
  els.sidebarBackdrop.classList.toggle("open", open);
}

function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, "").trim();
  if (!raw || raw === "capa") return { type: "capa", id: null, sub: null, view: "noticias" };
  const parts = raw.split("/").filter(Boolean);
  const [section, value, sub, view] = parts;
  if (section === "continente" && value) {
    return { type: "continent", id: value, sub: null, view: "noticias" };
  }
  if (section === "pais" && value) {
    return {
      type: "country",
      id: value,
      sub: sub || null,
      view: view === "informacoes" ? "informacoes" : "noticias"
    };
  }
  return { type: "capa", id: null, sub: null, view: "noticias" };
}

function navigateTo(type, id = null, sub = null, view = "noticias") {
  state.category = "Todas";
  state.guideSearch = "";
  if (type === "capa") {
    window.location.hash = "capa";
  } else if (type === "continent") {
    state.openContinents.add(id);
    window.location.hash = `continente/${id}`;
  } else if (type === "country") {
    const parent = findContinentByCountry(id);
    if (parent) state.openContinents.add(parent.id);
    if (id === "brasil" && sub) {
      window.location.hash =
        view === "informacoes" ? `pais/brasil/${sub}/informacoes` : `pais/brasil/${sub}`;
    } else if (sub) {
      window.location.hash = `pais/${id}/${sub}`;
    } else {
      window.location.hash = `pais/${id}`;
    }
  }
  toggleSidebar(false);
}

function findContinent(continentId) {
  return state.data?.continents.find((c) => c.id === continentId) || null;
}

function findCountry(countryId) {
  if (!state.data) return null;
  for (const continent of state.data.continents) {
    const country = continent.countries.find((c) => c.id === countryId);
    if (country) return { ...country, continent };
  }
  return null;
}

function findContinentByCountry(countryId) {
  const found = findCountry(countryId);
  return found ? found.continent : null;
}

function getArticlesByContinent(continentId) {
  const continent = findContinent(continentId);
  if (!continent) return [];
  const ids = new Set(continent.countries.map((c) => c.id));
  return state.data.articles.filter((a) => ids.has(a.countryId));
}

function getArticlesByCountry(countryId) {
  return state.data.articles.filter((a) => a.countryId === countryId);
}

function getBrazilArticlesBySection(sectionId) {
  return state.data.articles.filter(
    (a) => a.countryId === "brasil" && a.brazilSection === sectionId
  );
}

function filterArticles(articles) {
  let list = articles;
  if (state.category !== "Todas") {
    list = list.filter((a) => a.category === state.category);
  }
  if (state.search.trim()) {
    const q = normalize(state.search.trim());
    list = list.filter((a) => {
      const country = findCountry(a.countryId);
      const brazilSecLabel = a.brazilSection ? BRAZIL_SECTION_LABELS[a.brazilSection] || "" : "";
      const haystack = normalize(
        [
          a.title,
          a.summary,
          a.whyItMatters,
          a.category,
          a.source,
          a.city || "",
          brazilSecLabel,
          country?.name || "",
          country?.continent?.name || "",
          ...(a.keyPoints || [])
        ].join(" ")
      );
      return haystack.includes(q);
    });
  }
  return list;
}

function renderSidebar() {
  if (!state.data) return;

  const featuredCount = state.data.articles.filter((a) => a.featured || a.lead).length;
  els.capaCount.textContent = String(featuredCount);
  els.navCapa.classList.toggle("active", state.route.type === "capa" && !state.search.trim());

  const html = state.data.continents
    .map((continent) => {
      const continentArticles = getArticlesByContinent(continent.id);
      const isOpen = state.openContinents.has(continent.id);
      const isContinentActive = state.route.type === "continent" && state.route.id === continent.id;

      const countriesHtml = continent.countries
        .map((country) => {
          const count = getArticlesByCountry(country.id).length;
          const isCountryActive = state.route.type === "country" && state.route.id === country.id;
          return `
            <button
              class="country-btn ${isCountryActive ? "active" : ""}"
              data-country="${escapeHtml(country.id)}"
              type="button"
            >
              <span class="country-btn-left">
                <span class="country-flag" aria-hidden="true">${escapeHtml(country.flag)}</span>
                <span>${escapeHtml(country.name)}</span>
              </span>
              <span class="count-pill">${count}</span>
            </button>
          `;
        })
        .join("");

      return `
        <div class="continent-group ${isOpen ? "open" : ""}" data-continent-group="${escapeHtml(continent.id)}">
          <div class="continent-row">
            <button
              class="chevron-btn"
              data-toggle-continent="${escapeHtml(continent.id)}"
              type="button"
              aria-label="Expandir ${escapeHtml(continent.name)}"
            >▸</button>
            <button
              class="continent-btn ${isContinentActive ? "active" : ""}"
              data-continent="${escapeHtml(continent.id)}"
              type="button"
            >
              <span class="continent-btn-left">
                <span>${escapeHtml(continent.name)}</span>
                ${continent.coverage === "all" ? '<span class="continent-tag">todos</span>' : ""}
              </span>
              <span class="count-pill">${continentArticles.length}</span>
            </button>
          </div>
          <div class="country-list">${countriesHtml}</div>
        </div>
      `;
    })
    .join("");

  els.continentTree.innerHTML = html;
}

function categoryClass(category) {
  return normalize(category).includes("geopolit") ? "cat-geopolitica" : "";
}

function renderNewsCard(article, { showBrazilSection = false } = {}) {
  const country = findCountry(article.countryId);
  const brLabel = article.brazilSection ? BRAZIL_SECTION_LABELS[article.brazilSection] : "";
  const locationChip =
    showBrazilSection && article.city
      ? `<span class="country-chip">📍 ${escapeHtml(article.city)}</span>`
      : showBrazilSection && brLabel
        ? `<span class="section-chip">${escapeHtml(brLabel)}</span>`
        : `<span class="country-chip">${escapeHtml(country?.flag || "🌐")} ${escapeHtml(country?.name || "")}</span>`;

  return `
    <article class="news-card" data-article-id="${escapeHtml(article.id)}" tabindex="0" role="button">
      <div class="card-meta">
        <div class="meta-left">
          ${locationChip}
          <span class="category-chip ${categoryClass(article.category)}">${escapeHtml(article.category)}</span>
        </div>
      </div>
      <h3 class="card-headline">${escapeHtml(article.title)}</h3>
      <p class="card-summary">${escapeHtml(article.summary)}</p>
      <div class="card-footer">
        <span>${escapeHtml(article.source)} · ${escapeHtml(article.date)}</span>
        <span class="read-more">Ler contexto →</span>
      </div>
    </article>
  `;
}

function renderCategoryBar(articles) {
  const categories = ["Todas", ...new Set(articles.map((a) => a.category))];
  return `
    <div class="filter-bar" role="tablist" aria-label="Filtrar por editoria">
      ${categories
        .map(
          (cat) => `
          <button
            type="button"
            class="filter-pill ${state.category === cat ? "active" : ""}"
            data-category="${escapeHtml(cat)}"
          >${escapeHtml(cat)}</button>
        `
        )
        .join("")}
    </div>
  `;
}

function renderCapa() {
  const allArticles = state.data.articles;
  const featured = allArticles.filter((a) => a.featured || a.lead);
  const lead = allArticles.find((a) => a.lead) || featured[0];
  const secondary = featured.filter((a) => a.id !== lead?.id).slice(0, 4);
  const moreFeatured = featured.filter(
    (a) => a.id !== lead?.id && !secondary.some((s) => s.id === a.id)
  );

  const leadCountry = lead ? findCountry(lead.countryId) : null;

  const continentCards = state.data.continents
    .map((continent) => {
      const items = getArticlesByContinent(continent.id);
      const topItems = [
        ...items.filter((a) => a.featured || a.lead),
        ...items.filter((a) => !a.featured && !a.lead)
      ].slice(0, 3);

      return `
        <section class="continent-digest-card">
          <div class="continent-digest-header">
            <h3 class="continent-digest-title" data-go-continent="${escapeHtml(continent.id)}">${escapeHtml(continent.name)}</h3>
            <button class="section-link" data-go-continent="${escapeHtml(continent.id)}" type="button">
              Ver ${items.length} →
            </button>
          </div>
          <ul class="digest-list">
            ${topItems
              .map((item) => {
                const c = findCountry(item.countryId);
                return `
                  <li class="digest-item" data-article-id="${escapeHtml(item.id)}" tabindex="0" role="button">
                    <span class="digest-country">${escapeHtml(c?.flag || "")} ${escapeHtml(c?.name || "")}</span>
                    <span class="digest-headline">${escapeHtml(item.title)}</span>
                  </li>
                `;
              })
              .join("")}
          </ul>
        </section>
      `;
    })
    .join("");

  els.mainContent.innerHTML = `
    <section class="page-header">
      <div class="breadcrumb"><span>CAPA · EDIÇÃO DO DIA</span></div>
      <div class="page-title-row">
        <h1 class="page-title">Principais notícias do mundo</h1>
      </div>
      <p class="page-subtitle">${escapeHtml(state.data.editionSummary)}</p>
    </section>

    ${
      lead
        ? `
      <section class="capa-top-grid">
        <article class="lead-card" data-article-id="${escapeHtml(lead.id)}" tabindex="0" role="button">
          <div class="card-meta">
            <div class="meta-left">
              <span class="live-badge">MANCHETE PRINCIPAL</span>
              <span class="country-chip">${escapeHtml(leadCountry?.flag || "")} ${escapeHtml(leadCountry?.name || "")}</span>
              <span class="category-chip ${categoryClass(lead.category)}">${escapeHtml(lead.category)}</span>
            </div>
          </div>
          <h2 class="card-headline">${escapeHtml(lead.title)}</h2>
          <p class="card-summary">${escapeHtml(lead.summary)}</p>
          ${
            lead.keyPoints?.length
              ? `<ul class="lead-points">${lead.keyPoints
                  .map((p) => `<li>${escapeHtml(p)}</li>`)
                  .join("")}</ul>`
              : ""
          }
          ${
            lead.whyItMatters
              ? `<div class="lead-why"><strong>Por que importa:</strong> ${escapeHtml(lead.whyItMatters)}</div>`
              : ""
          }
          <div class="card-footer">
            <span>Fonte: ${escapeHtml(lead.source)} · ${escapeHtml(lead.date)}</span>
            <span class="read-more">Abrir cobertura completa →</span>
          </div>
        </article>

        <div class="side-highlights">
          ${secondary
            .map((item) => {
              const c = findCountry(item.countryId);
              return `
                <article class="compact-card" data-article-id="${escapeHtml(item.id)}" tabindex="0" role="button">
                  <div class="meta-left">
                    <span class="country-chip">${escapeHtml(c?.flag || "")} ${escapeHtml(c?.name || "")}</span>
                    <span class="category-chip ${categoryClass(item.category)}">${escapeHtml(item.category)}</span>
                  </div>
                  <h3 class="card-headline">${escapeHtml(item.title)}</h3>
                  <p class="card-summary">${escapeHtml(item.summary)}</p>
                </article>
              `;
            })
            .join("")}
        </div>
      </section>
    `
        : ""
    }

    <section>
      <div class="section-heading-row">
        <h2 class="section-heading">Giro pelos Continentes</h2>
      </div>
      <div class="continent-overview-grid">${continentCards}</div>
    </section>

    ${
      moreFeatured.length
        ? `
      <section>
        <div class="section-heading-row">
          <h2 class="section-heading">Outros destaques da capa</h2>
        </div>
        <div class="news-grid">${moreFeatured.map((a) => renderNewsCard(a)).join("")}</div>
      </section>
    `
        : ""
    }
  `;
}

function renderContinent(continentId) {
  const continent = findContinent(continentId);
  if (!continent) {
    renderCapa();
    return;
  }

  const allInContinent = getArticlesByContinent(continent.id);
  const filtered = filterArticles(allInContinent);

  const countryPills = continent.countries
    .map((c) => {
      const count = getArticlesByCountry(c.id).length;
      return `
        <button class="filter-pill" data-go-country="${escapeHtml(c.id)}" type="button">
          ${escapeHtml(c.flag)} ${escapeHtml(c.name)} (${count})
        </button>
      `;
    })
    .join("");

  els.mainContent.innerHTML = `
    <section class="page-header">
      <div class="breadcrumb">
        <button type="button" data-go-capa>CAPA</button>
        <span>/</span>
        <span>${escapeHtml(continent.name)}</span>
      </div>
      <div class="page-title-row">
        <h1 class="page-title">${escapeHtml(continent.name)}</h1>
      </div>
      <p class="page-subtitle">${escapeHtml(continent.description)}</p>
    </section>

    <div class="section-heading-row">
      <h2 class="section-heading">Países monitorados (${continent.countries.length})</h2>
    </div>
    <div class="filter-bar">${countryPills}</div>

    ${renderCategoryBar(allInContinent)}

    ${
      filtered.length
        ? `<div class="news-grid">${filtered.map((a) => renderNewsCard(a)).join("")}</div>`
        : `<div class="empty-state">Nenhuma notícia encontrada para esse filtro.</div>`
    }
  `;
}

function renderBrazilGuideContent(section) {
  const guide = section.guide;
  if (!guide) return "";

  const q = normalize(state.guideSearch.trim());

  const leadershipHtml = (guide.leadership || [])
    .map(
      (person) => `
      <article class="leader-card">
        <span class="leader-role">${escapeHtml(person.role)}</span>
        <h3 class="leader-name">${escapeHtml(person.name)}</h3>
        <div class="leader-badges">
          <span class="category-chip">${escapeHtml(person.party)}</span>
          ${person.badge ? `<span class="status-chip">${escapeHtml(person.badge)}</span>` : ""}
        </div>
        <p class="leader-desc">${escapeHtml(person.details)}</p>
      </article>
    `
    )
    .join("");

  const totalRosterItems = (guide.groups || []).reduce((acc, g) => acc + g.items.length, 0);

  const groupsHtml = (guide.groups || [])
    .map((group) => {
      const items = group.items.filter((item) => {
        if (!q) return true;
        return normalize(
          `${group.title} ${item.office} ${item.name} ${item.party} ${item.status} ${item.roleDesc}`
        ).includes(q);
      });
      if (!items.length) return "";
      return `
        <section class="roster-group">
          <div class="section-heading-row">
            <h3 class="section-heading">${escapeHtml(group.title)} (${items.length})</h3>
          </div>
          <div class="roster-grid">
            ${items
              .map(
                (item) => `
              <article class="roster-card">
                <div class="roster-top">
                  <span class="roster-office">${escapeHtml(item.office)}</span>
                  <span class="category-chip">${escapeHtml(item.party)}</span>
                </div>
                <div class="roster-name">${escapeHtml(item.name)}</div>
                <div class="roster-status">${escapeHtml(item.status)}</div>
                <p class="roster-desc">${escapeHtml(item.roleDesc)}</p>
              </article>
            `
              )
              .join("")}
          </div>
        </section>
      `;
    })
    .filter(Boolean)
    .join("");

  const conceptsHtml = (guide.concepts || []).length
    ? `
      <section class="concepts-block">
        <div class="section-heading-row">
          <h3 class="section-heading">Para entender na prática</h3>
        </div>
        <div class="concepts-grid">
          ${guide.concepts
            .map(
              (c) => `
            <article class="concept-card">
              <h4>${escapeHtml(c.term)}</h4>
              <p>${escapeHtml(c.desc)}</p>
            </article>
          `
            )
            .join("")}
        </div>
      </section>
    `
    : "";

  return `
    <div class="study-guide">
      <section class="guide-intro-card">
        <div class="guide-intro-label">GUIA DE ESTUDO · ${escapeHtml(section.label.toUpperCase())}</div>
        <p class="guide-intro-text">${escapeHtml(guide.intro)}</p>
        ${
          state.brasilInfo?.transitionNote
            ? `<p class="guide-transition-note">${escapeHtml(state.brasilInfo.transitionNote)}</p>`
            : ""
        }
      </section>

      ${
        leadershipHtml
          ? `
        <section>
          <div class="section-heading-row">
            <h3 class="section-heading">Cúpula e lideranças principais</h3>
          </div>
          <div class="leader-grid">${leadershipHtml}</div>
        </section>
      `
          : ""
      }

      ${
        totalRosterItems > 5
          ? `
        <div class="guide-search-row">
          <label for="guideSearchInput" class="sr-only">Filtrar pastas, ministros ou órgãos</label>
          <input
            type="search"
            id="guideSearchInput"
            class="guide-search-input"
            placeholder="Filtrar pasta, ministro, tribunal ou função..."
            value="${escapeHtml(state.guideSearch)}"
            autocomplete="off"
          />
        </div>
      `
          : ""
      }

      ${
        groupsHtml ||
        `<div class="empty-state">Nenhum cargo ou nome encontrado para “${escapeHtml(state.guideSearch)}”.</div>`
      }

      ${conceptsHtml}
    </div>
  `;
}

function renderBrazilHub(country) {
  const allBrazil = getArticlesByCountry("brasil");
  const sections = state.brasilInfo?.sections || [];
  const activeSub = state.route.sub;
  const activeSection = sections.find((s) => s.id === activeSub) || null;
  const activeView = activeSection?.hasGuide ? state.route.view : "noticias";

  const topTabsHtml = `
    <nav class="brazil-topnav" aria-label="Editorias do Brasil">
      <button
        type="button"
        class="brazil-tab ${!activeSection ? "active" : ""}"
        data-br-tab=""
      >
        <span>Visão Geral</span>
        <span class="tab-count">${allBrazil.length}</span>
      </button>
      ${sections
        .map((sec) => {
          const count = getBrazilArticlesBySection(sec.id).length;
          const isActive = activeSection?.id === sec.id;
          return `
            <button
              type="button"
              class="brazil-tab ${isActive ? "active" : ""}"
              data-br-tab="${escapeHtml(sec.id)}"
            >
              <span>${escapeHtml(sec.label)}</span>
              <span class="tab-count">${count}</span>
            </button>
          `;
        })
        .join("")}
    </nav>
  `;

  let bodyHtml = "";

  if (!activeSection) {
    // Visão Geral do Brasil: cards rápidos para cada Poder + POA + feed completo
    const quickStudyCards = sections
      .filter((s) => s.hasGuide)
      .map((sec) => {
        const leaders = (sec.guide?.leadership || [])
          .slice(0, 2)
          .map((l) => `${l.name} (${l.role.split(" ")[0]})`)
          .join(" · ");
        const newsCount = getBrazilArticlesBySection(sec.id).length;
        return `
          <article class="power-overview-card">
            <div class="power-overview-top">
              <h3>${escapeHtml(sec.label)}</h3>
              <span class="count-pill">${newsCount} notícias</span>
            </div>
            <p class="power-overview-sub">${escapeHtml(sec.subtitle)}</p>
            <p class="power-overview-leaders">${escapeHtml(leaders)}</p>
            <div class="power-overview-actions">
              <button type="button" class="mini-btn" data-br-jump="${escapeHtml(sec.id)}" data-br-view="noticias">
                Ver notícias
              </button>
              <button type="button" class="mini-btn mini-btn-accent" data-br-jump="${escapeHtml(sec.id)}" data-br-view="informacoes">
                Informações gerais →
              </button>
            </div>
          </article>
        `;
      })
      .join("");

    const filtered = filterArticles(allBrazil);
    bodyHtml = `
      <section class="power-overview-section">
        <div class="section-heading-row">
          <h2 class="section-heading">Mapa de estudo · Três Poderes e Porto Alegre</h2>
        </div>
        <div class="power-overview-grid">${quickStudyCards}</div>
      </section>

      <section>
        <div class="section-heading-row">
          <h2 class="section-heading">Todas as notícias do Brasil (${allBrazil.length})</h2>
        </div>
        ${renderCategoryBar(allBrazil)}
        ${
          filtered.length
            ? `<div class="news-grid">${filtered.map((a) => renderNewsCard(a, { showBrazilSection: true })).join("")}</div>`
            : `<div class="empty-state">Nenhuma notícia encontrada para esse filtro.</div>`
        }
      </section>
    `;
  } else {
    const sectionNews = getBrazilArticlesBySection(activeSection.id);

    const subMenuHtml = activeSection.hasGuide
      ? `
        <div class="subview-bar" role="tablist" aria-label="Modo de visualização">
          <button
            type="button"
            class="subview-btn ${activeView === "noticias" ? "active" : ""}"
            data-br-view-switch="noticias"
          >
            Notícias <span class="tab-count">${sectionNews.length}</span>
          </button>
          <button
            type="button"
            class="subview-btn ${activeView === "informacoes" ? "active" : ""}"
            data-br-view-switch="informacoes"
          >
            Informações Gerais <span class="study-badge">Guia</span>
          </button>
        </div>
      `
      : "";

    if (activeView === "informacoes" && activeSection.hasGuide) {
      bodyHtml = `
        <div class="section-intro-strip">
          <h2 class="subpage-title">${escapeHtml(activeSection.label)}</h2>
          <p class="subpage-desc">${escapeHtml(activeSection.subtitle)}</p>
        </div>
        ${subMenuHtml}
        ${renderBrazilGuideContent(activeSection)}
      `;
    } else {
      const filtered = filterArticles(sectionNews);
      bodyHtml = `
        <div class="section-intro-strip">
          <h2 class="subpage-title">${escapeHtml(activeSection.label)}</h2>
          <p class="subpage-desc">${escapeHtml(activeSection.subtitle)}</p>
        </div>
        ${subMenuHtml}
        ${sectionNews.length > 1 ? renderCategoryBar(sectionNews) : ""}
        ${
          filtered.length
            ? `<div class="news-grid">${filtered.map((a) => renderNewsCard(a, { showBrazilSection: true })).join("")}</div>`
            : `<div class="empty-state">Nenhuma notícia nesta seção para o filtro selecionado.</div>`
        }
      `;
    }
  }

  els.mainContent.innerHTML = `
    <section class="page-header brazil-header">
      <div class="breadcrumb">
        <button type="button" data-go-capa>CAPA</button>
        <span>/</span>
        <button type="button" data-go-continent="${escapeHtml(country.continent.id)}">${escapeHtml(country.continent.name)}</button>
        <span>/</span>
        ${
          activeSection
            ? `<button type="button" data-br-tab="">Brasil</button><span>/</span><span>${escapeHtml(activeSection.label)}</span>`
            : `<span>Brasil</span>`
        }
      </div>
      <div class="page-title-row">
        <h1 class="page-title">${escapeHtml(country.flag)} Brasil — Estudo & Notícias</h1>
      </div>
      <p class="page-subtitle">Acompanhe os Três Poderes, quem ocupa cada cargo-chave, Porto Alegre e outras cidades brasileiras.</p>
    </section>

    ${topTabsHtml}
    ${bodyHtml}
  `;

  const guideInput = document.getElementById("guideSearchInput");
  if (guideInput) {
    guideInput.addEventListener("input", (e) => {
      const pos = e.target.selectionStart;
      state.guideSearch = e.target.value;
      renderBrazilHub(country);
      const nextInput = document.getElementById("guideSearchInput");
      if (nextInput) {
        nextInput.focus();
        if (pos !== null) nextInput.setSelectionRange(pos, pos);
      }
    });
  }
}

function renderCountryPolitics(country, profile) {
  const leadersHtml = (profile.leaders || [])
    .map(
      (l) => `
      <article class="leader-card">
        <span class="leader-role">${escapeHtml(l.role)}</span>
        <h3 class="leader-name">${escapeHtml(l.name)}</h3>
        <div class="leader-badges">
          <span class="category-chip">${escapeHtml(l.party)}</span>
          ${l.since ? `<span class="status-chip">${escapeHtml(l.since)}</span>` : ""}
        </div>
        <p class="leader-desc">${escapeHtml(l.details)}</p>
      </article>
    `
    )
    .join("");

  return `
    <div class="study-guide">
      <section class="guide-intro-card">
        <div class="guide-intro-label">ESTRUTURA POLÍTICA · ${escapeHtml(country.name.toUpperCase())}</div>
        <div class="politics-pills">
          <span class="politics-pill"><strong>Sistema:</strong> ${escapeHtml(profile.system)}</span>
          <span class="politics-pill tone-${escapeHtml(profile.alignmentTone || "center")}">
            <strong>Alinhamento:</strong> ${escapeHtml(profile.alignment)}
          </span>
        </div>
        <p class="guide-intro-text">${escapeHtml(profile.summary)}</p>
        <p class="guide-transition-note">Referência política atualizada em ${escapeHtml(state.worldPolitics?.updatedAt || "30/12/2026")}.</p>
      </section>

      <section>
        <div class="section-heading-row">
          <h3 class="section-heading">Chefes de Estado, Governo e Lideranças</h3>
        </div>
        <div class="leader-grid">${leadersHtml}</div>
      </section>

      <section class="context-three-grid">
        <article class="context-info-card">
          <span class="roster-office">Legislativo e equilíbrio de poder</span>
          <p>${escapeHtml(profile.legislature)}</p>
        </article>
        <article class="context-info-card">
          <span class="roster-office">Política externa e relação com o Brasil</span>
          <p>${escapeHtml(profile.foreignPolicy)}</p>
        </article>
        <article class="context-info-card">
          <span class="roster-office">O que observar em 2027</span>
          <p>${escapeHtml(profile.watchIn2027)}</p>
        </article>
      </section>
    </div>
  `;
}

function renderCountryDossierTab(country, dossierTab) {
  const metricsHtml = dossierTab.metrics?.length
    ? `
      <section>
        <div class="section-heading-row">
          <h3 class="section-heading">Raio-X Econômico Atual (Fim de 2026)</h3>
        </div>
        <div class="metrics-grid">
          ${dossierTab.metrics
            .map(
              (m) => `
            <article class="metric-card">
              <span class="metric-label">${escapeHtml(m.label)}</span>
              <div class="metric-value">${escapeHtml(m.value)}</div>
              <p class="metric-detail">${escapeHtml(m.detail)}</p>
            </article>
          `
            )
            .join("")}
        </div>
      </section>
    `
    : "";

  const timelineHtml = dossierTab.timeline?.length
    ? `
      <section>
        <div class="section-heading-row">
          <h3 class="section-heading">Linha do Tempo Histórica</h3>
        </div>
        <div class="timeline-list">
          ${dossierTab.timeline
            .map(
              (item) => `
            <article class="timeline-item">
              <span class="timeline-dot" aria-hidden="true"></span>
              <div class="timeline-card">
                <span class="timeline-period">${escapeHtml(item.period)}</span>
                <h4 class="timeline-title">${escapeHtml(item.title)}</h4>
                <p class="timeline-desc">${escapeHtml(item.desc)}</p>
              </div>
            </article>
          `
            )
            .join("")}
        </div>
      </section>
    `
    : "";

  const controversiesHtml = dossierTab.controversies?.length
    ? `
      <section>
        <div class="section-heading-row">
          <h3 class="section-heading">Principais Polêmicas e Embates (${dossierTab.controversies.length})</h3>
        </div>
        <div class="controversy-list">
          ${dossierTab.controversies
            .map(
              (c) => `
            <article class="controversy-card">
              <div class="controversy-header">
                <h4 class="controversy-title">${escapeHtml(c.title)}</h4>
                <span class="status-chip">${escapeHtml(c.period)}</span>
              </div>
              <p class="controversy-fact">${escapeHtml(c.whatHappened)}</p>
              <div class="controversy-sides">
                <div class="side-box side-criticism">
                  <span class="side-label">Críticas / Oposição</span>
                  <p>${escapeHtml(c.criticism)}</p>
                </div>
                <div class="side-box side-defense">
                  <span class="side-label">Defesa do Governo / Aliados</span>
                  <p>${escapeHtml(c.defense)}</p>
                </div>
              </div>
            </article>
          `
            )
            .join("")}
        </div>
      </section>
    `
    : "";

  return `
    <div class="study-guide">
      <section class="guide-intro-card">
        <div class="guide-intro-label">DOSSIÊ · ${escapeHtml(country.name.toUpperCase())} — ${escapeHtml(dossierTab.label.toUpperCase())}</div>
        <p class="guide-intro-text">${escapeHtml(dossierTab.intro)}</p>
      </section>
      ${metricsHtml}
      ${timelineHtml}
      ${controversiesHtml}
    </div>
  `;
}

function renderCountry(countryId) {
  const country = findCountry(countryId);
  if (!country) {
    renderCapa();
    return;
  }

  if (country.id === "brasil" && state.brasilInfo) {
    renderBrazilHub(country);
    return;
  }

  const allInCountry = getArticlesByCountry(country.id);
  const profile = state.worldPolitics?.countries?.[country.id] || null;
  const dossierTabs = profile?.dossierTabs || [];
  const activeSub = state.route.sub;
  const activeDossier = dossierTabs.find((t) => t.id === activeSub) || null;
  const isPolitics = activeSub === "politica" && Boolean(profile);

  const tabsHtml = profile
    ? `
      <nav class="brazil-topnav" aria-label="Seções de ${escapeHtml(country.name)}">
        <button
          type="button"
          class="brazil-tab ${!isPolitics && !activeDossier ? "active" : ""}"
          data-country-tab=""
          data-country-id="${escapeHtml(country.id)}"
        >
          <span>Notícias</span>
          <span class="tab-count">${allInCountry.length}</span>
        </button>
        <button
          type="button"
          class="brazil-tab ${isPolitics ? "active" : ""}"
          data-country-tab="politica"
          data-country-id="${escapeHtml(country.id)}"
        >
          <span>Estrutura Política</span>
          <span class="study-badge">Guia</span>
        </button>
        ${dossierTabs
          .map(
            (t) => `
          <button
            type="button"
            class="brazil-tab ${activeDossier?.id === t.id ? "active" : ""}"
            data-country-tab="${escapeHtml(t.id)}"
            data-country-id="${escapeHtml(country.id)}"
          >
            <span>${escapeHtml(t.label)}</span>
            <span class="study-badge">${escapeHtml(t.badge || "Dossiê")}</span>
          </button>
        `
          )
          .join("")}
      </nav>
    `
    : "";

  let contentHtml = "";
  if (isPolitics) {
    contentHtml = renderCountryPolitics(country, profile);
  } else if (activeDossier) {
    contentHtml = renderCountryDossierTab(country, activeDossier);
  } else {
    const filtered = filterArticles(allInCountry);
    contentHtml = `
      ${allInCountry.length > 1 ? renderCategoryBar(allInCountry) : ""}
      ${
        filtered.length
          ? `<div class="news-grid">${filtered.map((a) => renderNewsCard(a)).join("")}</div>`
          : `<div class="empty-state">Nenhuma notícia encontrada para esse filtro.</div>`
      }
    `;
  }

  const subtitleText = profile
    ? `${profile.system} · ${profile.alignment}`
    : `${allInCountry.length} ${allInCountry.length === 1 ? "notícia selecionada" : "notícias selecionadas"} na edição de ${state.data.dateLabel}.`;

  els.mainContent.innerHTML = `
    <section class="page-header ${profile ? "brazil-header" : ""}">
      <div class="breadcrumb">
        <button type="button" data-go-capa>CAPA</button>
        <span>/</span>
        <button type="button" data-go-continent="${escapeHtml(country.continent.id)}">${escapeHtml(country.continent.name)}</button>
        <span>/</span>
        ${
          isPolitics || activeDossier
            ? `<button type="button" data-country-tab="" data-country-id="${escapeHtml(country.id)}">${escapeHtml(country.name)}</button><span>/</span><span>${escapeHtml(isPolitics ? "Estrutura Política" : activeDossier.label)}</span>`
            : `<span>${escapeHtml(country.name)}</span>`
        }
      </div>
      <div class="page-title-row">
        <h1 class="page-title">${escapeHtml(country.flag)} ${escapeHtml(country.name)}</h1>
      </div>
      <p class="page-subtitle">${escapeHtml(subtitleText)}</p>
    </section>

    ${tabsHtml}
    ${contentHtml}
  `;
}

function renderSearchResults() {
  const matches = filterArticles(state.data.articles);
  els.mainContent.innerHTML = `
    <section class="page-header">
      <div class="breadcrumb">
        <button type="button" id="clearSearchBtn">LIMPAR BUSCA</button>
        <span>/</span>
        <span>PESQUISA</span>
      </div>
      <div class="page-title-row">
        <h1 class="page-title">Resultados para “${escapeHtml(state.search)}”</h1>
      </div>
      <p class="page-subtitle">${matches.length} ${matches.length === 1 ? "notícia encontrada" : "notícias encontradas"} em toda a edição.</p>
    </section>

    ${
      matches.length
        ? `<div class="news-grid">${matches.map((a) => renderNewsCard(a)).join("")}</div>`
        : `<div class="empty-state">Nenhuma notícia bateu com “${escapeHtml(state.search)}”. Tente outro país ou termo.</div>`
    }
  `;

  document.getElementById("clearSearchBtn")?.addEventListener("click", () => {
    state.search = "";
    els.searchInput.value = "";
    render();
  });
}

function openArticleModal(articleId) {
  const article = state.data?.articles.find((a) => a.id === articleId);
  if (!article) return;

  const country = findCountry(article.countryId);
  const brLabel = article.brazilSection ? BRAZIL_SECTION_LABELS[article.brazilSection] : "";
  els.modalKicker.innerHTML = `
    <span class="country-chip">${escapeHtml(country?.flag || "")} ${escapeHtml(country?.name || "")}</span>
    ${brLabel ? `<span class="section-chip">${escapeHtml(brLabel)}</span>` : ""}
    ${article.city ? `<span class="category-chip">📍 ${escapeHtml(article.city)}</span>` : ""}
    <span class="category-chip ${categoryClass(article.category)}">${escapeHtml(article.category)}</span>
  `;

  const pointsHtml = article.keyPoints?.length
    ? `
      <div class="modal-section">
        <h3>Pontos-chave</h3>
        <ul>
          ${article.keyPoints.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}
        </ul>
      </div>
    `
    : "";

  const whyHtml = article.whyItMatters
    ? `
      <div class="modal-section">
        <h3>Por que importa</h3>
        <p>${escapeHtml(article.whyItMatters)}</p>
      </div>
    `
    : "";

  els.modalBody.innerHTML = `
    <h2 class="modal-title" id="modalTitle">${escapeHtml(article.title)}</h2>
    <p class="modal-lead">${escapeHtml(article.summary)}</p>
    ${pointsHtml}
    ${whyHtml}
    <div class="modal-meta-footer">
      <span>Fonte: ${escapeHtml(article.source)}</span>
      <span>Data: ${escapeHtml(article.date)}</span>
    </div>
  `;

  els.articleModal.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeArticleModal() {
  els.articleModal.hidden = true;
  document.body.style.overflow = "";
}

function render() {
  if (!state.data) return;
  renderSidebar();

  if (state.search.trim()) {
    renderSearchResults();
  } else if (state.route.type === "continent") {
    renderContinent(state.route.id);
  } else if (state.route.type === "country") {
    renderCountry(state.route.id);
  } else {
    renderCapa();
  }
}

async function loadEdition(editionId) {
  els.mainContent.innerHTML = '<div class="loading-state">Carregando edição...</div>';
  const edition = state.editions.find((e) => e.id === editionId) || state.editions[0];
  if (!edition) return;

  const res = await fetch(`./data/${edition.file}`);
  if (!res.ok) throw new Error(`Não foi possível carregar ${edition.file}`);
  state.data = await res.json();
  state.currentEditionId = edition.id;
  els.editionSelect.value = edition.id;

  const totalCountries = state.data.continents.reduce((sum, c) => sum + c.countries.length, 0);
  els.editionDateLabel.textContent = state.data.dateLabel;
  els.topbarStats.textContent = `${state.data.articles.length} notícias · ${totalCountries} países`;
  els.footerUpdated.textContent = `Última atualização: ${state.data.updatedAt}`;

  render();
}

function bindEvents() {
  els.openSidebarBtn.addEventListener("click", () => toggleSidebar(true));
  els.closeSidebarBtn.addEventListener("click", () => toggleSidebar(false));
  els.sidebarBackdrop.addEventListener("click", () => toggleSidebar(false));

  els.navCapa.addEventListener("click", () => {
    state.search = "";
    els.searchInput.value = "";
    navigateTo("capa");
  });

  els.continentTree.addEventListener("click", (e) => {
    const toggleBtn = e.target.closest("[data-toggle-continent]");
    if (toggleBtn) {
      const id = toggleBtn.dataset.toggleContinent;
      if (state.openContinents.has(id)) state.openContinents.delete(id);
      else state.openContinents.add(id);
      renderSidebar();
      return;
    }

    const continentBtn = e.target.closest("[data-continent]");
    if (continentBtn) {
      state.search = "";
      els.searchInput.value = "";
      navigateTo("continent", continentBtn.dataset.continent);
      return;
    }

    const countryBtn = e.target.closest("[data-country]");
    if (countryBtn) {
      state.search = "";
      els.searchInput.value = "";
      navigateTo("country", countryBtn.dataset.country);
    }
  });

  els.mainContent.addEventListener("click", (e) => {
    const goCapa = e.target.closest("[data-go-capa]");
    if (goCapa) {
      navigateTo("capa");
      return;
    }

    const goContinent = e.target.closest("[data-go-continent]");
    if (goContinent) {
      navigateTo("continent", goContinent.dataset.goContinent);
      return;
    }

    const goCountry = e.target.closest("[data-go-country]");
    if (goCountry) {
      navigateTo("country", goCountry.dataset.goCountry);
      return;
    }

    const brTab = e.target.closest("[data-br-tab]");
    if (brTab) {
      const sec = brTab.dataset.brTab || null;
      navigateTo("country", "brasil", sec, "noticias");
      return;
    }

    const brJump = e.target.closest("[data-br-jump]");
    if (brJump) {
      navigateTo("country", "brasil", brJump.dataset.brJump, brJump.dataset.brView || "noticias");
      return;
    }

    const brViewSwitch = e.target.closest("[data-br-view-switch]");
    if (brViewSwitch && state.route.id === "brasil" && state.route.sub) {
      navigateTo("country", "brasil", state.route.sub, brViewSwitch.dataset.brViewSwitch);
      return;
    }

    const countryTab = e.target.closest("[data-country-tab]");
    if (countryTab) {
      const cid = countryTab.dataset.countryId || state.route.id;
      const tab = countryTab.dataset.countryTab || null;
      navigateTo("country", cid, tab);
      return;
    }

    const catBtn = e.target.closest("[data-category]");
    if (catBtn) {
      state.category = catBtn.dataset.category;
      render();
      return;
    }

    const articleEl = e.target.closest("[data-article-id]");
    if (articleEl) {
      openArticleModal(articleEl.dataset.articleId);
    }
  });

  els.mainContent.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      const articleEl = e.target.closest("[data-article-id]");
      if (articleEl) {
        e.preventDefault();
        openArticleModal(articleEl.dataset.articleId);
      }
    }
  });

  els.searchInput.addEventListener("input", (e) => {
    state.search = e.target.value;
    render();
  });

  els.editionSelect.addEventListener("change", (e) => {
    loadEdition(e.target.value).catch(showLoadError);
  });

  els.closeModalBtn.addEventListener("click", closeArticleModal);
  els.articleModal.addEventListener("click", (e) => {
    if (e.target === els.articleModal) closeArticleModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!els.articleModal.hidden) closeArticleModal();
      else toggleSidebar(false);
    }
  });

  window.addEventListener("hashchange", () => {
    state.route = parseHash();
    state.category = "Todas";
    state.guideSearch = "";
    if (state.route.type === "continent") state.openContinents.add(state.route.id);
    if (state.route.type === "country") {
      const parent = findContinentByCountry(state.route.id);
      if (parent) state.openContinents.add(parent.id);
    }
    render();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
}

function showLoadError(err) {
  console.error(err);
  els.mainContent.innerHTML = `<div class="empty-state">Erro ao carregar os dados da edição: ${escapeHtml(err.message)}</div>`;
}

async function bootstrap() {
  initTheme();
  bindEvents();
  state.route = parseHash();

  try {
    const [edRes, brRes, polRes] = await Promise.all([
      fetch("./data/editions.json"),
      fetch("./data/brasil-info.json"),
      fetch("./data/paises-politica.json")
    ]);
    if (!edRes.ok) throw new Error("Arquivo editions.json não encontrado.");
    const manifest = await edRes.json();
    state.editions = manifest.editions || [];

    if (brRes.ok) {
      state.brasilInfo = await brRes.json();
    }
    if (polRes.ok) {
      state.worldPolitics = await polRes.json();
    }

    els.editionSelect.innerHTML = state.editions
      .map((ed) => `<option value="${escapeHtml(ed.id)}">${escapeHtml(ed.shortLabel)}</option>`)
      .join("");

    if (state.editions.length > 0) {
      await loadEdition(state.editions[0].id);
    }
  } catch (err) {
    showLoadError(err);
  }
}

bootstrap();
