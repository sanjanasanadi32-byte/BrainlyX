const messagesEl = document.getElementById("messages");
const chatWindow = document.getElementById("chatWindow");
const welcomeEl = document.getElementById("welcome");
const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const suggestionsEl = document.getElementById("suggestions");
const modeBar = document.getElementById("modeBar");
const subjectSelect = document.getElementById("subjectSelect");
const clearChatBtn = document.getElementById("clearChatBtn");
const exportBtn = document.getElementById("exportBtn");
const themeToggle = document.getElementById("themeToggle");
const themeToggle2 = document.getElementById("themeToggle2");
const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const sidebarClose = document.getElementById("sidebarClose");
const viewTitle = document.getElementById("viewTitle");
const viewSubtitle = document.getElementById("viewSubtitle");
const topbarActions = document.getElementById("topbarActions");
const flashForm = document.getElementById("flashForm");
const flashTopic = document.getElementById("flashTopic");
const flashBtn = document.getElementById("flashBtn");
const flashcardsGrid = document.getElementById("flashcardsGrid");
const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const aiStatus = document.getElementById("aiStatus");
const toastEl = document.getElementById("toast");

let mode = "ASK";
let chat = [];
let history = [];
let toastTimer = null;

const SUBJECT_SUGGESTIONS = {
  "Python Programming": [
    "Explain lists vs tuples with examples",
    "What is a Python decorator?",
    "Give me a quiz on Python functions",
  ],
  "Java Programming": [
    "Explain OOP concepts in Java",
    "What is the difference between ArrayList and LinkedList?",
    "Short notes on Java exception handling",
  ],
  "Database Management System (DBMS)": [
    "Explain normalization with an example",
    "What is the difference between DELETE and TRUNCATE?",
    "Short notes on SQL joins",
  ],
  "Operating Systems": [
    "Explain process scheduling algorithms",
    "What is a deadlock and how is it prevented?",
    "Short notes on virtual memory",
  ],
  Mathematics: [
    "Explain differentiation step by step",
    "Solve: integrate x^2 + 3x dx",
    "Short notes on matrices and determinants",
  ],
  English: [
    "Explain active vs passive voice with examples",
    "How do I write a strong essay introduction?",
    "Short notes on common grammar mistakes",
  ],
  "General Knowledge": [
    "Explain how the internet works",
    "Give me a quiz on world geography",
    "Summarize the causes of World War II",
  ],
};

/* ---------- Toast ---------- */
function toast(msg, isError = false) {
  toastEl.textContent = msg;
  toastEl.classList.toggle("error", isError);
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3200);
}

/* ---------- Theme ---------- */
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("brainlyx-theme", theme);
  const dark = theme === "dark";
  document.getElementById("themeIcon").textContent = dark ? "☀️" : "🌙";
  document.getElementById("themeLabel").textContent = dark ? "Light mode" : "Dark mode";
  document.getElementById("themeIcon2").textContent = dark ? "☀️" : "🌙";
  document.getElementById("themeLabel2").textContent = dark ? "Light" : "Dark";
}
applyTheme(localStorage.getItem("brainlyx-theme") || "light");
themeToggle.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
});
themeToggle2.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
});

/* ---------- Navigation ---------- */
const viewMeta = {
  assistant: ["Study Assistant", "Ask anything, learn everything"],
  flashcards: ["Flashcards", "Turn any topic into quick revision cards"],
  history: ["Chat History", "Your saved conversations"],
  settings: ["Settings", "Preferences and about"],
  "new-chat": ["Study Assistant", "Ask anything, learn everything"],
};

function showView(name) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach((n) => n.classList.remove("active"));

  if (name === "new-chat") {
    clearChat(false);
    name = "assistant";
  }
  document.getElementById("view-" + name)?.classList.add("active");
  document
    .querySelector(`.nav-item[data-view="${name === "assistant" ? "assistant" : name}"]`)
    ?.classList.add("active");

  const [title, sub] = viewMeta[name] || viewMeta.assistant;
  viewTitle.textContent = title;
  viewSubtitle.textContent = sub;
  topbarActions.style.display = name === "assistant" ? "flex" : "none";
  closeSidebar();

  if (name === "history") renderHistory();
  if (name === "flashcards" && !flashcardsGrid.children.length) renderEmptyFlashcards();
}
document.querySelectorAll(".nav-item").forEach((item) => {
  item.addEventListener("click", () => showView(item.dataset.view));
});

function openSidebar() {
  sidebar.classList.add("open");
  sidebarOverlay.classList.add("show");
}
function closeSidebar() {
  sidebar.classList.remove("open");
  sidebarOverlay.classList.remove("show");
}
menuBtn.addEventListener("click", openSidebar);
sidebarOverlay.addEventListener("click", closeSidebar);
sidebarClose.addEventListener("click", closeSidebar);

