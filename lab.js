(() => {
    'use strict';

    const app = window.PortfolioApp;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ----------------------------------------------------------------------
       1. Live ISS Orbital Telemetry Tracker (Real API + Keplerian Fallback)
       ---------------------------------------------------------------------- */
    const issBanner = document.getElementById('iss-status');
    const issBannerText = document.getElementById('iss-status-text');
    const issLatEl = document.getElementById('iss-lat');
    const issLonEl = document.getElementById('iss-lon');
    const issAltEl = document.getElementById('iss-alt');
    const issVelEl = document.getElementById('iss-vel');
    const issMarker = document.getElementById('iss-marker');
    const issPulse = document.getElementById('iss-pulse');
    const issTrail = document.getElementById('iss-trail');
    const issRefreshBtn = document.getElementById('iss-refresh-btn');
    const issDistEl = document.getElementById('iss-dist-hyd');
    const issBearEl = document.getElementById('iss-bearing-hyd');
    const compassNeedle = document.getElementById('iss-compass-needle');

    const HYD_LAT = 17.3850;
    const HYD_LON = 78.4867;

    function haversineKm(lat1, lon1, lat2, lon2) {
        const R = 6371;
        const toRad = (v) => (v * Math.PI) / 180;
        const dLat = toRad(lat2 - lat1);
        const dLon = toRad(lon2 - lon1);
        const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
        return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    function initialBearingDeg(lat1, lon1, lat2, lon2) {
        const toRad = (v) => (v * Math.PI) / 180;
        const dLon = toRad(lon2 - lon1);
        const y = Math.sin(dLon) * Math.cos(toRad(lat2));
        const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) - Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
        return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
    }

    function compassLabel(deg) {
        const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
        return dirs[Math.round(deg / 45) % 8];
    }

    let trailPts = [];
    let simPhase = 0;

    function latLonToSvg(lat, lon) {
        const x = ((lon + 180) / 360) * 720;
        const y = ((90 - lat) / 180) * 360;
        return { x: Math.max(8, Math.min(712, x)), y: Math.max(8, Math.min(352, y)) };
    }

    function updateIssUI(state) {
        if (!issLatEl) return;
        const { lat, lon, altitude, velocity, source } = state;
        const latStr = `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'}`;
        const lonStr = `${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? 'E' : 'W'}`;
        issLatEl.textContent = latStr;
        issLonEl.textContent = lonStr;
        if (issAltEl) issAltEl.textContent = `${altitude.toFixed(1)} km`;
        if (issVelEl) issVelEl.textContent = `${Math.round(velocity).toLocaleString()} km/h`;

        const distKm = haversineKm(HYD_LAT, HYD_LON, lat, lon);
        const bearing = initialBearingDeg(HYD_LAT, HYD_LON, lat, lon);
        if (issDistEl) issDistEl.textContent = `${Math.round(distKm).toLocaleString()} km`;
        if (issBearEl) issBearEl.textContent = `${Math.round(bearing)}° ${compassLabel(bearing)}`;
        if (compassNeedle) compassNeedle.style.transform = `rotate(${bearing.toFixed(1)}deg)`;

        const pt = latLonToSvg(lat, lon);
        if (issMarker) {
            issMarker.setAttribute('cx', pt.x.toFixed(1));
            issMarker.setAttribute('cy', pt.y.toFixed(1));
        }
        if (issPulse) {
            issPulse.setAttribute('cx', pt.x.toFixed(1));
            issPulse.setAttribute('cy', pt.y.toFixed(1));
        }

        if (trailPts.length && Math.abs(pt.x - trailPts[trailPts.length - 1].x) > 360) {
            trailPts = []; // avoid wrapping line straight across the map
        }
        trailPts.push(pt);
        if (trailPts.length > 26) trailPts.shift();
        if (issTrail) {
            issTrail.setAttribute('points', trailPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));
        }

        if (issBanner && issBannerText) {
            if (source === 'live') {
                issBanner.setAttribute('data-tone', 'success');
                issBannerText.textContent = 'Connected to live ISS telemetry (wheretheiss.at · NORAD 25544).';
            } else {
                issBanner.setAttribute('data-tone', 'warning');
                issBannerText.textContent = 'Live ISS API unreachable right now — showing simulated 51.6° inclination orbital track.';
            }
        }
    }

    async function pollIss() {
        if (!issLatEl) return;
        const controller = new AbortController();
        const t = setTimeout(() => controller.abort(), 5000);
        try {
            const res = await fetch('https://api.wheretheiss.at/v1/satellites/25544', { signal: controller.signal });
            clearTimeout(t);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const d = await res.json();
            updateIssUI({
                lat: Number(d.latitude),
                lon: Number(d.longitude),
                altitude: Number(d.altitude),
                velocity: Number(d.velocity),
                source: 'live'
            });
        } catch {
            clearTimeout(t);
            simPhase += 0.08;
            const lat = 51.6 * Math.sin(simPhase);
            const lon = (((simPhase * 32) + 78.48 + 180) % 360) - 180;
            updateIssUI({ lat, lon, altitude: 418.4, velocity: 27580, source: 'sim' });
        }
    }

    if (issLatEl) {
        pollIss();
        if (issRefreshBtn) issRefreshBtn.addEventListener('click', pollIss);
        setInterval(() => {
            if (!document.hidden) pollIss();
        }, 6000);
    }

    /* ----------------------------------------------------------------------
       2. Interactive 2-Axis Drone PID Flight Stabilizer
       ---------------------------------------------------------------------- */
    const pidCanvas = document.getElementById('pid-scope');
    const droneArm = document.getElementById('drone-attitude-group');
    const horizonLine = document.getElementById('horizon-line');
    const angleEl = document.getElementById('pid-angle');
    const motorLEl = document.getElementById('motor-left-bar');
    const motorREl = document.getElementById('motor-right-bar');
    const motorLLbl = document.getElementById('motor-left-val');
    const motorRLbl = document.getElementById('motor-right-val');
    const kpSlider = document.getElementById('gain-kp');
    const kiSlider = document.getElementById('gain-ki');
    const kdSlider = document.getElementById('gain-kd');
    const kpVal = document.getElementById('val-kp');
    const kiVal = document.getElementById('val-ki');
    const kdVal = document.getElementById('val-kd');
    const gustLeftBtn = document.getElementById('gust-left');
    const gustRightBtn = document.getElementById('gust-right');
    const resetPidBtn = document.getElementById('pid-reset');

    if (pidCanvas && droneArm) {
        const ctx = pidCanvas.getContext('2d');
        let angle = 22; // start slightly tilted so visitors immediately see stabilization!
        let angVel = 0;
        let integral = 0;
        let prevErr = angle;
        const history = Array(140).fill(0);

        function syncLabels() {
            if (kpVal) kpVal.textContent = Number(kpSlider.value).toFixed(1);
            if (kiVal) kiVal.textContent = Number(kiSlider.value).toFixed(2);
            if (kdVal) kdVal.textContent = Number(kdSlider.value).toFixed(1);
        }
        [kpSlider, kiSlider, kdSlider].forEach((el) => el.addEventListener('input', syncLabels));
        syncLabels();

        if (gustLeftBtn) gustLeftBtn.addEventListener('click', () => { angVel -= 140; });
        if (gustRightBtn) gustRightBtn.addEventListener('click', () => { angVel += 140; });
        if (resetPidBtn) resetPidBtn.addEventListener('click', () => { angle = 24; angVel = 0; integral = 0; prevErr = 24; });

        function stepPid() {
            const dt = 0.025;
            const kp = Number(kpSlider.value);
            const ki = Number(kiSlider.value);
            const kd = Number(kdSlider.value);

            const err = 0 - angle;
            integral = Math.max(-40, Math.min(40, integral + err * dt));
            const deriv = (err - prevErr) / dt;
            prevErr = err;

            const output = kp * err * 2.2 + ki * integral * 3.0 + kd * deriv * 0.45;
            // Damped rotational dynamics
            angVel += (output - angVel * 0.65) * dt;
            angle += angVel * dt;
            angle = Math.max(-48, Math.min(48, angle));

            const leftPct = Math.round(Math.max(15, Math.min(98, 52 - output * 0.14)));
            const rightPct = Math.round(Math.max(15, Math.min(98, 52 + output * 0.14)));

            droneArm.setAttribute('transform', `rotate(${angle.toFixed(2)} 140 80)`);
            if (horizonLine) horizonLine.setAttribute('transform', `rotate(${(-angle * 0.5).toFixed(2)} 140 80)`);
            if (angleEl) angleEl.textContent = `${angle >= 0 ? '+' : ''}${angle.toFixed(1)}°`;
            if (motorLEl) motorLEl.style.width = `${leftPct}%`;
            if (motorREl) motorREl.style.width = `${rightPct}%`;
            if (motorLLbl) motorLLbl.textContent = `${leftPct}%`;
            if (motorRLbl) motorRLbl.textContent = `${rightPct}%`;

            history.push(angle);
            history.shift();

            // Draw oscilloscope trace
            const W = pidCanvas.width;
            const H = pidCanvas.height;
            const themeNow = document.documentElement.getAttribute('data-theme') || 'dark';
            const isLight = themeNow === 'light' || themeNow === 'blueprint';
            ctx.clearRect(0, 0, W, H);
            ctx.fillStyle = isLight ? '#F1F5FB' : '#09090B';
            ctx.fillRect(0, 0, W, H);

            // Center 0° target line
            ctx.strokeStyle = isLight ? 'rgba(17,24,39,0.2)' : 'rgba(211,211,213,0.18)';
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(0, H / 2);
            ctx.lineTo(W, H / 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // Error curve
            ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#DDBB6A';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            history.forEach((val, idx) => {
                const x = (idx / (history.length - 1)) * W;
                const y = H / 2 - (val / 50) * (H * 0.44);
                if (idx === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            });
            ctx.stroke();
        }

        stepPid();
        if (!prefersReducedMotion) {
            setInterval(() => {
                if (!document.hidden) stepPid();
            }, 33);
        } else {
            // Single deterministic button update for reduced motion
            [gustLeftBtn, gustRightBtn, resetPidBtn].forEach((b) => {
                if (b) b.addEventListener('click', stepPid);
            });
        }
    }

    /* ----------------------------------------------------------------------
       3. Interactive ESP32 / Arduino Pinout Explorer
       ---------------------------------------------------------------------- */
    const PIN_DATA = {
        esp32: {
            boardLabel: 'ESP32 DevKit · ASL OLED Receiver',
            pins: [
                { id: '3V3', side: 'left', y: 48, proto: 'POWER', role: '3.3V Regulated Power', wire: 'Powers SSD1306 OLED VCC pin directly without level shifting.' },
                { id: 'GND', side: 'left', y: 84, proto: 'GROUND', role: 'Common Ground', wire: 'Ties ESP32 ground reference to the OLED module GND pin.' },
                { id: 'GPIO21', side: 'right', y: 66, proto: 'I2C SDA', role: 'Serial Data Line (SDA)', wire: 'Streams ASL character strings & full-word buffers to the OLED.' },
                { id: 'GPIO22', side: 'right', y: 102, proto: 'I2C SCL', role: 'Serial Clock Line (SCL)', wire: 'Clocks 400 kHz I2C display frames over the Wi-Fi receiver loop.' },
                { id: 'WIFI', side: 'top', y: 0, proto: '2.4 GHz', role: 'Onboard Wi-Fi Radio', wire: 'Receives live predictions (30–50 ms pipeline) from the Python CV host.' }
            ]
        },
        arduino: {
            boardLabel: 'Arduino Uno R3 · Smart Parking Gate',
            pins: [
                { id: 'A0–A2', side: 'left', y: 54, proto: 'IR IN', role: '3 Slot Occupancy Sensors', wire: 'Continuously detects vehicles parked inside Slot 01, Slot 02, and Slot 03.' },
                { id: 'A3', side: 'left', y: 92, proto: 'IR IN', role: 'Entry Arrival Sensor', wire: 'Triggers gate evaluation when a car approaches the parking barrier.' },
                { id: 'D9', side: 'right', y: 54, proto: 'PWM', role: 'Servo Gate Actuator', wire: 'Rotates barrier arm open ONLY when at least one parking bay reports free.' },
                { id: 'A4/A5', side: 'right', y: 92, proto: 'I2C', role: 'OLED Status Display', wire: 'Renders live available slot numbers (e.g., FREE: [ 2 ]) or LOT FULL.' }
            ]
        }
    };

    const pinTitle = document.getElementById('pinout-board-title');
    const pinSvgWrap = document.getElementById('pinout-svg-wrap');
    const pinDetailName = document.getElementById('pin-detail-name');
    const pinDetailProto = document.getElementById('pin-detail-proto');
    const pinDetailRole = document.getElementById('pin-detail-role');
    const pinDetailWire = document.getElementById('pin-detail-wire');
    const boardBtns = Array.from(document.querySelectorAll('[data-board]'));

    let activeBoard = 'esp32';
    let activePinId = 'GPIO21';

    function renderPinout() {
        if (!pinSvgWrap) return;
        const cfg = PIN_DATA[activeBoard];
        if (pinTitle) pinTitle.textContent = cfg.boardLabel;
        const sel = cfg.pins.find((p) => p.id === activePinId) || cfg.pins[0];
        activePinId = sel.id;

        if (pinDetailName) pinDetailName.textContent = sel.id;
        if (pinDetailProto) pinDetailProto.textContent = sel.proto;
        if (pinDetailRole) pinDetailRole.textContent = sel.role;
        if (pinDetailWire) pinDetailWire.textContent = sel.wire;

        const svgNS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('viewBox', '0 0 380 156');
        svg.setAttribute('class', 'schematic');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', `${cfg.boardLabel} interactive pinout`);

        // PCB Body
        const pcb = document.createElementNS(svgNS, 'rect');
        pcb.setAttribute('x', '104');
        pcb.setAttribute('y', '20');
        pcb.setAttribute('width', '172');
        pcb.setAttribute('height', '116');
        pcb.setAttribute('rx', '12');
        pcb.setAttribute('fill', 'var(--surface-elevated)');
        pcb.setAttribute('stroke', 'var(--border-strong)');
        pcb.setAttribute('stroke-width', '2');
        svg.appendChild(pcb);

        // MCU Chip
        const chip = document.createElementNS(svgNS, 'rect');
        chip.setAttribute('x', '156');
        chip.setAttribute('y', '48');
        chip.setAttribute('width', '68');
        chip.setAttribute('height', '60');
        chip.setAttribute('rx', '6');
        chip.setAttribute('fill', '#09090B');
        chip.setAttribute('stroke', 'var(--accent-border)');
        svg.appendChild(chip);

        const chipLbl = document.createElementNS(svgNS, 'text');
        chipLbl.setAttribute('x', '190');
        chipLbl.setAttribute('y', '82');
        chipLbl.setAttribute('text-anchor', 'middle');
        chipLbl.setAttribute('fill', '#DDBB6A');
        chipLbl.setAttribute('font-family', 'JetBrains Mono, monospace');
        chipLbl.setAttribute('font-size', '11');
        chipLbl.setAttribute('font-weight', '600');
        chipLbl.textContent = activeBoard === 'esp32' ? 'ESP32' : 'ATMEGA328';
        svg.appendChild(chipLbl);

        cfg.pins.forEach((pin) => {
            const isSel = pin.id === sel.id;
            if (pin.side === 'top') {
                const bx = 148;
                const btnRect = document.createElementNS(svgNS, 'rect');
                btnRect.setAttribute('x', String(bx));
                btnRect.setAttribute('y', '6');
                btnRect.setAttribute('width', '84');
                btnRect.setAttribute('height', '22');
                btnRect.setAttribute('rx', '11');
                btnRect.setAttribute('fill', isSel ? 'var(--accent)' : 'var(--surface)');
                btnRect.setAttribute('stroke', isSel ? 'var(--accent)' : 'var(--border-strong)');
                btnRect.style.cursor = 'pointer';
                btnRect.addEventListener('click', () => { activePinId = pin.id; renderPinout(); });
                svg.appendChild(btnRect);

                const txt = document.createElementNS(svgNS, 'text');
                txt.setAttribute('x', '190');
                txt.setAttribute('y', '21');
                txt.setAttribute('text-anchor', 'middle');
                txt.setAttribute('fill', isSel ? 'var(--accent-ink)' : 'var(--text)');
                txt.setAttribute('font-family', 'JetBrains Mono, monospace');
                txt.setAttribute('font-size', '9.5');
                txt.setAttribute('font-weight', '600');
                txt.style.pointerEvents = 'none';
                txt.textContent = pin.id;
                svg.appendChild(txt);
                return;
            }

            const isLeft = pin.side === 'left';
            const lineX1 = isLeft ? 84 : 276;
            const lineX2 = isLeft ? 104 : 296;
            const trace = document.createElementNS(svgNS, 'line');
            trace.setAttribute('x1', String(lineX1));
            trace.setAttribute('x2', String(lineX2));
            trace.setAttribute('y1', String(pin.y));
            trace.setAttribute('y2', String(pin.y));
            trace.setAttribute('stroke', isSel ? 'var(--accent)' : 'var(--border-strong)');
            trace.setAttribute('stroke-width', isSel ? '3' : '2');
            svg.appendChild(trace);

            const pillX = isLeft ? 12 : 296;
            const pill = document.createElementNS(svgNS, 'rect');
            pill.setAttribute('x', String(pillX));
            pill.setAttribute('y', String(pin.y - 13));
            pill.setAttribute('width', '72');
            pill.setAttribute('height', '26');
            pill.setAttribute('rx', '6');
            pill.setAttribute('fill', isSel ? 'var(--accent)' : 'var(--surface)');
            pill.setAttribute('stroke', isSel ? 'var(--accent)' : 'var(--border-strong)');
            pill.style.cursor = 'pointer';
            pill.addEventListener('click', () => { activePinId = pin.id; renderPinout(); });
            svg.appendChild(pill);

            const lbl = document.createElementNS(svgNS, 'text');
            lbl.setAttribute('x', String(pillX + 36));
            lbl.setAttribute('y', String(pin.y + 4));
            lbl.setAttribute('text-anchor', 'middle');
            lbl.setAttribute('fill', isSel ? 'var(--accent-ink)' : 'var(--text)');
            lbl.setAttribute('font-family', 'JetBrains Mono, monospace');
            lbl.setAttribute('font-size', '9.5');
            lbl.setAttribute('font-weight', '600');
            lbl.style.pointerEvents = 'none';
            lbl.textContent = pin.id;
            svg.appendChild(lbl);
        });

        pinSvgWrap.innerHTML = '';
        pinSvgWrap.appendChild(svg);

        // Also render accessible pin buttons row for keyboard users
        const row = document.getElementById('pin-btn-row');
        if (row) {
            row.innerHTML = '';
            cfg.pins.forEach((pin) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = `preset-chip ${pin.id === sel.id ? 'active-chip' : ''}`;
                b.setAttribute('aria-pressed', String(pin.id === sel.id));
                b.textContent = pin.id;
                b.addEventListener('click', () => {
                    activePinId = pin.id;
                    if (app && typeof app.playClick === 'function') app.playClick(540);
                    renderPinout();
                });
                row.appendChild(b);
            });
        }
    }

    boardBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            activeBoard = btn.getAttribute('data-board') || 'esp32';
            activePinId = PIN_DATA[activeBoard].pins[0].id;
            boardBtns.forEach((b) => {
                const active = b === btn;
                b.classList.toggle('active', active);
                b.setAttribute('aria-pressed', String(active));
            });
            renderPinout();
        });
    });
    renderPinout();

    /* ----------------------------------------------------------------------
       4. Interactive 2D Drone Waypoint Autopilot (PD Steering Loop)
       ---------------------------------------------------------------------- */
    const arena = document.getElementById('drone-arena');
    const wpClearBtn = document.getElementById('wp-clear');
    const wpPatrolBtn = document.getElementById('wp-patrol');
    const wpReadout = document.getElementById('wp-readout');

    if (arena) {
        const actx = arena.getContext('2d');
        const W = arena.width;
        const H = arena.height;
        let waypoints = [{ x: 180, y: 120 }, { x: 540, y: 95 }, { x: 430, y: 215 }];
        let wpIdx = 0;
        let pos = { x: 120, y: 150 };
        let vel = { x: 0, y: 0 };
        let trail = [];

        arena.addEventListener('click', (e) => {
            const rect = arena.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * W;
            const y = ((e.clientY - rect.top) / rect.height) * H;
            waypoints.push({ x, y });
            if (waypoints.length === 1) wpIdx = 0;
            if (app && app.playClick) app.playClick(660);
        });

        if (wpClearBtn) wpClearBtn.addEventListener('click', () => { waypoints = []; wpIdx = 0; trail = []; });
        if (wpPatrolBtn) wpPatrolBtn.addEventListener('click', () => {
            waypoints = [{ x: 150, y: 80 }, { x: 560, y: 80 }, { x: 580, y: 210 }, { x: 150, y: 205 }];
            wpIdx = 0;
        });

        function stepArena() {
            const cs = getComputedStyle(document.documentElement);
            const acc = cs.getPropertyValue('--accent').trim() || '#DDBB6A';
            const bg = cs.getPropertyValue('--surface-elevated').trim() || '#141418';
            const grid = cs.getPropertyValue('--border').trim() || 'rgba(211,211,213,0.12)';
            const txt = cs.getPropertyValue('--text').trim() || '#ECECEF';

            if (waypoints.length) {
                const target = waypoints[wpIdx % waypoints.length];
                const dx = target.x - pos.x;
                const dy = target.y - pos.y;
                const dist = Math.hypot(dx, dy);
                if (dist < 14 && waypoints.length > 1) wpIdx = (wpIdx + 1) % waypoints.length;
                const ax = dx * 0.032 - vel.x * 0.14;
                const ay = dy * 0.032 - vel.y * 0.14;
                vel.x += ax; vel.y += ay;
                pos.x = Math.max(18, Math.min(W - 18, pos.x + vel.x));
                pos.y = Math.max(18, Math.min(H - 18, pos.y + vel.y));
                if (wpReadout) wpReadout.textContent = `WP ${(wpIdx % waypoints.length) + 1}/${waypoints.length} · SPD ${Math.hypot(vel.x, vel.y).toFixed(1)} u/s`;
            } else {
                vel.x *= 0.9; vel.y *= 0.9;
                if (wpReadout) wpReadout.textContent = 'Click anywhere on grid to set waypoints';
            }

            trail.push({ x: pos.x, y: pos.y });
            if (trail.length > 60) trail.shift();

            actx.fillStyle = bg;
            actx.fillRect(0, 0, W, H);
            actx.strokeStyle = grid;
            actx.lineWidth = 1;
            for (let x = 0; x < W; x += 48) { actx.beginPath(); actx.moveTo(x, 0); actx.lineTo(x, H); actx.stroke(); }
            for (let y = 0; y < H; y += 48) { actx.beginPath(); actx.moveTo(0, y); actx.lineTo(W, y); actx.stroke(); }

            // Waypoint path
            if (waypoints.length > 1) {
                actx.strokeStyle = acc;
                actx.globalAlpha = 0.35;
                actx.setLineDash([5, 5]);
                actx.beginPath();
                waypoints.forEach((p, i) => (i === 0 ? actx.moveTo(p.x, p.y) : actx.lineTo(p.x, p.y)));
                actx.closePath();
                actx.stroke();
                actx.setLineDash([]);
                actx.globalAlpha = 1;
            }

            // Flight trail
            if (trail.length > 1) {
                actx.strokeStyle = acc;
                actx.lineWidth = 2;
                actx.beginPath();
                trail.forEach((p, i) => (i === 0 ? actx.moveTo(p.x, p.y) : actx.lineTo(p.x, p.y)));
                actx.stroke();
            }

            // Waypoints
            waypoints.forEach((p, i) => {
                actx.beginPath();
                actx.arc(p.x, p.y, 7, 0, Math.PI * 2);
                actx.strokeStyle = acc;
                actx.lineWidth = 1.6;
                actx.stroke();
                actx.fillStyle = txt;
                actx.font = '600 10px JetBrains Mono, monospace';
                actx.fillText(String(i + 1), p.x + 10, p.y + 4);
            });

            // Quadcopter banking by horizontal velocity
            const bank = Math.max(-0.45, Math.min(0.45, vel.x * 0.06));
            actx.save();
            actx.translate(pos.x, pos.y);
            actx.rotate(bank);
            actx.strokeStyle = acc;
            actx.lineWidth = 3;
            actx.beginPath(); actx.moveTo(-18, 0); actx.lineTo(18, 0); actx.stroke();
            actx.fillStyle = txt;
            actx.beginPath(); actx.arc(-18, -4, 4, 0, Math.PI * 2); actx.fill();
            actx.beginPath(); actx.arc(18, -4, 4, 0, Math.PI * 2); actx.fill();
            actx.fillStyle = acc;
            actx.fillRect(-6, -4, 12, 8);
            actx.restore();
        }

        stepArena();
        if (!prefersReducedMotion) {
            setInterval(() => { if (!document.hidden) stepArena(); }, 33);
        }
    }

    /* ----------------------------------------------------------------------
       5. Logic Gate & Binary Circuit Sandbox
       ---------------------------------------------------------------------- */
    const gateSelect = document.getElementById('logic-gate-select');
    const swA = document.getElementById('switch-a');
    const swB = document.getElementById('switch-b');
    const outPill = document.getElementById('logic-out-pill');
    const outText = document.getElementById('logic-out-text');
    const logicSvgWrap = document.getElementById('logic-svg-wrap');
    const truthBody = document.getElementById('logic-truth-body');

    const GATES = {
        AND: (a, b) => a & b,
        OR: (a, b) => a | b,
        XOR: (a, b) => a ^ b,
        NAND: (a, b) => (a & b) ^ 1,
        NOR: (a, b) => (a | b) ^ 1,
        XNOR: (a, b) => (a ^ b) ^ 1
    };

    if (gateSelect && swA && swB) {
        let inA = 1;
        let inB = 0;

        function renderLogic() {
            const gName = gateSelect.value || 'XOR';
            const fn = GATES[gName];
            const out = fn(inA, inB);

            swA.textContent = `INPUT A: ${inA}`;
            swA.classList.toggle('on', Boolean(inA));
            swA.setAttribute('aria-pressed', String(Boolean(inA)));

            swB.textContent = `INPUT B: ${inB}`;
            swB.classList.toggle('on', Boolean(inB));
            swB.setAttribute('aria-pressed', String(Boolean(inB)));

            outPill.classList.toggle('on', Boolean(out));
            outText.textContent = `OUT: ${out} (${out ? 'HIGH' : 'LOW'})`;

            const wireA = inA ? 'var(--accent)' : 'var(--border-strong)';
            const wireB = inB ? 'var(--accent)' : 'var(--border-strong)';
            const wireO = out ? 'var(--accent)' : 'var(--border-strong)';

            logicSvgWrap.innerHTML = `
                <svg viewBox="0 0 360 124" class="schematic" role="img" aria-label="${gName} logic gate circuit">
                    <line x1="20" y1="38" x2="128" y2="38" stroke="${wireA}" stroke-width="${inA ? 3.5 : 2}"/>
                    <line x1="20" y1="86" x2="128" y2="86" stroke="${wireB}" stroke-width="${inB ? 3.5 : 2}"/>
                    <line x1="232" y1="62" x2="328" y2="62" stroke="${wireO}" stroke-width="${out ? 3.5 : 2}"/>
                    <rect x="128" y="22" width="104" height="80" rx="14" fill="var(--surface-elevated)" stroke="${out ? 'var(--accent)' : 'var(--border-strong)'}" stroke-width="2"/>
                    <text x="180" y="67" text-anchor="middle" fill="${out ? 'var(--accent)' : 'var(--text)'}" font-family="JetBrains Mono" font-size="14" font-weight="700">${gName}</text>
                    <text x="26" y="29" fill="${wireA}" font-family="JetBrains Mono" font-size="10" font-weight="600">A=${inA}</text>
                    <text x="26" y="106" fill="${wireB}" font-family="JetBrains Mono" font-size="10" font-weight="600">B=${inB}</text>
                    <circle cx="332" cy="62" r="9" fill="${out ? 'var(--accent)' : 'var(--surface-elevated)'}" stroke="${wireO}" stroke-width="2"/>
                </svg>
            `;

            truthBody.innerHTML = '';
            [[0,0],[0,1],[1,0],[1,1]].forEach(([a, b]) => {
                const res = fn(a, b);
                const tr = document.createElement('tr');
                if (a === inA && b === inB) tr.className = 'active-row';
                tr.innerHTML = `<td>${a}</td><td>${b}</td><td>${res}</td>`;
                truthBody.appendChild(tr);
            });
        }

        swA.addEventListener('click', () => { inA = inA ? 0 : 1; if (app.playClick) app.playClick(inA ? 720 : 420); renderLogic(); });
        swB.addEventListener('click', () => { inB = inB ? 0 : 1; if (app.playClick) app.playClick(inB ? 720 : 420); renderLogic(); });
        gateSelect.addEventListener('change', renderLogic);
        renderLogic();
    }

    /* ----------------------------------------------------------------------
       6. Opt-In Local Webcam + Synthetic Sobel Edge-Detection Filter
       (100% in-browser Canvas — zero uploads!)
       ---------------------------------------------------------------------- */
    const srcCanvas = document.getElementById('sobel-src');
    const outCanvas = document.getElementById('sobel-out');
    const camStartBtn = document.getElementById('cam-start-btn');
    const camStopBtn = document.getElementById('cam-stop-btn');
    const camBanner = document.getElementById('cam-status');
    const camStatusText = document.getElementById('cam-status-text');

    if (srcCanvas && outCanvas) {
        const sCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
        const oCtx = outCanvas.getContext('2d');
        const W = srcCanvas.width;
        const H = srcCanvas.height;
        const video = document.createElement('video');
        video.playsInline = true;
        video.muted = true;
        let stream = null;
        let mode = 'synthetic';
        let t = 0;

        function applySobel() {
            const imgData = sCtx.getImageData(0, 0, W, H);
            const src = imgData.data;
            const out = oCtx.createImageData(W, H);
            const dst = out.data;

            const gray = new Float32Array(W * H);
            for (let i = 0; i < W * H; i += 1) {
                const o = i * 4;
                gray[i] = 0.299 * src[o] + 0.587 * src[o + 1] + 0.114 * src[o + 2];
            }

            for (let y = 1; y < H - 1; y += 1) {
                for (let x = 1; x < W - 1; x += 1) {
                    const i = y * W + x;
                    const gx =
                        -gray[i - W - 1] + gray[i - W + 1]
                        - 2 * gray[i - 1] + 2 * gray[i + 1]
                        - gray[i + W - 1] + gray[i + W + 1];
                    const gy =
                        -gray[i - W - 1] - 2 * gray[i - W] - gray[i - W + 1]
                        + gray[i + W - 1] + 2 * gray[i + W] + gray[i + W + 1];
                    const mag = Math.min(255, Math.hypot(gx, gy));
                    const idx = i * 4;
                    // Render gold edge response cleanly on obsidian
                    dst[idx] = Math.round((mag / 255) * 221);
                    dst[idx + 1] = Math.round((mag / 255) * 187);
                    dst[idx + 2] = Math.round((mag / 255) * 106);
                    dst[idx + 3] = 255;
                }
            }
            oCtx.putImageData(out, 0, 0);
        }

        function drawFrame() {
            if (mode === 'webcam' && video.readyState >= 2) {
                sCtx.drawImage(video, 0, 0, W, H);
            } else {
                t += 0.03;
                sCtx.fillStyle = '#0B0B0F';
                sCtx.fillRect(0, 0, W, H);
                sCtx.strokeStyle = '#D3D3D5';
                sCtx.lineWidth = 4;
                const cx = W / 2 + Math.sin(t) * 34;
                const cy = H / 2 + Math.cos(t * 0.8) * 16;
                sCtx.beginPath(); sCtx.arc(cx, cy, 42, 0, Math.PI * 2); sCtx.stroke();
                sCtx.fillStyle = '#ECECEF';
                sCtx.save(); sCtx.translate(W / 2 - 42, H / 2); sCtx.rotate(t * 0.7);
                sCtx.fillRect(-20, -20, 40, 40);
                sCtx.restore();
                sCtx.fillStyle = '#A6A6AF';
                sCtx.font = '700 22px JetBrains Mono, monospace';
                sCtx.fillText('SOBEL 3x3', 20, 34);
            }
            applySobel();
        }

        if (camStartBtn) {
            camStartBtn.addEventListener('click', async () => {
                if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                    camBanner.setAttribute('data-tone', 'error');
                    camStatusText.textContent = 'Camera access is not supported in this browser — showing synthetic edge demo instead.';
                    return;
                }
                try {
                    stream = await navigator.mediaDevices.getUserMedia({ video: { width: W, height: H }, audio: false });
                    video.srcObject = stream;
                    await video.play();
                    mode = 'webcam';
                    camStartBtn.hidden = true;
                    camStopBtn.hidden = false;
                    camBanner.setAttribute('data-tone', 'success');
                    camStatusText.textContent = 'Live local webcam Sobel filter active — zero frames leave your device.';
                } catch {
                    camBanner.setAttribute('data-tone', 'warning');
                    camStatusText.textContent = 'Camera permission declined or unavailable — continuing with the synthetic demo frame.';
                }
            });
        }

        if (camStopBtn) {
            camStopBtn.addEventListener('click', () => {
                if (stream) { stream.getTracks().forEach((tr) => tr.stop()); stream = null; }
                mode = 'synthetic';
                camStartBtn.hidden = false;
                camStopBtn.hidden = true;
                camBanner.setAttribute('data-tone', 'info');
                camStatusText.textContent = 'Camera stopped — running synthetic geometry through the 3×3 Sobel kernel.';
            });
        }

        drawFrame();
        if (!prefersReducedMotion) {
            setInterval(() => { if (!document.hidden) drawFrame(); }, 65);
        }
    }
})();
