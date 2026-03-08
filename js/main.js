/* ==========================================
   MAIN.JS — Interactions & Utilities
   Button ripple, VanillaTilt, mobile nav,
   ambient music, contact form, back-to-top,
   hero mouse parallax.
   (Cursor now handled by wow.js)
   ========================================== */

(function () {
    'use strict';

    /* ==========================================
       DOM READY HELPER
       ========================================== */
    function ready(fn) {
        if (document.readyState !== 'loading') fn();
        else document.addEventListener('DOMContentLoaded', fn);
    }

    ready(init);

    // Also fire init features that need the full page after loader
    document.addEventListener('loaderDone', () => {
        initHeroParallax();
    });

    function init() {
        initRippleButtons();
        initMobileNav();
        initAmbientMusic();
        initContactForm();
        initBackToTop();
        initVanillaTilt();
    }

    /* ==========================================
       2. HERO MOUSE PARALLAX (CSS layer shift)
       ========================================== */
    function initHeroParallax() {
        const hero = document.getElementById('hero');
        const orbs = hero ? hero.querySelectorAll('.hero-orb') : [];
        if (!hero || !orbs.length) return;

        document.addEventListener('mousemove', e => {
            const xPct = (e.clientX / window.innerWidth - 0.5);
            const yPct = (e.clientY / window.innerHeight - 0.5);
            orbs.forEach((orb, i) => {
                const factor = (i + 1) * 15;
                orb.style.transform = `translate(${xPct * factor}px, ${yPct * factor}px)`;
            });
        });
    }

    /* ==========================================
       3. RIPPLE EFFECT on .ripple-btn
       ========================================== */
    function initRippleButtons() {
        document.querySelectorAll('.ripple-btn').forEach(btn => {
            btn.addEventListener('click', function (e) {
                const rect = this.getBoundingClientRect();
                const size = Math.max(rect.width, rect.height) * 2.2;
                const x = e.clientX - rect.left - size / 2;
                const y = e.clientY - rect.top - size / 2;
                const ripple = document.createElement('span');
                ripple.className = 'ripple';
                ripple.style.cssText = `width:${size}px;height:${size}px;left:${x}px;top:${y}px`;
                this.appendChild(ripple);
                ripple.addEventListener('animationend', () => ripple.remove());
            });
        });
    }

    /* ==========================================
       4. MOBILE NAV HAMBURGER
       ========================================== */
    function initMobileNav() {
        const hamburger = document.getElementById('nav-hamburger');
        const navLinks = document.querySelector('.nav-links');
        if (!hamburger || !navLinks) return;

        hamburger.addEventListener('click', () => {
            const open = hamburger.classList.toggle('open');
            navLinks.classList.toggle('open', open);
            hamburger.setAttribute('aria-expanded', open.toString());
            document.body.style.overflow = open ? 'hidden' : '';
        });

        // Close on nav link click
        navLinks.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('open');
                navLinks.classList.remove('open');
                hamburger.setAttribute('aria-expanded', 'false');
                document.body.style.overflow = '';
            });
        });
    }

    /* ==========================================
       5. AMBIENT MUSIC — Web Audio API drone
       ========================================== */
    function initAmbientMusic() {
        const btn = document.getElementById('music-toggle');
        if (!btn) return;

        let ctx, masterGain, playing = false;
        const oscillators = [];

        const notes = [55, 82.41, 110, 164.81]; // A1-chord (relaxed ambient)

        function buildAudio() {
            if (ctx) return;
            ctx = new (window.AudioContext || window.webkitAudioContext)();
            masterGain = ctx.createGain();
            masterGain.gain.setValueAtTime(0, ctx.currentTime);
            masterGain.connect(ctx.destination);

            notes.forEach((freq, i) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = i % 2 === 0 ? 'sine' : 'triangle';
                osc.frequency.value = freq;
                gain.gain.value = 0.06 - i * 0.01;
                osc.connect(gain);
                gain.connect(masterGain);
                osc.start();
                oscillators.push(osc);
            });

            // Subtle LFO vibrato
            const lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();
            lfo.frequency.value = 0.15;
            lfoGain.gain.value = 2;
            lfo.connect(lfoGain);
            oscillators.forEach(o => lfoGain.connect(o.frequency));
            lfo.start();
        }

        // Web Speech API for Voiceover
        let synth = window.speechSynthesis;
        let utterance = null;

        const voiceText = "Welcome to Naveen's Portfolio. I am a Creative Developer and Designer. Here you can find my Featured Projects including Tours Travel, Coffee Corner, Destiny Travel, and my upcoming Personal Assistance project. My skills involve crafting immersive web experiences. Let's connect and build something amazing together.";

        btn.addEventListener('click', () => {
            buildAudio();
            if (ctx.state === 'suspended') ctx.resume();

            playing = !playing;
            btn.classList.toggle('active', playing);
            btn.querySelector('.music-label').textContent = playing ? 'Sound On' : 'Sound';

            if (playing) {
                // Resume ambient music
                masterGain.gain.cancelScheduledValues(ctx.currentTime);
                masterGain.gain.setTargetAtTime(1, ctx.currentTime, 1.2);

                // Start Voiceover
                if (synth) {
                    // Cancel any ongoing speech
                    synth.cancel();

                    utterance = new SpeechSynthesisUtterance(voiceText);

                    // Try to find a good English voice (preferring Microsoft Zira or Google UK/US Female for a softer tone)
                    const voices = synth.getVoices();

                    // Look for softer, female voices first
                    const preferredVoice = voices.find(v =>
                        v.name.includes("Microsoft Zira") ||
                        v.name.includes("Google UK English Female") ||
                        v.name.includes("Google US English") ||
                        v.name.includes("Samantha") ||
                        v.name.includes("Tessa") ||
                        (v.lang === "en-US" && v.name.includes("Female"))
                    ) || voices.find(v => v.lang.startsWith("en"));

                    if (preferredVoice) {
                        utterance.voice = preferredVoice;
                    }

                    utterance.rate = 0.85; // Slower for a smoother, clearer delivery
                    utterance.pitch = 1.1; // Slightly higher pitch for a softer feel
                    utterance.volume = 0.8; // Not too loud to harsh the ambient vibe

                    synth.speak(utterance);
                }
            } else {
                // Pause ambient music
                masterGain.gain.cancelScheduledValues(ctx.currentTime);
                masterGain.gain.setTargetAtTime(0, ctx.currentTime, 0.8);

                // Stop Voiceover
                if (synth) {
                    synth.cancel();
                }
            }
        });

        // Ensure voices are loaded (Chrome sometimes needs this)
        if (speechSynthesis.onvoiceschanged !== undefined) {
            speechSynthesis.onvoiceschanged = () => synth.getVoices();
        }
    }

    /* ==========================================
       6. CONTACT FORM — submit animation
       ========================================== */
    function initContactForm() {
        const form = document.getElementById('contact-form');
        const sendBtn = document.getElementById('send-btn');
        const success = document.getElementById('form-success');
        if (!form || !sendBtn || !success) return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const name = form.querySelector('#form-name').value.trim();
            const email = form.querySelector('#form-email').value.trim();
            const message = form.querySelector('#form-message').value.trim();

            if (!name || !email || !message) {
                shakeElement(sendBtn);
                return;
            }

            // Animate send button
            sendBtn.disabled = true;
            const originalHTML = sendBtn.innerHTML;
            sendBtn.innerHTML = '<span class="btn-text">Sending…</span><span class="btn-icon">⏳</span>';

            setTimeout(() => {
                sendBtn.innerHTML = '<span class="btn-text">Sent!</span><span class="btn-icon">✅</span>';
                success.removeAttribute('hidden');
                success.style.animation = 'none';
                void success.offsetWidth; // reflow
                success.style.animation = 'fadeInUp 0.5s ease forwards';

                setTimeout(() => {
                    form.reset();
                    sendBtn.innerHTML = originalHTML;
                    sendBtn.disabled = false;
                    success.setAttribute('hidden', '');
                }, 4000);
            }, 1200);
        });

        function shakeElement(el) {
            el.classList.add('shake');
            el.addEventListener('animationend', () => el.classList.remove('shake'), { once: true });
        }
    }

    /* ==========================================
       7. BACK TO TOP BUTTON
       ========================================== */
    function initBackToTop() {
        const btn = document.getElementById('back-to-top');
        if (!btn) return;

        window.addEventListener('scroll', () => {
            btn.classList.toggle('visible', window.scrollY > 600);
        }, { passive: true });

        btn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    /* ==========================================
       8. VANILLA TILT on project cards
       ========================================== */
    function initVanillaTilt() {
        function tryInit() {
            if (typeof VanillaTilt === 'undefined') {
                setTimeout(tryInit, 100);
                return;
            }
            VanillaTilt.init(document.querySelectorAll('.project-card'), {
                max: 8,
                speed: 400,
                glare: true,
                'max-glare': 0.2,
                perspective: 1000,
                scale: 1.03,
                gyroscope: false,
            });
        }
        tryInit();
    }

})();
