(() => {
    'use strict';

    const form = document.getElementById('contact-form');
    if (!form) return;

    const app = window.PortfolioApp;
    const nameInput = document.getElementById('sender-name');
    const emailInput = document.getElementById('sender-email');
    const topicSelect = document.getElementById('inquiry-topic');
    const messageInput = document.getElementById('sender-message');
    const charCount = document.getElementById('message-count');
    const feedbackBanner = document.getElementById('form-feedback');
    const feedbackText = document.getElementById('form-feedback-text');
    const mailtoFallback = document.getElementById('form-mailto-action');
    const copySummaryBtn = document.getElementById('form-copy-action');

    const MAX_LEN = 1200;
    const RECIPIENT = 'mokshithsritejposimsetty@gmail.com';
    const DRAFT_KEY = 'mokshith-contact-draft-v1';

    // Optional live backend endpoint (leave empty for validated mailto/copy handoff)
    // Example: 'https://formspree.io/f/YOUR_ID'
    const FORM_ENDPOINT = '';

    let lastComposedText = '';

    function setFieldError(input, errorId, message) {
        const errEl = document.getElementById(errorId);
        if (!input || !errEl) return;
        const textSpan = errEl.querySelector('span');
        if (message) {
            input.setAttribute('aria-invalid', 'true');
            if (textSpan) textSpan.textContent = message;
            errEl.hidden = false;
        } else {
            input.removeAttribute('aria-invalid');
            if (textSpan) textSpan.textContent = '';
            errEl.hidden = true;
        }
    }

    function showBanner(tone, message, showActions = false, mailHref = '') {
        if (!feedbackBanner || !feedbackText) return;
        feedbackBanner.setAttribute('data-tone', tone);
        feedbackText.textContent = message;
        feedbackBanner.hidden = false;
        if (mailtoFallback) {
            mailtoFallback.hidden = !showActions;
            if (mailHref) mailtoFallback.href = mailHref;
        }
        if (copySummaryBtn) {
            copySummaryBtn.hidden = !showActions;
        }
    }

    function updateCounter() {
        if (!messageInput || !charCount) return;
        const len = messageInput.value.length;
        charCount.textContent = `${len} / ${MAX_LEN}`;
    }

    function validateName() {
        const val = nameInput.value.trim();
        if (!val) {
            setFieldError(nameInput, 'name-error', 'Please enter your name so I know who is reaching out.');
            return false;
        }
        if (val.length < 2) {
            setFieldError(nameInput, 'name-error', 'Please enter at least 2 characters for your name.');
            return false;
        }
        setFieldError(nameInput, 'name-error', '');
        return true;
    }

    function validateEmail() {
        const val = emailInput.value.trim();
        if (!val) {
            setFieldError(emailInput, 'email-error', 'Please enter your email address so I can reply.');
            return false;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) {
            setFieldError(emailInput, 'email-error', 'That email address looks incomplete. Try a format like name@example.com.');
            return false;
        }
        setFieldError(emailInput, 'email-error', '');
        return true;
    }

    function validateTopic() {
        if (!topicSelect.value) {
            setFieldError(topicSelect, 'topic-error', 'Please choose a topic so I can prioritize your inquiry.');
            return false;
        }
        setFieldError(topicSelect, 'topic-error', '');
        return true;
    }

    function validateMessage() {
        const val = messageInput.value.trim();
        if (!val) {
            setFieldError(messageInput, 'message-error', 'Please write a short message describing your project or question.');
            return false;
        }
        if (val.length < 15) {
            setFieldError(messageInput, 'message-error', `Please add a bit more detail (${15 - val.length} more characters minimum).`);
            return false;
        }
        if (val.length > MAX_LEN) {
            setFieldError(messageInput, 'message-error', `Your message is too long. Please keep it under ${MAX_LEN} characters.`);
            return false;
        }
        setFieldError(messageInput, 'message-error', '');
        return true;
    }

    function saveDraft() {
        try {
            localStorage.setItem(
                DRAFT_KEY,
                JSON.stringify({
                    name: nameInput.value,
                    email: emailInput.value,
                    topic: topicSelect.value,
                    message: messageInput.value
                })
            );
        } catch {
            // ignore storage limits
        }
    }

    // Restore unsent draft if present
    try {
        const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
        if (saved) {
            if (saved.name) nameInput.value = saved.name;
            if (saved.email) emailInput.value = saved.email;
            if (saved.topic) topicSelect.value = saved.topic;
            if (saved.message) messageInput.value = saved.message;
        }
    } catch {
        // ignore invalid draft
    }
    updateCounter();

    nameInput.addEventListener('blur', validateName);
    emailInput.addEventListener('blur', validateEmail);
    topicSelect.addEventListener('change', () => {
        validateTopic();
        saveDraft();
    });
    messageInput.addEventListener('input', () => {
        updateCounter();
        saveDraft();
        if (messageInput.getAttribute('aria-invalid') === 'true') validateMessage();
    });
    nameInput.addEventListener('input', saveDraft);
    emailInput.addEventListener('input', saveDraft);

    if (copySummaryBtn) {
        copySummaryBtn.addEventListener('click', async () => {
            if (!lastComposedText || !app) return;
            const ok = await app.copyText(lastComposedText);
            app.showToast(
                ok
                    ? 'Inquiry message copied to clipboard.'
                    : 'Could not copy automatically. Please open your email app instead.'
            );
        });
    }

    form.addEventListener('reset', () => {
        setTimeout(() => {
            setFieldError(nameInput, 'name-error', '');
            setFieldError(emailInput, 'email-error', '');
            setFieldError(topicSelect, 'topic-error', '');
            setFieldError(messageInput, 'message-error', '');
            if (feedbackBanner) feedbackBanner.hidden = true;
            updateCounter();
            try {
                localStorage.removeItem(DRAFT_KEY);
            } catch {
                // ignore
            }
        }, 0);
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const okName = validateName();
        const okEmail = validateEmail();
        const okTopic = validateTopic();
        const okMsg = validateMessage();

        if (!okName || !okEmail || !okTopic || !okMsg) {
            const firstInvalid = form.querySelector('[aria-invalid="true"]');
            if (firstInvalid) firstInvalid.focus();
            showBanner(
                'error',
                'Please fix the highlighted fields above before sending your message.',
                false
            );
            return;
        }

        const name = nameInput.value.trim();
        const email = emailInput.value.trim();
        const topic = topicSelect.options[topicSelect.selectedIndex].text;
        const msg = messageInput.value.trim();

        const subject = `[Portfolio Inquiry] ${topic} — ${name}`;
        const body = `Hi Mokshith,\n\n${msg}\n\nBest regards,\n${name}\nReply to: ${email}`;
        const mailHref = `mailto:${RECIPIENT}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        lastComposedText = `To: ${RECIPIENT}\nSubject: ${subject}\n\n${body}`;

        if (FORM_ENDPOINT) {
            try {
                const res = await fetch(FORM_ENDPOINT, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                    body: JSON.stringify({ name, email, topic, message: msg })
                });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
                form.reset();
                showBanner('success', 'Thank you — your message was sent successfully. I will reply soon.', false);
                if (app) app.showToast('Message sent successfully.');
                return;
            } catch {
                showBanner(
                    'error',
                    'Could not deliver through the form endpoint right now. Open your email app or copy the formatted message below.',
                    true,
                    mailHref
                );
                return;
            }
        }

        try {
            localStorage.removeItem(DRAFT_KEY);
        } catch {
            // ignore
        }

        showBanner(
            'success',
            'Your message is validated and ready to send. Open it in your email app below, or copy the formatted text to send from webmail.',
            true,
            mailHref
        );
        if (app) app.showToast('Message validated and ready to send.');
    });
})();
