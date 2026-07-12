const BOOKS = [
  {
    id: "premium",
    title: "《高配》肖锦澄的恋爱奇遇",
    subtitle: "童年版加成年·番外篇",
    file: "./《高配》肖锦澄的恋爱奇遇[童年版加成年。番外篇].txt",
    tag: "融合长篇",
    desc: "从四年级转学初遇，到成年后重逢确认关系；包含童年白月光、火星地表、毕业照与完整番外线。",
    keywords: "肖锦澄 陶予听 火星地表 金山路 白月光 成年重逢 番外",
    isPaid: true,
    password: "AEK0x5kcjse6rc38"
  },
  {
    id: "adult",
    title: "肖锦澄与陶予听",
    subtitle: "成年重逢暧昧长篇第一稿",
    file: "./肖锦澄与陶予听_成年重逢暧昧长篇第一稿.txt",
    tag: "成年重逢",
    desc: "二十六岁秋雨中的再次相遇，旧照片、琴房、雨夜、同学聚会与克制告白交织成慢热暧昧。",
    keywords: "成年 重逢 暧昧 雨夜 琴房 告白",
    isPaid: false,
    password: ""
  },
  {
    id: "original",
    title: "肖锦澄的恋爱奇遇",
    subtitle: "原始短篇版本",
    file: "./肖锦澄的恋爱奇遇.txt",
    tag: "初版故事",
    desc: "更早期的故事文本，保留了人物关系、青春回忆和白月光叙事的原始气质。",
    keywords: "初版 肖锦澄 恋爱 奇遇 青春",
    isPaid: false,
    password: ""
  }
];

const $ = (selector) => document.querySelector(selector);

const bookGrid = $("#bookGrid");
const searchInput = $("#searchInput");
const readerTitle = $("#readerTitle");
const readerDesc = $("#readerDesc");
const readerContent = $("#readerContent");
const chapterList = $("#chapterList");
const progressBar = $("#progressBar");
const themeToggle = $("#themeToggle");
const fontSize = $("#fontSize");
const lineHeight = $("#lineHeight");
const continueBtn = $("#continueBtn");
const prevChapterBtn = $("#prevChapter");
const nextChapterBtn = $("#nextChapter");
const backTop = $("#backTop");

let currentBook = null;
let currentText = "";
let currentChapters = [];
let currentChapterIndex = 0;

init();

function init() {
  restoreTheme();
  renderBooks(BOOKS);
  bindEvents();
  restoreReaderSettings();

  const last = loadState();
  if (last && last.bookId) {
    const book = BOOKS.find(item => item.id === last.bookId);
    if (book) {
      continueBtn.textContent = `继续阅读《${shortTitle(book.title)}》`;
    }
  }
}

function bindEvents() {
  searchInput.addEventListener("input", () => {
    const q = searchInput.value.trim().toLowerCase();
    const filtered = BOOKS.filter(book => {
      const haystack = `${book.title} ${book.subtitle} ${book.desc} ${book.keywords}`.toLowerCase();
      return haystack.includes(q);
    });
    renderBooks(filtered);
  });

  themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    const isDark = document.body.classList.contains("dark");
    localStorage.setItem("novel-theme", isDark ? "dark" : "light");
    themeToggle.textContent = isDark ? "☀️" : "🌙";
  });

  fontSize.addEventListener("input", () => {
    document.documentElement.style.setProperty("--reader-font-size", `${fontSize.value}px`);
    localStorage.setItem("reader-font-size", fontSize.value);
  });

  lineHeight.addEventListener("input", () => {
    document.documentElement.style.setProperty("--reader-line-height", `${Number(lineHeight.value) / 10}`);
    localStorage.setItem("reader-line-height", lineHeight.value);
  });

  continueBtn.addEventListener("click", async () => {
    const last = loadState();
    if (!last || !last.bookId) {
      location.hash = "#shelf";
      return;
    }
    const book = BOOKS.find(item => item.id === last.bookId);
    if (!book) return;
    await openBook(book.id, last.chapterIndex || 0);
    setTimeout(() => window.scrollTo({ top: last.scrollY || $("#reader").offsetTop, behavior: "smooth" }), 180);
  });

  prevChapterBtn.addEventListener("click", () => jumpChapter(currentChapterIndex - 1));
  nextChapterBtn.addEventListener("click", () => jumpChapter(currentChapterIndex + 1));

  window.addEventListener("scroll", () => {
    updateProgress();
    backTop.classList.toggle("show", window.scrollY > 520);
    saveProgressThrottled();
  });

  backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
}

