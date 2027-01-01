(() => {
    'use strict';

    const app = window.PortfolioApp;
    const projectData = {
        asl: {
            meta: 'Embedded Systems & Computer Vision · Featured Build',
            title: 'American Sign Language (ASL) Recognition',
            summary:
                'End-to-end real-time ASL character recognition pipeline that connects a live computer vision classifier to an ESP32 hardware OLED display over Wi-Fi.',
            highlights: [
                'Trained a 36-class image classifier on 2,520 images (70 examples per letter A–Z and digit 0–9).',
                'Processes live camera video from a laptop or phone and adds each recognized letter to the on-screen word in 30 to 50 ms.',
                'Streams recognized letters over Wi-Fi to an ESP32 module that renders both the active letter and full word on an OLED display.'
            ],
            tags: ['Python', 'ESP32', 'Wi-Fi', 'OLED Display', 'Image Classification'],
            githubUrl: 'https://github.com/MOKSHITHSRITEJ',
            githubLabel: 'Browse GitHub Profile'
        },
        phyton: {
            meta: 'AI / Deep Learning · Data Dynamos 24-Hour Hackathon · Jan 2026',
            title: 'Plant Disease Detection (PHYTON)',
            summary:
                'Hackathon prototype built at Anurag University that identifies crop diseases from leaf images using a CNN and returns actionable treatment suggestions.',
            highlights: [
                'Trained a convolutional neural network (CNN) on roughly 6,300 leaf images across 21 plant disease categories.',
                'Pairs every disease classification with relevant treatment suggestions to guide response.',
                'Extends into crop recommendations factoring in season, weather, climate, and soil conditions.'
            ],
            tags: ['Python', 'OpenCV', 'TensorFlow', 'CNN', 'Image Classification'],
            githubUrl: 'https://github.com/MOKSHITHSRITEJ/PHYTON',
            githubLabel: 'Open Repository'
        },
        attendance: {
            meta: 'Web & Computer Vision · Full-Stack Utility',
            title: 'Smart Attendance System',
            summary:
                'Automated attendance tool combining a Flask web form for issuing QR codes with an OpenCV camera scanner that validates IDs against a roster.',
            highlights: [
                'Issues unique student QR codes through a clean Flask registration form.',
                'Scans QR IDs with OpenCV and verifies them directly against the roster to reduce manual errors.',
                'Records timestamped attendance logs for both automated QR scans and manual fallback entries.'
            ],
            tags: ['Python', 'Flask', 'OpenCV', 'HTML', 'QR Codes'],
            githubUrl: 'https://github.com/MOKSHITHSRITEJ/SMART-ATTENDANCE-SYSTEM',
            githubLabel: 'Open Repository'
        },
        parking: {
            meta: 'Embedded Systems & IoT · Arduino Hardware',
            title: 'Smart Parking Gate',
            summary:
                'Automated parking access and occupancy monitoring system built with Arduino Uno R3, infrared sensors, a servo barrier, and an OLED readout.',
            highlights: [
                'Uses 4 infrared sensors to detect arriving vehicles and monitor occupancy across 3 parking spaces.',
                'Restricts the servo-operated gate so it opens only when at least one slot is free.',
                'Displays live available slot numbers clearly on an OLED screen.'
            ],
            tags: ['Arduino Uno R3', 'IR Sensors', 'Servo Motor', 'OLED Display'],
            githubUrl: 'https://github.com/MOKSHITHSRITEJ',
            githubLabel: 'Browse GitHub Profile'
        },
        thehash: {
            meta: 'Web Development · Student Networking Prototype',
            title: 'THE# — Tech Events & Networking Website',
            summary:
                'Student community prototype helping peers discover hackathons, workshops, and teammates who share complementary technical skills.',
            highlights: [
                'Structured discovery flows for upcoming hackathons and technical workshops.',
                'Connects students looking to form balanced teams across shared skills.',
                'Engineered with clean, dependency-free HTML, CSS, and JavaScript.'
            ],
            tags: ['HTML', 'CSS', 'JavaScript'],
            githubUrl: 'https://github.com/MOKSHITHSRITEJ',
            githubLabel: 'Browse GitHub Profile'
        },
        jarvis: {
            meta: 'Desktop Automation · Python Utility',
            title: 'Mini Jarvis',
            summary:
                'Lightweight Python desktop assistant created to answer everyday questions, open Calculator, and run Google searches quickly.',
            highlights: [
                'Responds directly to everyday lookup questions.',
                'Launches the system Calculator utility on command.',
                'Automates web searches to streamline repetitive desktop tasks.'
            ],
            tags: ['Python', 'Desktop Automation'],
            githubUrl: 'https://github.com/MOKSHITHSRITEJ',
            githubLabel: 'Browse GitHub Profile'
        }
    };

    /* ----------------------------------------------------------------------
       1. Filtering, Search & Sorting on projects.html
       ---------------------------------------------------------------------- */
    const grid = document.getElementById('projects-grid');
    const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
    const searchInput = document.getElementById('project-search');
    const sortSelect = document.getElementById('project-sort');
    const resultSummary = document.getElementById('project-result-summary');
    const emptyState = document.getElementById('projects-empty');
    const clearBtn = document.getElementById('clear-project-filters');
    const cards = grid ? Array.from(grid.querySelectorAll('.project-card')) : [];

    let activeFilter = 'all';

    function applyFilters() {
        if (!grid) return;
        const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
        const sortMode = sortSelect ? sortSelect.value : 'featured';

        const ordered = [...cards].sort((a, b) => {
            if (sortMode === 'title') {
                return (a.dataset.title || '').localeCompare(b.dataset.title || '');
            }
            if (sortMode === 'year') {
                return Number(b.dataset.year || 0) - Number(a.dataset.year || 0);
            }
            return Number(a.dataset.order || 99) - Number(b.dataset.order || 99);
        });

        let visibleCount = 0;
        ordered.forEach((card) => {
            grid.appendChild(card);
            const cats = (card.dataset.categories || '').split(/\s+/);
            const hay = `${card.dataset.title || ''} ${card.textContent || ''}`.toLowerCase();
            const matchCat = activeFilter === 'all' || cats.includes(activeFilter);
            const matchSearch = !query || hay.includes(query);
            const show = matchCat && matchSearch;
            card.classList.toggle('is-hidden', !show);
            if (show) {
                card.classList.add('visible');
                visibleCount += 1;
            }
        });

        if (emptyState) {
            emptyState.hidden = visibleCount > 0;
            if (visibleCount === 0) {
                grid.appendChild(emptyState);
            }
        }
        if (resultSummary) {
            resultSummary.textContent =
                visibleCount === 1
                    ? 'Showing 1 project'
                    : `Showing ${visibleCount} of ${cards.length} projects`;
        }
    }

    filterButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            activeFilter = btn.dataset.filter || 'all';
            filterButtons.forEach((b) => {
                const isActive = b === btn;
                b.classList.toggle('active', isActive);
                b.setAttribute('aria-pressed', String(isActive));
            });
            applyFilters();
        });
    });

    if (searchInput) searchInput.addEventListener('input', applyFilters);
    if (sortSelect) sortSelect.addEventListener('change', applyFilters);

    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            activeFilter = 'all';
            if (searchInput) searchInput.value = '';
            if (sortSelect) sortSelect.value = 'featured';
            filterButtons.forEach((b) => {
                const isAll = (b.dataset.filter || '') === 'all';
                b.classList.toggle('active', isAll);
                b.setAttribute('aria-pressed', String(isAll));
            });
            applyFilters();
            if (searchInput) searchInput.focus();
        });
    }

    /* ----------------------------------------------------------------------
       2. Accessible Project Detail Modal
       ---------------------------------------------------------------------- */
    const modal = document.getElementById('project-modal');
    const modalClose = document.getElementById('modal-close');
    const modalMeta = document.getElementById('modal-meta');
    const modalTitle = document.getElementById('modal-title');
    const modalSummary = document.getElementById('modal-summary');
    const modalHighlights = document.getElementById('modal-highlights');
    const modalTags = document.getElementById('modal-tags');
    const modalActions = document.getElementById('modal-actions');

    let lastTrigger = null;

    function openModal(id) {
        const data = projectData[id];
        if (!data || !modal) return;
        lastTrigger = document.activeElement;

        modalMeta.textContent = data.meta;
        modalTitle.textContent = data.title;
        modalSummary.textContent = data.summary;

        modalHighlights.innerHTML = '';
        data.highlights.forEach((line) => {
            const li = document.createElement('li');
            li.textContent = line;
            modalHighlights.appendChild(li);
        });

        modalTags.innerHTML = '';
        data.tags.forEach((tag) => {
            const span = document.createElement('span');
            span.textContent = tag;
            modalTags.appendChild(span);
        });

        modalActions.innerHTML = '';
        if (data.githubUrl) {
            const a = document.createElement('a');
            a.href = data.githubUrl;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.className = 'btn btn-primary';
            a.textContent = `${data.githubLabel} ↗`;
            modalActions.appendChild(a);
        }
        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'btn btn-secondary';
        close.textContent = 'Close';
        close.addEventListener('click', closeModal);
        modalActions.appendChild(close);

        modal.hidden = false;
        document.body.style.overflow = 'hidden';
        if (modalClose) modalClose.focus();
    }

    function closeModal() {
        if (!modal || modal.hidden) return;
        modal.hidden = true;
        document.body.style.overflow = '';
        if (lastTrigger && typeof lastTrigger.focus === 'function') {
            lastTrigger.focus();
        }
    }

    document.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-open-modal]');
        if (btn) openModal(btn.getAttribute('data-open-modal'));
    });

    if (modalClose) modalClose.addEventListener('click', closeModal);
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
    }
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal && !modal.hidden) {
            closeModal();
        }
    });

    /* ----------------------------------------------------------------------
       3. Live GitHub Repository Directory (on projects.html)
       ---------------------------------------------------------------------- */
    const repoGrid = document.getElementById('live-repo-grid');
    const repoStatus = document.getElementById('repo-sync-banner');
    const repoRefresh = document.getElementById('repo-refresh-btn');

    function renderRepoCard(repo) {
        const card = document.createElement('article');
        card.className = 'repo-card';

        const head = document.createElement('div');
        head.className = 'repo-card-head';

        const link = document.createElement('a');
        link.href = repo.html_url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.className = 'repo-name';
        link.textContent = repo.name;

        const lang = document.createElement('span');
        lang.className = 'repo-lang';
        lang.textContent = repo.language || 'Other';

        head.appendChild(link);
        head.appendChild(lang);

        const desc = document.createElement('p');
        desc.className = 'repo-desc';
        desc.textContent = repo.description || 'Public repository on GitHub. Open to browse source files and commits.';

        const stats = document.createElement('div');
        stats.className = 'repo-stats';
        const s1 = document.createElement('span');
        s1.className = 'repo-stat';
        s1.textContent = `Stars: ${repo.stargazers_count}`;
        const s2 = document.createElement('span');
        s2.className = 'repo-stat';
        s2.textContent = `Size: ${repo.size} KB`;
        const s3 = document.createElement('span');
        s3.className = 'repo-stat';
        s3.textContent = `Updated ${app ? app.formatShortDate(repo.pushed_at) : ''}`;
        stats.appendChild(s1);
        stats.appendChild(s2);
        stats.appendChild(s3);

        card.appendChild(head);
        card.appendChild(desc);
        card.appendChild(stats);
        return card;
    }

    async function loadLiveRepos(force = false) {
        if (!repoGrid || !app) return;
        if (repoStatus) {
            repoStatus.setAttribute('data-tone', 'info');
            const msg = repoStatus.querySelector('[data-status-text]');
            if (msg) msg.textContent = 'Syncing live repositories from GitHub API...';
        }
        const data = await app.fetchGitHubData({ force });

        repoGrid.innerHTML = '';
        if (!data.repos.length) {
            const p = document.createElement('p');
            p.textContent = 'No public repositories were returned. Visit GitHub directly to check availability.';
            repoGrid.appendChild(p);
        } else {
            data.repos.forEach((repo) => repoGrid.appendChild(renderRepoCard(repo)));
        }

        // Also enrich matching featured cards with live star counts
        data.repos.forEach((repo) => {
            const badge = document.querySelector(`[data-live-stars="${repo.name}"]`);
            if (badge) {
                badge.textContent = `${repo.stargazers_count} ${repo.stargazers_count === 1 ? 'star' : 'stars'}`;
                badge.hidden = false;
            }
        });

        if (repoStatus) {
            const msg = repoStatus.querySelector('[data-status-text]');
            if (data.source === 'live') {
                repoStatus.setAttribute('data-tone', 'success');
                if (msg) msg.textContent = `Live data loaded from GitHub (${data.repos.length} repositories · synced just now).`;
            } else if (data.source === 'cache') {
                repoStatus.setAttribute('data-tone', 'success');
                if (msg) msg.textContent = `Showing cached GitHub data (${data.repos.length} repositories · updated ${app.formatRelativeTime(data.fetchedAt)}).`;
            } else {
                repoStatus.setAttribute('data-tone', 'warning');
                if (msg) msg.textContent = 'Could not reach the GitHub API right now — showing verified snapshot data instead.';
            }
        }
    }

    if (repoRefresh) {
        repoRefresh.addEventListener('click', () => {
            loadLiveRepos(true);
        });
    }

    if (repoGrid) loadLiveRepos(false);
    applyFilters();
})();
