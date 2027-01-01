(() => {
    'use strict';

    const persona = window.MOKSHITH_PERSONA;
    if (!persona) return;

    const app = window.PortfolioApp;
    const HISTORY_KEY = 'mokshith-ai-chat-v2';

    /* ----------------------------------------------------------------------
       1. Inject Accessible Floating FAB + Command-Deck Chat Drawer
       ---------------------------------------------------------------------- */
    const fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'chat-fab';
    fab.className = 'chat-fab';
    fab.setAttribute('aria-label', 'Open Mokshith AI assistant');
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-controls', 'chat-panel');
    fab.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>' +
        '</svg><span>Ask AI</span>';

    const panel = document.createElement('section');
    panel.id = 'chat-panel';
    panel.className = 'chat-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Mokshith AI personal assistant');
    panel.hidden = true;
    panel.innerHTML = `
        <div class="chat-head">
            <div class="chat-head-info">
                <span class="status-dot status-dot-ok" aria-hidden="true"></span>
                <div>
                    <div class="chat-title">${persona.shortName}</div>
                    <div class="chat-subtitle">${persona.subtitle}</div>
                </div>
            </div>
            <div class="chat-head-actions">
                <button type="button" class="chat-icon-btn" id="chat-clear" title="Clear conversation" aria-label="Clear conversation">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14H6L5 6"></path><path d="M10 11v6M14 11v6"></path></svg>
                </button>
                <button type="button" class="chat-icon-btn" id="chat-close" title="Close assistant" aria-label="Close assistant">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"></line><line x1="18" y1="6" x2="6" y2="18"></line></svg>
                </button>
            </div>
        </div>
        <div class="chat-messages" id="chat-messages" aria-live="polite"></div>
        <div class="chat-chips" id="chat-chips" aria-label="Suggested questions"></div>
        <form class="chat-form" id="chat-form" autocomplete="off">
            <label for="chat-input" class="skip-link">Ask Mokshith AI a question</label>
            <input type="text" id="chat-input" class="chat-input" placeholder="Ask in English or Tenglish..." maxlength="280">
            <button type="submit" class="btn btn-primary btn-sm">Send</button>
        </form>
    `;

    document.body.appendChild(fab);
    document.body.appendChild(panel);

    const msgContainer = document.getElementById('chat-messages');
    const chipsContainer = document.getElementById('chat-chips');
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const chatClose = document.getElementById('chat-close');
    const chatClear = document.getElementById('chat-clear');

    let history = [];
    try {
        const saved = JSON.parse(sessionStorage.getItem(HISTORY_KEY) || '[]');
        if (Array.isArray(saved)) history = saved.slice(-24);
    } catch {
        history = [];
    }

    function saveHistory() {
        try { sessionStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-24))); } catch { /* ignore */ }
    }

    function appendFormattedText(target, text) {
        String(text).split('\n').forEach((line, lIdx) => {
            if (lIdx > 0) target.appendChild(document.createElement('br'));
            line.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g).forEach((part) => {
                if (part.startsWith('**') && part.endsWith('**')) {
                    const el = document.createElement('strong');
                    el.textContent = part.slice(2, -2);
                    target.appendChild(el);
                } else if (part.startsWith('`') && part.endsWith('`')) {
                    const el = document.createElement('code');
                    el.textContent = part.slice(1, -1);
                    target.appendChild(el);
                } else if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
                    const el = document.createElement('em');
                    el.textContent = part.slice(1, -1);
                    target.appendChild(el);
                } else if (part) {
                    target.appendChild(document.createTextNode(part));
                }
            });
        });
    }

    function renderMessages() {
        msgContainer.innerHTML = '';
        history.forEach((m) => {
            const b = document.createElement('div');
            b.className = `chat-msg ${m.role === 'user' ? 'chat-msg-user' : 'chat-msg-bot'}`;
            appendFormattedText(b, m.text);
            msgContainer.appendChild(b);
        });
        msgContainer.scrollTop = msgContainer.scrollHeight;
    }

    if (!history.length) history.push({ role: 'bot', text: persona.greeting });
    renderMessages();

    persona.suggestedPrompts.forEach((q) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'preset-chip';
        btn.textContent = q;
        btn.addEventListener('click', () => handleQuestion(q));
        chipsContainer.appendChild(btn);
    });

    /* ----------------------------------------------------------------------
       2. Tenglish Detection
       ---------------------------------------------------------------------- */
    const TENGLISH_MARKERS = new Set([
        'nuvvu', 'evaru', 'evadu', 'enti', 'emi', 'ante', 'cheppu', 'chepandi',
        'ela', 'unnav', 'unnaru', 'neeku', 'naaku', 'nee', 'naa', 'mama', 'mowa',
        'babu', 'entha', 'ekkada', 'enduku', 'bagunnava', 'em', 'chestunnav',
        'cheyi', 'guru', 'istamaina', 'nachina', 'ippudu', 'gurinchi'
    ]);

    function isTenglish(text) {
        const words = String(text).toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
        let hits = 0;
        words.forEach((w) => {
            if (TENGLISH_MARKERS.has(w)) hits += 1;
        });
        return hits >= 1;
    }

    /* ----------------------------------------------------------------------
       3. Safe Basic Arithmetic Evaluator (NO eval!)
       ---------------------------------------------------------------------- */
    function tryMath(raw) {
        const m = String(raw).toLowerCase().replace(/what(?:'s| is)/g, '').replace(/calculate/g, '').replace(/entha/g, '').replace(/×/g, '*').replace(/÷/g, '/').trim();
        if (!/^[\d\s+\-*/().]+$/.test(m) || !/[\d]/.test(m) || !/[+\-*/]/.test(m)) return null;
        try {
            const tokens = m.match(/\d+(?:\.\d+)?|[+\-*/()]/g);
            if (!tokens) return null;
            let pos = 0;
            const parseExpr = () => {
                let left = parseTerm();
                while (tokens[pos] === '+' || tokens[pos] === '-') {
                    const op = tokens[pos++];
                    const right = parseTerm();
                    left = op === '+' ? left + right : left - right;
                }
                return left;
            };
            const parseTerm = () => {
                let left = parseFactor();
                while (tokens[pos] === '*' || tokens[pos] === '/') {
                    const op = tokens[pos++];
                    const right = parseFactor();
                    if (op === '/' && right === 0) throw new Error('div0');
                    left = op === '*' ? left * right : left / right;
                }
                return left;
            };
            const parseFactor = () => {
                if (tokens[pos] === '(') { pos++; const v = parseExpr(); if (tokens[pos] === ')') pos++; return v; }
                if (tokens[pos] === '-') { pos++; return -parseFactor(); }
                const num = Number(tokens[pos++]);
                if (!Number.isFinite(num)) throw new Error('nan');
                return num;
            };
            const result = parseExpr();
            if (pos !== tokens.length || !Number.isFinite(result)) return null;
            const formatted = Number.isInteger(result) ? result : Number(result.toFixed(4));
            return `Easy math mama, no supercomputer harmed: \`${m}\` = **${formatted}**.`;
        } catch {
            return "Nice try — dividing by zero or breaking parentheses? That's how you summon a runtime error.";
        }
    }

    /* ----------------------------------------------------------------------
       4. Live General-Knowledge Lookup via English Wikipedia API
       ---------------------------------------------------------------------- */
    function extractTopic(raw) {
        return String(raw)
            .replace(/\?/g, '')
            .replace(/^(who is|who was|who are|what is a|what is an|what is|what are|tell me about|explain|define|do you know|search for|search)\s+/i, '')
            .replace(/\s+(gurinchi\s+cheppu|ante\s+enti|evaru|evadu|enti|emitante)\s*$/i, '')
            .trim();
    }

    async function lookupWikipedia(rawQuery) {
        const topic = extractTopic(rawQuery);
        if (!topic || topic.length < 2) return null;
        const c = new AbortController();
        const timer = setTimeout(() => c.abort(), 5500);
        try {
            const searchRes = await fetch(
                `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(topic)}&limit=1&namespace=0&format=json&origin=*`,
                { signal: c.signal }
            );
            if (!searchRes.ok) throw new Error('search failed');
            const sData = await searchRes.json();
            const title = sData && sData[1] && sData[1][0];
            if (!title) { clearTimeout(timer); return null; }

            const sumRes = await fetch(
                `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
                { signal: c.signal }
            );
            clearTimeout(timer);
            if (!sumRes.ok) return null;
            const info = await sumRes.json();
            if (!info.extract || info.type === 'disambiguation') return null;

            const sentences = info.extract.match(/[^.!?]+[.!?]+/g) || [info.extract];
            return {
                title: info.title,
                summary: sentences.slice(0, 2).join(' ').trim()
            };
        } catch {
            clearTimeout(timer);
            return null;
        }
    }

    /* ----------------------------------------------------------------------
       5. English + Tenglish Answer Router
       ---------------------------------------------------------------------- */
    function scoreEntry(entry, normalized, tokens) {
        let score = 0;
        entry.keywords.forEach((kw) => {
            if (kw.includes(' ')) {
                if (normalized.includes(kw)) score += 3.8 * (entry.weight || 1);
            } else if (tokens.has(kw)) {
                score += 2.2 * (entry.weight || 1);
            } else if (kw.length >= 4 && normalized.includes(kw)) {
                score += 1.2 * (entry.weight || 1);
            }
        });
        return score;
    }

    async function answerQuestion(rawText) {
        const mathAns = tryMath(rawText);
        if (mathAns) return mathAns;

        const cleanRaw = String(rawText || '').trim();
        const lower = cleanRaw.toLowerCase();
        const tenglish = isTenglish(cleanRaw);
        const tr = persona.tenglishReplies || {};

        // Native Tenglish responses when asked in Tenglish
        if (tenglish) {
            if (/(bagunnava|namaskaram|hi|hey|hello)\b/.test(lower) && lower.split(/\s+/).length <= 4) {
                return tr.greeting || persona.greeting;
            }
            if (/(nuvvu evaru|evaru nuvvu|nee gurinchi|neeku gurinchi|about you|who are you)/.test(lower)) {
                return tr.identity;
            }
            if (/(favorite|favourite|best project|istamaina|nachina)/.test(lower)) {
                return tr.favorite_project;
            }
            if (/(drone|next|ippudu|em chestunnav|chestunnav|learning)/.test(lower)) {
                return tr.drone_next;
            }
            if (/(space|robotics|iot|electronics|enduku)/.test(lower)) {
                return tr.space_iot_why;
            }
            if (/(intern|hackathon|team|solo|collab)/.test(lower)) {
                return tr.collaboration;
            }
            if (/(joke|comedy|tfi|funny)/.test(lower)) {
                return tr.tfi_joke;
            }
            if (/(contact|email|phone|number|ekkada|address)/.test(lower)) {
                return "Contact simple mama:\n• **Email:** mokshithsritejposimsetty@gmail.com\n• **Phone:** +91 79897 39576\n• **Location:** Hyderabad, Telangana, India\nDirect ga **Contact** page lo message kuda pampochu!";
            }
            if (/(skills|stack|em vachu|languages)/.test(lower)) {
                return "Naa main stack:\n• **Core Electronics & IoT:** ESP32, Arduino Uno R3, Wi-Fi, OLED, IR Sensors\n• **Programming:** Python, C, Java, JavaScript, SQL\n• **AI / Vision:** OpenCV, TensorFlow.js, CNNs\n• **Web:** Flask, REST APIs, HTML, CSS, NumPy, pandas, GitHub";
            }
            if (/(projects|em build|cheppu)/.test(lower) && /project|build/.test(lower)) {
                return "Naa main lineup:\n• **ASL Recognition** *(favorite!)* — 36-class CV + ESP32 OLED (30–50 ms)\n• **PHYTON** — Plant disease CNN (6,300+ leaf images)\n• **Smart Attendance** — Flask QR + OpenCV\n• **Smart Parking Gate** — Arduino, 4 IR sensors, servo, OLED\n• **THE# & Mini Jarvis** — web + Python automation\n• **Next:** **drone** build nadustundi!";
            }
            // General Tenglish question like "Elon Musk evaru?" or "Python ante enti?"
            const wikiHit = await lookupWikipedia(cleanRaw);
            if (wikiHit) {
                return `Mass info mama — **${wikiHit.title}**: ${wikiHit.summary}\n\n*Simple plot arc — inka evari gurinchi aina leda naa drone/ASL gurinchi adagochu!*`;
            }
        }

        const normalized = lower
            .replace(/[^a-z0-9#+.\s-]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        const tokens = new Set(normalized.split(' ').filter(Boolean));

        let best = null;
        let bestScore = 0;
        persona.entries.forEach((entry) => {
            const s = scoreEntry(entry, normalized, tokens);
            if (s > bestScore) { bestScore = s; best = entry; }
        });

        const isExplicitGeneral = /^(who is|who was|who are|what is|what are|define|explain|tell me about)\s+(?!mokshith|you|your)/.test(normalized)
            && bestScore < 6;

        if (!isExplicitGeneral && best && bestScore >= 2.2) {
            if (best.dynamicGithub && app && typeof app.fetchGitHubData === 'function') {
                try {
                    const data = await app.fetchGitHubData();
                    const stars = data.repos.reduce((s, r) => s + r.stargazers_count, 0);
                    const latest = [...data.repos].sort(
                        (a, b) => new Date(b.pushed_at || 0).getTime() - new Date(a.pushed_at || 0).getTime()
                    )[0];
                    const mode = data.source === 'live' ? 'live GitHub API' : 'verified snapshot';
                    return (
                        `Checking my GitHub (${mode}): **${data.user.public_repos} public repos**, **${stars} stars**, and **${data.user.followers} followers**. ` +
                        (latest ? `Latest push: \`${latest.name}\` (${app.formatShortDate(latest.pushed_at)}). ` : '') +
                        `Open **Analytics** for charts — or try \`github\` in the \`Ctrl+~\` terminal!`
                    );
                } catch {
                    return best.answer;
                }
            }
            return best.answer;
        }

        const wikiReply = await lookupWikipedia(cleanRaw);
        if (wikiReply) {
            const intro = persona.wikiIntros[Math.floor(Math.random() * persona.wikiIntros.length)];
            const outro = persona.wikiOutros[Math.floor(Math.random() * persona.wikiOutros.length)];
            return `${intro}\n\n**${wikiReply.title}** — ${wikiReply.summary}\n\n*${outro}*`;
        }

        if (best && bestScore >= 1.5) return best.answer;
        return tenglish
            ? "Artham kaaledu mama — konchem simple English or Tenglish lo adugu (e.g. *\"Elon Musk evaru?\"*, *\"favorite project enti?\"*, leda *\"drone\"*)."
            : persona.fallback;
    }

    async function handleQuestion(text) {
        const clean = String(text || '').trim();
        if (!clean) return;
        history.push({ role: 'user', text: clean });
        renderMessages();
        chatInput.value = '';
        if (app && typeof app.playClick === 'function') app.playClick(640);

        const typing = document.createElement('div');
        typing.className = 'chat-msg chat-msg-bot chat-typing';
        typing.textContent = 'Thinking (no dramatic slow-mo)...';
        msgContainer.appendChild(typing);
        msgContainer.scrollTop = msgContainer.scrollHeight;

        const reply = await answerQuestion(clean);
        await new Promise((r) => setTimeout(r, 160));
        typing.remove();
        history.push({ role: 'bot', text: reply });
        saveHistory();
        renderMessages();
    }

    function setOpen(open) {
        panel.hidden = !open;
        fab.setAttribute('aria-expanded', String(open));
        if (open) setTimeout(() => chatInput.focus(), 20);
        else fab.focus();
    }

    fab.addEventListener('click', () => setOpen(panel.hidden));
    chatClose.addEventListener('click', () => setOpen(false));
    chatClear.addEventListener('click', () => {
        history = [{ role: 'bot', text: persona.greeting }];
        saveHistory();
        renderMessages();
        if (app) app.showToast('Conversation cleared.');
    });
    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleQuestion(chatInput.value);
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !panel.hidden) setOpen(false);
    });

    window.MokshithChat = {
        open: () => setOpen(true),
        close: () => setOpen(false),
        ask: (q) => { setOpen(true); handleQuestion(q); }
    };
})();