function renderBooks(list) {
  bookGrid.innerHTML = "";

  if (!list.length) {
    bookGrid.innerHTML = `<div class="empty-state"><span>🔍</span><h3>没有找到作品</h3><p>换一个关键词试试。</p></div>`;
    return;
  }

  list.forEach(book => {
    const card = document.createElement("article");
    card.className = "book-card";
    card.innerHTML = `
      <div class="book-meta-row">
        <span class="book-tag">${escapeHTML(book.tag)}</span>
        ${book.isPaid ? '<span class="paid-badge">需密码</span>' : '<span class="free-badge">免费</span>'}
      </div>
      <h3>${escapeHTML(book.title)}</h3>
      <p><strong>${escapeHTML(book.subtitle)}</strong></p>
      <p>${escapeHTML(book.desc)}</p>
      <div class="book-actions">
        <button class="read-btn" type="button" data-book-id="${book.id}">${book.isPaid ? "输入密码阅读" : "开始阅读"}</button>
      </div>
    `;
    bookGrid.appendChild(card);
  });

  bookGrid.querySelectorAll(".read-btn").forEach(btn => {
    btn.addEventListener("click", () => openBook(btn.dataset.bookId));
  });
}

async function openBook(bookId, chapterIndex = 0) {
  const book = BOOKS.find(item => item.id === bookId);
  if (!book) return;

  if (book.isPaid) {
    const input = window.prompt(`《${book.title}》已开启付费，请输入阅读密码：`, "");

    if (input === null) {
      return;
    }

    if (input !== book.password) {
      alert("密码错误，无法阅读该小说。");
      return;
    }
  }

  currentBook = book;
  readerTitle.textContent = book.title;
  readerDesc.textContent = `${book.subtitle}｜${book.desc}`;
  readerContent.innerHTML = `<div class="empty-state"><span>⏳</span><h3>正在加载</h3><p>请稍候，正在读取小说文本。</p></div>`;
  location.hash = "#reader";

  try {
    const response = await fetch(encodeURI(book.file));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    currentText = await response.text();

    currentChapters = splitIntoChapters(currentText);
    if (!currentChapters.length) {
      currentChapters = [{ title: book.title, text: currentText, line: 0 }];
    }

    renderChapterList();
    jumpChapter(Math.min(chapterIndex, currentChapters.length - 1));
  } catch (error) {
    readerContent.innerHTML = `
      <div class="empty-state">
        <span>⚠️</span>
        <h3>小说加载失败</h3>
        <p>如果你是直接用 file:// 打开网页，浏览器可能禁止读取本地 TXT。请用本地服务器打开，例如在本目录运行：<br>python -m http.server 8080</p>
        <p>错误信息：${escapeHTML(error.message)}</p>
      </div>
    `;
  }
}

function splitIntoChapters(text) {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n");

  const chapterPatterns = [
    /^【.+】\s*$/,
    /^第?[一二三四五六七八九十百零〇0-9]+[章节卷篇、．. ].*$/,
    /^[一二三四五六七八九十百零〇0-9]+[、．.]\s*.*$/,
    /^番外[一二三四五六七八九十百零〇0-9]*[、．.：: ]?.*$/
  ];

  const indices = [];
  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    if (chapterPatterns.some(pattern => pattern.test(trimmed))) {
      indices.push({ index, title: trimmed });
    }
  });

  if (!indices.length) {
    return [{ title: "全文", text: normalized, line: 0 }];
  }

  if (indices[0].index > 3) {
    indices.unshift({ index: 0, title: "开篇" });
  }

  return indices.map((item, i) => {
    const next = indices[i + 1] ? indices[i + 1].index : lines.length;
    return {
      title: item.title || `章节 ${i + 1}`,
      text: lines.slice(item.index, next).join("\n"),
      line: item.index
    };
  });
}