/* ---------- Suggestions ---------- */
function renderSuggestions() {
  const subject = subjectSelect.value;
  const list = SUBJECT_SUGGESTIONS[subject] || [];
  suggestionsEl.innerHTML = "";
  list.forEach((text) => {
    const chip = document.createElement("button");
    chip.className = "suggestion-chip";
    chip.type = "button";
    chip.textContent = text;
    chip.addEventListener("click", () => {
      messageInput.value = text;
      messageInput.focus();
      autoGrow();
    });
    suggestionsEl.appendChild(chip);
  });
}
subjectSelect.addEventListener("change", renderSuggestions);
renderSuggestions();

/* ---------- Modes ---------- */
modeBar.addEventListener("click", (e) => {
  const chip = e.target.closest(".mode-chip");
  if (!chip) return;
  mode = chip.dataset.mode;
  modeBar.querySelectorAll(".mode-chip").forEach((c) => c.classList.remove("active"));
  chip.classList.add("active");
});

/* ---------- Chat rendering ---------- */
function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function formatContent(text) {
  const escaped = escapeHtml(text);
  const code = escaped.replace(
    /```(\w*)\n?([\s\S]*?)```/g,
    '<pre style="background:var(--surface-2);padding:12px;border-radius:10px;overflow-x:auto;font-size:13px;margin:8px 0;"><code>$2</code></pre>'
  );
  return code.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
}

function timeNow() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function addMessage(role, content, showTime = true) {
  welcomeEl.style.display = "none";
  const wrap = document.createElement("div");
  wrap.className = "message " + role;

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  if (role === "assistant") bubble.innerHTML = formatContent(content);
  else bubble.textContent = content;

  wrap.appendChild(bubble);

  if (showTime) {
    const meta = document.createElement("div");
    meta.className = "msg-meta";
    const t = document.createElement("span");
    t.textContent = timeNow();
    meta.appendChild(t);
    if (role === "assistant") {
      const copy = document.createElement("button");
      copy.className = "copy-btn";
      copy.type = "button";
      copy.textContent = "Copy";
      copy.addEventListener("click", () => copyText(content, copy));
      meta.appendChild(copy);
    }
    wrap.appendChild(meta);
  }

  messagesEl.appendChild(wrap);
  chatWindow.scrollTop = chatWindow.scrollHeight;
  return wrap;
}

function copyText(text, btn) {
  navigator.clipboard
    .writeText(text)
    .then(() => {
      btn.textContent = "Copied!";
      setTimeout(() => (btn.textContent = "Copy"), 1600);
    })
    .catch(() => toast("Could not copy to clipboard.", true));
}

function showTyping() {
  const wrap = document.createElement("div");
  wrap.className = "message assistant";
  wrap.id = "typingIndicator";
  wrap.innerHTML =
    '<div class="bubble typing"><span></span><span></span><span></span></div>';
  messagesEl.appendChild(wrap);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}
function hideTyping() {
  document.getElementById("typingIndicator")?.remove();
}

function setBusy(busy) {
  sendBtn.disabled = busy;
}

/* ---------- Chat flow ---------- */
chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = messageInput.value.trim();
  if (!text) {
    toast("Please type a question first.", true);
    return;
  }
  if (sendBtn.disabled) return;

  messageInput.value = "";
  autoGrow();
  addMessage("user", text);
  chat.push({ role: "user", content: text });
  showTyping();
  setBusy(true);

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: text,
        subject: subjectSelect.value,
        mode,
        history: chat.slice(0, -1),
      }),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok || !data.reply) {
      throw new Error(data.error || "The AI could not answer right now. Please try again.");
    }

    hideTyping();
    addMessage("assistant", data.reply);
    chat.push({ role: "assistant", content: data.reply });
    saveConversation(text, data.reply);
  } catch (err) {
    hideTyping();
    addMessage("assistant", "⚠️ " + (err.message || "Something went wrong. Please try again."));
    toast(err.message || "Something went wrong.", true);
  } finally {
    setBusy(false);
    messageInput.focus();
  }
});

messageInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    chatForm.requestSubmit();
  }
});

function autoGrow() {
  messageInput.style.height = "auto";
  messageInput.style.height = Math.min(messageInput.scrollHeight, 140) + "px";
}
messageInput.addEventListener("input", autoGrow);

/* ---------- Clear & export ---------- */
function clearChat(showMsg = true) {
  chat = [];
  messagesEl.innerHTML = "";
  welcomeEl.style.display = "";
  if (showMsg) toast("Chat cleared. Fresh start!");
}
clearChatBtn.addEventListener("click", () => clearChat());

