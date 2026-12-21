/* ==========================================================================
   BriefReady — Modular Frontend Architecture
   Designed for clean integration with a Python / AI API backend.
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Configuration & Integration Switch
     To connect a Python backend later (e.g. FastAPI / Flask):
       - Set USE_MOCK_ANALYSIS to false
       - Point API_BASE_URL to your backend endpoint
     Expected JSON response schema matches BriefReadyAnalyzer.analyzeLocal()
     ------------------------------------------------------------------------ */
  const BriefReadyConfig = {
    USE_MOCK_ANALYSIS: true,
    API_BASE_URL: "/api/v1/analyze-brief",
    HISTORY_STORAGE_KEY: "briefready_project_history_v1",
    MAX_HISTORY_ITEMS: 10,
  };

  /* ------------------------------------------------------------------------
     2. Sample Presets & Workflow Data
     ------------------------------------------------------------------------ */
  const SAMPLE_PRESETS = {
    ecommerce: {
      projectType: "E-commerce Website",
      text: "I want a modern shopping website with a payment system and a good user experience.",
    },
    booking: {
      projectType: "Web Application",
      text: "We need a clean, simple booking app for our studio where clients can pay online. It should launch ASAP and also include advanced analytics and custom roles for every team member.",
    },
    dashboard: {
      projectType: "Web Application",
      text: "Build a fast, minimal dashboard for our startup team that looks like a flagship product, handles huge datasets, stays very affordable, and shows every metric in real time on mobile and desktop.",
    },
  };

  const WORKFLOW_STEPS = [
    {
      kicker: "STEP 01 · INPUT",
      title: "Paste Your Request",
      desc: "Copy any client email, Slack thread, or rough meeting note directly into BriefReady. No rigid templates or pre-formatting needed before analysis begins.",
      previewLabel: "PASTED MESSAGE",
      previewBody:
        "“I want a modern shopping website with a payment system and a good user experience.”",
      previewMeta: "Ready to inspect",
      previewChip: "Plain text",
    },
    {
      kicker: "STEP 02 · INSPECTION",
      title: "AI Analyzes Requirements",
      desc: "BriefReady scans the request for vague phrasing, absent specifications across scope and constraints, and competing instructions hidden in the text.",
      previewLabel: "FINDINGS EXTRACTED",
      previewBody:
        "Flagged “modern” (unspecified visual direction), “payment system” (missing provider & methods), and “good user experience” (unclear success criteria).",
      previewMeta: "3 ambiguities highlighted",
      previewChip: "Sample scan",
    },
    {
      kicker: "STEP 03 · ALIGNMENT",
      title: "Resolve Ambiguities",
      desc: "Review generated clarification questions grouped by topic—design direction, payments, timeline, and platform—and record decisions in one place.",
      previewLabel: "CLARIFICATION QUESTION",
      previewBody:
        "“Which payment methods should checkout support at launch—cards, UPI, wallets, or cash on delivery?”",
      previewMeta: "Client-ready wording",
      previewChip: "Q&A thread",
    },
    {
      kicker: "STEP 04 · DELIVERY",
      title: "Generate a Ready-to-Use Brief",
      desc: "Produce a structured project brief containing objectives, confirmed scope, client answers, open risks, and next steps ready for copy, Markdown, or PDF export.",
      previewLabel: "EXPORTABLE DOCUMENT",
      previewBody:
        "Objective · Confirmed Scope · Design Direction · Payment Integration · Open Questions · Recommended Kickoff Steps",
      previewMeta: "Structured format",
      previewChip: "PDF / MD",
    },
  ];

  /* ------------------------------------------------------------------------
     3. Analyzer Service (Local Prototype + Backend API Hook)
     ------------------------------------------------------------------------ */
  const BriefReadyAnalyzer = {
    AMBIGUITY_RULES: [
      {
        pattern: /\bmodern\b/gi,
        term: "Modern",
        reason: "Visual style, layout direction, and brand references are unspecified.",
        category: "Design Direction",
        question: "What visual style or reference websites best represent the “modern” look you want?",
        tone: "amber",
      },
      {
        pattern: /\b(clean|minimal|minimalist|sleek|nice|attractive|beautiful)\b/gi,
        term: "Visual descriptor",
        reason: "Subjective aesthetic terms require concrete examples or a design system reference.",
        category: "Design Direction",
        question: "Can you share 2–3 reference products or brand guidelines that define the visual tone?",
        tone: "amber",
      },
      {
        pattern: /\bpayment system|payments?|pay online|checkout\b/gi,
        term: "Payment system",
        reason: "Payment providers, supported methods, currencies, and refund rules are missing.",
        category: "Payments & Billing",
        question: "Which payment gateways/methods (e.g., Stripe, UPI, cards, PayPal) and currencies must be supported?",
        tone: "mint",
      },
      {
        pattern: /\bgood user experience|user[- ]friendly|easy to use|intuitive|simple\b/gi,
        term: "User experience",
        reason: "Success criteria and priority user journeys are unclear and hard to measure.",
        category: "UX Criteria",
        question: "Which key user flows or usability benchmarks define a successful experience for your users?",
        tone: "rose",
      },
      {
        pattern: /\b(fast|scalable|high[- ]performance|real[- ]time|huge datasets)\b/gi,
        term: "Performance & scale",
        reason: "Expected traffic volume, latency goals, and data size limits are undefined.",
        category: "Technical Scope",
        question: "What expected user volume, data size, or response-time targets should the system support?",
        tone: "amber",
      },
      {
        pattern: /\b(asap|soon|quickly|urgent|immediately)\b/gi,
        term: "Timeline",
        reason: "No concrete target launch date or delivery milestone has been provided.",
        category: "Schedule",
        question: "What is your target launch date, and which features are essential for the first release?",
        tone: "rose",
      },
      {
        pattern: /\b(affordable|cheap|low[- ]cost|budget[- ]friendly)\b/gi,
        term: "Budget expectation",
        reason: "Cost boundaries are phrased vaguely without a range or phasing plan.",
        category: "Constraints",
        question: "What budget range or MVP phasing approach should guide scope decisions?",
        tone: "amber",
      },
      {
        pattern: /\b(analytics|metrics|reports|dashboard)\b/gi,
        term: "Reporting scope",
        reason: "Specific KPIs, chart types, export options, and data sources are unspecified.",
        category: "Feature Scope",
        question: "Which exact metrics and data sources should appear in the reporting or dashboard views?",
        tone: "mint",
      },
      {
        pattern: /\b(roles|permissions|admin|team members)\b/gi,
        term: "Access control",
        reason: "User roles and permission levels need explicit definition before architecture.",
        category: "Security & Roles",
        question: "Which user roles exist, and what actions should each role be allowed to perform?",
        tone: "mint",
      },
    ],

    MISSING_CHECKS: [
      {
        key: "audience",
        test: /\b(for\s+(?:our|my|the|small|local|b2b|b2c|young|busy)?\s*\w+\s*(?:users?|customers?|clients?|students?|teams?|shoppers?|patients?|businesses?|stores?|studios?)|customers?|clients?|students?|teams?|shoppers?|patients?|users?\s+(?!experience|friendly|interface|flow|journey))\b/i,
        label: "Target audience",
        detail: "Who will primarily use this product (roles, devices, region) is not clearly defined.",
        question: "Who is the primary target audience, and which devices will they use most?",
      },
      {
        key: "timeline",
        test: /\b(week|weeks|month|months|quarter|deadline|q[1-4]|202[6-9]|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/i,
        label: "Delivery timeline",
        detail: "No concrete launch date, sprint schedule, or milestone deadline is specified.",
        question: "What is the target deadline or milestone schedule for delivery?",
      },
      {
        key: "budget",
        test: /\b(budget|\$|usd|eur|inr|₹|£|cost cap|range)\b/i,
        label: "Budget & constraints",
        detail: "Budget range, hosting constraints, or team capacity are not listed.",
        question: "Are there specific budget limits, tech-stack preferences, or hosting constraints?",
      },
      {
        key: "platform",
        test: /\b(ios|android|web|website|mobile|desktop|responsive|browser|app store)\b/i,
        label: "Platform & devices",
        detail: "Target platforms (web, iOS, Android, desktop) need explicit confirmation.",
        question: "Should the initial release prioritize responsive web, native mobile, or both?",
      },
      {
        key: "integrations",
        test: /\b(api|stripe|paypal|razorpay|shopify|crm|slack|email|sms|sso|oauth|webhook)\b/i,
        label: "Integrations & third-party tools",
        detail: "External services (auth, email, CRM, payment APIs) are not yet specified.",
        question: "Which existing tools or third-party APIs must this project integrate with?",
      },
    ],

    CONTRADICTION_RULES: [
      {
        a: /\b(minimal|simple|clean|lightweight)\b/i,
        b: /\b(every metric|advanced analytics|all features|custom roles|huge datasets)\b/i,
        title: "Simplicity vs. Feature Depth",
        detail: "The request asks for a minimal/simple experience alongside dense analytics or complex role requirements.",
        question: "Which advanced features belong in Phase 1 versus a later iteration to keep the core UI simple?",
      },
      {
        a: /\b(asap|urgent|quickly|immediately)\b/i,
        b: /\b(custom|advanced|full|complete|all)\b/i,
        title: "Speed vs. Broad Scope",
        detail: "An urgent timeline may conflict with building broad custom capabilities in one release.",
        question: "What smaller MVP slice can ship first if timeline is the top priority?",
      },
      {
        a: /\b(affordable|cheap|low[- ]cost|budget[- ]friendly)\b/i,
        b: /\b(real[- ]time|huge datasets|flagship|enterprise|custom roles)\b/i,
        title: "Low Cost vs. High Technical Complexity",
        detail: "Real-time scale and flagship custom functionality typically increase engineering and infrastructure effort.",
        question: "Are you open to managed off-the-shelf tools to reduce cost while meeting core goals?",
      },
    ],

    async analyze(rawText, projectType) {
      if (!BriefReadyConfig.USE_MOCK_ANALYSIS) {
        return this.analyzeViaApi({ rawText, projectType });
      }
      // Simulated latency for prototype feedback
      await new Promise((resolve) => setTimeout(resolve, 680));
      return this.analyzeLocal(rawText, projectType);
    },

    async analyzeViaApi(payload) {
      const response = await fetch(BriefReadyConfig.API_BASE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(`API request failed (${response.status})`);
      }
      return response.json();
    },

    analyzeLocal(rawText, projectType) {
      const text = rawText.trim();
      const ambiguities = [];
      const seenAmbiguityTerms = new Set();
      const highlightSpans = [];
      const questions = [];
      const seenQuestions = new Set();

      const pushQuestion = (category, prompt) => {
        if (!seenQuestions.has(prompt)) {
          seenQuestions.add(prompt);
          questions.push({
            id: `q_${questions.length + 1}`,
            category,
            prompt,
            answer: "",
          });
        }
      };

      // Detect ambiguities & record spans for highlighting
      for (const rule of this.AMBIGUITY_RULES) {
        const matches = text.match(rule.pattern);
        if (matches && matches.length > 0) {
          const firstMatch = matches[0];
          if (!seenAmbiguityTerms.has(rule.term)) {
            seenAmbiguityTerms.add(rule.term);
            ambiguities.push({
              phrase: firstMatch.charAt(0).toUpperCase() + firstMatch.slice(1),
              detail: rule.reason,
              tone: rule.tone,
            });
            pushQuestion(rule.category, rule.question);
          }
          let match;
          const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
          while ((match = regex.exec(text)) !== null) {
            highlightSpans.push({
              start: match.index,
              end: match.index + match[0].length,
              tone: rule.tone,
              title: rule.reason,
            });
          }
        }
      }

      // Detect missing information
      const missingInfo = [];
      for (const check of this.MISSING_CHECKS) {
        if (!check.test.test(text)) {
          missingInfo.push({ label: check.label, detail: check.detail });
          pushQuestion(check.label, check.question);
        }
      }

      // Detect potential contradictions
      const contradictions = [];
      for (const cRule of this.CONTRADICTION_RULES) {
        if (cRule.a.test(text) && cRule.b.test(text)) {
          contradictions.push({ title: cRule.title, detail: cRule.detail });
          pushQuestion("Trade-off Resolution", cRule.question);
        }
      }

      // Fallback if the user typed a very clean/short statement
      if (ambiguities.length === 0) {
        ambiguities.push({
          phrase: "Scope boundaries",
          detail: "Core objective is stated, but edge cases and acceptance criteria should still be confirmed.",
          tone: "mint",
        });
        pushQuestion(
          "Acceptance Criteria",
          "What concrete deliverables and sign-off criteria mark this project as complete?"
        );
      }

      return {
        id: `brief_${Date.now()}`,
        createdAt: new Date().toISOString(),
        projectType,
        rawText: text,
        summaryTitle: this.buildTitle(projectType, text),
        ambiguities,
        missingInfo,
        contradictions,
        highlightSpans: this.mergeSpans(highlightSpans),
        questions,
        isSamplePrototype: true,
      };
    },

    buildTitle(projectType, text) {
      const cleaned = text.replace(/[^a-zA-Z0-9\s]/g, "").trim();
      const words = cleaned.split(/\s+/).slice(0, 6).join(" ");
      return words ? `${projectType}: ${words}…` : `${projectType} Brief`;
    },

    mergeSpans(spans) {
      if (!spans.length) return [];
      const sorted = [...spans].sort((a, b) => a.start - b.start);
      const merged = [sorted[0]];
      for (let i = 1; i < sorted.length; i++) {
        const last = merged[merged.length - 1];
        const curr = sorted[i];
        if (curr.start >= last.end) {
          merged.push(curr);
        }
      }
      return merged;
    },

    renderHighlightedHTML(text, spans) {
      if (!spans || !spans.length) return escapeHTML(text);
      let cursor = 0;
      let html = "";
      for (const s of spans) {
        html += escapeHTML(text.slice(cursor, s.start));
        const segment = escapeHTML(text.slice(s.start, s.end));
        html += `<mark class="hl hl-${s.tone}" title="${escapeHTML(s.title)}">${segment}</mark>`;
        cursor = s.end;
      }
      html += escapeHTML(text.slice(cursor));
      return html;
    },

    toMarkdown(analysis) {
      const lines = [];
      lines.push(`# ${analysis.projectType} — Project Brief`);
      lines.push(`> Generated by BriefReady (Sample Analysis Prototype)`);
      lines.push("");
      lines.push("## 1. Original Request");
      lines.push(analysis.rawText);
      lines.push("");
      lines.push("## 2. Project Summary & Scope");
      lines.push(
        `Deliver a clear, well-scoped **${analysis.projectType}** aligned with the client request once the open items below are confirmed.`
      );
      lines.push("");
      lines.push("## 3. Flagged Ambiguities");
      analysis.ambiguities.forEach((a) => lines.push(`- **${a.phrase}:** ${a.detail}`));
      lines.push("");
      lines.push("## 4. Missing Information to Confirm");
      if (analysis.missingInfo.length) {
        analysis.missingInfo.forEach((m) => lines.push(`- **${m.label}:** ${m.detail}`));
      } else {
        lines.push("- No major structural gaps flagged in initial pass.");
      }
      if (analysis.contradictions.length) {
        lines.push("");
        lines.push("## 5. Potential Contradictions");
        analysis.contradictions.forEach((c) => lines.push(`- **${c.title}:** ${c.detail}`));
      }
      lines.push("");
      lines.push("## Clarification Questions & Answers");
      analysis.questions.forEach((q, idx) => {
        const answerText = q.answer && q.answer.trim() ? q.answer.trim() : "_Pending client response_";
        lines.push(`${idx + 1}. **(${q.category})** ${q.prompt}`);
        lines.push(`   - Answer: ${answerText}`);
      });
      lines.push("");
      lines.push("## Recommended Next Steps");
      lines.push("- Share pending clarification questions with the client.");
      lines.push("- Finalize MVP deliverables, design references, and launch milestones.");
      lines.push("- Approve this brief before starting design or development.");
      return lines.join("\n");
    },
  };

  /* ------------------------------------------------------------------------
     4. Local Storage History Wrapper
     ------------------------------------------------------------------------ */
  const BriefReadyStorage = {
    getAll() {
      try {
        const raw = localStorage.getItem(BriefReadyConfig.HISTORY_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    },

    save(item) {
      try {
        const current = this.getAll().filter((x) => x.id !== item.id);
        const next = [item, ...current].slice(0, BriefReadyConfig.MAX_HISTORY_ITEMS);
        localStorage.setItem(BriefReadyConfig.HISTORY_STORAGE_KEY, JSON.stringify(next));
        return next;
      } catch {
        return [];
      }
    },

    remove(id) {
      try {
        const next = this.getAll().filter((x) => x.id !== id);
        localStorage.setItem(BriefReadyConfig.HISTORY_STORAGE_KEY, JSON.stringify(next));
        return next;
      } catch {
        return [];
      }
    },

    clear() {
      try {
        localStorage.removeItem(BriefReadyConfig.HISTORY_STORAGE_KEY);
      } catch {
        /* ignore storage restrictions */
      }
      return [];
    },
  };

  /* ------------------------------------------------------------------------
     5. Helpers
     ------------------------------------------------------------------------ */
  function escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, (ch) => {
      switch (ch) {
        case "&": return "&amp;";
        case "<": return "&lt;";
        case ">": return "&gt;";
        case '"': return "&quot;";
        case "'": return "&#39;";
        default: return ch;
      }
    });
  }

  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2600);
  }

  /* ------------------------------------------------------------------------
     6. UI Controllers
     ------------------------------------------------------------------------ */
  function initNavbar() {
    const navbar = document.getElementById("navbar");
    const toggle = document.getElementById("navToggle");
    const mobileMenu = document.getElementById("mobileMenu");
    const navLinks = document.querySelectorAll(".nav-link");
    const sections = ["home", "features", "how-it-works", "about"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    const onScroll = () => {
      navbar.classList.toggle("is-scrolled", window.scrollY > 12);

      // Update active nav link cleanly based on scroll position
      let currentId = "home";
      for (const sec of sections) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= 140) currentId = sec.id;
      }
      navLinks.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${currentId}`);
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // Mobile drawer toggle
    const setMenuOpen = (open) => {
      toggle.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      mobileMenu.hidden = !open;
    };

    toggle.addEventListener("click", () => {
      setMenuOpen(mobileMenu.hidden);
    });

    mobileMenu.querySelectorAll("a, button").forEach((el) => {
      el.addEventListener("click", () => setMenuOpen(false));
    });
  }

  function initWorkflow() {
    const triggers = document.querySelectorAll("[data-step-trigger]");
    const progressFill = document.getElementById("workflowProgress");
    const kickerEl = document.getElementById("wfDetailKicker");
    const titleEl = document.getElementById("wfDetailTitle");
    const descEl = document.getElementById("wfDetailDesc");
    const previewEl = document.getElementById("wfDetailPreview");

    const activateStep = (index) => {
      const data = WORKFLOW_STEPS[index];
      if (!data) return;

      triggers.forEach((btn, i) => {
        const active = i === index;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-selected", String(active));
      });

      if (progressFill) {
        progressFill.style.width = `${(index / (WORKFLOW_STEPS.length - 1)) * 100}%`;
      }

      kickerEl.textContent = data.kicker;
      titleEl.textContent = data.title;
      descEl.textContent = data.desc;
      previewEl.innerHTML = `
        <div class="wf-mock-card">
          <div class="mono-label">${escapeHTML(data.previewLabel)}</div>
          <p class="wf-mock-quote">${escapeHTML(data.previewBody)}</p>
          <div class="wf-mock-footer">
            <span>${escapeHTML(data.previewMeta)}</span>
            <span class="wf-chip">${escapeHTML(data.previewChip)}</span>
          </div>
        </div>
      `;
    };

    triggers.forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-step-trigger"));
        activateStep(idx);
      });
    });

    activateStep(0);
  }

  function initInteractiveDemo() {
    const phrases = document.querySelectorAll("[data-demo-phrase]");
    const findings = document.querySelectorAll("[data-demo-finding]");
    const qCards = document.querySelectorAll("[data-demo-q]");
    const chips = document.querySelectorAll(".demo-chip");
    const briefOutput = document.getElementById("demoBriefOutput");
    const progressLabel = document.getElementById("demoProgressLabel");
    const resetBtn = document.getElementById("demoResetBtn");

    const selectedAnswers = {
      modern: "",
      payment: "",
      ux: "",
    };

    const focusKey = (key) => {
      phrases.forEach((el) =>
        el.classList.toggle("is-active", el.getAttribute("data-demo-phrase") === key)
      );
      findings.forEach((el) =>
        el.classList.toggle("is-active", el.getAttribute("data-demo-finding") === key)
      );
      qCards.forEach((el) =>
        el.classList.toggle("is-active", el.getAttribute("data-demo-q") === key)
      );
    };

    const renderDemoOutput = () => {
      const answeredCount = Object.values(selectedAnswers).filter(Boolean).length;
      progressLabel.textContent = `${answeredCount} of 3 answered`;

      if (answeredCount === 0) {
        briefOutput.textContent =
          "Select clarification answers above to resolve ambiguities and populate the structured shopping website brief.";
        return;
      }

      const parts = [];
      if (selectedAnswers.modern) parts.push(`Design: ${selectedAnswers.modern}`);
      if (selectedAnswers.payment) parts.push(`Payments: ${selectedAnswers.payment}`);
      if (selectedAnswers.ux) parts.push(`UX Goal: ${selectedAnswers.ux}`);

      const status =
        answeredCount === 3
          ? "Ready for structured brief → "
          : "Draft updated → ";
      briefOutput.textContent = `${status}${parts.join(" · ")}.`;
    };

    phrases.forEach((btn) => {
      const key = btn.getAttribute("data-demo-phrase");
      btn.addEventListener("click", () => focusKey(key));
      btn.addEventListener("mouseenter", () => focusKey(key));
    });

    findings.forEach((card) => {
      card.addEventListener("click", () => focusKey(card.getAttribute("data-demo-finding")));
    });

    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const key = chip.getAttribute("data-q-key");
        const val = chip.getAttribute("data-q-val");

        const alreadySelected = chip.classList.contains("is-selected");
        document
          .querySelectorAll(`.demo-chip[data-q-key="${key}"]`)
          .forEach((c) => c.classList.remove("is-selected"));

        if (alreadySelected) {
          selectedAnswers[key] = "";
        } else {
          chip.classList.add("is-selected");
          selectedAnswers[key] = val;
        }
        focusKey(key);
        renderDemoOutput();
      });
    });

    resetBtn.addEventListener("click", () => {
      selectedAnswers.modern = "";
      selectedAnswers.payment = "";
      selectedAnswers.ux = "";
      chips.forEach((c) => c.classList.remove("is-selected"));
      focusKey("modern");
      renderDemoOutput();
    });
  }

  function initScrollReveals() {
    const items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );

    items.forEach((el) => observer.observe(el));
  }

  function initAnalyzerModal() {
    const modal = document.getElementById("analyzerModal");
    const openBtns = document.querySelectorAll(".js-open-analyzer");
    const closeBtn = document.getElementById("closeAnalyzerBtn");
    const form = document.getElementById("analyzerForm");
    const briefInput = document.getElementById("briefInput");
    const projectType = document.getElementById("projectType");
    const errorEl = document.getElementById("analyzerError");
    const charCount = document.getElementById("charCount");
    const loadingEl = document.getElementById("analyzerLoading");
    const loadingStepText = document.getElementById("loadingStepText");
    const resultsEl = document.getElementById("analyzerResults");
    const resetBtn = document.getElementById("resetAnalyzerBtn");
    const modalTabs = document.querySelectorAll("[data-modal-tab]");
    const modalPanels = document.querySelectorAll("[data-modal-panel]");

    const historyToggleBtn = document.getElementById("historyToggleBtn");
    const historyDrawer = document.getElementById("historyDrawer");
    const historyList = document.getElementById("historyList");
    const historyCount = document.getElementById("historyCount");
    const clearHistoryBtn = document.getElementById("clearHistoryBtn");

    const resHighlightedText = document.getElementById("resHighlightedText");
    const resAmbiguities = document.getElementById("resAmbiguities");
    const resMissing = document.getElementById("resMissing");
    const resConflictBlock = document.getElementById("resConflictBlock");
    const resConflicts = document.getElementById("resConflicts");
    const resQuestionsList = document.getElementById("resQuestionsList");
    const resBriefDocument = document.getElementById("resBriefDocument");

    const applyAnswersBtn = document.getElementById("applyAnswersBtn");
    const copyBriefBtn = document.getElementById("copyBriefBtn");
    const downloadBriefBtn = document.getElementById("downloadBriefBtn");
    const printBriefBtn = document.getElementById("printBriefBtn");

    let activeAnalysis = null;
    let lastFocusedEl = null;

    const updateCharCount = () => {
      charCount.textContent = `${briefInput.value.length} characters`;
    };

    const setModalTab = (tabName) => {
      modalTabs.forEach((t) => {
        const isActive = t.getAttribute("data-modal-tab") === tabName;
        t.classList.toggle("active", isActive);
        t.setAttribute("aria-selected", String(isActive));
      });
      modalPanels.forEach((p) => {
        const match = p.getAttribute("data-modal-panel") === tabName;
        p.hidden = !match;
        p.classList.toggle("active", match);
      });
    };

    const showView = (view) => {
      form.hidden = view !== "form";
      loadingEl.hidden = view !== "loading";
      resultsEl.hidden = view !== "results";
    };

    const renderHistory = () => {
      const items = BriefReadyStorage.getAll();
      historyCount.textContent = String(items.length);
      if (!items.length) {
        historyList.innerHTML =
          '<p class="history-empty">No briefs analyzed yet. Run an analysis to save it here.</p>';
        return;
      }

      historyList.innerHTML = items
        .map((item) => {
          const dateLabel = new Date(item.createdAt).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          });
          return `
            <div class="history-item">
              <button type="button" class="history-item-btn" data-open-history="${escapeHTML(item.id)}">
                <span class="history-item-title">${escapeHTML(item.summaryTitle)}</span>
                <span class="history-item-meta">${escapeHTML(item.projectType)} · ${escapeHTML(dateLabel)} · Local sample</span>
              </button>
              <button type="button" class="history-del-btn" data-delete-history="${escapeHTML(item.id)}" aria-label="Delete saved brief">Delete</button>
            </div>
          `;
        })
        .join("");

      historyList.querySelectorAll("[data-open-history]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-open-history");
          const found = BriefReadyStorage.getAll().find((x) => x.id === id);
          if (found) {
            activeAnalysis = found;
            renderAnalysis(found);
            showView("results");
            setModalTab("findings");
            historyDrawer.hidden = true;
            historyToggleBtn.setAttribute("aria-expanded", "false");
          }
        });
      });

      historyList.querySelectorAll("[data-delete-history]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-delete-history");
          BriefReadyStorage.remove(id);
          renderHistory();
        });
      });
    };

    const renderStructuredBrief = (analysis) => {
      const answeredCount = analysis.questions.filter((q) => q.answer && q.answer.trim()).length;
      const statusLabel =
        answeredCount === analysis.questions.length
          ? "Ready for sign-off"
          : `Draft · ${answeredCount}/${analysis.questions.length} answered`;

      const missingHTML = analysis.missingInfo.length
        ? analysis.missingInfo
            .map((m) => `<li><strong>${escapeHTML(m.label)}:</strong> ${escapeHTML(m.detail)}</li>`)
            .join("")
        : "<li>No major structural gaps flagged in initial pass.</li>";

      const conflictHTML = analysis.contradictions.length
        ? `
          <div class="brief-doc-section">
            <h4>Potential Contradictions</h4>
            <ul>
              ${analysis.contradictions
                .map((c) => `<li><strong>${escapeHTML(c.title)}:</strong> ${escapeHTML(c.detail)}</li>`)
                .join("")}
            </ul>
          </div>`
        : "";

      const qaHTML = analysis.questions
        .map((q) => {
          const ans = q.answer && q.answer.trim() ? escapeHTML(q.answer.trim()) : "<em>Pending client response</em>";
          return `<li><strong>${escapeHTML(q.category)}:</strong> ${escapeHTML(q.prompt)}<br /><span>Answer: ${ans}</span></li>`;
        })
        .join("");

      resBriefDocument.innerHTML = `
        <div class="brief-doc-header">
          <div>
            <h3>${escapeHTML(analysis.projectType)} — Project Brief</h3>
            <span class="mono-label">Sample Analysis Output · BriefReady Prototype</span>
          </div>
          <span class="status-tag status-tag-green">${escapeHTML(statusLabel)}</span>
        </div>

        <div class="brief-doc-section">
          <h4>01 · Original Client Request</h4>
          <p>${escapeHTML(analysis.rawText)}</p>
        </div>

        <div class="brief-doc-section">
          <h4>02 · Flagged Ambiguities</h4>
          <ul>
            ${analysis.ambiguities
              .map((a) => `<li><strong>${escapeHTML(a.phrase)}:</strong> ${escapeHTML(a.detail)}</li>`)
              .join("")}
          </ul>
        </div>

        <div class="brief-doc-section">
          <h4>03 · Missing Information</h4>
          <ul>${missingHTML}</ul>
        </div>

        ${conflictHTML}

        <div class="brief-doc-section">
          <h4>04 · Clarification Questions &amp; Decisions</h4>
          <ul>${qaHTML}</ul>
        </div>

        <div class="brief-doc-section">
          <h4>05 · Recommended Next Steps</h4>
          <ul>
            <li>Share any pending clarification questions with stakeholders before estimating effort.</li>
            <li>Lock design references, payment or API integrations, and phase-one release dates.</li>
            <li>Export this brief to PDF or Markdown for kickoff alignment.</li>
          </ul>
        </div>
      `;
    };

    const renderAnalysis = (analysis) => {
      resHighlightedText.innerHTML = BriefReadyAnalyzer.renderHighlightedHTML(
        analysis.rawText,
        analysis.highlightSpans
      );

      resAmbiguities.innerHTML = analysis.ambiguities
        .map((a) => `<li><strong>${escapeHTML(a.phrase)}:</strong> ${escapeHTML(a.detail)}</li>`)
        .join("");

      resMissing.innerHTML = analysis.missingInfo.length
        ? analysis.missingInfo
            .map((m) => `<li><strong>${escapeHTML(m.label)}:</strong> ${escapeHTML(m.detail)}</li>`)
            .join("")
        : "<li>No major missing categories detected in this sample scan.</li>";

      if (analysis.contradictions.length) {
        resConflictBlock.hidden = false;
        resConflicts.innerHTML = analysis.contradictions
          .map((c) => `<li><strong>${escapeHTML(c.title)}:</strong> ${escapeHTML(c.detail)}</li>`)
          .join("");
      } else {
        resConflictBlock.hidden = true;
      }

      resQuestionsList.innerHTML = analysis.questions
        .map(
          (q) => `
          <div class="modal-q-item">
            <span class="modal-q-cat">${escapeHTML(q.category)}</span>
            <label for="input_${escapeHTML(q.id)}">${escapeHTML(q.prompt)}</label>
            <input
              type="text"
              class="text-input"
              id="input_${escapeHTML(q.id)}"
              data-answer-id="${escapeHTML(q.id)}"
              value="${escapeHTML(q.answer || "")}"
              placeholder="Optional: add client decision or answer…"
            />
          </div>
        `
        )
        .join("");

      renderStructuredBrief(analysis);
    };

    const openModal = (presetKey = "") => {
      lastFocusedEl = document.activeElement;
      if (presetKey && SAMPLE_PRESETS[presetKey]) {
        projectType.value = SAMPLE_PRESETS[presetKey].projectType;
        briefInput.value = SAMPLE_PRESETS[presetKey].text;
        updateCharCount();
        showView("form");
      } else if (!activeAnalysis) {
        showView("form");
      }
      errorEl.hidden = true;
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      renderHistory();
      setTimeout(() => {
        if (!form.hidden) briefInput.focus();
      }, 60);
    };

    const closeModal = () => {
      modal.hidden = true;
      document.body.style.overflow = "";
      historyDrawer.hidden = true;
      historyToggleBtn.setAttribute("aria-expanded", "false");
      if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
        lastFocusedEl.focus();
      }
    };

    openBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        openModal(btn.getAttribute("data-preset") || "");
      });
    });

    closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.hidden) closeModal();
    });

    document.querySelectorAll("[data-load-preset]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const key = chip.getAttribute("data-load-preset");
        const preset = SAMPLE_PRESETS[key];
        if (!preset) return;
        projectType.value = preset.projectType;
        briefInput.value = preset.text;
        errorEl.hidden = true;
        updateCharCount();
      });
    });

    briefInput.addEventListener("input", () => {
      updateCharCount();
      if (!errorEl.hidden) errorEl.hidden = true;
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = briefInput.value.trim();
      if (text.length < 10) {
        errorEl.hidden = false;
        briefInput.focus();
        return;
      }

      showView("loading");
      loadingStepText.textContent = "Scanning for ambiguous phrases and missing specifications…";
      const stepTimer = setTimeout(() => {
        loadingStepText.textContent = "Drafting clarification questions and structured project brief…";
      }, 340);

      try {
        const result = await BriefReadyAnalyzer.analyze(text, projectType.value);
        clearTimeout(stepTimer);
        activeAnalysis = result;
        BriefReadyStorage.save(result);
        renderHistory();
        renderAnalysis(result);
        showView("results");
        setModalTab("findings");
      } catch (err) {
        clearTimeout(stepTimer);
        showView("form");
        errorEl.textContent = "Unable to analyze request right now. Please try again.";
        errorEl.hidden = false;
        console.error(err);
      }
    });

    resetBtn.addEventListener("click", () => {
      showView("form");
      briefInput.focus();
    });

    modalTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        setModalTab(tab.getAttribute("data-modal-tab"));
      });
    });

    applyAnswersBtn.addEventListener("click", () => {
      if (!activeAnalysis) return;
      resQuestionsList.querySelectorAll("[data-answer-id]").forEach((input) => {
        const id = input.getAttribute("data-answer-id");
        const q = activeAnalysis.questions.find((item) => item.id === id);
        if (q) q.answer = input.value.trim();
      });
      BriefReadyStorage.save(activeAnalysis);
      renderStructuredBrief(activeAnalysis);
      setModalTab("brief");
      showToast("Structured brief updated with your answers.");
    });

    historyToggleBtn.addEventListener("click", () => {
      const opening = historyDrawer.hidden;
      historyDrawer.hidden = !opening;
      historyToggleBtn.setAttribute("aria-expanded", String(opening));
    });

    clearHistoryBtn.addEventListener("click", () => {
      BriefReadyStorage.clear();
      renderHistory();
      showToast("Local project history cleared.");
    });

    copyBriefBtn.addEventListener("click", async () => {
      if (!activeAnalysis) return;
      const md = BriefReadyAnalyzer.toMarkdown(activeAnalysis);
      try {
        await navigator.clipboard.writeText(md);
        showToast("Project brief copied as Markdown.");
      } catch {
        showToast("Copy unavailable in this browser context.");
      }
    });

    downloadBriefBtn.addEventListener("click", () => {
      if (!activeAnalysis) return;
      const md = BriefReadyAnalyzer.toMarkdown(activeAnalysis);
      const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "briefready-project-brief.md";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Downloaded briefready-project-brief.md");
    });

    printBriefBtn.addEventListener("click", () => {
      if (!activeAnalysis) return;
      setModalTab("brief");
      window.print();
    });

    updateCharCount();
    renderHistory();
  }

  /* ------------------------------------------------------------------------
     7. Bootstrap
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initNavbar();
    initWorkflow();
    initInteractiveDemo();
    initScrollReveals();
    initAnalyzerModal();
  });

  // Export clean namespace for future backend integration/debugging
  window.BriefReady = {
    config: BriefReadyConfig,
    analyzer: BriefReadyAnalyzer,
    storage: BriefReadyStorage,
  };
})();
