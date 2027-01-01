(() => {
    'use strict';

    document.documentElement.classList.add('js-enabled');

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const GITHUB_USER = 'MOKSHITHSRITEJ';
    const CACHE_KEY = 'mokshith-github-cache-v1';
    const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
    const THEME_KEY = 'portfolio-theme';

    // Verified snapshot fallback (from real GitHub API on 2026-12-31)
    const VERIFIED_FALLBACK = {
        source: 'fallback',
        fetchedAt: '2026-12-31T16:53:51Z',
        user: {
            login: 'MOKSHITHSRITEJ',
            public_repos: 7,
            followers: 13,
            following: 11,
            created_at: '2024-05-12T12:27:59Z',
            html_url: 'https://github.com/MOKSHITHSRITEJ'
        },
        repos: [
            {
                name: 'SMART-ATTENDANCE-SYSTEM',
                language: 'Python',
                stargazers_count: 2,
                forks_count: 0,
                size: 19,
                pushed_at: '2025-11-29T06:12:17Z',
                created_at: '2025-11-29T06:12:17Z',
                html_url: 'https://github.com/MOKSHITHSRITEJ/SMART-ATTENDANCE-SYSTEM',
                description: 'Automated QR-based attendance workflow built with Python, Flask, and OpenCV.'
            },
            {
                name: 'Drive_through',
                language: 'HTML',
                stargazers_count: 1,
                forks_count: 0,
                size: 29,
                pushed_at: '2026-10-08T16:29:03Z',
                created_at: '2026-10-08T16:29:03Z',
                html_url: 'https://github.com/MOKSHITHSRITEJ/Drive_through',
                description: 'Web interface prototype for a drive-through ordering flow.'
            },
            {
                name: 'portfolio',
                language: 'HTML',
                stargazers_count: 0,
                forks_count: 0,
                size: 2723,
                pushed_at: '2026-12-31T16:53:51Z',
                created_at: '2026-07-01T00:00:00Z',
                html_url: 'https://github.com/MOKSHITHSRITEJ/portfolio',
                description: 'Personal engineering portfolio website hosted on GitHub Pages.'
            },
            {
                name: 'GYM_MANAGEMENT_SYSTEM',
                language: 'Java',
                stargazers_count: 0,
                forks_count: 0,
                size: 15,
                pushed_at: '2026-05-05T03:14:11Z',
                created_at: '2026-05-05T03:14:11Z',
                html_url: 'https://github.com/MOKSHITHSRITEJ/GYM_MANAGEMENT_SYSTEM',
                description: 'Java-based management system for gym members and operations.'
            },
            {
                name: 'TRAFFIC',
                language: 'Other',
                stargazers_count: 0,
                forks_count: 0,
                size: 14,
                pushed_at: '2026-04-22T09:14:00Z',
                created_at: '2026-04-22T09:14:00Z',
                html_url: 'https://github.com/MOKSHITHSRITEJ/TRAFFIC',
                description: 'Traffic modeling and control repository.'
            },
            {
                name: 'PHYTON',
                language: 'Python',
                stargazers_count: 0,
                forks_count: 0,
                size: 1,
                pushed_at: '2026-04-15T11:00:15Z',
                created_at: '2026-01-31T00:00:00Z',
                html_url: 'https://github.com/MOKSHITHSRITEJ/PHYTON',
                description: 'AI plant disease detection CNN with crop and treatment guidance.'
            },
            {
                name: 'THUMBS',
                language: 'HTML',
                stargazers_count: 0,
                forks_count: 0,
                size: 3946,
                pushed_at: '2026-04-04T11:27:30Z',
                created_at: '2026-04-04T11:27:30Z',
                html_url: 'https://github.com/MOKSHITHSRITEJ/THUMBS',
                description: 'Interactive web project built with HTML, CSS, and JavaScript.'
            }
        ]
    };

    /* ----------------------------------------------------------------------
       1. 4-Preset Avionics Theme Switcher (persisted)
       Presets: dark (Kapton Gold) | phosphor | mars | blueprint | light
       ---------------------------------------------------------------------- */
    const THEME_META = {
        dark: { label: 'Kapton Gold', color: '#DDBB6A', meta: '#09090B' },
        phosphor: { label: 'Orbital Phosphor', color: '#5FD39E', meta: '#070B0E' },
        mars: { label: 'Mars Copper', color: '#E08A5E', meta: '#0B0A0A' },
        blueprint: { label: 'Blueprint Light', color: '#1D4ED8', meta: '#F4F6FA' },
        light: { label: 'Silver Gold Light', color: '#7C5D14', meta: '#F6F6F7' }
    };
    const root = document.documentElement;
    const themeToggle = document.getElementById('theme-toggle');
    const metaTheme = document.querySelector('meta[name="theme-color"]');

    function applyTheme(theme) {
        const next = THEME_META[theme] ? theme : 'dark';
        root.setAttribute('data-theme', next);
        if (metaTheme) metaTheme.setAttribute('content', THEME_META[next].meta);
        document.querySelectorAll('.theme-option').forEach((opt) => {
            opt.classList.toggle('active', opt.dataset.themeChoice === next);
        });
        window.dispatchEvent(new CustomEvent('portfolio:themechange', { detail: { theme: next } }));
    }

    function setTheme(next) {
        applyTheme(next);
        try { localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
    }

    let storedTheme = 'dark';
    try { storedTheme = localStorage.getItem(THEME_KEY) || 'dark'; } catch { storedTheme = 'dark'; }
    applyTheme(storedTheme);

    // Upgrade single theme button into an accessible 5-preset popover menu
    if (themeToggle && themeToggle.parentElement) {
        const wrap = document.createElement('div');
        wrap.className = 'theme-wrap';
        themeToggle.parentElement.insertBefore(wrap, themeToggle);
        wrap.appendChild(themeToggle);
        themeToggle.setAttribute('aria-haspopup', 'menu');
        themeToggle.setAttribute('aria-expanded', 'false');
        themeToggle.setAttribute('aria-label', 'Choose theme preset');

        const menu = document.createElement('div');
        menu.className = 'theme-menu';
        menu.setAttribute('role', 'menu');
        menu.hidden = true;

        Object.entries(THEME_META).forEach(([key, info]) => {
            const opt = document.createElement('button');
            opt.type = 'button';
            opt.className = `theme-option ${storedTheme === key ? 'active' : ''}`;
            opt.dataset.themeChoice = key;
            opt.setAttribute('role', 'menuitem');
            const left = document.createElement('span');
            left.className = 'theme-opt-left';
            const sw = document.createElement('span');
            sw.className = 'theme-swatch';
            sw.style.backgroundColor = info.color;
            const lbl = document.createElement('span');
            lbl.textContent = info.label;
            left.appendChild(sw);
            left.appendChild(lbl);
            opt.appendChild(left);
            opt.addEventListener('click', () => {
                setTheme(key);
                menu.hidden = true;
                themeToggle.setAttribute('aria-expanded', 'false');
                showToast(`Theme: ${info.label}`);
            });
            menu.appendChild(opt);
        });
        wrap.appendChild(menu);

        themeToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = menu.hidden;
            menu.hidden = !open;
            themeToggle.setAttribute('aria-expanded', String(open));
        });
        document.addEventListener('click', (e) => {
            if (!wrap.contains(e.target)) {
                menu.hidden = true;
                themeToggle.setAttribute('aria-expanded', 'false');
            }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !menu.hidden) {
                menu.hidden = true;
                themeToggle.setAttribute('aria-expanded', 'false');
                themeToggle.focus();
            }
        });
    }

    /* ----------------------------------------------------------------------
       2. Mobile Navigation Drawer
       ---------------------------------------------------------------------- */
    const menuToggle = document.getElementById('menu-toggle');
    const mobileDrawer = document.getElementById('mobile-drawer');

    function setDrawerOpen(open) {
        if (!menuToggle || !mobileDrawer) return;
        menuToggle.setAttribute('aria-expanded', String(open));
        menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
        mobileDrawer.classList.toggle('open', open);
        mobileDrawer.setAttribute('aria-hidden', String(!open));
    }

    if (menuToggle && mobileDrawer) {
        menuToggle.addEventListener('click', () => {
            setDrawerOpen(menuToggle.getAttribute('aria-expanded') !== 'true');
        });
        mobileDrawer.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', () => setDrawerOpen(false));
        });
        window.addEventListener('resize', () => {
            if (window.innerWidth > 860) setDrawerOpen(false);
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
                setDrawerOpen(false);
                menuToggle.focus();
            }
        });
    }

    /* ----------------------------------------------------------------------
       3. Scroll Progress & Sticky Header Border
       ---------------------------------------------------------------------- */
    const header = document.getElementById('site-header');
    const progressBar = document.getElementById('scroll-progress');

    // Optional subtle tactile sound feedback (OFF by default — Web Audio API, zero MP3 downloads)
    const SOUND_KEY = 'portfolio-sound';
    let soundOn = false;
    try { soundOn = localStorage.getItem(SOUND_KEY) === 'on'; } catch { soundOn = false; }
    let audioCtx = null;

    function playClick(freq = 560) {
        if (!soundOn) return;
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            if (!audioCtx) audioCtx = new Ctx();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
            gain.gain.setValueAtTime(0.035, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.045);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.05);
        } catch {
            // ignore autoplay blocks
        }
    }

    // Subtle scroll percentage telemetry in footer
    const scrollHudEl = document.createElement('span');
    scrollHudEl.className = 'live-clock scroll-hud';
    scrollHudEl.setAttribute('aria-hidden', 'true');
    scrollHudEl.textContent = 'POS 000%';
    const footerMeta = document.querySelector('.footer-meta');
    if (footerMeta) footerMeta.insertBefore(scrollHudEl, footerMeta.firstChild);

    function updateScroll() {
        const y = window.scrollY || document.documentElement.scrollTop;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const pct = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
        if (header) header.classList.toggle('scrolled', y > 8);
        if (progressBar) progressBar.style.transform = `scaleX(${pct})`;
        scrollHudEl.textContent = `POS ${String(Math.round(pct * 100)).padStart(3, '0')}%`;
    }
    window.addEventListener('scroll', updateScroll, { passive: true });
    updateScroll();

    /* ----------------------------------------------------------------------
       4. Dynamic Copyright Year & Real-Time Hyderabad IST Clock
       ---------------------------------------------------------------------- */
    const yearEl = document.getElementById('copyright-year');
    if (yearEl) {
        yearEl.textContent = String(new Date().getFullYear());
    }

    const clockEls = document.querySelectorAll('[data-live-clock]');
    function updateClock() {
        if (!clockEls.length) return;
        try {
            const now = new Date();
            const formatted = new Intl.DateTimeFormat('en-IN', {
                timeZone: 'Asia/Kolkata',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true
            }).format(now);
            clockEls.forEach((el) => {
                el.textContent = `Hyderabad (IST) · ${formatted}`;
            });
        } catch {
            clockEls.forEach((el) => {
                el.textContent = 'Hyderabad, India (IST)';
            });
        }
    }
    updateClock();
    if (clockEls.length) setInterval(updateClock, 1000);

    /* ----------------------------------------------------------------------
       5. Rotating Home Hero Role Text (zero CLS, respects reduced motion)
       ---------------------------------------------------------------------- */
    const roleEl = document.getElementById('dynamic-role');
    const roles = [
        'Building AI & computer vision systems',
        'Prototyping ESP32 & Arduino IoT hardware',
        'Crafting responsive web applications',
        'Solving real-world problems with Python'
    ];
    if (roleEl && !prefersReducedMotion) {
        let idx = 0;
        setInterval(() => {
            roleEl.classList.add('fading');
            setTimeout(() => {
                idx = (idx + 1) % roles.length;
                roleEl.textContent = roles[idx];
                roleEl.classList.remove('fading');
            }, 280);
        }, 3200);
    }

    /* ----------------------------------------------------------------------
       6. Scroll Reveal Observer
       ---------------------------------------------------------------------- */
    const revealItems = document.querySelectorAll('.reveal');
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
        revealItems.forEach((el) => el.classList.add('visible'));
    } else {
        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('visible');
                        io.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
        );
        revealItems.forEach((el) => io.observe(el));
    }

    /* ----------------------------------------------------------------------
       7. Toast & Copy-to-Clipboard (with word feedback on error & success)
       ---------------------------------------------------------------------- */
    const toast = document.getElementById('toast');
    let toastTimer = null;

    function showToast(message) {
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
    }

    async function copyText(value) {
        if (!value) return false;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            try {
                await navigator.clipboard.writeText(value);
                return true;
            } catch {
                // fall through
            }
        }
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try {
            ok = document.execCommand('copy');
        } catch {
            ok = false;
        }
        document.body.removeChild(ta);
        return ok;
    }

    document.addEventListener('click', async (e) => {
        const btn = e.target.closest('.copy-btn');
        if (!btn) return;
        const val = btn.getAttribute('data-copy');
        const ok = await copyText(val);
        if (ok) {
            const orig = btn.textContent;
            btn.textContent = 'Copied';
            showToast(`Copied to clipboard: ${val}`);
            setTimeout(() => {
                btn.textContent = orig;
            }, 1800);
        } else {
            showToast('Could not copy automatically. Please select and copy the text manually.');
        }
    });

    /* ----------------------------------------------------------------------
       8. Shared Real-Time GitHub Data Service (Live + Cache + Honest Fallback)
       ---------------------------------------------------------------------- */
    function readCache() {
        try {
            const raw = localStorage.getItem(CACHE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || !parsed.fetchedAt || !parsed.user || !Array.isArray(parsed.repos)) return null;
            return parsed;
        } catch {
            return null;
        }
    }

    function writeCache(payload) {
        try {
            localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
        } catch {
            // ignore storage errors
        }
    }

    function normalizeRepos(repos) {
        return repos.map((repo) => ({
            name: repo.name,
            language: repo.language || (repo.name.toUpperCase() === 'PHYTON' ? 'Python' : 'Other'),
            stargazers_count: Number(repo.stargazers_count || 0),
            forks_count: Number(repo.forks_count || 0),
            size: Number(repo.size || 0),
            pushed_at: repo.pushed_at || repo.updated_at || repo.created_at,
            created_at: repo.created_at || repo.pushed_at,
            html_url: repo.html_url || `https://github.com/${GITHUB_USER}/${repo.name}`,
            description: repo.description || ''
        }));
    }

    async function fetchGitHubData({ force = false } = {}) {
        const cached = readCache();
        if (!force && cached) {
            const age = Date.now() - new Date(cached.fetchedAt).getTime();
            if (age < CACHE_TTL_MS) {
                return { ...cached, source: 'cache' };
            }
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 7000);
        try {
            const [uRes, rRes] = await Promise.all([
                fetch(`https://api.github.com/users/${GITHUB_USER}`, {
                    signal: controller.signal,
                    headers: { Accept: 'application/vnd.github+json' }
                }),
                fetch(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=updated`, {
                    signal: controller.signal,
                    headers: { Accept: 'application/vnd.github+json' }
                })
            ]);
            clearTimeout(timer);

            if (!uRes.ok || !rRes.ok) {
                throw new Error(`GitHub returned HTTP ${!uRes.ok ? uRes.status : rRes.status}`);
            }

            const user = await uRes.json();
            const reposRaw = await rRes.json();
            const payload = {
                source: 'live',
                fetchedAt: new Date().toISOString(),
                user: {
                    login: user.login,
                    public_repos: Number(user.public_repos || reposRaw.length),
                    followers: Number(user.followers || 0),
                    following: Number(user.following || 0),
                    created_at: user.created_at,
                    html_url: user.html_url || `https://github.com/${GITHUB_USER}`
                },
                repos: normalizeRepos(reposRaw)
            };
            writeCache(payload);
            return payload;
        } catch (err) {
            clearTimeout(timer);
            if (cached) {
                return { ...cached, source: 'stale-cache', error: err.message };
            }
            return { ...VERIFIED_FALLBACK, error: err.message };
        }
    }

    function formatShortDate(iso) {
        if (!iso) return 'N/A';
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return 'N/A';
        return new Intl.DateTimeFormat('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        }).format(d);
    }

    function formatRelativeTime(iso) {
        if (!iso) return '';
        const diffSec = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
        if (diffSec < 60) return 'just now';
        if (diffSec < 3600) return `${Math.floor(diffSec / 60)} min ago`;
        if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} hr ago`;
        return `${Math.floor(diffSec / 86400)} days ago`;
    }

    // Hydrate Home KPI strip if present
    const homeStatsHook = document.querySelector('[data-home-github]');
    if (homeStatsHook) {
        fetchGitHubData().then((data) => {
            const totalStars = data.repos.reduce((s, r) => s + r.stargazers_count, 0);
            const repoEl = document.getElementById('home-repos-count');
            const starEl = document.getElementById('home-stars-count');
            const followEl = document.getElementById('home-followers-count');
            const statusEl = document.getElementById('home-sync-status');

            if (repoEl) repoEl.textContent = String(data.user.public_repos);
            if (starEl) starEl.textContent = String(totalStars);
            if (followEl) followEl.textContent = String(data.user.followers);
            if (statusEl) {
                if (data.source === 'live') {
                    statusEl.textContent = 'Live GitHub sync active';
                } else if (data.source === 'cache') {
                    statusEl.textContent = `Cached sync (${formatRelativeTime(data.fetchedAt)})`;
                } else {
                    statusEl.textContent = 'Verified offline snapshot';
                }
            }
        });
    }

    // Expose tiny shared API for page-specific modules
    window.PortfolioApp = {
        fetchGitHubData,
        formatShortDate,
        formatRelativeTime,
        showToast,
        copyText,
        playClick,
        setTheme,
        GITHUB_USER
    };

    /* ----------------------------------------------------------------------
       9. Ctrl+K / Cmd+K Command Palette (injected across all pages)
       ---------------------------------------------------------------------- */
    const cmdItems = [
        { group: 'Assistant & Tools', label: 'Ask Mokshith AI', hint: 'Chat', run: () => { if (window.MokshithChat) window.MokshithChat.open(); } },
        { group: 'Assistant & Tools', label: 'Open Engineering Terminal', hint: 'Ctrl+~', run: () => { if (window.PortfolioExtras) window.PortfolioExtras.openTerminal(); } },
        { group: 'Assistant & Tools', label: 'Preview One-Page Resume (Print)', hint: 'ATS', run: () => { if (window.PortfolioExtras) window.PortfolioExtras.openResume(); } },
        { group: 'Themes', label: 'Theme: Kapton Gold (Default)', hint: 'Dark', run: () => { setTheme('dark'); showToast('Theme: Kapton Gold'); } },
        { group: 'Themes', label: 'Theme: Orbital Phosphor', hint: 'Dark', run: () => { setTheme('phosphor'); showToast('Theme: Orbital Phosphor'); } },
        { group: 'Themes', label: 'Theme: Mars Copper', hint: 'Dark', run: () => { setTheme('mars'); showToast('Theme: Mars Copper'); } },
        { group: 'Themes', label: 'Theme: Blueprint Light', hint: 'Light', run: () => { setTheme('blueprint'); showToast('Theme: Blueprint Light'); } },
        { group: 'Themes', label: 'Theme: Silver Gold Light', hint: 'Light', run: () => { setTheme('light'); showToast('Theme: Silver Gold Light'); } },
        { group: 'Pages', label: 'Home', hint: 'index.html', run: () => { window.location.href = 'index.html'; } },
        { group: 'Pages', label: 'About & Journey', hint: 'about.html', run: () => { window.location.href = 'about.html'; } },
        { group: 'Pages', label: 'Projects', hint: 'projects.html', run: () => { window.location.href = 'projects.html'; } },
        { group: 'Pages', label: 'Mission Engineering Lab', hint: 'lab.html', run: () => { window.location.href = 'lab.html'; } },
        { group: 'Pages', label: 'Live GitHub Analytics', hint: 'analytics.html', run: () => { window.location.href = 'analytics.html'; } },
        { group: 'Pages', label: 'Contact', hint: 'contact.html', run: () => { window.location.href = 'contact.html'; } },
        { group: 'Lab Demos', label: 'Live ISS Orbital Tracker', hint: 'Space', run: () => { window.location.href = 'lab.html#iss-lab'; } },
        { group: 'Lab Demos', label: 'Drone PID Stabilizer', hint: 'Robotics', run: () => { window.location.href = 'lab.html#drone-lab'; } },
        { group: 'Lab Demos', label: 'ESP32 & Arduino Pinout', hint: 'Electronics', run: () => { window.location.href = 'lab.html#pinout-lab'; } },
        { group: 'Lab Demos', label: 'CNN Convolution Visualizer', hint: 'AI / ML', run: () => { window.location.href = 'lab.html#cnn-lab'; } },
        { group: 'Projects', label: 'ASL Recognition (ESP32 OLED)', hint: 'Jump', run: () => { window.location.href = 'projects.html#asl'; } },
        { group: 'Projects', label: 'Plant Disease Detection (PHYTON)', hint: 'Jump', run: () => { window.location.href = 'projects.html#phyton'; } },
        { group: 'Projects', label: 'Smart Attendance System', hint: 'Jump', run: () => { window.location.href = 'projects.html#attendance'; } },
        { group: 'Projects', label: 'Smart Parking Gate', hint: 'Jump', run: () => { window.location.href = 'projects.html#parking'; } },
        { group: 'Actions', label: 'Toggle Light / Dark Theme', hint: 'Theme', run: () => {
            const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            applyTheme(next);
            try { localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
            showToast(`Switched to ${next} theme`);
        }},
        { group: 'Actions', label: 'Toggle Tactile Sound FX', hint: soundOn ? 'ON' : 'OFF', run: () => {
            soundOn = !soundOn;
            try { localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off'); } catch { /* ignore */ }
            if (soundOn) playClick(740);
            showToast(`Tactile sound FX ${soundOn ? 'enabled' : 'muted'}.`);
        }},
        { group: 'Actions', label: 'Download Resume (PDF)', hint: 'PDF', run: () => {
            const a = document.createElement('a');
            a.href = 'Mokshith_Sri_Tej_Posimsetty_Resume.pdf';
            a.download = 'Mokshith_Sri_Tej_Posimsetty_Resume.pdf';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            showToast('Downloading Resume PDF');
        }},
        { group: 'Actions', label: 'Copy Email Address', hint: 'Copy', run: async () => {
            const ok = await copyText('mokshithsritejposimsetty@gmail.com');
            showToast(ok ? 'Copied email: mokshithsritejposimsetty@gmail.com' : 'Could not copy automatically.');
        }},
        { group: 'Actions', label: 'Copy Phone Number', hint: 'Copy', run: async () => {
            const ok = await copyText('+91 79897 39576');
            showToast(ok ? 'Copied phone: +91 79897 39576' : 'Could not copy automatically.');
        }},
        { group: 'Links', label: 'Open GitHub Profile', hint: '↗', run: () => { window.open('https://github.com/MOKSHITHSRITEJ', '_blank', 'noopener,noreferrer'); } },
        { group: 'Links', label: 'Open LinkedIn Profile', hint: '↗', run: () => { window.open('https://www.linkedin.com/in/mokshith-sri-tej-posimsetty-36904433a/', '_blank', 'noopener,noreferrer'); } },
        { group: 'Links', label: 'Open LeetCode Profile', hint: '↗', run: () => { window.open('https://leetcode.com/u/Mokshith_2912/', '_blank', 'noopener,noreferrer'); } }
    ];

    // Add subtle Ctrl+K trigger button into header nav-actions
    const navActions = document.querySelector('.nav-actions');
    if (navActions) {
        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.id = 'cmd-trigger';
        trigger.className = 'cmd-trigger';
        trigger.setAttribute('aria-label', 'Open quick command palette (Ctrl+K)');
        trigger.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg><span class="cmd-trigger-label">Search</span><kbd>Ctrl K</kbd>';
        navActions.insertBefore(trigger, navActions.firstChild);
    }

    // Build Command Palette dialog once
    const cmdOverlay = document.createElement('div');
    cmdOverlay.id = 'cmd-palette';
    cmdOverlay.className = 'cmd-overlay';
    cmdOverlay.setAttribute('role', 'dialog');
    cmdOverlay.setAttribute('aria-modal', 'true');
    cmdOverlay.setAttribute('aria-label', 'Command palette');
    cmdOverlay.hidden = true;
    cmdOverlay.innerHTML = `
        <div class="cmd-dialog">
            <div class="cmd-input-row">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                <label for="cmd-search" class="skip-link">Search pages, projects, and actions</label>
                <input type="text" id="cmd-search" class="cmd-search" placeholder="Jump to a page, project, or action..." autocomplete="off">
                <button type="button" class="cmd-esc" id="cmd-close" aria-label="Close command palette">ESC</button>
            </div>
            <div class="cmd-list" id="cmd-list" role="listbox" aria-label="Commands"></div>
            <div class="cmd-footer">
                <span><kbd>&uarr;</kbd> <kbd>&darr;</kbd> Navigate</span>
                <span><kbd>Enter</kbd> Select</span>
                <span><kbd>Esc</kbd> Close</span>
            </div>
        </div>
    `;
    document.body.appendChild(cmdOverlay);

    const cmdSearch = document.getElementById('cmd-search');
    const cmdList = document.getElementById('cmd-list');
    const cmdCloseBtn = document.getElementById('cmd-close');
    let cmdVisible = [];
    let cmdIndex = 0;
    let cmdLastFocus = null;

    function renderCmdList() {
        const q = (cmdSearch.value || '').trim().toLowerCase();
        cmdVisible = cmdItems.filter((item) =>
            !q || `${item.group} ${item.label} ${item.hint}`.toLowerCase().includes(q)
        );
        cmdIndex = 0;
        cmdList.innerHTML = '';

        if (!cmdVisible.length) {
            const empty = document.createElement('div');
            empty.className = 'cmd-empty';
            empty.textContent = 'No matching pages or actions found. Try typing "projects", "analytics", or "resume".';
            cmdList.appendChild(empty);
            return;
        }

        let prevGroup = '';
        cmdVisible.forEach((item, idx) => {
            if (item.group !== prevGroup) {
                const g = document.createElement('div');
                g.className = 'cmd-group-label';
                g.textContent = item.group;
                cmdList.appendChild(g);
                prevGroup = item.group;
            }
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'cmd-item';
            btn.setAttribute('role', 'option');
            btn.setAttribute('aria-selected', String(idx === cmdIndex));
            btn.dataset.cmdIdx = String(idx);

            const lbl = document.createElement('span');
            lbl.textContent = item.label;
            const hint = document.createElement('span');
            hint.className = 'cmd-hint';
            hint.textContent = item.hint;
            btn.appendChild(lbl);
            btn.appendChild(hint);

            btn.addEventListener('click', () => runCmd(idx));
            btn.addEventListener('mouseenter', () => highlightCmd(idx));
            cmdList.appendChild(btn);
        });
    }

    function highlightCmd(idx) {
        cmdIndex = idx;
        const buttons = cmdList.querySelectorAll('.cmd-item');
        buttons.forEach((b) => {
            const active = Number(b.dataset.cmdIdx) === cmdIndex;
            b.setAttribute('aria-selected', String(active));
            b.classList.toggle('active', active);
            if (active) b.scrollIntoView({ block: 'nearest' });
        });
    }

    function runCmd(idx) {
        const chosen = cmdVisible[idx];
        closeCmd();
        if (chosen && typeof chosen.run === 'function') chosen.run();
    }

    function openCmd() {
        if (!cmdOverlay.hidden) return;
        cmdLastFocus = document.activeElement;
        cmdSearch.value = '';
        renderCmdList();
        highlightCmd(0);
        cmdOverlay.hidden = false;
        document.body.style.overflow = 'hidden';
        setTimeout(() => cmdSearch.focus(), 10);
    }

    function closeCmd() {
        if (cmdOverlay.hidden) return;
        cmdOverlay.hidden = true;
        document.body.style.overflow = '';
        if (cmdLastFocus && typeof cmdLastFocus.focus === 'function') cmdLastFocus.focus();
    }

    const cmdTrigger = document.getElementById('cmd-trigger');
    if (cmdTrigger) cmdTrigger.addEventListener('click', openCmd);
    if (cmdCloseBtn) cmdCloseBtn.addEventListener('click', closeCmd);
    cmdOverlay.addEventListener('click', (e) => {
        if (e.target === cmdOverlay) closeCmd();
    });
    cmdSearch.addEventListener('input', () => {
        renderCmdList();
        if (cmdVisible.length) highlightCmd(0);
    });
    cmdSearch.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' && cmdVisible.length) {
            e.preventDefault();
            highlightCmd((cmdIndex + 1) % cmdVisible.length);
        } else if (e.key === 'ArrowUp' && cmdVisible.length) {
            e.preventDefault();
            highlightCmd((cmdIndex - 1 + cmdVisible.length) % cmdVisible.length);
        } else if (e.key === 'Enter' && cmdVisible.length) {
            e.preventDefault();
            runCmd(cmdIndex);
        }
    });

    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            if (cmdOverlay.hidden) openCmd();
            else closeCmd();
        } else if (e.key === 'Escape' && !cmdOverlay.hidden) {
            closeCmd();
        }
    });
})();
