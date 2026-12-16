/* AI Horde Chat — comportamento do tema.
   Não altera a lógica do chat: só desenha por cima do que a página já faz. */
(() => {
  "use strict";
  if (window.__hordeTema) return;
  window.__hordeTema = true;

  /* ====== PESSOAS ONLINE (Firebase) ======
     Cole aqui o firebaseConfig do seu projeto (Firebase > Configurações do projeto > Seus apps).
     O campo databaseURL é obrigatório (Realtime Database). Enquanto estiver vazio, o contador não aparece. */
  const DIAGNOSTICO_ONLINE = true; // mostra o motivo se o contador falhar; troque para false depois que funcionar
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyB2XsEdKIxkEi1XVlmSXWz7SaU2uIga4i0",
    authDomain: "iaaa-99ce1.firebaseapp.com",
    databaseURL: "https://iaaa-99ce1-default-rtdb.firebaseio.com",
    projectId: "iaaa-99ce1",
    appId: "1:447150014580:web:ceeaff6f350f631bc05121"
  };

  // o HTML novo usa outros ids; aceita os dois
  const ALIAS = { "#clear": "#clear-btn", "#cfg": "#cfg-btn", "#close-cfg": "#cfg-close", "#active-model-label": "#model-label" };
  const $ = (s, r = document) => r.querySelector(ALIAS[s] ? ALIAS[s] + "," + s : s);
  const chat = $("#chat");
  const header = $("header");
  const status = $("#status");
  const form = $("body > footer");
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
  nameBtn("#code-mode-btn", "Modo código");
  nameBtn("#send", "Enviar");

  /* ---------- estado vazio ---------- */
  const hero = document.createElement("div");
  hero.className = "hero";
  hero.setAttribute("aria-hidden", "true");
  hero.innerHTML = MARK;
  document.body.insertBefore(hero, chat);

  chat.querySelectorAll(".msg.info").forEach((m) => {
    if (/^Modo Turbo ativo/i.test(m.textContent.trim())) m.remove();
  });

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

  /* ---------- sem nome de modelo no chat ---------- */
  const estilo = document.createElement("style");
  estilo.id = "tema-js-css";
  estilo.textContent =
    ".msg-footer .model-tag{display:none!important}" +
    ".msg-footer .msg-copy-btn{display:none!important}" +
    ".arquivo-chip{display:none;margin:6px 0;padding:9px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--muted);font-size:12.5px}" +
    ".msg.assistant.pendente .arquivo-chip{display:block}" +
    ".msg.assistant.pendente .md pre.pre-grande{display:none}" +
    ".msg.assistant:has(.artifact-card) .md pre.pre-grande{display:none}" +
    ".msg.assistant.pendente .msg-footer{display:none!important}" +
    "#status{display:none!important}" +
    ".brand-online{display:none;align-items:center;gap:6px;margin-top:1px;color:var(--muted);font-size:11.5px;line-height:1.2;font-variant-numeric:tabular-nums}" +
    ".brand-online.on{display:flex}" +
    ".brand-online i{width:7px;height:7px;border-radius:50%;background:#3ecf8e;box-shadow:0 0 0 0 rgba(62,207,142,.5);animation:ao-vivo 2s ease-out infinite}" +
    "@keyframes ao-vivo{0%{box-shadow:0 0 0 0 rgba(62,207,142,.5)}100%{box-shadow:0 0 0 7px rgba(62,207,142,0)}}" +
    ".pensando{display:flex;flex-direction:column;align-items:flex-start;gap:12px;padding:4px 0 2px;font-family:var(--ui);hyphens:none;-webkit-hyphens:none;overflow-wrap:normal;word-break:normal}" +
    ".pensando *{hyphens:none;-webkit-hyphens:none;overflow-wrap:normal;word-break:normal}" +
    ".pensando-linha{display:flex;align-items:center;gap:12px;color:var(--text);font-size:13.5px;line-height:1.4}" +
    ".pensando .swarm{height:22px}" +
    ".pensando-nota{margin:0!important;box-sizing:border-box;max-width:100%;padding:10px 14px;background:var(--surface);border:1px solid var(--line);border-radius:14px;color:var(--muted);font-size:12.5px;line-height:1.5;white-space:normal!important;text-wrap:pretty}" +
    ".pensando-cancelar{background:transparent;color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:7px 13px;font:inherit;font-size:12.5px;line-height:1;cursor:pointer;transition:color .15s,background .15s}" +
    ".pensando-cancelar:hover,.pensando-cancelar:active{background:var(--surface);color:var(--text)}" +
    ".aviso-autor{display:flex;align-items:center;justify-content:center;gap:8px;color:var(--muted)}" +
    ".aviso-autor b{display:inline-block;padding:4px 11px;border-radius:999px;background:var(--surface-2,var(--surface));border:1px solid var(--accent);color:var(--accent-text,var(--accent));font-weight:600;font-size:12.5px;letter-spacing:.02em}" +
    ".revela{animation:revela .5s ease-out backwards}" +
    "@keyframes revela{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}" +
    ".parte-aviso{display:none;flex-direction:column;align-items:flex-start;gap:10px;margin-top:16px;padding:12px 14px;box-sizing:border-box;max-width:100%;background:var(--surface);border:1px solid var(--line);border-radius:14px;color:var(--muted);font-family:var(--ui);font-size:13.5px;line-height:1.55;white-space:normal;hyphens:none;-webkit-hyphens:none;overflow-wrap:normal;word-break:normal;text-wrap:pretty}" +
    ".parte-aviso-linha{display:flex;align-items:flex-start;gap:12px}" +
    ".parte-aviso .swarm{margin-top:1px}" +
    ".msg.assistant.pendente:not(.aguardando) .parte-aviso{display:flex}" +
    "@media (prefers-reduced-motion:reduce){.revela{animation:none}}";
  document.head.appendChild(estilo);

  // a barra de espera mostra só o andamento (fila / tempo), nunca o nome do modelo
  const statusTxt = $("#status-txt");
  function limparStatus(t) {
    const m = /^(Rápido|Expandindo|Gerando|Corrida turbo)\s*\((.*)\)\s*$/.exec(t);
    if (m) {
      const partes = m[2].split("|").map((x) => x.trim()).filter(Boolean).slice(1);
      const base = m[1] === "Expandindo" ? "Expandindo resposta" : "Gerando resposta";
      return partes.length ? base + " · " + partes.join(" · ") : base + "…";
    }
    if (/^Worker caiu/i.test(t)) return "Reconectando na fila…";
    return t;
  }
  if (statusTxt) {
    new MutationObserver(() => {
      const atual = statusTxt.textContent;
      const novo = limparStatus(atual);
      if (novo !== atual) statusTxt.textContent = novo;
    }).observe(statusTxt, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- markdown leve (sem innerHTML: o texto da IA nunca vira HTML) ---------- */
  const INLINE_SRC = "(`[^`\\n]+`)|(\\*\\*[^*\\n]+?\\*\\*)|(\\*[^*\\s][^*\\n]*?\\*)|(\\[[^\\]\\n]+\\]\\(https?:\\/\\/[^)\\s]+\\))";

  function addTexto(parent, str) {
    const partes = str.match(/[\s\S]*?(?:[.!?…]+(?:\s+|$)|\n+|$)/g) || [str];
    for (const p of partes) {
      if (!p) continue;
      const sp = document.createElement("span");
      sp.className = "rv";
      sp.textContent = p;
      parent.appendChild(sp);
    }
  }

  function inline(text, parent) {
    const re = new RegExp(INLINE_SRC, "g");
    let last = 0;
    let m;
    while ((m = re.exec(text))) {
      if (m.index > last) addTexto(parent, text.slice(last, m.index));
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
    if (last < text.length) addTexto(parent, text.slice(last));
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
        if (buf.length >= 8) {
          pre.className = "pre-grande";
          const chip = document.createElement("div");
          chip.className = "arquivo-chip";
          chip.textContent = "Escrevendo o arquivo… ele aparece pronto para testar e baixar quando terminar.";
          target.appendChild(chip);
        }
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
  // o texto cru da resposta fica no primeiro <div> da bolha; o rodapé é o .msg-footer
  const corpoDe = (msg) =>
    msg.querySelector(":scope > .msg-body") ||
    Array.from(msg.children).find((c) => !c.classList.contains("msg-footer") && !c.classList.contains("md") &&
      !c.classList.contains("parte-aviso") && !c.classList.contains("artifact-card"));

  function pensando() {
    const w = document.createElement("div");
    w.className = "pensando";
    w.setAttribute("role", "status");

    const linha = document.createElement("div");
    linha.className = "pensando-linha";
    const sw = document.createElement("span");
    sw.className = "swarm";
    sw.setAttribute("aria-hidden", "true");
    sw.innerHTML = "<i></i>".repeat(7);
    const txt = document.createElement("span");
    txt.textContent = "Pensando…";
    linha.appendChild(sw);
    linha.appendChild(txt);

    const nota = document.createElement("p");
    nota.className = "pensando-nota";
    nota.textContent = "A IA pode demorar um pouquinho para responder. Isso é normal.";

    const cancelar = document.createElement("button");
    cancelar.type = "button";
    cancelar.className = "pensando-cancelar";
    cancelar.textContent = "Cancelar";
    cancelar.addEventListener("click", () => { const c = $("#cancel"); if (c) c.click(); });

    w.appendChild(linha);
    w.appendChild(nota);
    w.appendChild(cancelar);

    // a mensagem acompanha a espera
    const t0 = Date.now();
    const timer = setInterval(() => {
      if (!w.isConnected) { clearInterval(timer); return; }
      const s = (Date.now() - t0) / 1000;
      if (s > 45) { txt.textContent = "Ainda trabalhando nisso…"; nota.textContent = "Está na fila de computadores voluntários. Pode esperar, a resposta vem."; }
      else if (s > 12) txt.textContent = "Procurando um computador livre…";
    }, 1000);
    return w;
  }

  function enhance(msg) {
    if (msg.dataset.tema) return;
    const body = corpoDe(msg);
    if (!body) return;
    msg.dataset.tema = "1";
    if (restoring) msg.dataset.pronta = "1"; // conversa reaberta: já está completa

    const md = document.createElement("div");
    md.className = "md";
    msg.insertBefore(md, body.nextSibling);
    body.style.display = "none";
    msg.classList.add("md-ready");

    // aviso de baixo: aparece enquanto a resposta chega por partes
    const aviso = document.createElement("div");
    aviso.className = "parte-aviso";
    const linhaAviso = document.createElement("div");
    linhaAviso.className = "parte-aviso-linha";
    const swAviso = document.createElement("span");
    swAviso.className = "swarm";
    swAviso.setAttribute("aria-hidden", "true");
    swAviso.innerHTML = "<i></i>".repeat(7);
    const txtAviso = document.createElement("span");
    txtAviso.textContent = "Vai demorar um pouquinho: a resposta chega por partes. Aguarde até ela terminar.";
    linhaAviso.appendChild(swAviso);
    linhaAviso.appendChild(txtAviso);
    const cancelarAviso = document.createElement("button");
    cancelarAviso.type = "button";
    cancelarAviso.className = "pensando-cancelar";
    cancelarAviso.textContent = "Cancelar";
    cancelarAviso.addEventListener("click", () => { const c = $("#cancel"); if (c) c.click(); });
    aviso.appendChild(linhaAviso);
    aviso.appendChild(cancelarAviso);
    msg.insertBefore(aviso, md.nextSibling);

    // o texto desce linha por linha (só em resposta nova; conversa reaberta aparece inteira)
    const restaurada = !!restoring;
    const agenda = [];
    const animar = () => {
      if (restaurada) return;
      const agora = performance.now();
      const unidades = [];
      const add = (e) => {
        const rv = e.querySelectorAll(".rv");
        if (rv.length > 1) unidades.push(...rv);
        else unidades.push(e);
      };
      Array.from(md.children).forEach((b) => {
        if (b.classList.contains("step") || b.tagName === "UL" || b.tagName === "OL") Array.from(b.children).forEach(add);
        else add(b);
      });
      const novas = unidades.length - agenda.length;
      const passo = Math.max(60, Math.min(150, 7000 / Math.max(1, novas)));
      let ultimo = agenda.length ? agenda[agenda.length - 1] : agora - passo;
      unidades.forEach((u, i) => {
        if (agenda[i] === undefined) {
          ultimo = Math.max(agora, ultimo + passo);
          agenda[i] = ultimo;
        }
        const delta = agenda[i] - agora;
        if (delta > -600) {
          u.classList.add("revela");
          u.style.animationDelay = delta + "ms";
        }
      });
    };

    let esperava = null;
    const render = () => {
      // erro: a página troca a bolha por "msg err" e mostra a mensagem crua
      if (msg.classList.contains("err")) {
        md.remove();
        body.style.display = "";
        return;
      }
      const src = body.textContent;
      const aguardando = /^(\.\.\.|Gerando\.\.\.)$/.test(src.trim()); // a página põe "..." até chegar o primeiro trecho
      md.textContent = "";
      let texto = src;
      if (!aguardando && !/```/.test(texto)) {
        if (/<!DOCTYPE html[\s\S]*?<\/html>|<html[\s\S]*?<\/html>/i.test(texto)) {
          texto = texto.replace(/(<!DOCTYPE html[\s\S]*?<\/html>|<html[\s\S]*?<\/html>)/i, (m) => "\n```html\n" + m + "\n```\n");
        } else if (/<!DOCTYPE html|<html[\s>]/i.test(texto)) {
          texto = texto.replace(/(<!DOCTYPE html[\s\S]*|<html[\s\S]*)/i, (m) => "\n```html\n" + m + "\n```\n");
        }
      }
      md.appendChild(aguardando ? pensando() : renderMarkdown(texto));
      msg.classList.toggle("aguardando", aguardando);
      if (!aguardando) animar();

      if (esperava === true && !aguardando) {
        keepTop = null;
        requestAnimationFrame(() => alignTop(msg));
      } else if (!aguardando && keepTop !== null) {
        chat.scrollTop = keepTop;
      }
      esperava = aguardando;
      if (!aguardando) scheduleSave();
    };
    render();
    // a página reescreve o texto a cada trecho novo da resposta
    new MutationObserver(render).observe(body, { childList: true, characterData: true, subtree: true });

    // rodapé: sem modelo, só Regenerar e Copiar; escondido enquanto a resposta não termina
    const footer = $(".msg-footer", msg);
    if (footer) {
      const syncFooter = () => {
        if (msg.dataset.pronta !== "1" && (footer.querySelector(".regen-btn") || !estaOcupado())) msg.dataset.pronta = "1";
        const pronta = msg.dataset.pronta === "1";
        msg.classList.toggle("pendente", !pronta);
        if (pronta && !footer.querySelector(".copy-btn")) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "copy-btn";
          b.textContent = "Copiar";
          footer.insertBefore(b, footer.firstChild);
        }
      };
      syncFooter();
      msg._syncFooter = syncFooter;
      new MutationObserver(syncFooter).observe(footer, { childList: true, subtree: true, characterData: true });
    }
  }

  // quando a geração termina (ou é cancelada), libera o rodapé e some o aviso de espera
  setInterval(() => {
    let ocupado = false;
    try { ocupado = typeof isBusy !== "undefined" && !!isBusy; } catch (e) { /* segue */ }
    if (ocupado) return;
    chat.querySelectorAll('.msg.assistant:not([data-pronta="1"])').forEach((m) => {
      m.dataset.pronta = "1";
      if (m._syncFooter) m._syncFooter();
    });
  }, 400);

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
        const body = corpoDe(m);
        if (!body) return;
        const txt = body.textContent;
        if (/^(\.\.\.|Gerando\.\.\.)$/.test(txt.trim())) return;
        msgs.push({ role: "assistant", text: txt });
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
    try { c.hist = JSON.parse(JSON.stringify(Array.isArray(history) ? history : [])); } catch (e) { c.hist = null; }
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
        if (n.nodeType === 1 && n.classList.contains("info") && /Histórico limpo|Nova conversa iniciada/i.test(n.textContent)) {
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
    if (!e.target.closest || !e.target.closest("#clear, #clear-btn")) return;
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
      const b = window.addMessage(m.role, m.text);
      // arquivo gerado (preview/código) volta junto com a resposta
      if (m.role === "assistant" && b && b.div) {
        try { attachArtifactCard(b.div, m.text, false); } catch (e) { /* sem cartão */ }
      }
    }
    try {
      history = Array.isArray(c.hist) && c.hist.length ? c.hist : deriveHistory(c.msgs);
      if (typeof saveHistory === "function") saveHistory();
    } catch (e) { /* segue sem o contexto */ }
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

  /* ---------- pessoas online (Firebase Realtime Database) ---------- */
  (function online() {
    if (!FIREBASE_CONFIG.databaseURL) return;
    const texto = $(".brand-text", brand);
    if (!texto) return;
    const box = document.createElement("span");
    box.className = "brand-online";
    box.setAttribute("aria-live", "polite");
    box.appendChild(document.createElement("i"));
    const num = document.createElement("span");
    box.appendChild(num);
    texto.appendChild(box);

    const carregar = (src) => new Promise((ok, erro) => {
      const sc = document.createElement("script");
      sc.src = src;
      sc.onload = ok;
      sc.onerror = erro;
      document.head.appendChild(sc);
    });
    const V = "https://www.gstatic.com/firebasejs/10.12.2/";
    carregar(V + "firebase-app-compat.js")
      .then(() => carregar(V + "firebase-database-compat.js"))
      .then(() => {
        const fb = window.firebase;
        const app = fb.apps.length ? fb.app() : fb.initializeApp(FIREBASE_CONFIG);
        const db = fb.database(app);
        const eu = db.ref("online/" + novoIdOnline());

        db.ref(".info/connected").on("value", (snap) => {
          if (snap.val() !== true) return;
          eu.onDisconnect().remove().then(() => eu.set(true));
        });
        db.ref("online").on("value", (snap) => {
          const n = Math.max(1, snap.numChildren());
          num.textContent = n === 1 ? "1 pessoa online" : n + " pessoas online";
          box.classList.add("on");
        }, (e) => falha("sem permissão: publique as regras do banco (" + ((e && e.code) || "erro") + ")"));
        window.addEventListener("pagehide", () => { eu.remove(); });
      })
      .catch((e) => falha("não carregou o Firebase (" + ((e && e.message) || "bloqueado ou sem internet") + ")"));

    function falha(msg) {
      if (!DIAGNOSTICO_ONLINE) return;
      num.textContent = "online: " + msg;
      box.classList.add("on");
      box.querySelector("i").style.background = "#e5726b";
    }

    function novoIdOnline() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  })();

  /* ---------- mensagens que a página já desenhou antes do tema ---------- */
  // (histórico restaurado ao abrir e resposta retomada em segundo plano)
  chat.querySelectorAll(".msg.assistant").forEach((m) => {
    const f = m.querySelector(".msg-footer");
    const restaurada = !!f && /^Histórico restaurado/i.test(f.textContent.trim());
    if (restaurada) f.textContent = "";
    restoring = restaurada;
    enhance(m);
  });
  restoring = false;
  syncEmpty();
  {
    // se a conversa que voltou já está salva no menu, continua nela em vez de criar outra cópia
    const atual = snapshot();
    if (atual.some((m) => m.role === "user")) {
      const j = JSON.stringify(atual);
      const salva = lerConvs().find((x) => JSON.stringify(x.msgs) === j);
      if (salva) currentId = salva.id;
    }
  }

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
    "<p>Ela pode errar, sair do ar e demora um pouquinho para responder. Isso é normal. Estamos ajustando.</p>" +
    "<p class=\"aviso-nota aviso-autor\">Feito por <b>@GUIWY_045</b></p>" +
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
