const summaryUrl = "data/pol3179-lecture-summary.txt";
const importantTerms = ["⚠️", "ข้อสอบ", "สอบ", "คะแนน", "อ่าน", "จำ", "American Experiment"];

const state = {
  paragraphs: [],
  query: "",
  filter: "all",
};

const el = {
  content: document.querySelector("#summaryContent"),
  status: document.querySelector("#resultStatus"),
  search: document.querySelector("#searchInput"),
  filters: document.querySelectorAll(".filter-button"),
  toc: document.querySelector("#toc"),
  paragraphCount: document.querySelector("#paragraphCount"),
  warningCount: document.querySelector("#warningCount"),
  readTime: document.querySelector("#readTime"),
  themeToggle: document.querySelector("#themeToggle"),
};

init();

async function init() {
  restoreTheme();
  bindEvents();

  try {
    const response = await fetch(summaryUrl);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const text = await response.text();
    state.paragraphs = parseParagraphs(text);
    renderStats();
    renderToc();
    render();
  } catch (error) {
    el.status.textContent = "โหลดสรุปไม่สำเร็จ";
    el.content.innerHTML = `<p class="empty-state">ไม่พบไฟล์สรุป: ${summaryUrl}</p>`;
    console.error(error);
  }
}

function bindEvents() {
  el.search.addEventListener("input", () => {
    state.query = el.search.value.trim();
    render();
  });

  el.filters.forEach((button) => {
    button.addEventListener("click", () => {
      state.filter = button.dataset.filter;
      el.filters.forEach((item) => item.classList.toggle("is-active", item === button));
      render();
    });
  });

  el.themeToggle.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    setTheme(next);
  });
}

function parseParagraphs(text) {
  return text
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .map((text, index) => ({
      id: `p-${index + 1}`,
      text,
      warning: importantTerms.some((term) => text.includes(term)),
      exam: /ข้อสอบ|สอบ|คะแนน|อ่าน|จำ|ปลายภาค|กลางเทอม/.test(text),
    }));
}

function renderStats() {
  const totalWords = state.paragraphs.reduce((sum, paragraph) => {
    return sum + paragraph.text.split(/\s+/).filter(Boolean).length;
  }, 0);
  const warnings = state.paragraphs.filter((paragraph) => paragraph.warning).length;

  el.paragraphCount.textContent = state.paragraphs.length.toLocaleString("th-TH");
  el.warningCount.textContent = warnings.toLocaleString("th-TH");
  el.readTime.textContent = Math.max(1, Math.round(totalWords / 220)).toLocaleString("th-TH");
}

function renderToc() {
  const entries = state.paragraphs
    .filter((paragraph) => paragraph.warning || /American Experiment|รัฐธรรมนูญ|Federalist|midterm|พรรคการเมือง/.test(paragraph.text))
    .slice(0, 12);

  el.toc.innerHTML = entries
    .map((paragraph) => {
      const title = paragraph.text.slice(0, 76).replace(/[.,;:!?]$/g, "");
      return `<li><a href="#${paragraph.id}">${escapeHtml(title)}...</a></li>`;
    })
    .join("");
}

function render() {
  const filtered = state.paragraphs.filter((paragraph) => {
    const matchesFilter =
      state.filter === "all" ||
      (state.filter === "warning" && paragraph.warning) ||
      (state.filter === "exam" && paragraph.exam);
    const matchesQuery = !state.query || paragraph.text.toLowerCase().includes(state.query.toLowerCase());
    return matchesFilter && matchesQuery;
  });

  el.status.textContent = `แสดง ${filtered.length.toLocaleString("th-TH")} จาก ${state.paragraphs.length.toLocaleString("th-TH")} ย่อหน้า`;

  if (filtered.length === 0) {
    el.content.innerHTML = `<p class="empty-state">ไม่พบเนื้อหาที่ตรงกับคำค้นหาหรือตัวกรองนี้</p>`;
    return;
  }

  el.content.innerHTML = filtered
    .map((paragraph) => {
      const classes = paragraph.warning ? "summary-block is-warning" : "summary-block";
      return `<p class="${classes}" id="${paragraph.id}">${highlight(paragraph.text, state.query)}</p>`;
    })
    .join("");
}

function highlight(text, query) {
  if (!query) {
    return escapeHtml(text);
  }

  const escapedQuery = escapeRegExp(query);
  return escapeHtml(text).replace(new RegExp(`(${escapedQuery})`, "gi"), "<mark>$1</mark>");
}

function setTheme(theme) {
  if (theme === "dark") {
    document.documentElement.dataset.theme = "dark";
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  localStorage.setItem("preferred-theme", theme);
}

function restoreTheme() {
  const saved = localStorage.getItem("preferred-theme");
  if (saved) {
    setTheme(saved);
    return;
  }

  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  setTheme(prefersDark ? "dark" : "light");
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
