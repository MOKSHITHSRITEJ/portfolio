(() => {
    'use strict';

    const app = window.PortfolioApp;
    if (!app || !document.getElementById('analytics-root')) return;

    const statusBanner = document.getElementById('analytics-status');
    const statusText = document.getElementById('analytics-status-text');
    const refreshBtn = document.getElementById('analytics-refresh');
    const exportCsvBtn = document.getElementById('export-csv');
    const exportJsonBtn = document.getElementById('export-json');

    const kpiRepos = document.getElementById('kpi-repos');
    const kpiStars = document.getElementById('kpi-stars');
    const kpiFollowers = document.getElementById('kpi-followers');
    const kpiSize = document.getElementById('kpi-size');

    const langContainer = document.getElementById('lang-chart');
    const langLegend = document.getElementById('lang-legend');
    const repoBarContainer = document.getElementById('repo-bar-chart');
    const timelineContainer = document.getElementById('timeline-chart');
    const domainContainer = document.getElementById('domain-chart');
    const tableBody = document.getElementById('repo-table-body');

    let latestData = null;
    let langMode = 'count'; // 'count' | 'size'
    let barMode = 'size';   // 'size' | 'stars'
    let sortCol = 'pushed_at';
    let sortDir = 'desc';

    // Real timeline milestones compiled strictly from Mokshith's resume (2024–2026)
    const RESUME_EVENTS = [
        { quarter: '2024 Q2', label: '2024 Q2', count: 1, detail: 'Remarkskill AI/ML Workshop (IIT Hyderabad)' },
        { quarter: '2025 Q4', label: '2025 Q4', count: 1, detail: 'Smart Attendance System (GitHub release)' },
        { quarter: '2026 Q1', label: '2026 Q1', count: 4, detail: 'Data Dynamos Hackathon · Mobile App Workshop · Build-A-Thon · INSPIRA Ideathon' },
        { quarter: '2026 Q2', label: '2026 Q2', count: 5, detail: 'BITS Pilani AI/ML Hackathon · THUMBS · PHYTON · TRAFFIC · GYM_MANAGEMENT_SYSTEM' },
        { quarter: '2026 Q3', label: '2026 Q3', count: 1, detail: 'Skyroot CEO Town Hall (Student Tribe)' },
        { quarter: '2026 Q4', label: '2026 Q4', count: 3, detail: 'Google DevFest 2026 · Drive_through · Portfolio Redesign' }
    ];

    // Transparent project domain breakdown across resume + public GitHub builds
    const DOMAIN_DATA = [
        { name: 'Web & Frontend Interfaces', count: 4, note: 'THE#, Portfolio, Drive_through, THUMBS' },
        { name: 'AI & Computer Vision', count: 3, note: 'ASL Recognition, PHYTON CNN, Smart Attendance' },
        { name: 'Embedded Systems & IoT', count: 2, note: 'ASL ESP32 OLED, Smart Parking Gate' },
        { name: 'Automation & Software Systems', count: 3, note: 'Mini Jarvis, Gym Management, Traffic' }
    ];

    function cssVar(name) {
        return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    }

    function palette() {
        return [
            cssVar('--chart-1') || '#DDBB6A',
            cssVar('--chart-2') || '#B4B4BC',
            cssVar('--chart-3') || '#8C8C96',
            cssVar('--chart-4') || '#F0D99B',
            cssVar('--chart-5') || '#6A6A74',
            cssVar('--chart-6') || '#D3D3D5'
        ];
    }

    function aggregateLanguages(repos, mode) {
        const map = new Map();
        repos.forEach((r) => {
            const key = r.language || 'Other';
            const inc = mode === 'size' ? Math.max(1, r.size) : 1;
            map.set(key, (map.get(key) || 0) + inc);
        });
        return Array.from(map.entries())
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);
    }

    /* ----------------------------------------------------------------------
       Chart 1: Responsive SVG Donut Chart (Language Breakdown)
       ---------------------------------------------------------------------- */
    function renderDonut(repos) {
        if (!langContainer || !langLegend) return;
        const rows = aggregateLanguages(repos, langMode);
        const total = rows.reduce((s, r) => s + r.value, 0) || 1;
        const colors = palette();

        const svgNS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('viewBox', '0 0 220 220');
        svg.setAttribute('class', 'donut-svg');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', `Repository language distribution by ${langMode}`);

        const r = 78;
        const cx = 110;
        const cy = 110;
        const circumference = 2 * Math.PI * r;

        // Track ring
        const track = document.createElementNS(svgNS, 'circle');
        track.setAttribute('cx', String(cx));
        track.setAttribute('cy', String(cy));
        track.setAttribute('r', String(r));
        track.setAttribute('fill', 'none');
        track.setAttribute('stroke', cssVar('--surface-elevated') || '#1A1A1F');
        track.setAttribute('stroke-width', '24');
        svg.appendChild(track);

        let offset = 0;
        rows.forEach((row, i) => {
            const frac = row.value / total;
            const dash = Math.max(2, frac * circumference - (rows.length > 1 ? 2 : 0));
            const seg = document.createElementNS(svgNS, 'circle');
            seg.setAttribute('cx', String(cx));
            seg.setAttribute('cy', String(cy));
            seg.setAttribute('r', String(r));
            seg.setAttribute('fill', 'none');
            seg.setAttribute('stroke', colors[i % colors.length]);
            seg.setAttribute('stroke-width', '24');
            seg.setAttribute('stroke-dasharray', `${dash} ${circumference}`);
            seg.setAttribute('stroke-dashoffset', String(-offset));
            seg.setAttribute('transform', `rotate(-90 ${cx} ${cy})`);
            const title = document.createElementNS(svgNS, 'title');
            title.textContent = `${row.name}: ${((frac) * 100).toFixed(1)}% (${langMode === 'size' ? `${row.value} KB` : `${row.value} repos`})`;
            seg.appendChild(title);
            svg.appendChild(seg);
            offset += frac * circumference;
        });

        const bigText = document.createElementNS(svgNS, 'text');
        bigText.setAttribute('x', String(cx));
        bigText.setAttribute('y', String(cy - 2));
        bigText.setAttribute('text-anchor', 'middle');
        bigText.setAttribute('fill', cssVar('--text') || '#ECECEF');
        bigText.setAttribute('font-family', 'Space Grotesk, sans-serif');
        bigText.setAttribute('font-size', '26');
        bigText.setAttribute('font-weight', '700');
        bigText.textContent = langMode === 'size' ? `${(total / 1024).toFixed(1)} MB` : String(repos.length);

        const subText = document.createElementNS(svgNS, 'text');
        subText.setAttribute('x', String(cx));
        subText.setAttribute('y', String(cy + 18));
        subText.setAttribute('text-anchor', 'middle');
        subText.setAttribute('fill', cssVar('--text-muted') || '#8C8C96');
        subText.setAttribute('font-family', 'JetBrains Mono, monospace');
        subText.setAttribute('font-size', '10.5');
        subText.textContent = langMode === 'size' ? 'TOTAL SIZE' : 'REPOSITORIES';

        svg.appendChild(bigText);
        svg.appendChild(subText);

        langContainer.innerHTML = '';
        langContainer.appendChild(svg);

        langLegend.innerHTML = '';
        rows.forEach((row, i) => {
            const pct = ((row.value / total) * 100).toFixed(1);
            const li = document.createElement('li');
            li.className = 'legend-row';
            const left = document.createElement('span');
            left.className = 'legend-label';
            const sw = document.createElement('span');
            sw.className = 'legend-swatch';
            sw.style.backgroundColor = colors[i % colors.length];
            const label = document.createElement('span');
            label.textContent = row.name;
            left.appendChild(sw);
            left.appendChild(label);

            const num = document.createElement('span');
            num.className = 'chart-num';
            num.textContent = langMode === 'size'
                ? `${row.value.toLocaleString()} KB (${pct}%)`
                : `${row.value} (${pct}%)`;

            li.appendChild(left);
            li.appendChild(num);
            langLegend.appendChild(li);
        });
    }

    /* ----------------------------------------------------------------------
       Chart 2: Horizontal Bar Chart (Repository Size or Stars)
       ---------------------------------------------------------------------- */
    function renderRepoBars(repos) {
        if (!repoBarContainer) return;
        const sorted = [...repos].sort((a, b) =>
            barMode === 'stars'
                ? b.stargazers_count - a.stargazers_count || b.size - a.size
                : b.size - a.size
        );
        const maxVal = Math.max(1, ...sorted.map((r) => (barMode === 'stars' ? r.stargazers_count : r.size)));

        const wrap = document.createElement('div');
        wrap.className = 'hbar-list';
        sorted.forEach((repo) => {
            const val = barMode === 'stars' ? repo.stargazers_count : repo.size;
            const pct = val > 0 ? Math.max(4, (val / maxVal) * 100) : 0;

            const item = document.createElement('div');
            item.className = 'hbar-item';

            const top = document.createElement('div');
            top.className = 'hbar-top';

            const name = document.createElement('span');
            name.className = 'hbar-name';
            name.textContent = repo.name;

            const num = document.createElement('span');
            num.className = 'chart-num';
            num.textContent = barMode === 'stars'
                ? `${val} ${val === 1 ? 'star' : 'stars'}`
                : `${val.toLocaleString()} KB`;

            top.appendChild(name);
            top.appendChild(num);

            const track = document.createElement('div');
            track.className = 'hbar-track';
            const fill = document.createElement('div');
            fill.className = 'hbar-fill';
            fill.style.width = `${pct}%`;
            if (barMode === 'stars' && val === 0) fill.style.width = '0%';
            track.appendChild(fill);

            item.appendChild(top);
            item.appendChild(track);
            wrap.appendChild(item);
        });

        repoBarContainer.innerHTML = '';
        repoBarContainer.appendChild(wrap);
    }

    /* ----------------------------------------------------------------------
       Chart 3: Quarterly Engineering & Event Momentum Column Chart (SVG)
       ---------------------------------------------------------------------- */
    function renderTimelineChart() {
        if (!timelineContainer) return;
        const svgNS = 'http://www.w3.org/2000/svg';
        const W = 640;
        const H = 250;
        const padL = 40;
        const padR = 20;
        const padT = 26;
        const padB = 46;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;
        const maxVal = 5;

        const svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('class', 'column-chart-svg');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', 'Engineering events and repository milestones from 2024 Q2 to 2026 Q4');

        // Horizontal gridlines
        for (let i = 0; i <= maxVal; i += 1) {
            const y = padT + plotH - (i / maxVal) * plotH;
            const line = document.createElementNS(svgNS, 'line');
            line.setAttribute('x1', String(padL));
            line.setAttribute('x2', String(W - padR));
            line.setAttribute('y1', String(y));
            line.setAttribute('y2', String(y));
            line.setAttribute('stroke', cssVar('--border') || 'rgba(211,211,213,0.12)');
            line.setAttribute('stroke-width', '1');
            svg.appendChild(line);

            const tick = document.createElementNS(svgNS, 'text');
            tick.setAttribute('x', String(padL - 10));
            tick.setAttribute('y', String(y + 4));
            tick.setAttribute('text-anchor', 'end');
            tick.setAttribute('fill', cssVar('--text-muted') || '#8C8C96');
            tick.setAttribute('font-family', 'JetBrains Mono, monospace');
            tick.setAttribute('font-size', '11');
            tick.textContent = String(i);
            svg.appendChild(tick);
        }

        const slotW = plotW / RESUME_EVENTS.length;
        const barW = Math.min(54, slotW * 0.56);

        RESUME_EVENTS.forEach((pt, idx) => {
            const cx = padL + slotW * idx + slotW / 2;
            const h = (pt.count / maxVal) * plotH;
            const x = cx - barW / 2;
            const y = padT + plotH - h;

            const rect = document.createElementNS(svgNS, 'rect');
            rect.setAttribute('x', String(x));
            rect.setAttribute('y', String(y));
            rect.setAttribute('width', String(barW));
            rect.setAttribute('height', String(h));
            rect.setAttribute('rx', '6');
            rect.setAttribute('fill', idx >= 2 ? (cssVar('--accent') || '#DDBB6A') : (cssVar('--chart-2') || '#B4B4BC'));

            const tip = document.createElementNS(svgNS, 'title');
            tip.textContent = `${pt.label}: ${pt.count} milestones — ${pt.detail}`;
            rect.appendChild(tip);
            svg.appendChild(rect);

            const valLbl = document.createElementNS(svgNS, 'text');
            valLbl.setAttribute('x', String(cx));
            valLbl.setAttribute('y', String(y - 8));
            valLbl.setAttribute('text-anchor', 'middle');
            valLbl.setAttribute('fill', cssVar('--text') || '#ECECEF');
            valLbl.setAttribute('font-family', 'JetBrains Mono, monospace');
            valLbl.setAttribute('font-size', '11.5');
            valLbl.setAttribute('font-weight', '600');
            valLbl.textContent = String(pt.count);
            svg.appendChild(valLbl);

            const xLbl = document.createElementNS(svgNS, 'text');
            xLbl.setAttribute('x', String(cx));
            xLbl.setAttribute('y', String(H - 18));
            xLbl.setAttribute('text-anchor', 'middle');
            xLbl.setAttribute('fill', cssVar('--text-secondary') || '#B4B4BC');
            xLbl.setAttribute('font-family', 'JetBrains Mono, monospace');
            xLbl.setAttribute('font-size', '11');
            xLbl.textContent = pt.label;
            svg.appendChild(xLbl);
        });

        timelineContainer.innerHTML = '';
        timelineContainer.appendChild(svg);
    }

    /* ----------------------------------------------------------------------
       Chart 4: Project Domain Coverage
       ---------------------------------------------------------------------- */
    function renderDomains() {
        if (!domainContainer) return;
        const maxVal = Math.max(...DOMAIN_DATA.map((d) => d.count));
        const colors = palette();
        const wrap = document.createElement('div');
        wrap.className = 'hbar-list';

        DOMAIN_DATA.forEach((d, idx) => {
            const item = document.createElement('div');
            item.className = 'hbar-item';

            const top = document.createElement('div');
            top.className = 'hbar-top';

            const name = document.createElement('span');
            name.style.fontWeight = '600';
            name.textContent = d.name;

            const num = document.createElement('span');
            num.className = 'chart-num';
            num.textContent = `${d.count} builds`;

            top.appendChild(name);
            top.appendChild(num);

            const track = document.createElement('div');
            track.className = 'hbar-track';
            const fill = document.createElement('div');
            fill.className = 'hbar-fill';
            fill.style.width = `${(d.count / maxVal) * 100}%`;
            fill.style.backgroundColor = colors[idx % colors.length];
            track.appendChild(fill);

            const note = document.createElement('span');
            note.style.fontSize = '0.78rem';
            note.style.color = 'var(--text-muted)';
            note.textContent = d.note;

            item.appendChild(top);
            item.appendChild(track);
            item.appendChild(note);
            wrap.appendChild(item);
        });

        domainContainer.innerHTML = '';
        domainContainer.appendChild(wrap);
    }

    /* ----------------------------------------------------------------------
       Sortable Repository Telemetry Table
       ---------------------------------------------------------------------- */
    function renderTable(repos) {
        if (!tableBody) return;
        const sorted = [...repos].sort((a, b) => {
            let av = a[sortCol];
            let bv = b[sortCol];
            if (sortCol === 'pushed_at') {
                av = new Date(av || 0).getTime();
                bv = new Date(bv || 0).getTime();
            } else if (typeof av === 'string') {
                return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
            }
            return sortDir === 'asc' ? av - bv : bv - av;
        });

        tableBody.innerHTML = '';
        sorted.forEach((repo) => {
            const tr = document.createElement('tr');

            const tdName = document.createElement('td');
            tdName.setAttribute('data-label', 'Repository');
            const a = document.createElement('a');
            a.href = repo.html_url;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.textContent = repo.name;
            tdName.appendChild(a);

            const tdLang = document.createElement('td');
            tdLang.setAttribute('data-label', 'Language');
            tdLang.textContent = repo.language || 'Other';

            const tdStars = document.createElement('td');
            tdStars.className = 'num';
            tdStars.setAttribute('data-label', 'Stars');
            tdStars.textContent = String(repo.stargazers_count);

            const tdSize = document.createElement('td');
            tdSize.className = 'num';
            tdSize.setAttribute('data-label', 'Size');
            tdSize.textContent = `${repo.size.toLocaleString()} KB`;

            const tdPush = document.createElement('td');
            tdPush.className = 'num';
            tdPush.setAttribute('data-label', 'Last Push');
            tdPush.textContent = app.formatShortDate(repo.pushed_at);

            tr.appendChild(tdName);
            tr.appendChild(tdLang);
            tr.appendChild(tdStars);
            tr.appendChild(tdSize);
            tr.appendChild(tdPush);
            tableBody.appendChild(tr);
        });
    }

    document.querySelectorAll('.sort-th-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const col = btn.getAttribute('data-sort-col');
            if (!col) return;
            if (sortCol === col) {
                sortDir = sortDir === 'asc' ? 'desc' : 'asc';
            } else {
                sortCol = col;
                sortDir = col === 'name' || col === 'language' ? 'asc' : 'desc';
            }
            document.querySelectorAll('.sort-th-btn').forEach((b) => {
                b.setAttribute('aria-sort', b === btn ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none');
            });
            if (latestData) renderTable(latestData.repos);
        });
    });

    /* ----------------------------------------------------------------------
       Chart Mode Toggles & Export CSV / JSON
       ---------------------------------------------------------------------- */
    document.querySelectorAll('[data-lang-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
            langMode = btn.getAttribute('data-lang-mode') || 'count';
            document.querySelectorAll('[data-lang-mode]').forEach((b) => {
                const active = b === btn;
                b.classList.toggle('active', active);
                b.setAttribute('aria-pressed', String(active));
            });
            if (latestData) renderDonut(latestData.repos);
        });
    });

    document.querySelectorAll('[data-bar-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
            barMode = btn.getAttribute('data-bar-mode') || 'size';
            document.querySelectorAll('[data-bar-mode]').forEach((b) => {
                const active = b === btn;
                b.classList.toggle('active', active);
                b.setAttribute('aria-pressed', String(active));
            });
            if (latestData) renderRepoBars(latestData.repos);
        });
    });

    function triggerDownload(filename, content, mime) {
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        app.showToast(`Exported ${filename}`);
    }

    if (exportCsvBtn) {
        exportCsvBtn.addEventListener('click', () => {
            if (!latestData) {
                app.showToast('Wait for telemetry data to finish loading before exporting.');
                return;
            }
            const header = ['Repository', 'Language', 'Stars', 'Forks', 'Size_KB', 'Last_Pushed', 'URL'];
            const rows = latestData.repos.map((r) =>
                [r.name, r.language, r.stargazers_count, r.forks_count, r.size, r.pushed_at, r.html_url]
                    .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
                    .join(',')
            );
            triggerDownload('mokshith-github-analytics.csv', [header.join(','), ...rows].join('\n'), 'text/csv;charset=utf-8');
        });
    }

    if (exportJsonBtn) {
        exportJsonBtn.addEventListener('click', () => {
            if (!latestData) {
                app.showToast('Wait for telemetry data to finish loading before exporting.');
                return;
            }
            triggerDownload(
                'mokshith-github-analytics.json',
                JSON.stringify({ source: latestData.source, fetchedAt: latestData.fetchedAt, user: latestData.user, repos: latestData.repos }, null, 2),
                'application/json'
            );
        });
    }

    /* ----------------------------------------------------------------------
       Main Render & Live Refresh
       ---------------------------------------------------------------------- */
    function renderAll(data) {
        latestData = data;
        const totalStars = data.repos.reduce((s, r) => s + r.stargazers_count, 0);
        const totalKB = data.repos.reduce((s, r) => s + r.size, 0);

        if (kpiRepos) kpiRepos.textContent = String(data.user.public_repos);
        if (kpiStars) kpiStars.textContent = String(totalStars);
        if (kpiFollowers) kpiFollowers.textContent = String(data.user.followers);
        if (kpiSize) kpiSize.textContent = `${(totalKB / 1024).toFixed(2)} MB`;

        renderDonut(data.repos);
        renderRepoBars(data.repos);
        renderTimelineChart();
        renderDomains();
        renderTable(data.repos);

        if (statusBanner && statusText) {
            if (data.source === 'live') {
                statusBanner.setAttribute('data-tone', 'success');
                statusText.textContent = `Connected to live GitHub API · synced ${app.formatShortDate(data.fetchedAt)} (just now).`;
            } else if (data.source === 'cache') {
                statusBanner.setAttribute('data-tone', 'success');
                statusText.textContent = `Showing cached live GitHub data · updated ${app.formatRelativeTime(data.fetchedAt)}.`;
            } else {
                statusBanner.setAttribute('data-tone', 'warning');
                statusText.textContent = 'Could not reach the GitHub API right now — displaying verified snapshot data instead.';
            }
        }
    }

    async function load(force = false) {
        if (statusBanner && statusText) {
            statusBanner.setAttribute('data-tone', 'info');
            statusText.textContent = 'Fetching real-time telemetry from GitHub API...';
        }
        const data = await app.fetchGitHubData({ force });
        renderAll(data);
    }

    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => load(true));
    }

    window.addEventListener('portfolio:themechange', () => {
        if (latestData) renderAll(latestData);
    });

    load(false);
})();
