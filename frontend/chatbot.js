/* =========================================================
   Mira · Dinesh's Assistant
   - Eyes follow the cursor
   - Answers via the backend (/api/chat → Groq) when available
   - Falls back to built-in answers when the LLM isn't connected
   ========================================================= */
(() => {
  "use strict";

  const EMAIL = "dineshchowdharyparidala@gmail.com";
  const LINKEDIN = "https://www.linkedin.com/in/dinesh-paridala";
  const API = "/api/chat";
  const HEALTH = "/api/health";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Built-in answers (used when the LLM is unavailable) ---------- */
  const QA = [
    { keys: ["hi", "hello", "hey", "namaste", "hola", "good morning", "good evening"],
      a: "Hey there! 👋 I'm Mira, Dinesh's assistant. Ask me about his work, skills, projects or how to reach him." },
    { keys: ["who is", "who's dinesh", "about him", "about dinesh", "himself", "introduce", "background", "summary", "does dinesh do", "does he do", "what he does", "profession"],
      a: "Dinesh Paridala is an AI-driven professional and Python full-stack developer from Hyderabad. He builds AI-powered enterprise solutions, automation workflows and web apps, and he's been active in Telangana's tech community for over 4 years." },
    { keys: ["now", "current", "currently", "ces", "job", "work", "working", "work at", "works", "role", "position", "employer"],
      a: "Dinesh is an Associate Consultant at CES (since Jan 2026), working on AI-driven enterprise solutions with Python, Azure (Microsoft Foundry) and enterprise AI tools." },
    { keys: ["experience", "career", "worked", "companies", "previous", "history", "globallogic", "pi dot", "pidot"],
      a: "His path so far:\n• CES, Associate Consultant (2026 to now)\n• Pi Dot, Web & Automation Developer (2025), also Head of Operations\n• GlobalLogic, Associate Analyst on an AI data project (2024 to 2025)\n• Internships at Learnit.co and EduSkills (2023)" },
    { keys: ["skill", "stack", "tech", "technolog", "language", "tools", "python", "django", "expertise"],
      a: "Python is his main language, with Django for the web. He also works with Azure AI Foundry, MCP and agentic AI, n8n and Google Apps Script, TensorFlow/PyTorch, SQL (MySQL, Oracle) and MongoDB, Pandas and Power BI." },
    { keys: ["ai", "agent", "agentic", "mcp", "llm", "claude", "machine learning", "ml", "deep learning"],
      a: "AI is Dinesh's focus: he builds agentic AI with the Model Context Protocol (MCP) and Claude Skills, ships enterprise AI on Azure Foundry, and has trained deep learning models with TensorFlow and PyTorch." },
    { keys: ["project", "projects", "built", "build", "portfolio", "fire", "library", "hackathon", "showcase"],
      a: "Some highlights:\n• Enterprise AI solutions at CES\n• Website automation with n8n and Apps Script\n• Fire detection with an rTPNN deep learning model (beat baselines on TPR and TNR)\n• A Virtual Library platform on Django\n• A hackathon web app at T-Hub" },
    { keys: ["automation", "n8n", "apps script", "workflow", "automate"],
      a: "At Pi Dot, Dinesh built automation workflows with n8n and Google Apps Script that connected websites to the tools behind them, alongside the Django apps they served." },
    { keys: ["education", "study", "studied", "degree", "college", "university", "btech", "b.tech", "cgpa", "graduat"],
      a: "Dinesh has a B.Tech in Computer Science & Engineering (AI & ML) from Malla Reddy University, Hyderabad (2020 to 2024), with a CGPA of 8.49/10." },
    { keys: ["certif", "course", "aws", "nptel", "ibm"],
      a: "His certifications include AWS Academy Cloud Security Foundations, Introduction to Agent Skills, NPTEL Deep Learning (IIT Ropar), IBM's SQL & Relational Databases and Data Visualization with Python, plus cybersecurity courses." },
    { keys: ["achiev", "award", "megathon", "recogni", "leader", "tita", "community", "volunteer", "president"],
      a: "He earned a Merit Certificate at Megathon 2022 (IIIT Hyderabad), served as Student Vice President of the I&E Cell at Malla Reddy University, and is State Executive Joint Secretary at TITA (Telangana Information Technology Association)." },
    { keys: ["contact", "email", "mail", "reach", "connect", "linkedin", "touch", "talk"],
      a: `The best way to reach Dinesh is by email at ${EMAIL}, or on LinkedIn: ${LINKEDIN}` },
    { keys: ["hire", "available", "freelance", "opportunit", "collaborat", "open to", "work with"],
      a: `Dinesh is open to collaborations and new opportunities, especially around AI agents, automation and Python. Drop him a line at ${EMAIL} 🙂` },
    { keys: ["resume", "cv", "résumé"],
      a: "You can download Dinesh's résumé from the About section of this page. Look for the “Download CV” button." },
    { keys: ["where", "location", "based", "live", "city", "hyderabad", "timezone"],
      a: "Dinesh is based in Hyderabad, Telangana, India (IST, UTC+5:30), and is happy to collaborate remotely." },
    { keys: ["your name", "who are you", "mira", "are you a bot", "are you ai"],
      a: "I'm Mira, Dinesh's friendly assistant! I know about his work, skills and projects. What would you like to know?" },
    { keys: ["thank", "thanks", "great", "awesome", "cool", "nice"],
      a: "You're welcome! 😊 Anything else you'd like to know about Dinesh?" },
    { keys: ["bye", "goodbye", "see you"],
      a: "Bye for now! 👋 If you'd like to work with Dinesh, his inbox is always open." },
  ];
  const FALLBACK = `Hmm, I'm not sure about that one. 🤔 You can ask me about Dinesh's work, skills, projects or education, or email him directly at ${EMAIL}.`;

  function localAnswer(text) {
    const q = " " + text.toLowerCase().replace(/[^\p{L}\p{N}.\s']/gu, " ") + " ";
    let best = null, bestScore = 0;
    for (const item of QA) {
      let score = 0;
      for (const k of item.keys) {
        // short keys must match as whole words ("ai" shouldn't match "said")
        const hit = k.length <= 3 ? q.includes(" " + k + " ") : q.includes(k);
        if (hit) score += k.length <= 4 ? 1 : k.length <= 8 ? 2 : 3;
      }
      if (score > bestScore) { bestScore = score; best = item; }
    }
    return best ? best.a : FALLBACK;
  }

  /* ---------- Markup ---------- */
  const face = (cls = "") => `
    <span class="mira-face ${cls}" aria-hidden="true">
      <span class="mira-eyes">
        <span class="mira-eye"><span class="mira-pupil"></span></span>
        <span class="mira-eye"><span class="mira-pupil"></span></span>
      </span>
      <span class="mira-mouth"></span>
      <span class="mira-cheeks"><i></i><i></i></span>
    </span>`;

  const root = document.createElement("div");
  root.className = "mira";
  root.innerHTML = `
    <div class="mira__panel" role="dialog" aria-label="Chat with Mira, Dinesh's assistant" aria-hidden="true">
      <div class="mira__head">
        <div class="mira__avatar">${face()}</div>
        <div class="mira__title">
          <strong>Mira · <em>Dinesh's Assistant</em></strong>
          <span class="mira__status" data-status>Online</span>
        </div>
        <button class="mira__close" type="button" aria-label="Close chat">✕</button>
      </div>
      <div class="mira__log" aria-live="polite"></div>
      <div class="mira__chips">
        <button type="button">What does Dinesh do?</button>
        <button type="button">Show me his projects</button>
        <button type="button">What are his skills?</button>
        <button type="button">How can I contact him?</button>
      </div>
      <form class="mira__form" autocomplete="off">
        <input class="mira__input" type="text" maxlength="500" placeholder="Ask me anything about Dinesh…" aria-label="Your message" />
        <button class="mira__send" type="submit" aria-label="Send" disabled>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
        </button>
      </form>
      <div class="mira__note">Mira can make mistakes. For anything important, email Dinesh.</div>
    </div>
    <div class="mira__bubble">Hi, I'm <strong>Mira</strong> 👋<br/>Ask me anything about Dinesh!</div>
    <button class="mira__bot" type="button" aria-label="Chat with Mira, Dinesh's assistant" aria-expanded="false">${face()}</button>
  `;
  document.body.appendChild(root);

  const $ = (s) => root.querySelector(s);
  const bot = $(".mira__bot");
  const panel = $(".mira__panel");
  const log = $(".mira__log");
  const form = $(".mira__form");
  const input = $(".mira__input");
  const send = $(".mira__send");
  const statusEl = $("[data-status]");
  const bubble = $(".mira__bubble");

  /* ---------- Eyes follow the cursor ---------- */
  const pupils = [...root.querySelectorAll(".mira-pupil")];
  let mouseX = innerWidth / 2, mouseY = innerHeight / 2, eyeFrame = 0;

  function updateEyes() {
    eyeFrame = 0;
    pupils.forEach((p) => {
      const eye = p.parentElement;
      const r = eye.getBoundingClientRect();
      if (!r.width) return;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = mouseX - cx, dy = mouseY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const max = r.width * 0.24; // how far the pupil can travel
      const k = Math.min(1, dist / 160) * max;
      p.style.transform = `translate(${(dx / dist) * k}px, ${(dy / dist) * k}px)`;
    });
  }
  const queueEyes = () => { if (!eyeFrame) eyeFrame = requestAnimationFrame(updateEyes); };

  window.addEventListener("mousemove", (e) => { mouseX = e.clientX; mouseY = e.clientY; queueEyes(); }, { passive: true });
  window.addEventListener("touchstart", (e) => {
    const t = e.touches[0]; if (!t) return;
    mouseX = t.clientX; mouseY = t.clientY; queueEyes();
  }, { passive: true });
  window.addEventListener("scroll", queueEyes, { passive: true });

  // With no mouse (phones), let her glance around now and then
  if (!window.matchMedia("(hover: hover)").matches && !reduceMotion) {
    setInterval(() => {
      const r = bot.getBoundingClientRect();
      mouseX = r.left + (Math.random() - 0.5) * 400;
      mouseY = r.top + (Math.random() - 0.7) * 400;
      queueEyes();
    }, 2600);
  }

  /* ---------- Open / close ---------- */
  let greeted = false;
  function setOpen(open) {
    root.classList.toggle("is-open", open);
    root.classList.remove("show-bubble");
    bot.setAttribute("aria-expanded", String(open));
    panel.setAttribute("aria-hidden", String(!open));
    if (open) {
      if (!greeted) {
        greeted = true;
        addMessage("bot", "Hi! I'm Mira, Dinesh's assistant. ✨\nAsk me about his work, projects, skills or how to get in touch.");
      }
      setTimeout(() => input.focus({ preventScroll: true }), 250);
    }
    queueEyes();
  }
  bot.addEventListener("click", () => setOpen(!root.classList.contains("is-open")));
  bubble.addEventListener("click", () => setOpen(true));
  $(".mira__close").addEventListener("click", () => { setOpen(false); bot.focus(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && root.classList.contains("is-open")) { setOpen(false); bot.focus(); }
  });

  // Friendly greeting bubble after a few seconds (once per session)
  if (!sessionStorage.getItem("mira-greeted")) {
    setTimeout(() => {
      if (root.classList.contains("is-open")) return;
      root.classList.add("show-bubble");
      sessionStorage.setItem("mira-greeted", "1");
      setTimeout(() => root.classList.remove("show-bubble"), 7000);
    }, 4500);
  }

  /* ---------- Messages ---------- */
  const history = []; // {role, content} sent to the backend

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function linkify(text) {
    return escapeHtml(text)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
      .replace(/(^|[\s(])((?:www\.)?linkedin\.com\/in\/[\w-]+)/g, '$1<a href="https://$2" target="_blank" rel="noopener">$2</a>')
      .replace(/([\w.+-]+@[\w-]+\.[\w.]+[\w])/g, '<a href="mailto:$1">$1</a>');
  }

  function addMessage(role, text) {
    const el = document.createElement("div");
    el.className = `mira-msg mira-msg--${role}`;
    if (role === "bot") el.innerHTML = linkify(text);
    else el.textContent = text;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }

  function showTyping() {
    const el = document.createElement("div");
    el.className = "mira-msg mira-msg--bot mira-typing";
    el.innerHTML = "<span></span><span></span><span></span>";
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    root.classList.add("is-talking");
    return el;
  }

  /* ---------- LLM connection ---------- */
  const canUseApi = location.protocol === "http:" || location.protocol === "https:";
  let llmOnline = false;

  function setStatus(online) {
    llmOnline = online;
    statusEl.textContent = online ? "Online · AI replies" : "Online · quick answers";
    statusEl.classList.toggle("is-offline", !online);
  }
  setStatus(false);

  if (canUseApi) {
    fetch(HEALTH, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setStatus(!!(d && d.llm)))
      .catch(() => setStatus(false));
  }

  async function askLLM() {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    try {
      const res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-10) }),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      if (!data.reply) throw new Error("empty reply");
      return data.reply;
    } finally {
      clearTimeout(timer);
    }
  }

  let busy = false;
  async function handleQuestion(text) {
    text = text.trim();
    if (!text || busy) return;
    busy = true;
    addMessage("user", text);
    history.push({ role: "user", content: text });
    input.value = "";
    send.disabled = true;

    const typing = showTyping();
    const started = performance.now();
    let reply;

    if (llmOnline) {
      try {
        reply = await askLLM();
      } catch {
        setStatus(false); // drop to built-in answers for the rest of the visit
      }
    }
    if (!reply) {
      reply = localAnswer(text);
      // a short pause so instant answers still feel conversational
      const wait = 500 + Math.min(700, reply.length * 4) - (performance.now() - started);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    }

    typing.remove();
    root.classList.remove("is-talking");
    addMessage("bot", reply);
    history.push({ role: "assistant", content: reply });
    busy = false;
    send.disabled = !input.value.trim();
  }

  input.addEventListener("input", () => { send.disabled = busy || !input.value.trim(); });
  form.addEventListener("submit", (e) => { e.preventDefault(); handleQuestion(input.value); });
  root.querySelectorAll(".mira__chips button").forEach((b) =>
    b.addEventListener("click", () => handleQuestion(b.textContent))
  );
})();
