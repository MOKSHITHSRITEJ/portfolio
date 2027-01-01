(() => {
    'use strict';

    const app = window.PortfolioApp;
    if (!app) return;

    /* ----------------------------------------------------------------------
       1. Interactive Print-Ready One-Page ATS Resume Preview Modal
       ---------------------------------------------------------------------- */
    const resumeModal = document.createElement('div');
    resumeModal.id = 'resume-modal';
    resumeModal.className = 'modal-overlay';
    resumeModal.setAttribute('role', 'dialog');
    resumeModal.setAttribute('aria-modal', 'true');
    resumeModal.setAttribute('aria-label', 'One-page ATS resume preview');
    resumeModal.hidden = true;
    resumeModal.innerHTML = `
        <div class="modal-dialog" style="max-width:740px;">
            <button type="button" class="modal-close" id="resume-modal-close" aria-label="Close resume preview">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"></line><line x1="18" y1="6" x2="6" y2="18"></line></svg>
            </button>
            <div class="modal-meta">ATS-Friendly Preview &middot; Updated 2026</div>
            <h3 class="modal-title" style="margin-bottom:14px;">Mokshith Sri Tej Posimsetty</h3>
            <div class="resume-sheet">
                <p style="font-family:var(--font-mono); font-size:0.76rem; color:var(--text);">
                    Hyderabad, Telangana, India &middot; +91 79897 39576 &middot; mokshithsritejposimsetty@gmail.com<br>
                    github.com/MOKSHITHSRITEJ &middot; mokshithsritej.github.io/portfolio
                </p>
                <div>
                    <h4>Education</h4>
                    <p><strong>Sreenidhi University</strong> &mdash; B.Tech in CSE (AI &amp; ML), 2025–2029 (Expected)</p>
                    <p><strong>Sri Chaitanya Junior College</strong> &mdash; Intermediate (96.3%), 2023–2025</p>
                    <p><strong>Sri Chaitanya Techno School</strong> &mdash; Schooling (9.3 CGPA), 2023</p>
                </div>
                <div>
                    <h4>Technical Skills</h4>
                    <p><strong>Embedded &amp; IoT:</strong> ESP32, Arduino Uno R3, Wi-Fi, OLED displays, Sensors, Basic Electronics</p>
                    <p><strong>Programming:</strong> Python, C, Java, JavaScript, SQL</p>
                    <p><strong>Computer Vision &amp; AI:</strong> OpenCV, TensorFlow.js, Image Classification, CNNs</p>
                    <p><strong>Software &amp; Data:</strong> Flask, REST APIs, HTML, CSS, NumPy, pandas, GitHub</p>
                </div>
                <div>
                    <h4>Selected Projects</h4>
                    <ul>
                        <li><strong>American Sign Language (ASL) Recognition</strong> &mdash; 36-class classifier (2,520 images), 30–50 ms live inference streamed over Wi-Fi to an ESP32 OLED display.</li>
                        <li><strong>Plant Disease Detection (PHYTON)</strong> &mdash; CNN on ~6,300 leaf images across 21 classes with treatment guidance (Data Dynamos 24-Hr Hackathon, Jan 2026).</li>
                        <li><strong>Smart Attendance System</strong> &mdash; Flask QR issuance + OpenCV roster scanner with timestamped QR/manual logging.</li>
                        <li><strong>Smart Parking Gate</strong> &mdash; Arduino Uno R3, 4 IR sensors, servo gate, OLED bay counter across 3 slots.</li>
                        <li><strong>THE# &amp; Mini Jarvis</strong> &mdash; Student tech events portal prototype and Python desktop automation assistant.</li>
                        <li><strong>In Progress:</strong> Drone stabilization and control-loop build.</li>
                    </ul>
                </div>
                <div>
                    <h4>Leadership &amp; Events</h4>
                    <p>Technical Head (Student Council, Technical Division) &middot; Executive Member (Innovators Loft Club) &middot; Build-A-Thon Organizer &amp; Volunteer (Certificate of Appreciation, Mar 2026)</p>
                    <p>Google DevFest 2026 &middot; Town Hall with Skyroot CEO (Aug 2026) &middot; BITS Pilani AI/ML Hackathon &middot; IIT Hyderabad INSPIRA Ideathon &amp; Remarkskill AI/ML Workshop</p>
                </div>
            </div>
            <div class="modal-actions" style="margin-top:18px;">
                <button type="button" class="btn btn-primary btn-sm" id="resume-print-btn">Print / Save as PDF</button>
                <a href="Mokshith_Sri_Tej_Posimsetty_Resume.pdf" class="btn btn-secondary btn-sm" download="Mokshith_Sri_Tej_Posimsetty_Resume.pdf">Download Original PDF</a>
                <button type="button" class="btn btn-outline btn-sm" id="resume-dismiss-btn">Close</button>
            </div>
        </div>
    `;
    document.body.appendChild(resumeModal);

    let resumeLastFocus = null;
    function openResume() {
        resumeLastFocus = document.activeElement;
        resumeModal.hidden = false;
        document.body.style.overflow = 'hidden';
        document.getElementById('resume-modal-close').focus();
    }
    function closeResume() {
        if (resumeModal.hidden) return;
        resumeModal.hidden = true;
        document.body.style.overflow = '';
        if (resumeLastFocus && typeof resumeLastFocus.focus === 'function') resumeLastFocus.focus();
    }
    document.getElementById('resume-modal-close').addEventListener('click', closeResume);
    document.getElementById('resume-dismiss-btn').addEventListener('click', closeResume);
    document.getElementById('resume-print-btn').addEventListener('click', () => window.print());
    resumeModal.addEventListener('click', (e) => { if (e.target === resumeModal) closeResume(); });
    document.addEventListener('click', (e) => {
        if (e.target.closest('[data-open-resume]')) {
            e.preventDefault();
            openResume();
        }
    });

    /* ----------------------------------------------------------------------
       2. Mini Engineering Terminal (Ctrl+~ / Ctrl+` or Command Palette)
       ---------------------------------------------------------------------- */
    const termOverlay = document.createElement('div');
    termOverlay.id = 'eng-terminal';
    termOverlay.className = 'term-overlay';
    termOverlay.hidden = true;
    termOverlay.innerHTML = `
        <div class="term-window" role="dialog" aria-label="Mini engineering terminal">
            <div class="term-bar">
                <span>mokshith@flight-deck:~  (type "help")</span>
                <button type="button" class="cmd-esc" id="term-close" aria-label="Close terminal">ESC</button>
            </div>
            <div class="term-output" id="term-output" aria-live="polite"></div>
            <form class="term-input-row" id="term-form" autocomplete="off">
                <span class="term-prompt">$</span>
                <label for="term-input" class="skip-link">Terminal command</label>
                <input type="text" id="term-input" class="term-input" placeholder="Try: whoami, projects, orbit, theme phosphor, ask who is Elon Musk">
            </form>
        </div>
    `;
    document.body.appendChild(termOverlay);

    const termOutput = document.getElementById('term-output');
    const termForm = document.getElementById('term-form');
    const termInput = document.getElementById('term-input');
    const termClose = document.getElementById('term-close');

    const cmdHistory = [];
    let histPtr = 0;

    function println(text, cls = '') {
        const div = document.createElement('div');
        if (cls) div.className = cls;
        div.textContent = text;
        termOutput.appendChild(div);
        termOutput.scrollTop = termOutput.scrollHeight;
    }

    println('Mission Flight-Deck Terminal v2.0 — type "help" for available commands.', 'term-line-muted');

    async function runCommand(raw) {
        const input = String(raw || '').trim();
        if (!input) return;
        cmdHistory.push(input);
        histPtr = cmdHistory.length;
        println(`$ ${input}`, 'term-line-cmd');
        if (app.playClick) app.playClick(580);

        const parts = input.split(/\s+/);
        const cmd = parts[0].toLowerCase();
        const arg = parts.slice(1).join(' ');

        switch (cmd) {
            case 'help':
                println([
                    'Commands:',
                    '  whoami           - short bio',
                    '  projects         - featured builds list',
                    '  skills           - technical stack',
                    '  github           - live GitHub repo stats',
                    '  orbit            - open live ISS tracker in Lab',
                    '  drone            - open drone autopilot in Lab',
                    '  theme <name>     - kapton | phosphor | mars | blueprint | light',
                    '  resume           - open print-ready ATS resume preview',
                    '  contact          - direct email, phone & page link',
                    '  ask <question>   - send question to Mokshith AI',
                    '  clear            - clear terminal output',
                    '  exit             - close terminal'
                ].join('\n'));
                break;
            case 'whoami':
                println('Mokshith Sri Tej Posimsetty — B.Tech CSE (AI & ML), Sreenidhi University (2025–2029).');
                println('Focus: complex engineering, core electronics, IoT, vision AI, and drones.');
                break;
            case 'projects':
                println([
                    '01. ASL Recognition (favorite!) — 36-class CV + ESP32 Wi-Fi OLED (30–50 ms)',
                    '02. Plant Disease Detection (PHYTON) — CNN on 6,300+ leaf images',
                    '03. Smart Attendance System — Flask QR + OpenCV roster scanner',
                    '04. Smart Parking Gate — Arduino Uno R3, 4 IR sensors, servo, OLED',
                    '05. THE# & Mini Jarvis — web networking + Python desktop automation',
                    '06. [IN PROGRESS] Drone flight stabilization build'
                ].join('\n'));
                break;
            case 'skills':
                println('Embedded: ESP32, Arduino Uno R3, Wi-Fi, OLED, Sensors\nCode: Python, C, Java, JavaScript, SQL\nAI/CV: OpenCV, TensorFlow.js, CNNs\nWeb: Flask, REST APIs, HTML, CSS, NumPy, pandas, GitHub');
                break;
            case 'github': {
                println('Querying GitHub API...', 'term-line-muted');
                const d = await app.fetchGitHubData();
                const stars = d.repos.reduce((s, r) => s + r.stargazers_count, 0);
                println(`user=${d.user.login}  repos=${d.user.public_repos}  stars=${stars}  followers=${d.user.followers}  source=${d.source}`);
                break;
            }
            case 'orbit':
                println('Routing to Mission Lab -> ISS Orbital Tracker...');
                window.location.href = 'lab.html#iss-lab';
                break;
            case 'drone':
                println('Routing to Mission Lab -> Drone Autopilot & PID...');
                window.location.href = 'lab.html#drone-lab';
                break;
            case 'theme': {
                const valid = ['kapton', 'dark', 'phosphor', 'mars', 'blueprint', 'light'];
                const t = arg.toLowerCase();
                if (!valid.includes(t)) {
                    println('Usage: theme <kapton | phosphor | mars | blueprint | light>');
                    break;
                }
                if (app.setTheme) app.setTheme(t === 'kapton' ? 'dark' : t);
                println(`Theme switched to: ${t}`);
                break;
            }
            case 'resume':
                setTermOpen(false);
                openResume();
                break;
            case 'contact':
                println('Email: mokshithsritejposimsetty@gmail.com\nPhone: +91 79897 39576\nLocation: Hyderabad, Telangana, India\nOpen to onsite internships & impactful hackathons (team or solo).');
                break;
            case 'ask':
                if (!arg) { println('Usage: ask <your question>'); break; }
                setTermOpen(false);
                if (window.MokshithChat) window.MokshithChat.ask(arg);
                break;
            case 'clear':
                termOutput.innerHTML = '';
                break;
            case 'exit':
                setTermOpen(false);
                break;
            default:
                println(`Command not found: "${cmd}". Type "help" (or "ask ${input}" to ask Mokshith AI).`, 'term-line-muted');
        }
    }

    function setTermOpen(open) {
        termOverlay.hidden = !open;
        if (open) setTimeout(() => termInput.focus(), 10);
    }

    termClose.addEventListener('click', () => setTermOpen(false));
    termForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const v = termInput.value;
        termInput.value = '';
        runCommand(v);
    });
    termInput.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp' && cmdHistory.length) {
            e.preventDefault();
            histPtr = Math.max(0, histPtr - 1);
            termInput.value = cmdHistory[histPtr];
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            histPtr = Math.min(cmdHistory.length, histPtr + 1);
            termInput.value = cmdHistory[histPtr] || '';
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && (e.key === '`' || e.key === '~' || e.code === 'Backquote')) {
            e.preventDefault();
            setTermOpen(termOverlay.hidden);
        } else if (e.key === 'Escape') {
            if (!termOverlay.hidden) setTermOpen(false);
            else if (!resumeModal.hidden) closeResume();
        }
    });

    window.PortfolioExtras = {
        openResume,
        closeResume,
        openTerminal: () => setTermOpen(true)
    };
})();
