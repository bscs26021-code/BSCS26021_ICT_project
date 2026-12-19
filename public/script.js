(() => {
  "use strict";

  const STORAGE_KEY = "docupulse_conversations_v1";
  const THEME_KEY = "docupulse_theme";
  const CHAT_ENDPOINT = "/chat";

  const elements = {
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebar-backdrop"),
    openSidebarBtn: document.getElementById("open-sidebar-btn"),
    closeSidebarBtn: document.getElementById("close-sidebar-btn"),
    newChatBtn: document.getElementById("new-chat-btn"),
    topbarNewChatBtn: document.getElementById("topbar-new-chat"),
    clearAllBtn: document.getElementById("clear-all-btn"),
    conversationList: document.getElementById("conversation-list"),
    sessionIdDisplay: document.getElementById("session-id-display"),
    statusDot: document.getElementById("status-dot"),
    themeToggleBtn: document.getElementById("theme-toggle-btn"),
    themeLabel: document.getElementById("theme-label"),
    activeChatTitle: document.getElementById("active-chat-title"),
    pipelinePill: document.getElementById("pipeline-pill"),
    pipelineStatusText: document.getElementById("pipeline-status-text"),
    chatViewport: document.getElementById("chat-viewport"),
    welcomeScreen: document.getElementById("welcome-screen"),
    chatMessages: document.getElementById("chat-messages"),
    chatForm: document.getElementById("chat-form"),
    messageInput: document.getElementById("message-input"),
    charCounter: document.getElementById("char-counter"),
    sendBtn: document.getElementById("send-btn"),
    promptCards: document.querySelectorAll(".prompt-card")
  };

  let conversations = [];
  let activeSessionId = null;
  let isSending = false;

  function generateSessionId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function formatTime(isoString) {
    try {
      return new Date(isoString).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return "";
    }
  }

  function truncateTitle(text, maxLength = 38) {
    const cleaned = text.replace(/\s+/g, " ").trim();
    if (cleaned.length <= maxLength) return cleaned || "New Conversation";
    return cleaned.slice(0, maxLength - 1) + "…";
  }

  function loadConversations() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveConversations() {
    try {
      const nonEmpty = conversations.filter((c) => c.messages.length > 0);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nonEmpty));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }

  function getActiveConversation() {
    return conversations.find((c) => c.id === activeSessionId) || null;
  }

  function createDraftConversation() {
    const id = generateSessionId();
    const draft = {
      id,
      title: "New Conversation",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: []
    };
    conversations.unshift(draft);
    activeSessionId = id;
    return draft;
  }

  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    elements.themeLabel.textContent = isDark ? "Light mode" : "Dark mode";
    try {
      localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
    } catch {
      // Ignore storage errors
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch {
      saved = null;
    }
    if (saved === "dark" || saved === "light") {
      applyTheme(saved);
      return;
    }
    const prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(prefersDark ? "dark" : "light");
  }

  function setStatus(state, label) {
    elements.pipelinePill.classList.remove("is-thinking", "is-error");
    elements.statusDot.classList.remove("is-busy", "is-error");

    if (state === "thinking") {
      elements.pipelinePill.classList.add("is-thinking");
      elements.statusDot.classList.add("is-busy");
    } else if (state === "error") {
      elements.pipelinePill.classList.add("is-error");
      elements.statusDot.classList.add("is-error");
    }
    elements.pipelineStatusText.textContent = label;
  }

  function setSidebarOpen(open) {
    elements.sidebar.classList.toggle("is-open", open);
    elements.sidebarBackdrop.classList.toggle("is-visible", open);
  }

  function updateComposerState() {
    const val = elements.messageInput.value;
    const trimmed = val.trim();
    elements.sendBtn.disabled = isSending || trimmed.length === 0;
    elements.charCounter.textContent = val.length > 0 ? `${val.length}/4000` : "";
  }

  function autoResizeTextarea() {
    const el = elements.messageInput;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 180) + "px";
  }

  function scrollToBottom() {
    elements.chatViewport.scrollTop = elements.chatViewport.scrollHeight;
  }

  function copyToClipboard(text, buttonEl, defaultLabel) {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(() => {
      buttonEl.textContent = "Copied";
      buttonEl.classList.add("is-copied");
      setTimeout(() => {
        buttonEl.textContent = defaultLabel;
        buttonEl.classList.remove("is-copied");
      }, 1600);
    }).catch(() => {
      // Ignore clipboard permission errors
    });
  }

  // Safe DOM-based inline markdown parser (no innerHTML injection)
  function appendInlineFormatted(parent, text) {
    const tokenPattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
    let lastIndex = 0;
    let match;

    while ((match = tokenPattern.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parent.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }
      const token = match[0];
      if (token.startsWith("`") && token.endsWith("`")) {
        const code = document.createElement("code");
        code.textContent = token.slice(1, -1);
        parent.appendChild(code);
      } else if (token.startsWith("**") && token.endsWith("**")) {
        const strong = document.createElement("strong");
        strong.textContent = token.slice(2, -2);
        parent.appendChild(strong);
      } else if (token.startsWith("*") && token.endsWith("*")) {
        const em = document.createElement("em");
        em.textContent = token.slice(1, -1);
        parent.appendChild(em);
      }
      lastIndex = tokenPattern.lastIndex;
    }

    if (lastIndex < text.length) {
      parent.appendChild(document.createTextNode(text.slice(lastIndex)));
    }
  }

  function renderRichBlocks(container, text) {
    const lines = text.replace(/\r\n/g, "\n").split("\n");
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Fenced code block
      if (line.trim().startsWith("```")) {
        const lang = line.trim().slice(3).trim() || "code";
        const codeLines = [];
        i += 1;
        while (i < lines.length && !lines[i].trim().startsWith("```")) {
          codeLines.push(lines[i]);
          i += 1;
        }
        i += 1; // skip closing fence

        const codeText = codeLines.join("\n");
        const wrap = document.createElement("div");
        wrap.className = "code-block-wrap";

        const header = document.createElement("div");
        header.className = "code-block-header";
        const langLabel = document.createElement("span");
        langLabel.textContent = lang;
        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "code-copy-btn";
        copyBtn.textContent = "Copy";
        copyBtn.addEventListener("click", () => copyToClipboard(codeText, copyBtn, "Copy"));
        header.append(langLabel, copyBtn);

        const pre = document.createElement("pre");
        const code = document.createElement("code");
        code.textContent = codeText;
        pre.appendChild(code);

        wrap.append(header, pre);
        container.appendChild(wrap);
        continue;
      }

      // Blank line
      if (!line.trim()) {
        i += 1;
        continue;
      }

      // Headings
      const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const heading = document.createElement("h" + level);
        appendInlineFormatted(heading, headingMatch[2].trim());
        container.appendChild(heading);
        i += 1;
        continue;
      }

      // Blockquote
      if (line.trim().startsWith("> ")) {
        const bq = document.createElement("blockquote");
        const quoteLines = [];
        while (i < lines.length && lines[i].trim().startsWith("> ")) {
          quoteLines.push(lines[i].trim().slice(2));
          i += 1;
        }
        appendInlineFormatted(bq, quoteLines.join(" "));
        container.appendChild(bq);
        continue;
      }

      // Unordered list
      if (/^\s*[-*•]\s+/.test(line)) {
        const ul = document.createElement("ul");
        while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
          const li = document.createElement("li");
          appendInlineFormatted(li, lines[i].replace(/^\s*[-*•]\s+/, ""));
          ul.appendChild(li);
          i += 1;
        }
        container.appendChild(ul);
        continue;
      }

      // Ordered list
      if (/^\s*\d+\.\s+/.test(line)) {
        const ol = document.createElement("ol");
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          const li = document.createElement("li");
          appendInlineFormatted(li, lines[i].replace(/^\s*\d+\.\s+/, ""));
          ol.appendChild(li);
          i += 1;
        }
        container.appendChild(ol);
        continue;
      }

      // Paragraph
      const paraLines = [];
      while (
        i < lines.length &&
        lines[i].trim() !== "" &&
        !lines[i].trim().startsWith("```") &&
        !/^(#{1,4})\s+/.test(lines[i]) &&
        !lines[i].trim().startsWith("> ") &&
        !/^\s*[-*•]\s+/.test(lines[i]) &&
        !/^\s*\d+\.\s+/.test(lines[i])
      ) {
        paraLines.push(lines[i]);
        i += 1;
      }
      const p = document.createElement("p");
      appendInlineFormatted(p, paraLines.join(" "));
      container.appendChild(p);
    }
  }

  function createBotAvatar() {
    const avatar = document.createElement("div");
    avatar.className = "bot-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>';
    return avatar;
  }

  function buildMessageElement(msg, retryHandler) {
    const row = document.createElement("div");
    const isUser = msg.role === "user";
    row.className = `message-row ${isUser ? "is-user" : "is-bot"}`;

    if (!isUser) {
      row.appendChild(createBotAvatar());
    }

    const card = document.createElement("div");
    card.className = "message-card" + (msg.isError ? " is-error" : "");

    const body = document.createElement("div");
    body.className = "message-body";

    if (isUser) {
      body.textContent = msg.content;
    } else {
      renderRichBlocks(body, msg.content);
    }

    const footer = document.createElement("div");
    footer.className = "message-footer";

    const timeSpan = document.createElement("span");
    timeSpan.textContent = formatTime(msg.timestamp);
    footer.appendChild(timeSpan);

    if (!isUser) {
      const actions = document.createElement("div");
      actions.className = "message-actions";

      if (msg.isError && typeof retryHandler === "function") {
        const retryBtn = document.createElement("button");
        retryBtn.type = "button";
        retryBtn.className = "mini-action-btn retry-btn";
        retryBtn.textContent = "Retry";
        retryBtn.addEventListener("click", retryHandler);
        actions.appendChild(retryBtn);
      }

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "mini-action-btn";
      copyBtn.textContent = "Copy";
      copyBtn.addEventListener("click", () => copyToClipboard(msg.content, copyBtn, "Copy"));
      actions.appendChild(copyBtn);

      footer.appendChild(actions);
    }

    card.append(body, footer);
    row.appendChild(card);
    return row;
  }

  function createThinkingElement() {
    const row = document.createElement("div");
    row.className = "message-row is-bot";
    row.appendChild(createBotAvatar());

    const card = document.createElement("div");
    card.className = "message-card";

    const indicator = document.createElement("div");
    indicator.className = "thinking-indicator";

    const dots = document.createElement("div");
    dots.className = "thinking-dots";
    dots.innerHTML = "<span></span><span></span><span></span>";

    const label = document.createElement("span");
    label.textContent = "Retrieving context & composing answer…";

    indicator.append(dots, label);
    card.appendChild(indicator);
    row.appendChild(card);
    return row;
  }

  function renderConversationList() {
    elements.conversationList.innerHTML = "";
    const savedOnes = conversations.filter((c) => c.messages.length > 0 || c.id === activeSessionId);

    if (savedOnes.length === 0) {
      const empty = document.createElement("li");
      empty.className = "sidebar-empty";
      empty.textContent = "No conversations yet.";
      elements.conversationList.appendChild(empty);
      return;
    }

    savedOnes.forEach((conv) => {
      const item = document.createElement("li");
      item.className = "conversation-item" + (conv.id === activeSessionId ? " is-active" : "");

      const selectBtn = document.createElement("button");
      selectBtn.type = "button";
      selectBtn.className = "conversation-select";
      selectBtn.addEventListener("click", () => {
        if (isSending) return;
        activeSessionId = conv.id;
        renderAll();
        setSidebarOpen(false);
      });

      const nameSpan = document.createElement("span");
      nameSpan.className = "conversation-name";
      nameSpan.textContent = conv.title;

      const metaSpan = document.createElement("span");
      metaSpan.className = "conversation-meta";
      const count = conv.messages.length;
      metaSpan.textContent = count === 0 ? "Draft" : `${Math.ceil(count / 2)} turn${Math.ceil(count / 2) === 1 ? "" : "s"}`;

      selectBtn.append(nameSpan, metaSpan);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "conversation-delete";
      delBtn.setAttribute("aria-label", `Delete ${conv.title}`);
      delBtn.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (isSending) return;
        deleteConversation(conv.id);
      });

      item.append(selectBtn, delBtn);
      elements.conversationList.appendChild(item);
    });
  }

  function renderMessages() {
    const active = getActiveConversation();
    elements.chatMessages.innerHTML = "";

    if (!active || active.messages.length === 0) {
      elements.welcomeScreen.classList.remove("is-hidden");
      elements.activeChatTitle.textContent = "New Conversation";
    } else {
      elements.welcomeScreen.classList.add("is-hidden");
      elements.activeChatTitle.textContent = active.title;
      active.messages.forEach((msg, index) => {
        let retryFn = null;
        if (msg.isError && msg.failedPrompt) {
          retryFn = () => {
            active.messages.splice(index, 1);
            saveConversations();
            renderMessages();
            sendPrompt(msg.failedPrompt, true);
          };
        }
        elements.chatMessages.appendChild(buildMessageElement(msg, retryFn));
      });
    }

    elements.sessionIdDisplay.textContent = active ? active.id.slice(0, 8) : "--------";
    scrollToBottom();
  }

  function renderAll() {
    renderConversationList();
    renderMessages();
    updateComposerState();
  }

  function startNewChat() {
    if (isSending) return;
    // Reuse an existing empty draft if one already exists at the top
    const existingEmpty = conversations.find((c) => c.messages.length === 0);
    if (existingEmpty) {
      activeSessionId = existingEmpty.id;
    } else {
      createDraftConversation();
    }
    setStatus("ready", "Ready");
    renderAll();
    setSidebarOpen(false);
    elements.messageInput.focus();
  }

  function deleteConversation(id) {
    conversations = conversations.filter((c) => c.id !== id);
    if (activeSessionId === id) {
      if (conversations.length > 0) {
        activeSessionId = conversations[0].id;
      } else {
        createDraftConversation();
      }
    }
    saveConversations();
    renderAll();
  }

  function clearAllConversations() {
    if (isSending) return;
    conversations = [];
    createDraftConversation();
    saveConversations();
    setStatus("ready", "Ready");
    renderAll();
  }

  async function sendPrompt(rawText, isRetry = false) {
    const message = rawText.trim();
    if (!message || isSending) return;

    let active = getActiveConversation();
    if (!active) {
      active = createDraftConversation();
    }

    if (!isRetry) {
      if (active.messages.length === 0) {
        active.title = truncateTitle(message);
      }
      active.messages.push({
        role: "user",
        content: message,
        timestamp: new Date().toISOString()
      });
      active.updatedAt = new Date().toISOString();
      saveConversations();
    }

    elements.messageInput.value = "";
    autoResizeTextarea();
    isSending = true;
    setStatus("thinking", "Searching & thinking");
    renderAll();

    const thinkingNode = createThinkingElement();
    elements.chatMessages.appendChild(thinkingNode);
    scrollToBottom();

    try {
      const response = await fetch(CHAT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          session_id: active.id
        })
      });

      if (!response.ok) {
        let errDetail = `Server error ${response.status}`;
        try {
          const errJson = await response.json();
          if (errJson && errJson.detail) {
            errDetail = `${errDetail}: ${errJson.detail}`;
          }
        } catch {
          // Ignore non-JSON error body
        }
        throw new Error(errDetail);
      }

      const data = await response.json();
      const answer = typeof data.answer === "string" && data.answer.length > 0
        ? data.answer
        : "No response received from the server.";

      active.messages.push({
        role: "assistant",
        content: answer,
        timestamp: new Date().toISOString()
      });
      active.updatedAt = new Date().toISOString();
      setStatus("ready", "Ready");
    } catch (error) {
      active.messages.push({
        role: "assistant",
        content: `Error: ${error.message}`,
        timestamp: new Date().toISOString(),
        isError: true,
        failedPrompt: message
      });
      setStatus("error", "Connection issue");
    } finally {
      if (thinkingNode.parentNode) {
        thinkingNode.parentNode.removeChild(thinkingNode);
      }
      isSending = false;
      saveConversations();
      renderAll();
      elements.messageInput.focus();
    }
  }

  function bindEvents() {
    elements.chatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      sendPrompt(elements.messageInput.value);
    });

    elements.messageInput.addEventListener("input", () => {
      autoResizeTextarea();
      updateComposerState();
    });

    elements.messageInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        sendPrompt(elements.messageInput.value);
      }
    });

    elements.newChatBtn.addEventListener("click", startNewChat);
    elements.topbarNewChatBtn.addEventListener("click", startNewChat);
    elements.clearAllBtn.addEventListener("click", clearAllConversations);

    elements.openSidebarBtn.addEventListener("click", () => setSidebarOpen(true));
    elements.closeSidebarBtn.addEventListener("click", () => setSidebarOpen(false));
    elements.sidebarBackdrop.addEventListener("click", () => setSidebarOpen(false));

    elements.themeToggleBtn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });

    elements.promptCards.forEach((card) => {
      card.addEventListener("click", () => {
        const prompt = card.getAttribute("data-prompt");
        if (prompt) {
          sendPrompt(prompt);
        }
      });
    });
  }

  function init() {
    initTheme();
    conversations = loadConversations();
    // Always start on a fresh draft session on load so backend memory stays aligned,
    // while keeping previous conversations browsable in the sidebar.
    createDraftConversation();
    bindEvents();
    setStatus("ready", "Ready");
    renderAll();
    elements.messageInput.focus();
  }

  init();
})();
