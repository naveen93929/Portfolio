/* ==========================================
   WOW.JS — Immersive Interaction Layer
   Zero-lag dual cursor, loading screen,
   scroll progress, typewriter, magnetic buttons,
   click particle burst, glitch name effect.
   ========================================== */

(function () {
    'use strict';

    /* ==========================================
       ZERO-LAG DUAL CURSOR
       Uses two RAFs: dot follows instantly,
       ring lerps behind for trailing effect.
       ========================================== */
    const dot = document.getElementById('cursor-dot');
    const ring = document.getElementById('cursor-ring');

    let mx = -100, my = -100; // raw mouse
    let rx = -100, ry = -100; // ring lerp

    document.addEventListener('mousemove', (e) => {
        mx = e.clientX;
        my = e.clientY;
        // Dot: instant placement (no lag at all)
        dot.style.left = mx + 'px';
        dot.style.top = my + 'px';
    });

    (function animRing() {
        rx += (mx - rx) * 0.14;
        ry += (my - ry) * 0.14;
        ring.style.left = rx + 'px';
        ring.style.top = ry + 'px';
        requestAnimationFrame(animRing);
    })();

    // Ring hover expand
    document.addEventListener('mouseover', (e) => {
        const t = e.target.closest('a, button, .project-card, .skill-icon-card, .tag, input, textarea, .nav-link');
        ring.classList.toggle('hover', !!t);
    });

    // Ring click shrink
    document.addEventListener('mousedown', () => {
        ring.classList.add('clicked');
        dot.style.transform = 'translate(-50%,-50%) scale(0.5)';
    });
    document.addEventListener('mouseup', () => {
        ring.classList.remove('clicked');
        dot.style.transform = 'translate(-50%,-50%) scale(1)';
    });

    // Hide cursors when mouse leaves window
    document.addEventListener('mouseleave', () => {
        dot.style.opacity = '0';
        ring.style.opacity = '0';
    });
    document.addEventListener('mouseenter', () => {
        dot.style.opacity = '1';
        ring.style.opacity = '1';
    });

    /* ==========================================
       LOADING SCREEN
       Fakes 0→100% progress with acceleration,
       hides after a min time + Three.js ready.
       ========================================== */
    const loader = document.getElementById('loader');
    const loaderBar = document.getElementById('loader-bar');
    const loaderPct = document.getElementById('loader-pct');
    let progress = 0;
    const MIN_LOAD = 2200; // ms — min time to show loader
    const startTime = performance.now();

    const loadInterval = setInterval(() => {
        // Accelerates quickly then slows near 95
        const increment = progress < 70 ? 2.2 : progress < 90 ? 0.8 : 0.2;
        progress = Math.min(progress + increment, 95);
        loaderBar.style.width = progress + '%';
        loaderPct.textContent = Math.floor(progress) + '%';
    }, 40);

    function finishLoader() {
        clearInterval(loadInterval);
        progress = 100;
        loaderBar.style.width = '100%';
        loaderPct.textContent = '100%';

        setTimeout(() => {
            loader.classList.add('hidden');
            document.body.classList.remove('loading');
            // Trigger hero GSAP timeline (gsap-animations.js checks for this)
            document.dispatchEvent(new CustomEvent('loaderDone'));
        }, 400);
    }

    // Finish when both min time elapsed AND page is loaded
    window.addEventListener('load', () => {
        const elapsed = performance.now() - startTime;
        const wait = Math.max(0, MIN_LOAD - elapsed);
        setTimeout(finishLoader, wait);
    });

    /* ==========================================
       SCROLL PROGRESS BAR
       ========================================== */
    const progressBar = document.getElementById('scroll-progress');
    window.addEventListener('scroll', () => {
        const scrolled = window.scrollY;
        const total = document.documentElement.scrollHeight - window.innerHeight;
        progressBar.style.width = (total > 0 ? (scrolled / total) * 100 : 0) + '%';
    }, { passive: true });

    /* ==========================================
       TYPEWRITER EFFECT on hero tagline
       Types each word in sequence then loops.
       ========================================== */
    const tagline = document.getElementById('hero-tagline');
    if (tagline) {
        const phrases = [
            'crafting immersive digital experiences',
            'building performant web applications',
            'designing beautiful user interfaces',
            'turning ideas into reality',
        ];
        let phraseIndex = 0;
        let charIndex = 0;
        let deleting = false;
        let cursor;

        function setupTypewriter() {
            tagline.innerHTML = 'Creative <span class="highlight">Developer</span> &amp; <span class="highlight">Designer</span> <span id="tw-text"></span><span class="typewriter-cursor"></span>';
            cursor = tagline.querySelector('#tw-text');
        }

        function type() {
            const phrase = phrases[phraseIndex];
            if (!deleting) {
                cursor.textContent = phrase.substring(0, charIndex + 1);
                charIndex++;
                if (charIndex === phrase.length) {
                    deleting = true;
                    setTimeout(type, 1800);
                    return;
                }
            } else {
                cursor.textContent = phrase.substring(0, charIndex - 1);
                charIndex--;
                if (charIndex === 0) {
                    deleting = false;
                    phraseIndex = (phraseIndex + 1) % phrases.length;
                }
            }
            setTimeout(type, deleting ? 38 : 55);
        }

        // Start after loader finishes so it's visible
        document.addEventListener('loaderDone', () => {
            setTimeout(() => { setupTypewriter(); type(); }, 2500);
        });
    }

    /* ==========================================
       MAGNETIC BUTTONS
       Button moves slightly toward cursor on hover.
       ========================================== */
    document.querySelectorAll('.btn-primary, .btn-ghost').forEach(btn => {
        btn.addEventListener('mousemove', (e) => {
            const rect = btn.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const dx = (e.clientX - cx) * 0.28;
            const dy = (e.clientY - cy) * 0.28;
            btn.style.transform = `translate(${dx}px, ${dy}px)`;
        });
        btn.addEventListener('mouseleave', () => {
            btn.style.transform = '';
            btn.style.transition = 'transform 0.4s cubic-bezier(0.16,1,0.3,1)';
            setTimeout(() => btn.style.transition = '', 400);
        });
    });

    /* ==========================================
       CLICK PARTICLE BURST (canvas-based)
       Creates colourful particle explosions on click.
       ========================================== */
    const pCanvas = document.getElementById('particle-canvas');
    const pCtx = pCanvas ? pCanvas.getContext('2d') : null;
    const particles = [];
    const COLORS = ['#8b5cf6', '#06b6d4', '#c4b5fd', '#f472b6', '#ffffff', '#a78bfa'];

    if (pCanvas && pCtx) {
        pCanvas.width = window.innerWidth;
        pCanvas.height = window.innerHeight;

        window.addEventListener('resize', () => {
            pCanvas.width = window.innerWidth;
            pCanvas.height = window.innerHeight;
        });

        document.addEventListener('click', (e) => {
            spawnBurst(e.clientX, e.clientY, 28);
        });

        function spawnBurst(x, y, count) {
            for (let i = 0; i < count; i++) {
                const angle = (Math.PI * 2 / count) * i + Math.random() * 0.5;
                const speed = 2 + Math.random() * 5;
                particles.push({
                    x, y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    life: 1,
                    decay: 0.02 + Math.random() * 0.025,
                    radius: 2 + Math.random() * 3,
                    color: COLORS[Math.floor(Math.random() * COLORS.length)],
                });
            }
        }

        let pRafId;
        function animParticles() {
            pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.15; // gravity
                p.life -= p.decay;
                if (p.life <= 0) { particles.splice(i, 1); continue; }

                pCtx.save();
                pCtx.globalAlpha = p.life;
                pCtx.beginPath();
                pCtx.arc(p.x, p.y, p.radius * p.life, 0, Math.PI * 2);
                pCtx.fillStyle = p.color;
                pCtx.shadowBlur = 8;
                pCtx.shadowColor = p.color;
                pCtx.fill();
                pCtx.restore();
            }
            pRafId = requestAnimationFrame(animParticles);
        }
        animParticles();
    }

    /* ==========================================
       GLITCH NAME — set data-text attr
       (CSS uses attr() for pseudo-elements)
       ========================================== */
    const nameEl = document.querySelector('.name-text');
    if (nameEl) nameEl.setAttribute('data-text', nameEl.textContent);

    /* ==========================================
       SECTION BACKGROUND COLOUR SHIFT
       Subtle hue shifts as user scrolls through
       different sections.
       ========================================== */
    const aurora = document.getElementById('aurora');
    if (aurora) {
        const sectionColors = {
            hero: 'radial-gradient(ellipse 80% 50% at 20% 10%, rgba(139,92,246,0.14) 0%, transparent 60%), radial-gradient(ellipse 60% 40% at 80% 20%, rgba(6,182,212,0.10) 0%, transparent 60%)',
            about: 'radial-gradient(ellipse 70% 60% at 70% 30%, rgba(139,92,246,0.12) 0%, transparent 60%), radial-gradient(ellipse 50% 50% at 20% 70%, rgba(6,182,212,0.12) 0%, transparent 60%)',
            projects: 'radial-gradient(ellipse 80% 50% at 40% 50%, rgba(6,182,212,0.10) 0%, transparent 60%), radial-gradient(ellipse 60% 60% at 80% 10%, rgba(244,114,182,0.09) 0%, transparent 60%)',
            skills: 'radial-gradient(ellipse 70% 60% at 20% 60%, rgba(167,139,250,0.12) 0%, transparent 60%), radial-gradient(ellipse 50% 40% at 80% 50%, rgba(6,182,212,0.10) 0%, transparent 60%)',
            contact: 'radial-gradient(ellipse 80% 60% at 50% 30%, rgba(244,114,182,0.10) 0%, transparent 60%), radial-gradient(ellipse 60% 50% at 20% 80%, rgba(139,92,246,0.12) 0%, transparent 60%)',
        };

        const sectionEls = document.querySelectorAll('.section');
        const auroraObserver = new IntersectionObserver((entries) => {
            entries.forEach(e => {
                if (e.isIntersecting) {
                    const id = e.target.id;
                    if (sectionColors[id]) {
                        aurora.style.transition = 'background 1.5s ease';
                        aurora.style.background = sectionColors[id];
                    }
                }
            });
        }, { threshold: 0.4 });
        sectionEls.forEach(s => auroraObserver.observe(s));
    }

    /* ==========================================
       EXTRA: HOVER SPARKLE on skill icon cards
       ========================================== */
    document.querySelectorAll('.skill-icon-card').forEach(card => {
        card.addEventListener('mouseenter', (e) => {
            if (pCanvas && pCtx) {
                const rect = card.getBoundingClientRect();
                const cx = rect.left + rect.width / 2;
                const cy = rect.top + rect.height / 2;
                // Mini burst of 8 particles
                for (let i = 0; i < 8; i++) {
                    const angle = (Math.PI * 2 / 8) * i;
                    const speed = 1.5 + Math.random() * 2.5;
                    particles.push({
                        x: cx, y: cy,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed,
                        life: 0.8,
                        decay: 0.035,
                        radius: 1.5 + Math.random() * 2,
                        color: COLORS[Math.floor(Math.random() * COLORS.length)],
                    });
                }
            }
        });
    });

})();
