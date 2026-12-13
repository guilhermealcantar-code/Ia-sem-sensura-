/* AI Horde Chat — comportamento do tema.
   Não altera a lógica do chat: só desenha por cima do que a página já faz. */
(() => {
  "use strict";
  if (window.__hordeTema) return;
  window.__hordeTema = true;

  const $ = (s, r = document) => r.querySelector(s);
  const chat = $("#chat");
  const header = $("header");
  const status = $("#status");
  const form = $("#form");
  const label = $("#active-model-label");
  const modal = $("#modal");
  if (!chat || !header) return;

  const root = document.documentElement;

  /* ---------- marca: um enxame convergindo ---------- */
  const MARK =
    '<svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true"><g fill="currentColor">' +
    '<circle cx="16" cy="16" r="4"/>' +
    '<circle cx="16" cy="4.5" r="2.4" opacity=".85"/>' +
    '<circle cx="26" cy="9" r="1.8" opacity=".85"/>' +
    '<circle cx="27" cy="20.5" r="2.2" opacity=".85"/>' +
    '<circle cx="15" cy="27.5" r="1.7" opacity=".85"/>' +
    '<circle cx="5.5" cy="22" r="2.5" opacity=".85"/>' +
    '<circle cx="6.5" cy="9.5" r="1.9" opacity=".85"/>' +
    "</g></svg>";

  /* ---------- topo ---------- */
  const brand = document.createElement("div");
  brand.className = "brand";
  brand.innerHTML =
    MARK +
    '<div class="brand-text"><span class="brand-name">AI Horde</span>' +
    '<span class="brand-model"></span></div>';
  header.insertBefore(brand, header.firstChild);
  const modelEl = $(".brand-model", brand);

  const syncModel = () => {
    const raw = ((label && label.textContent) || "").replace(/^Modelo:\s*/i, "").trim();
    modelEl.textContent = raw.replace(/^[^/\s]+\//, "") || "—";
  };
  syncModel();
  if (label) {
    new MutationObserver(syncModel).observe(label, { childList: true, characterData: true, subtree: true });
  }

  const nameBtn = (sel, txt) => {
    const el = $(sel);
    if (!el) return;
    el.setAttribute("aria-label", txt);
    el.setAttribute("title", txt);
  };
  nameBtn("#clear", "Nova conversa");
  nameBtn("#cfg", "Modelo e prompt");
  nameBtn("#send", "Enviar");

  /* ---------- estado vazio ---------- */
  const hero = document.createElement("div");
  hero.className = "hero";
  hero.setAttribute("aria-hidden", "true");
  hero.innerHTML =
    MARK +
    "<h2>Qual é a sua pergunta?</h2>" +
    "<p>As respostas vêm de computadores voluntários da rede AI Horde. Se houver fila, você acompanha por aqui.</p>";
  document.body.insertBefore(hero, chat);

  const syncEmpty = () => {
    document.body.classList.toggle("is-empty", !chat.querySelector(".msg.user, .msg.assistant, .msg.err"));
  };
  syncEmpty();

  const syncLayout = () => {
    root.style.setProperty("--chat-top", chat.offsetTop + "px");
    root.style.setProperty("--chat-bottom", Math.max(0, document.body.clientHeight - chat.offsetTop - chat.offsetHeight) + "px");
  };
  syncLayout();
  if (window.ResizeObserver) new ResizeObserver(syncLayout).observe(chat);
  window.addEventListener("resize", syncLayout);

  /* ---------- fila: o enxame ---------- */
  if (status) {
    const sw = document.createElement("span");
    sw.className = "swarm";
    sw.setAttribute("aria-hidden", "true");
    sw.innerHTML = "<i></i>".repeat(7);
    status.insertBefore(sw, status.firstChild);
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
  }

  /* ---------- markdown leve (sem innerHTML: o texto da IA nunca vira HTML) ---------- */
  const INLINE_SRC = "(`[^`\\n]+`)|(\\*\\*[^*\\n]+?\\*\\*)|(\\*[^*\\s][^*\\n]*?\\*)|(\\[[^\\]\\n]+\\]\\(https?:\\/\\/[^)\\s]+\\))";

  function inline(text, parent) {
    const re = new RegExp(INLINE_SRC, "g");
    let last = 0;
    let m;
    while ((m = re.exec(text))) {
      if (m.index > last) parent.appendChild(document.createTextNode(text.slice(last, m.index)));
      const t = m[0];
      let el;
      if (m[1]) {
        el = document.createElement("code");
        el.textContent = t.slice(1, -1);
      } else if (m[2]) {
        el = document.createElement("strong");
        inline(t.slice(2, -2), el);
      } else if (m[3]) {
        el = document.createElement("em");
        inline(t.slice(1, -1), el);
      } else {
        const mm = /^\[([^\]]+)\]\((.+)\)$/.exec(t);
        el = document.createElement("a");
        el.href = mm[2];
        el.target = "_blank";
        el.rel = "noopener noreferrer";
        inline(mm[1], el);
      }
      parent.appendChild(el);
      last = re.lastIndex;
    }
    if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
  }

  const STEP = /^\*{0,2}\s*Passo\s+(\d+)\b\s*[:.\-–—]?\s*(.*)$/i;
  const LIST = /^\s*([-*•]|\d+[.)])\s+(.*)$/;

  function renderMarkdown(src) {
    const out = document.createDocumentFragment();
    const lines = String(src).replace(/\r\n?/g, "\n").split("\n");
    let target = out;
    let para = [];
    let i = 0;

    const endPara = () => {
      if (!para.length) return;
      const p = document.createElement("p");
      inline(para.join("\n"), p);
      target.appendChild(p);
      para = [];
    };

    const newStep = (n, title, cont) => {
      const sec = document.createElement("section");
      sec.className = "step";
      const b = document.createElement("span");
      b.className = "step-n";
      b.textContent = n;
      sec.appendChild(b);
      if (title) {
        const h = document.createElement("h4");
        h.className = "step-h";
        inline(title, h);
        sec.appendChild(h);
      }
      out.appendChild(sec);
      target = sec;
      if (cont) para.push(cont);
    };

    while (i < lines.length) {
      const line = lines[i];

      if (/^\s*```/.test(line)) {
        endPara();
        const buf = [];
        i++;
        while (i < lines.length && !/^\s*```/.test(lines[i])) buf.push(lines[i++]);
        i++;
        const pre = document.createElement("pre");
        const code = document.createElement("code");
        code.textContent = buf.join("\n");
        pre.appendChild(code);
        target.appendChild(pre);
        continue;
      }

      if (!line.trim()) { endPara(); i++; continue; }

      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
        endPara();
        target.appendChild(document.createElement("hr"));
        i++;
        continue;
      }

      const sm = STEP.exec(line.replace(/^\s*#{1,4}\s*/, ""));
      if (sm) {
        endPara();
        const lead = /^\s*(#{1,4}\s*)?\*\*/.test(line);
        const rest = sm[2].trim();
        let title = "";
        let cont = "";
        if (lead && rest.startsWith("**")) cont = rest.slice(2);
        else if (lead && rest.includes("**")) {
          const k = rest.indexOf("**");
          title = rest.slice(0, k);
          cont = rest.slice(k + 2);
        } else if (rest.length <= 80) title = rest;
        else cont = rest;
        newStep(sm[1], title.replace(/[:.\s]+$/, "").trim(), cont.replace(/^[:.\-–—\s]+/, "").trim());
        i++;
        continue;
      }

      const hm = /^\s*(#{1,4})\s+(.*)$/.exec(line);
      if (hm) {
        endPara();
        const h = document.createElement("h4");
        inline(hm[2].replace(/\s*#+\s*$/, ""), h);
        target.appendChild(h);
        i++;
        continue;
      }

      const lm = LIST.exec(line);
      if (lm) {
        endPara();
        const ordered = /\d/.test(lm[1]);
        const list = document.createElement(ordered ? "ol" : "ul");
        if (ordered) {
          const start = parseInt(lm[1], 10);
          if (start > 1) list.start = start;
        }
        while (i < lines.length) {
          const m = LIST.exec(lines[i]);
          if (!m || /\d/.test(m[1]) !== ordered) break;
          const li = document.createElement("li");
          inline(m[2], li);
          list.appendChild(li);
          i++;
        }
        target.appendChild(list);
        continue;
      }

      if (/^\s*>/.test(line)) {
        endPara();
        const buf = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ""));
        const bq = document.createElement("blockquote");
        inline(buf.join("\n"), bq);
        target.appendChild(bq);
        continue;
      }

      para.push(line);
      i++;
    }
    endPara();
    return out;
  }

  /* ---------- rolagem: respostas longas começam no topo ---------- */
  let keepTop = null;
  let touching = false;
  let lastInput = 0;
  const tick = () => { lastInput = performance.now(); };
  chat.addEventListener("touchstart", () => { touching = true; tick(); }, { passive: true });
  chat.addEventListener("touchend", () => { touching = false; tick(); }, { passive: true });
  chat.addEventListener("touchcancel", () => { touching = false; tick(); }, { passive: true });
  chat.addEventListener("wheel", tick, { passive: true });
  chat.addEventListener("scroll", () => {
    if (touching || performance.now() - lastInput < 1500) keepTop = chat.scrollTop;
  }, { passive: true });

  function alignTop(msg) {
    if (msg.offsetHeight <= chat.clientHeight * 0.85) { keepTop = null; return; }
    chat.scrollTop += msg.getBoundingClientRect().top - chat.getBoundingClientRect().top - 12;
    keepTop = chat.scrollTop;
  }

  /* ---------- copiar ---------- */
  function fallbackCopy(t) {
    const ta = document.createElement("textarea");
    ta.value = t;
    ta.style.cssText = "position:fixed;top:0;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) { /* sem permissão */ }
    ta.remove();
  }
  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(t).catch(() => fallbackCopy(t));
    }
    fallbackCopy(t);
    return Promise.resolve();
  }

  chat.addEventListener("click", (e) => {
    const btn = e.target.closest && e.target.closest(".copy-btn");
    if (!btn) return;
    const md = btn.closest(".msg") && btn.closest(".msg").querySelector(".md");
    if (!md) return;
    copyText(md.innerText).then(() => {
      btn.textContent = "Copiado";
      setTimeout(() => { btn.textContent = "Copiar"; }, 1600);
    });
  });

  /* ---------- aplica o formato nas respostas ---------- */
  function enhance(msg) {
    if (msg.dataset.tema) return;
    const raw = msg.firstChild;
    if (!raw || raw.nodeType !== 3) return;
    msg.dataset.tema = "1";

    const md = document.createElement("div");
    md.className = "md";
    msg.insertBefore(md, raw.nextSibling);

    const render = () => {
      md.textContent = "";
      md.appendChild(renderMarkdown(raw.nodeValue));
    };
    render();
    msg.classList.add("md-ready");

    // a página reescreve o texto quando continua a resposta em outro bloco
    new MutationObserver(() => {
      render();
      if (keepTop !== null) chat.scrollTop = keepTop;
      scheduleSave();
    }).observe(raw, { characterData: true });

    const footer = $(".msg-footer", msg);
    if (footer) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "copy-btn";
      b.textContent = "Copiar";
      footer.appendChild(b);
    }
    alignTop(msg);
  }

  new MutationObserver((records) => {
    for (const r of records) {
      r.addedNodes.forEach((n) => {
        if (n.nodeType === 1 && n.classList.contains("msg") && n.classList.contains("assistant")) enhance(n);
      });
    }
    syncEmpty();
    onChatChange(records);
  }).observe(chat, { childList: true });

  /* ---------- ajustes: fechar tocando fora ou com Esc ---------- */
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) { const c = $("#close-cfg"); if (c) c.click(); }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.style.display === "flex") { const c = $("#close-cfg"); if (c) c.click(); }
    });
  }


  /* ---------- histórico de conversas ---------- */
  const KEY = "tema_conversas_v1";
  let currentId = null;
  let restoring = false;
  let skipSave = false;
  let justSaved = false;
  let saveTimer = null;

  const el = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  const estaOcupado = () => {
    try { return typeof isBusy !== "undefined" && !!isBusy; } catch (e) { return false; }
  };

  function lerConvs() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function gravarConvs(list) {
    list.sort((a, b) => b.ts - a.ts);
    list.length = Math.min(list.length, 60);
    for (;;) {
      try { localStorage.setItem(KEY, JSON.stringify(list)); return; }
      catch (e) { if (!list.length) return; list.pop(); }
    }
  }

  function snapshot() {
    const msgs = [];
    chat.querySelectorAll(".msg.user, .msg.assistant").forEach((m) => {
      if (m.classList.contains("user")) {
        msgs.push({ role: "user", text: m.textContent });
      } else {
        const raw = m.firstChild;
        if (!raw || raw.nodeType !== 3) return;
        const tag = $(".model-tag", m);
        msgs.push({ role: "assistant", text: raw.nodeValue, meta: tag ? tag.textContent : "" });
      }
    });
    return msgs;
  }
  function deriveHistory(msgs) {
    const h = [];
    for (let i = 0; i < msgs.length - 1; i++) {
      if (msgs[i].role === "user" && msgs[i + 1].role === "assistant") {
        h.push({ role: "user", content: msgs[i].text }, { role: "assistant", content: msgs[i + 1].text });
        i++;
      }
    }
    return h;
  }
  function tituloDe(msgs) {
    const u = msgs.find((m) => m.role === "user");
    const t = ((u && u.text) || "").replace(/\s+/g, " ").trim();
    return t.length > 70 ? t.slice(0, 70) + "…" : t || "Sem título";
  }
  function novoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function saveNow() {
    clearTimeout(saveTimer);
    const msgs = snapshot();
    if (!msgs.some((m) => m.role === "user")) return;
    const list = lerConvs();
    const json = JSON.stringify(msgs);
    let c = currentId ? list.find((x) => x.id === currentId) : null;
    if (c && JSON.stringify(c.msgs) === json) return;
    if (!c) {
      if (!currentId) currentId = novoId();
      c = { id: currentId, title: "", ts: 0, msgs: [] };
      list.push(c);
    }
    c.msgs = msgs;
    c.title = tituloDe(msgs);
    c.ts = Date.now();
    gravarConvs(list);
  }
  function scheduleSave() {
    if (restoring) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 500);
  }
  function onChatChange(records) {
    for (const r of records) {
      r.addedNodes.forEach((n) => {
        if (n.nodeType === 1 && n.classList.contains("info") && /Histórico limpo/i.test(n.textContent)) {
          n.textContent = justSaved ? "Nova conversa. A anterior ficou salva no menu." : "Nova conversa.";
        }
      });
    }
    scheduleSave();
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) saveNow(); });
  window.addEventListener("pagehide", saveNow);

  // "Nova conversa" (o botão original de limpar): guarda a atual antes de a página apagar a tela
  header.addEventListener("click", (e) => {
    if (!e.target.closest || !e.target.closest("#clear")) return;
    const had = snapshot().some((m) => m.role === "user");
    if (had && !skipSave) saveNow();
    justSaved = had && !skipSave;
    skipSave = false;
    currentId = null;
  }, true);

  /* menu de três tracinhos + gaveta */
  const menuBtn = el("button", "btn menu-btn");
  menuBtn.type = "button";
  menuBtn.id = "menu";
  menuBtn.setAttribute("aria-label", "Conversas");
  menuBtn.setAttribute("title", "Conversas");
  menuBtn.setAttribute("aria-haspopup", "dialog");
  menuBtn.setAttribute("aria-expanded", "false");
  header.insertBefore(menuBtn, header.firstChild);

  const gaveta = el("div", "gaveta");
  gaveta.hidden = true;
  gaveta.innerHTML =
    '<div class="gaveta-fundo"></div>' +
    '<aside class="gaveta-painel" role="dialog" aria-modal="true" aria-label="Conversas">' +
    '<div class="gaveta-topo"><span class="gaveta-titulo">Conversas</span>' +
    '<button type="button" class="gaveta-x" aria-label="Fechar menu">Fechar</button></div>' +
    '<button type="button" class="gaveta-nova">Nova conversa</button>' +
    '<p class="gaveta-ocupado">Gerando resposta. Troque de conversa quando terminar.</p>' +
    '<div class="gaveta-lista"></div>' +
    '<p class="gaveta-nota">As conversas ficam salvas só neste aparelho.</p>' +
    "</aside>";
  document.body.appendChild(gaveta);
  const lista = $(".gaveta-lista", gaveta);

  function grupoDe(ts) {
    const dia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diff = Math.round((dia(new Date()) - dia(new Date(ts))) / 86400000);
    if (diff <= 0) return "Hoje";
    if (diff === 1) return "Ontem";
    if (diff <= 7) return "Últimos 7 dias";
    return "Mais antigas";
  }
  function rotuloHora(ts) {
    const d = new Date(ts);
    return grupoDe(ts) === "Hoje"
      ? d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
      : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  }

  function renderLista() {
    const list = lerConvs().sort((a, b) => b.ts - a.ts);
    lista.textContent = "";
    if (!list.length) {
      lista.appendChild(el("p", "gaveta-vazio", "Nenhuma conversa ainda. As que você começar aparecem aqui."));
      return;
    }
    let grupo = "";
    for (const c of list) {
      const g = grupoDe(c.ts);
      if (g !== grupo) { grupo = g; lista.appendChild(el("div", "gaveta-grupo", g)); }
      const row = el("div", "gaveta-item" + (c.id === currentId ? " atual" : ""));
      const abrir = el("button", "gaveta-abrir");
      abrir.type = "button";
      abrir.dataset.id = c.id;
      abrir.appendChild(el("span", "gaveta-t", c.title || "Sem título"));
      abrir.appendChild(el("span", "gaveta-h", rotuloHora(c.ts)));
      const del = el("button", "gaveta-del");
      del.type = "button";
      del.dataset.id = c.id;
      del.setAttribute("aria-label", "Apagar conversa");
      row.appendChild(abrir);
      row.appendChild(del);
      lista.appendChild(row);
    }
  }

  function abrirGaveta() {
    saveNow();
    renderLista();
    gaveta.classList.toggle("ocupado", estaOcupado());
    gaveta.classList.remove("fechando");
    gaveta.hidden = false;
    menuBtn.setAttribute("aria-expanded", "true");
    $(".gaveta-x", gaveta).focus();
  }
  function fecharGaveta() {
    if (gaveta.hidden || gaveta.classList.contains("fechando")) return;
    gaveta.classList.add("fechando");
    menuBtn.setAttribute("aria-expanded", "false");
    setTimeout(() => { gaveta.hidden = true; gaveta.classList.remove("fechando"); }, 190);
  }
  function avisarOcupado() { gaveta.classList.add("ocupado"); }

  function abrirConversa(id) {
    if (estaOcupado()) { avisarOcupado(); return; }
    if (id === currentId) { fecharGaveta(); return; }
    saveNow();
    const c = lerConvs().find((x) => x.id === id);
    if (!c) return;
    restoring = true;
    chat.innerHTML = "";
    for (const m of c.msgs) {
      window.addMessage(m.role, m.text, m.role === "assistant" && m.meta ? m.meta : undefined);
    }
    try { history = deriveHistory(c.msgs); } catch (e) { /* segue sem o contexto */ }
    currentId = id;
    keepTop = null;
    syncEmpty();
    setTimeout(() => { restoring = false; }, 80);
    fecharGaveta();
    requestAnimationFrame(() => { chat.scrollTop = chat.scrollHeight; });
  }

  function apagarConversa(id) {
    if (id === currentId && estaOcupado()) { avisarOcupado(); return; }
    gravarConvs(lerConvs().filter((c) => c.id !== id));
    if (id === currentId) {
      skipSave = true;
      const b = $("#clear");
      if (b) b.click();
    }
    renderLista();
  }

  menuBtn.addEventListener("click", abrirGaveta);
  $(".gaveta-x", gaveta).addEventListener("click", fecharGaveta);
  $(".gaveta-fundo", gaveta).addEventListener("click", fecharGaveta);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !gaveta.hidden) fecharGaveta(); });

  $(".gaveta-nova", gaveta).addEventListener("click", () => {
    if (estaOcupado()) { avisarOcupado(); return; }
    if (chat.querySelector(".msg.user")) { const b = $("#clear"); if (b) b.click(); }
    fecharGaveta();
  });

  lista.addEventListener("click", (e) => {
    const abrir = e.target.closest(".gaveta-abrir");
    if (abrir) { abrirConversa(abrir.dataset.id); return; }
    const del = e.target.closest(".gaveta-del");
    if (!del) return;
    if (del.classList.contains("confirmar")) { apagarConversa(del.dataset.id); return; }
    del.classList.add("confirmar");
    del.textContent = "Apagar?";
    setTimeout(() => {
      if (del.isConnected) { del.classList.remove("confirmar"); del.textContent = ""; }
    }, 2500);
  });

  /* ---------- aviso: em desenvolvimento (aparece a cada abertura) ---------- */
  const aviso = document.createElement("div");
  aviso.className = "aviso";
  aviso.setAttribute("role", "dialog");
  aviso.setAttribute("aria-modal", "true");
  aviso.setAttribute("aria-labelledby", "aviso-titulo");
  aviso.innerHTML =
    '<div class="aviso-card">' +
    '<button type="button" class="aviso-x" aria-label="Fechar aviso" title="Fechar">Fechar</button>' +
    MARK +
    '<h2 id="aviso-titulo">Esta IA está em desenvolvimento</h2>' +
    "<p>Ela pode errar, demorar na fila ou sair do ar. Estamos ajustando.</p>" +
    "<p class=\"aviso-nota\">Suas mensagens passam por computadores voluntários da rede. Não envie dados pessoais.</p>" +
    "</div>";
  document.body.appendChild(aviso);
  const fecharAviso = () => {
    aviso.hidden = true;
    document.removeEventListener("keydown", escAviso);
  };
  const escAviso = (e) => { if (e.key === "Escape") fecharAviso(); };
  $(".aviso-x", aviso).addEventListener("click", fecharAviso);
  aviso.addEventListener("click", (e) => { if (e.target === aviso) fecharAviso(); });
  document.addEventListener("keydown", escAviso);
  $(".aviso-x", aviso).focus();
})();