exportBtn.addEventListener("click", () => {
  if (!chat.length) {
    toast("There is no chat to export yet.", true);
    return;
  }
  let out = "BRAINLYX - CHAT EXPORT\n";
  out += "Subject: " + subjectSelect.value + "\n";
  out += "Exported: " + new Date().toLocaleString() + "\n";
  out += "=".repeat(50) + "\n\n";
  chat.forEach((m) => {
    out += (m.role === "user" ? "YOU" : "BRAINLYX") + ":\n";
    out += m.content + "\n\n";
  });
  const blob = new Blob([out], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "brainlyx-chat-" + Date.now() + ".txt";
  a.click();
  URL.revokeObjectURL(url);
  toast("Chat exported as TXT file.");
});

/* ---------- Chat history (localStorage) ---------- */
function loadHistory() {
  try {
    history = JSON.parse(localStorage.getItem("brainlyx-history") || "[]");
  } catch {
    history = [];
  }
}
function saveConversation(firstMsg, reply) {
  if (chat.length !== 2) return; // only save at conversation start
  history.unshift({
    id: Date.now(),
    title: firstMsg.slice(0, 60),
    subject: subjectSelect.value,
    savedAt: new Date().toLocaleString(),
    messages: [...chat],
  });
  history = history.slice(0, 30);
  localStorage.setItem("brainlyx-history", JSON.stringify(history));
}
function renderHistory() {
  historyList.innerHTML = "";
  if (!history.length) {
    const p = document.createElement("p");
    p.className = "history-empty";
    p.textContent = "No saved conversations yet. Start chatting and your sessions will appear here.";
    historyList.appendChild(p);
    return;
  }
  history.forEach((h) => {
    const item = document.createElement("button");
    item.className = "history-item";
    item.type = "button";

    const info = document.createElement("div");
    const title = document.createElement("div");
    title.className = "history-item-title";
    title.textContent = h.title;
    const meta = document.createElement("div");
    meta.className = "history-item-meta";
    meta.textContent = h.subject + " · " + h.savedAt;
    info.appendChild(title);
    info.appendChild(meta);

    const del = document.createElement("span");
    del.className = "history-delete";
    del.textContent = "🗑";
    del.addEventListener("click", (e) => {
      e.stopPropagation();
      history = history.filter((x) => x.id !== h.id);
      localStorage.setItem("brainlyx-history", JSON.stringify(history));
      renderHistory();
      toast("Conversation deleted.");
    });

    item.appendChild(info);
    item.appendChild(del);
    item.addEventListener("click", () => {
      chat = [...h.messages];
      messagesEl.innerHTML = "";
      welcomeEl.style.display = "none";
      chat.forEach((m) => addMessage(m.role, m.content));
      showView("assistant");
    });
    historyList.appendChild(item);
  });
}
clearHistoryBtn.addEventListener("click", () => {
  if (!history.length) {
    toast("History is already empty.", true);
    return;
  }
  history = [];
  localStorage.setItem("brainlyx-history", "[]");
  renderHistory();
  toast("All conversations deleted.");
});
loadHistory();

/* ---------- Flashcards ---------- */
function renderEmptyFlashcards() {
  flashcardsGrid.innerHTML =
    '<p class="muted" style="grid-column:1/-1">Your generated flashcards will appear here. Try one, click it to flip, and test yourself.</p>';
}

flashForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const topic = flashTopic.value.trim();
  if (!topic) {
    toast("Please enter a topic first.", true);
    return;
  }

  flashBtn.disabled = true;
  flashBtn.textContent = "Generating…";
  flashcardsGrid.innerHTML = "";

  try {
    const res = await fetch("/api/flashcards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.flashcards) {
      throw new Error(data.error || "Could not generate flashcards. Please try again.");
    }

    data.flashcards.forEach((card, i) => {
      const el = document.createElement("div");
      el.className = "flashcard";
      el.innerHTML =
        '<div class="flashcard-inner">' +
        '<div class="flashcard-face flashcard-front">' +
        '<div class="flashcard-label">Question ' + (i + 1) + '</div>' +
        '<div class="flashcard-text">' + escapeHtml(card.question) + '</div>' +
        '<div class="flashcard-hint">Click to reveal answer</div>' +
        "</div>" +
        '<div class="flashcard-face flashcard-back">' +
        '<div class="flashcard-label">Answer</div>' +
        '<div class="flashcard-text">' + escapeHtml(card.answer) + '</div>' +
        "</div></div>";
      el.addEventListener("click", () => el.classList.toggle("flipped"));
      flashcardsGrid.appendChild(el);
    });
    toast("Generated " + data.flashcards.length + " flashcards!");
  } catch (err) {
    renderEmptyFlashcards();
    toast(err.message || "Could not generate flashcards.", true);
  } finally {
    flashBtn.disabled = false;
    flashBtn.textContent = "Generate";
  }
});

/* ---------- Health check ---------- */
fetch("/api/health")
  .then((r) => r.json())
  .then((d) => {
    if (d.aiConfigured) {
      aiStatus.textContent = "AI service status: Connected and ready.";
    } else {
      aiStatus.textContent =
        "AI service status: Not configured. Add your Gemini API key as a Bolt secret named GEMINI_API_KEY, then reload this page.";
    }
  })
  .catch(() => {
    aiStatus.textContent = "AI service status: Could not reach the server.";
  });

/* ---------- Init ---------- */
showView("assistant");
