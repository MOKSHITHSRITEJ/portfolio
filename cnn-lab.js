(() => {
    'use strict';

    const root = document.getElementById('cnn-lab');
    if (!root) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const INPUT_SIZE = 6;
    const KERNEL_SIZE = 3;
    const OUT_SIZE = INPUT_SIZE - KERNEL_SIZE + 1; // 4x4 feature map

    const PRESETS = {
        leaf: [
            0, 0, 0, 0, 1, 1,
            0, 0, 0, 1, 1, 0,
            0, 0, 1, 1, 0, 0,
            0, 1, 1, 1, 0, 0,
            0, 1, 1, 0, 0, 0,
            1, 0, 0, 0, 0, 0
        ],
        edge: [
            0, 0, 1, 1, 0, 0,
            0, 0, 1, 1, 0, 0,
            0, 0, 1, 1, 0, 0,
            0, 0, 1, 1, 0, 0,
            0, 0, 1, 1, 0, 0,
            0, 0, 1, 1, 0, 0
        ],
        cross: [
            0, 0, 1, 1, 0, 0,
            0, 0, 1, 1, 0, 0,
            1, 1, 1, 1, 1, 1,
            1, 1, 1, 1, 1, 1,
            0, 0, 1, 1, 0, 0,
            0, 0, 1, 1, 0, 0
        ]
    };

    const KERNELS = {
        vsobel: {
            label: 'Vertical Edge (Sobel)',
            desc: 'Highlights sharp left-to-right intensity transitions.',
            weights: [-1, 0, 1, -2, 0, 2, -1, 0, 1]
        },
        hsobel: {
            label: 'Horizontal Edge',
            desc: 'Highlights top-to-bottom boundaries across shapes.',
            weights: [-1, -2, -1, 0, 0, 0, 1, 2, 1]
        },
        sharpen: {
            label: 'Sharpen',
            desc: 'Amplifies the center pixel relative to immediate neighbors.',
            weights: [0, -1, 0, -1, 5, -1, 0, -1, 0]
        },
        blur: {
            label: 'Box Sum (Smoothing)',
            desc: 'Sums local 3×3 energy to reveal dense regions.',
            weights: [1, 1, 1, 1, 1, 1, 1, 1, 1]
        }
    };

    const inputGridEl = document.getElementById('cnn-input-grid');
    const kernelGridEl = document.getElementById('cnn-kernel-grid');
    const outputGridEl = document.getElementById('cnn-output-grid');
    const formulaEl = document.getElementById('cnn-formula');
    const posLabel = document.getElementById('cnn-pos-label');
    const kernelDescEl = document.getElementById('cnn-kernel-desc');
    const kernelSelect = document.getElementById('cnn-kernel-select');
    const stepBtn = document.getElementById('cnn-step-btn');
    const playBtn = document.getElementById('cnn-play-btn');
    const resetBtn = document.getElementById('cnn-reset-btn');
    const presetBtns = Array.from(root.querySelectorAll('[data-cnn-preset]'));

    let inputData = [...PRESETS.leaf];
    let activeKernelKey = 'vsobel';
    let winR = 0;
    let winC = 0;
    let timer = null;

    function computeAt(r0, c0, weights) {
        let sum = 0;
        const terms = [];
        for (let kr = 0; kr < KERNEL_SIZE; kr += 1) {
            for (let kc = 0; kc < KERNEL_SIZE; kc += 1) {
                const px = inputData[(r0 + kr) * INPUT_SIZE + (c0 + kc)];
                const w = weights[kr * KERNEL_SIZE + kc];
                sum += px * w;
                if (w !== 0 && px !== 0) {
                    terms.push(`(${px}×${w})`);
                }
            }
        }
        return { sum, terms };
    }

    function renderAll() {
        const kernel = KERNELS[activeKernelKey] || KERNELS.vsobel;
        const weights = kernel.weights;

        // Compute full 4x4 map first for consistent normalization
        const outValues = [];
        let maxAbs = 1;
        for (let r = 0; r < OUT_SIZE; r += 1) {
            for (let c = 0; c < OUT_SIZE; c += 1) {
                const { sum } = computeAt(r, c, weights);
                outValues.push(sum);
                if (Math.abs(sum) > maxAbs) maxAbs = Math.abs(sum);
            }
        }

        // Input 6x6 clickable matrix
        inputGridEl.innerHTML = '';
        for (let r = 0; r < INPUT_SIZE; r += 1) {
            for (let c = 0; c < INPUT_SIZE; c += 1) {
                const idx = r * INPUT_SIZE + c;
                const val = inputData[idx];
                const inWin = r >= winR && r < winR + KERNEL_SIZE && c >= winC && c < winC + KERNEL_SIZE;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'cnn-cell cnn-input-cell';
                btn.classList.toggle('active-px', val > 0);
                btn.classList.toggle('in-window', inWin);
                btn.setAttribute('aria-label', `Toggle input pixel row ${r + 1}, column ${c + 1} (currently ${val})`);
                btn.setAttribute('aria-pressed', String(val > 0));
                btn.textContent = String(val);
                btn.addEventListener('click', () => {
                    inputData[idx] = inputData[idx] ? 0 : 1;
                    renderAll();
                });
                inputGridEl.appendChild(btn);
            }
        }

        // Kernel 3x3 display
        kernelGridEl.innerHTML = '';
        weights.forEach((w) => {
            const cell = document.createElement('div');
            cell.className = 'cnn-cell cnn-kernel-cell';
            cell.classList.toggle('k-pos', w > 0);
            cell.classList.toggle('k-neg', w < 0);
            cell.textContent = w > 0 ? `+${w}` : String(w);
            kernelGridEl.appendChild(cell);
        });

        // Output 4x4 feature map (click any output cell to move sliding window!)
        outputGridEl.innerHTML = '';
        for (let r = 0; r < OUT_SIZE; r += 1) {
            for (let c = 0; c < OUT_SIZE; c += 1) {
                const val = outValues[r * OUT_SIZE + c];
                const intensity = Math.min(1, Math.abs(val) / maxAbs);
                const isSelected = r === winR && c === winC;
                const cell = document.createElement('button');
                cell.type = 'button';
                cell.className = 'cnn-cell cnn-output-cell';
                cell.classList.toggle('selected', isSelected);
                cell.setAttribute('aria-label', `Inspect feature map cell row ${r + 1}, column ${c + 1}, value ${val}`);
                const themeNow = document.documentElement.getAttribute('data-theme') || 'dark';
                const isLight = themeNow === 'light' || themeNow === 'blueprint';
                if (val > 0) {
                    cell.style.backgroundColor = isLight
                        ? `rgba(124, 93, 20, ${(0.06 + intensity * 0.22).toFixed(2)})`
                        : `rgba(221, 187, 106, ${(0.08 + intensity * 0.26).toFixed(2)})`;
                } else if (val < 0) {
                    cell.style.backgroundColor = isLight
                        ? `rgba(89, 89, 98, ${(0.08 + intensity * 0.16).toFixed(2)})`
                        : `rgba(140, 140, 150, ${(0.08 + intensity * 0.18).toFixed(2)})`;
                }
                cell.textContent = String(val);
                cell.addEventListener('click', () => {
                    stopAuto();
                    winR = r;
                    winC = c;
                    renderAll();
                });
                outputGridEl.appendChild(cell);
            }
        }

        const active = computeAt(winR, winC, weights);
        if (posLabel) posLabel.textContent = `Window (${winR + 1}, ${winC + 1}) → Output[${winR}][${winC}]`;
        if (kernelDescEl) kernelDescEl.textContent = kernel.desc;
        if (formulaEl) {
            formulaEl.textContent = active.terms.length
                ? `${active.terms.join(' + ')} = ${active.sum}`
                : 'All active pixels inside this 3×3 window are 0 → Output = 0';
        }
    }

    function advance() {
        winC += 1;
        if (winC >= OUT_SIZE) {
            winC = 0;
            winR = (winR + 1) % OUT_SIZE;
        }
        renderAll();
    }

    function stopAuto() {
        if (timer) {
            clearInterval(timer);
            timer = null;
            if (playBtn) playBtn.textContent = 'Play Scan';
        }
    }

    if (stepBtn) {
        stepBtn.addEventListener('click', () => {
            stopAuto();
            advance();
        });
    }

    if (playBtn) {
        playBtn.addEventListener('click', () => {
            if (prefersReducedMotion) {
                advance();
                return;
            }
            if (timer) {
                stopAuto();
            } else {
                playBtn.textContent = 'Pause';
                timer = setInterval(advance, 580);
            }
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            stopAuto();
            winR = 0;
            winC = 0;
            inputData = [...PRESETS.leaf];
            renderAll();
        });
    }

    if (kernelSelect) {
        kernelSelect.addEventListener('change', () => {
            activeKernelKey = kernelSelect.value;
            renderAll();
        });
    }

    presetBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            const key = btn.getAttribute('data-cnn-preset');
            if (!PRESETS[key]) return;
            stopAuto();
            inputData = [...PRESETS[key]];
            presetBtns.forEach((b) => {
                const active = b === btn;
                b.classList.toggle('active', active);
                b.setAttribute('aria-pressed', String(active));
            });
            renderAll();
        });
    });

    window.addEventListener('portfolio:themechange', renderAll);
    renderAll();
})();
