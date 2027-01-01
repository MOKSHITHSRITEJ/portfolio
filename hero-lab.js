(() => {
    'use strict';

    const workbench = document.getElementById('hero-workbench');
    if (!workbench) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const app = window.PortfolioApp;

    /* ----------------------------------------------------------------------
       1. Ambient Neural Constellation Mesh (Hero Background Canvas)
       ---------------------------------------------------------------------- */
    const canvas = document.getElementById('hero-mesh');
    const hero = document.querySelector('.hero');

    if (canvas && hero && !prefersReducedMotion) {
        const ctx = canvas.getContext('2d');
        let width = 0;
        let height = 0;
        let dpr = 1;
        let nodes = [];
        let pointer = { x: -9999, y: -9999, active: false };
        let rafId = null;
        let isVisible = true;

        function getThemeColors() {
            const theme = document.documentElement.getAttribute('data-theme') || 'dark';
            if (theme === 'phosphor') return { node: 'rgba(95, 211, 158, 0.44)', line: 'rgba(95, 211, 158, 0.16)', alt: 'rgba(168, 182, 180, 0.22)' };
            if (theme === 'mars') return { node: 'rgba(224, 138, 94, 0.44)', line: 'rgba(224, 138, 94, 0.16)', alt: 'rgba(189, 180, 178, 0.22)' };
            if (theme === 'blueprint') return { node: 'rgba(29, 78, 216, 0.36)', line: 'rgba(29, 78, 216, 0.15)', alt: 'rgba(82, 96, 113, 0.2)' };
            if (theme === 'light') return { node: 'rgba(124, 93, 20, 0.34)', line: 'rgba(124, 93, 20, 0.14)', alt: 'rgba(89, 89, 98, 0.22)' };
            return { node: 'rgba(221, 187, 106, 0.42)', line: 'rgba(221, 187, 106, 0.16)', alt: 'rgba(211, 211, 213, 0.22)' };
        }

        let colors = getThemeColors();
        window.addEventListener('portfolio:themechange', () => {
            colors = getThemeColors();
        });

        function resize() {
            const rect = hero.getBoundingClientRect();
            dpr = Math.min(2, window.devicePixelRatio || 1);
            width = Math.max(1, Math.floor(rect.width));
            height = Math.max(1, Math.floor(rect.height));
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const targetCount = Math.min(34, Math.max(16, Math.floor((width * height) / 28000)));
            nodes = Array.from({ length: targetCount }, (_, i) => ({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * 0.28,
                vy: (Math.random() - 0.5) * 0.28,
                r: i % 3 === 0 ? 2.2 : 1.5,
                gold: i % 3 === 0
            }));
        }

        function drawFrame() {
            if (!isVisible || document.hidden) {
                rafId = null;
                return;
            }
            ctx.clearRect(0, 0, width, height);

            const maxDist = Math.min(148, width * 0.22);
            for (let i = 0; i < nodes.length; i += 1) {
                const n = nodes[i];
                n.x += n.vx;
                n.y += n.vy;
                if (n.x < 0 || n.x > width) n.vx *= -1;
                if (n.y < 0 || n.y > height) n.vy *= -1;

                // Connect nearby nodes
                for (let j = i + 1; j < nodes.length; j += 1) {
                    const m = nodes[j];
                    const dx = n.x - m.x;
                    const dy = n.y - m.y;
                    const d = Math.hypot(dx, dy);
                    if (d < maxDist) {
                        const alpha = (1 - d / maxDist);
                        ctx.beginPath();
                        ctx.moveTo(n.x, n.y);
                        ctx.lineTo(m.x, m.y);
                        ctx.strokeStyle = n.gold || m.gold
                            ? colors.line.replace(/[\d.]+\)$/, `${(alpha * 0.2).toFixed(3)})`)
                            : colors.alt.replace(/[\d.]+\)$/, `${(alpha * 0.14).toFixed(3)})`);
                        ctx.lineWidth = 1;
                        ctx.stroke();
                    }
                }

                // Subtle pointer link
                if (pointer.active) {
                    const pd = Math.hypot(n.x - pointer.x, n.y - pointer.y);
                    if (pd < 170) {
                        ctx.beginPath();
                        ctx.moveTo(n.x, n.y);
                        ctx.lineTo(pointer.x, pointer.y);
                        ctx.strokeStyle = colors.line.replace(/[\d.]+\)$/, `${((1 - pd / 170) * 0.34).toFixed(3)})`);
                        ctx.lineWidth = 1;
                        ctx.stroke();
                    }
                }

                ctx.beginPath();
                ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
                ctx.fillStyle = n.gold ? colors.node : colors.alt;
                ctx.fill();
            }

            rafId = requestAnimationFrame(drawFrame);
        }

        function ensureLoop() {
            if (isVisible && !document.hidden && rafId === null) {
                rafId = requestAnimationFrame(drawFrame);
            }
        }

        hero.addEventListener('pointermove', (e) => {
            const rect = hero.getBoundingClientRect();
            pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
        });
        hero.addEventListener('pointerleave', () => {
            pointer.active = false;
        });

        window.addEventListener('resize', resize, { passive: true });
        document.addEventListener('visibilitychange', ensureLoop);

        if ('IntersectionObserver' in window) {
            const io = new IntersectionObserver((entries) => {
                isVisible = entries[0].isIntersecting;
                ensureLoop();
            }, { threshold: 0.02 });
            io.observe(hero);
        }

        resize();
        ensureLoop();
    }

    /* ----------------------------------------------------------------------
       2. Workbench Tabs (Keyboard Arrow Support)
       ---------------------------------------------------------------------- */
    const tabs = Array.from(workbench.querySelectorAll('.wb-tab'));
    const panels = Array.from(workbench.querySelectorAll('.wb-panel'));

    const pcbBridge = document.getElementById('pcb-bridge');
    function firePcbPulse() {
        if (!pcbBridge || prefersReducedMotion) return;
        pcbBridge.classList.remove('firing');
        void pcbBridge.offsetWidth;
        pcbBridge.classList.add('firing');
    }

    function activateTab(tabId) {
        tabs.forEach((tab) => {
            const active = tab.dataset.wbTab === tabId;
            tab.setAttribute('aria-selected', String(active));
            tab.classList.toggle('active', active);
            tab.tabIndex = active ? 0 : -1;
        });
        panels.forEach((panel) => {
            const active = panel.dataset.wbPanel === tabId;
            panel.hidden = !active;
        });
        firePcbPulse();
    }

    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => activateTab(tab.dataset.wbTab));
        tab.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault();
                const dir = e.key === 'ArrowRight' ? 1 : -1;
                const next = tabs[(index + dir + tabs.length) % tabs.length];
                activateTab(next.dataset.wbTab);
                next.focus();
            }
        });
    });

    /* ----------------------------------------------------------------------
       3. Interactive ASL -> ESP32 OLED Display Demo
       ---------------------------------------------------------------------- */
    const oledChar = document.getElementById('oled-char');
    const oledWord = document.getElementById('oled-word');
    const oledLatency = document.getElementById('oled-latency');
    const oledPacket = document.getElementById('oled-packet');
    const oledStatus = document.getElementById('oled-status');
    const aslInput = document.getElementById('asl-demo-input');
    const presetButtons = Array.from(workbench.querySelectorAll('[data-asl-word]'));
    const clearOledBtn = document.getElementById('asl-clear-btn');

    let streamTimer = null;
    let currentWord = '';
    let autoPlayQueue = ['HELLO', 'ESP32', 'AI ML', 'CODE'];
    let autoIndex = 0;

    function pulsePacket(latencyMs) {
        if (oledLatency) oledLatency.textContent = `${latencyMs} ms`;
        if (oledPacket) {
            oledPacket.classList.remove('pulse');
            // trigger CSS animation restart
            void oledPacket.offsetWidth;
            oledPacket.classList.add('pulse');
        }
        firePcbPulse();
    }

    function streamWord(rawWord, { userTriggered = false } = {}) {
        clearInterval(streamTimer);
        const cleaned = String(rawWord || '')
            .toUpperCase()
            .replace(/[^A-Z0-9 ]/g, '')
            .slice(0, 12);

        if (!cleaned) {
            currentWord = '';
            if (oledChar) oledChar.textContent = '_';
            if (oledWord) oledWord.textContent = 'READY';
            if (oledStatus) oledStatus.textContent = 'Enter A–Z or 0–9 to stream';
            return;
        }

        if (userTriggered && aslInput && aslInput.value.toUpperCase() !== cleaned) {
            aslInput.value = cleaned;
        }

        if (prefersReducedMotion) {
            currentWord = cleaned;
            if (oledChar) oledChar.textContent = cleaned[cleaned.length - 1];
            if (oledWord) oledWord.textContent = cleaned;
            if (oledLatency) oledLatency.textContent = '38 ms';
            if (oledStatus) oledStatus.textContent = `RX COMPLETE · ${cleaned.length} frames`;
            return;
        }

        let i = 0;
        currentWord = '';
        if (oledStatus) oledStatus.textContent = 'TX WI-FI → ESP32...';

        streamTimer = setInterval(() => {
            const ch = cleaned[i];
            currentWord += ch;
            const ms = 31 + ((i * 7 + cleaned.charCodeAt(i)) % 18); // realistic 31–48 ms simulation
            if (oledChar) oledChar.textContent = ch === ' ' ? '␣' : ch;
            if (oledWord) oledWord.textContent = currentWord;
            pulsePacket(ms);
            i += 1;
            if (i >= cleaned.length) {
                clearInterval(streamTimer);
                if (oledStatus) oledStatus.textContent = `DISPLAYED · ${cleaned.length} frames`;
            }
        }, 310);
    }

    presetButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            streamWord(btn.getAttribute('data-asl-word'), { userTriggered: true });
        });
    });

    if (aslInput) {
        aslInput.addEventListener('input', () => {
            const val = aslInput.value.toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 12);
            if (aslInput.value !== val) aslInput.value = val;
            clearInterval(streamTimer);
            currentWord = val;
            if (!val) {
                if (oledChar) oledChar.textContent = '_';
                if (oledWord) oledWord.textContent = 'READY';
                if (oledStatus) oledStatus.textContent = 'Enter A–Z or 0–9 to stream';
                return;
            }
            const last = val[val.length - 1];
            if (oledChar) oledChar.textContent = last === ' ' ? '␣' : last;
            if (oledWord) oledWord.textContent = val;
            pulsePacket(32 + (val.charCodeAt(val.length - 1) % 16));
            if (oledStatus) oledStatus.textContent = `STREAMED · ${val.length} chars`;
        });
    }

    if (clearOledBtn) {
        clearOledBtn.addEventListener('click', () => {
            if (aslInput) aslInput.value = '';
            streamWord('', { userTriggered: false });
        });
    }

    // Play an immediate welcoming first-glance demo word, then gentle cycle while idle
    streamWord(autoPlayQueue[0]);
    if (!prefersReducedMotion) {
        setInterval(() => {
            const aslActive = !panels.find((p) => p.dataset.wbPanel === 'asl')?.hidden;
            const userTyping = document.activeElement === aslInput && aslInput.value.length > 0;
            if (!aslActive || userTyping || document.hidden) return;
            autoIndex = (autoIndex + 1) % autoPlayQueue.length;
            streamWord(autoPlayQueue[autoIndex]);
        }, 6200);
    }

    /* ----------------------------------------------------------------------
       4. Interactive Smart Parking Gate Simulator
       ---------------------------------------------------------------------- */
    const bays = Array.from(workbench.querySelectorAll('[data-bay-idx]'));
    const gateArm = document.getElementById('servo-gate-arm');
    const gateReadout = document.getElementById('gate-oled-text');
    const gateStateLabel = document.getElementById('gate-state-label');
    const occupied = [true, false, true]; // Slot 1 & 3 occupied, Slot 2 free on first glance

    function updateParking() {
        const freeSlots = [];
        bays.forEach((btn, i) => {
            const isOcc = occupied[i];
            btn.setAttribute('aria-pressed', String(isOcc));
            btn.classList.toggle('occupied', isOcc);
            const stateEl = btn.querySelector('.bay-state');
            if (stateEl) stateEl.textContent = isOcc ? 'FULL' : 'OPEN';
            if (!isOcc) freeSlots.push(i + 1);
        });

        const hasSpace = freeSlots.length > 0;
        if (gateArm) {
            gateArm.style.transform = hasSpace ? 'rotate(-25deg)' : 'rotate(0deg)';
        }
        if (gateReadout) {
            gateReadout.textContent = hasSpace ? `FREE: [ ${freeSlots.join(', ')} ]` : 'LOT FULL';
        }
        if (gateStateLabel) {
            gateStateLabel.textContent = hasSpace
                ? `GATE OPEN · ${freeSlots.length}/3 free`
                : 'GATE LOCKED · 0/3 free';
            gateStateLabel.dataset.open = String(hasSpace);
        }
    }

    bays.forEach((btn, i) => {
        btn.addEventListener('click', () => {
            occupied[i] = !occupied[i];
            updateParking();
        });
    });
    updateParking();

    /* ----------------------------------------------------------------------
       5. Live GitHub Telemetry Mini-Card
       ---------------------------------------------------------------------- */
    const ghTotalEl = document.getElementById('wb-gh-repos');
    const ghStarsEl = document.getElementById('wb-gh-stars');
    const ghLatestEl = document.getElementById('wb-gh-latest');
    const ghLatestDate = document.getElementById('wb-gh-date');
    const ghLangBar = document.getElementById('wb-gh-langbar');
    const ghLegend = document.getElementById('wb-gh-legend');
    const ghSource = document.getElementById('wb-gh-source');

    if (app && ghTotalEl) {
        app.fetchGitHubData().then((data) => {
            const totalStars = data.repos.reduce((s, r) => s + r.stargazers_count, 0);
            const latest = [...data.repos].sort(
                (a, b) => new Date(b.pushed_at || 0).getTime() - new Date(a.pushed_at || 0).getTime()
            )[0];

            ghTotalEl.textContent = String(data.user.public_repos);
            if (ghStarsEl) ghStarsEl.textContent = String(totalStars);
            if (ghLatestEl && latest) {
                ghLatestEl.textContent = latest.name;
                ghLatestEl.href = latest.html_url;
            }
            if (ghLatestDate && latest) {
                ghLatestDate.textContent = `Updated ${app.formatShortDate(latest.pushed_at)}`;
            }
            if (ghSource) {
                ghSource.textContent =
                    data.source === 'live'
                        ? 'Live GitHub API'
                        : data.source === 'cache'
                        ? `Cached (${app.formatRelativeTime(data.fetchedAt)})`
                        : 'Verified snapshot';
            }

            if (ghLangBar && ghLegend) {
                const counts = new Map();
                data.repos.forEach((r) => {
                    const lang = r.language || 'Other';
                    counts.set(lang, (counts.get(lang) || 0) + 1);
                });
                const rows = Array.from(counts.entries())
                    .map(([name, count]) => ({ name, count }))
                    .sort((a, b) => b.count - a.count);
                const sum = rows.reduce((s, r) => s + r.count, 0) || 1;
                const vars = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)'];

                ghLangBar.innerHTML = '';
                ghLegend.innerHTML = '';
                rows.slice(0, 4).forEach((row, idx) => {
                    const seg = document.createElement('span');
                    seg.className = 'wb-lang-seg';
                    seg.style.width = `${(row.count / sum) * 100}%`;
                    seg.style.backgroundColor = vars[idx % vars.length];
                    ghLangBar.appendChild(seg);

                    const li = document.createElement('li');
                    li.className = 'wb-legend-chip';
                    const dot = document.createElement('span');
                    dot.className = 'wb-legend-dot';
                    dot.style.backgroundColor = vars[idx % vars.length];
                    const txt = document.createElement('span');
                    txt.textContent = `${row.name} ${Math.round((row.count / sum) * 100)}%`;
                    li.appendChild(dot);
                    li.appendChild(txt);
                    ghLegend.appendChild(li);
                });
            }
        });
    }
    /* ----------------------------------------------------------------------
       6. Live ISS Orbit Mini-Telemetry (Home Workbench ORBIT Tab)
       ---------------------------------------------------------------------- */
    const miniIssLat = document.getElementById('wb-iss-lat');
    const miniIssLon = document.getElementById('wb-iss-lon');
    const miniIssAlt = document.getElementById('wb-iss-alt');
    const miniIssVel = document.getElementById('wb-iss-vel');
    const miniIssDot = document.getElementById('wb-iss-dot');
    const miniIssRing = document.getElementById('wb-iss-ring');
    const miniIssSrc = document.getElementById('wb-iss-source');
    let miniSim = 0;

    async function pollMiniIss() {
        if (!miniIssLat) return;
        let lat = 0;
        let lon = 0;
        let alt = 418.4;
        let vel = 27580;
        let mode = 'Simulated orbit';
        try {
            const c = new AbortController();
            const id = setTimeout(() => c.abort(), 4500);
            const r = await fetch('https://api.wheretheiss.at/v1/satellites/25544', { signal: c.signal });
            clearTimeout(id);
            if (!r.ok) throw new Error('status');
            const d = await r.json();
            lat = Number(d.latitude);
            lon = Number(d.longitude);
            alt = Number(d.altitude);
            vel = Number(d.velocity);
            mode = 'Live ISS API';
        } catch {
            miniSim += 0.14;
            lat = 51.6 * Math.sin(miniSim);
            lon = (((miniSim * 30) + 78.48 + 180) % 360) - 180;
        }
        miniIssLat.textContent = `${Math.abs(lat).toFixed(1)}° ${lat >= 0 ? 'N' : 'S'}`;
        miniIssLon.textContent = `${Math.abs(lon).toFixed(1)}° ${lon >= 0 ? 'E' : 'W'}`;
        if (miniIssAlt) miniIssAlt.textContent = `${alt.toFixed(0)} km`;
        if (miniIssVel) miniIssVel.textContent = `${Math.round(vel).toLocaleString()} km/h`;
        if (miniIssSrc) miniIssSrc.textContent = mode;

        const x = ((lon + 180) / 360) * 320;
        const y = ((90 - lat) / 180) * 116;
        if (miniIssDot) { miniIssDot.setAttribute('cx', x.toFixed(1)); miniIssDot.setAttribute('cy', y.toFixed(1)); }
        if (miniIssRing) { miniIssRing.setAttribute('cx', x.toFixed(1)); miniIssRing.setAttribute('cy', y.toFixed(1)); }
    }

    if (miniIssLat) {
        pollMiniIss();
        setInterval(() => {
            if (!document.hidden) pollMiniIss();
        }, 12000);
    }
})();