function renderChapterList() {
  chapterList.innerHTML = "";

  currentChapters.forEach((chapter, index) => {
    const btn = document.createElement("button");
    btn.className = "chapter-item";
    btn.type = "button";
    btn.textContent = chapter.title;
    btn.addEventListener("click", () => jumpChapter(index));
    chapterList.appendChild(btn);
  });
}

function jumpChapter(index) {
  if (!currentChapters.length) return;
  if (index < 0 || index >= currentChapters.length) return;

  currentChapterIndex = index;
  const chapter = currentChapters[index];
  readerContent.innerHTML = renderText(chapter.text);

  chapterList.querySelectorAll(".chapter-item").forEach((item, i) => {
    item.classList.toggle("active", i === index);
  });

  setTimeout(() => {
    const top = $("#reader").offsetTop + 12;
    window.scrollTo({ top, behavior: "smooth" });
    updateProgress();
    saveProgress();
  }, 40);
}

function renderText(text) {
  const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const html = [];
  let firstHeadingUsed = false;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    if (!firstHeadingUsed && (line.startsWith("《") || line.startsWith("——"))) {
      html.push(`<h1>${escapeHTML(line)}</h1>`);
      firstHeadingUsed = true;
      continue;
    }

    if (isHeading(line)) {
      html.push(`<h2>${escapeHTML(line)}</h2>`);
      continue;
    }

    const isMessage = /^[^：:]{1,12}[：:]/.test(line) && /肖锦澄|陶予听|我|你|微信|消息/.test(line);
    html.push(`<p class="${isMessage ? "message-line" : ""}">${escapeHTML(line)}</p>`);
  }

  return html.join("\n");
}

function isHeading(line) {
  return /^【.+】$/.test(line)
    || /^第?[一二三四五六七八九十百零〇0-9]+[章节卷篇、．. ].*/.test(line)
    || /^[一二三四五六七八九十百零〇0-9]+[、．.]\s*.*/.test(line)
    || /^番外[一二三四五六七八九十百零〇0-9]*[、．.：: ]?.*$/.test(line);
}

function updateProgress() {
  const doc = document.documentElement;
  const scrollable = doc.scrollHeight - window.innerHeight;
  const percent = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
  progressBar.style.width = `${Math.max(0, Math.min(100, percent))}%`;
}

let saveTimer = null;
function saveProgressThrottled() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveProgress, 180);
}

function saveProgress() {
  if (!currentBook) return;
  localStorage.setItem("novel-last-read", JSON.stringify({
    bookId: currentBook.id,
    chapterIndex: currentChapterIndex,
    scrollY: window.scrollY,
    time: Date.now()
  }));
}

function loadState() {
  try {
    return JSON.parse(localStorage.getItem("novel-last-read") || "");
  } catch {
    return null;
  }
}

function restoreTheme() {
  const theme = localStorage.getItem("novel-theme");
  if (theme === "dark") {
    document.body.classList.add("dark");
    themeToggle.textContent = "☀️";
  }
}

function restoreReaderSettings() {
  const savedFontSize = localStorage.getItem("reader-font-size");
  const savedLineHeight = localStorage.getItem("reader-line-height");

  if (savedFontSize) {
    fontSize.value = savedFontSize;
    document.documentElement.style.setProperty("--reader-font-size", `${savedFontSize}px`);
  }

  if (savedLineHeight) {
    lineHeight.value = savedLineHeight;
    document.documentElement.style.setProperty("--reader-line-height", `${Number(savedLineHeight) / 10}`);
  }
}

function shortTitle(title) {
  return title.replace(/[《》]/g, "").slice(0, 12);
}

function escapeHTML(value) {
  return String(value)
    .replaceAll("&", "\u0026amp;")
    .replaceAll("<", "\u0026lt;")
    .replaceAll(">", "\u0026gt;")
    .replaceAll('"', "\u0026quot;")
    .replaceAll("'", "\u0026#039;");
}
