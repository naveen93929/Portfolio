/* ==========================================
   GSAP-ANIMATIONS.JS
   Hero reveal, section 3D scroll entrances,
   skill bar fills, nav sync, stat counters.
   ========================================== */

(function () {
    'use strict';

    function waitForGSAP(cb) {
        if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') { cb(); }
        else { setTimeout(() => waitForGSAP(cb), 50); }
    }

    waitForGSAP(initAnimations);

    function initAnimations() {
        gsap.registerPlugin(ScrollTrigger);

        /* =========================================
           1. HERO TIMELINE  — fires after loader
           ========================================= */
        function runHeroTimeline() {
            const heroTL = gsap.timeline({ defaults: { ease: 'power3.out' } });
            heroTL
                .fromTo('.hero-badge',
                    { opacity: 0, y: 30, scale: 0.8 },
                    { opacity: 1, y: 0, scale: 1, duration: 0.7 }, 0.1)
                .fromTo('.hero-greeting',
                    { opacity: 0, y: 40 },
                    { opacity: 1, y: 0, duration: 0.7 }, 0.35)
                .fromTo('.name-text',
                    { opacity: 0, y: 60, rotationX: 20, scale: 0.9 },
                    { opacity: 1, y: 0, rotationX: 0, scale: 1, duration: 1.1 }, 0.6)
                .fromTo('.hero-tagline',
                    { opacity: 0, y: 40 },
                    { opacity: 1, y: 0, duration: 0.8 }, 1.0)
                .fromTo('.hero-cta-group',
                    { opacity: 0, y: 30 },
                    { opacity: 1, y: 0, duration: 0.7 }, 1.35)
                .fromTo('.hero-stats',
                    { opacity: 0, y: 20 },
                    { opacity: 1, y: 0, duration: 0.7 }, 1.65)
                .fromTo('.scroll-indicator',
                    { opacity: 0 },
                    { opacity: 1, duration: 1 }, 2.15);
        }

        document.addEventListener('loaderDone', runHeroTimeline);
        // Fallback in case loaderDone already fired
        setTimeout(() => {
            const el = document.querySelector('.name-text');
            if (el && getComputedStyle(el).opacity === '0') runHeroTimeline();
        }, 3500);

        /* =========================================
           2. SECTION 3D SCROLL REVEAL
           using IntersectionObserver for CSS-driven
           reveals (faster & no GSAP scroll budget)
           ========================================= */
        const revealEls = document.querySelectorAll('.reveal-3d');
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('visible');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.12 }
        );
        revealEls.forEach(el => observer.observe(el));

        /* =========================================
           3. SKILL BARS — animate width on scroll
           ========================================= */
        const fills = document.querySelectorAll('.skill-fill');
        const skillObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const pct = entry.target.dataset.pct || 0;
                        entry.target.style.width = pct + '%';
                        skillObserver.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.5 }
        );
        fills.forEach(f => skillObserver.observe(f));

        /* =========================================
           4. STAT COUNTER ANIMATION
           ========================================= */
        const statNumbers = document.querySelectorAll('.stat-number');
        const statObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        animateCounter(entry.target);
                        statObserver.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.8 }
        );
        statNumbers.forEach(n => statObserver.observe(n));

        function animateCounter(el) {
            const target = parseInt(el.dataset.count, 10);
            const duration = 1800;
            const start = performance.now();
            function update(now) {
                const progress = Math.min((now - start) / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3); // ease-out-cubic
                el.textContent = Math.round(eased * target);
                if (progress < 1) requestAnimationFrame(update);
                else el.textContent = target;
            }
            requestAnimationFrame(update);
        }

        /* =========================================
           5. ACTIVE NAV LINK ON SCROLL
           ========================================= */
        const sections = document.querySelectorAll('.section');
        const navLinks = document.querySelectorAll('.nav-link');

        const navObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const id = entry.target.id;
                        navLinks.forEach(link => {
                            link.classList.toggle('active', link.getAttribute('href') === '#' + id);
                        });
                    }
                });
            },
            { rootMargin: '-40% 0px -55% 0px' }
        );
        sections.forEach(s => navObserver.observe(s));

        /* =========================================
           6. NAVBAR SCROLL STYLE
           ========================================= */
        ScrollTrigger.create({
            start: 80,
            onEnter: () => document.getElementById('navbar').classList.add('scrolled'),
            onLeaveBack: () => document.getElementById('navbar').classList.remove('scrolled'),
        });

        /* =========================================
           7. SKILL ICON CARDS STAGGER
           ========================================= */
        gsap.fromTo('.skill-icon-card',
            { opacity: 0, y: 30, scale: 0.85 },
            {
                opacity: 1, y: 0, scale: 1,
                duration: 0.5, stagger: 0.07,
                ease: 'back.out(1.5)',
                scrollTrigger: {
                    trigger: '.icons-grid',
                    start: 'top 80%',
                }
            }
        );

        /* =========================================
           8. PROJECT CARD STAGGER ENTRY
           ========================================= */
        gsap.fromTo('.project-card',
            { opacity: 0, y: 50, rotateY: -5 },
            {
                opacity: 1, y: 0, rotateY: 0,
                duration: 0.65, stagger: 0.1,
                ease: 'power3.out',
                scrollTrigger: {
                    trigger: '.projects-grid',
                    start: 'top 78%',
                }
            }
        );

        /* =========================================
           9. SECTION TITLE LETTER SPLIT (Headings)
           ========================================= */
        document.querySelectorAll('.section-title').forEach(title => {
            gsap.fromTo(title,
                { opacity: 0, y: 30 },
                {
                    opacity: 1, y: 0, duration: 0.8, ease: 'power3.out',
                    scrollTrigger: { trigger: title, start: 'top 85%' }
                }
            );
        });

        /* =========================================
           10. CONTACT FORM INPUTS GLOW CUE
           ========================================= */
        gsap.fromTo('.form-group',
            { opacity: 0, x: 30 },
            {
                opacity: 1, x: 0,
                duration: 0.55, stagger: 0.1, ease: 'power2.out',
                scrollTrigger: { trigger: '#contact-form', start: 'top 82%' }
            }
        );

    } // end initAnimations
})();
