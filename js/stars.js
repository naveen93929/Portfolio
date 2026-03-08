/* ==========================================
   STARS.JS  — Realistic Three.js Starfield
   Night sky with accurate star colors, sizes,
   slow earth-like rotation, and mouse parallax.
   ========================================== */

(function () {
  'use strict';

  // Wait for Three.js to load (it's defer'd)
  function waitForThree(cb) {
    if (typeof THREE !== 'undefined') { cb(); }
    else { setTimeout(() => waitForThree(cb), 50); }
  }

  waitForThree(initScene);

  function initScene() {
    const canvas = document.getElementById('bg-canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 3000);
    camera.position.z = 0; // Camera inside the sphere

    // Create a circular gradient texture for realistic stars without external images
    const createStarTexture = () => {
      const size = 32;
      const tCanvas = document.createElement('canvas');
      tCanvas.width = size;
      tCanvas.height = size;
      const ctx = tCanvas.getContext('2d');
      const center = size / 2;
      const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
      gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
      gradient.addColorStop(0.2, 'rgba(255, 255, 255, 0.8)');
      gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.2)');
      gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
      const texture = new THREE.CanvasTexture(tCanvas);
      return texture;
    };

    const starTexture = createStarTexture();

    /* ---- REALISTIC STARS ---- */
    // Realistic star colors based on temperature (O, B, A, F, G, K, M spectral types)
    const starPalette = [
      [0.6, 0.8, 1.0],   // Hot blue (B-type)
      [0.8, 0.9, 1.0],   // Blue-white (A-type)
      [1.0, 1.0, 1.0],   // White (F-type)
      [1.0, 1.0, 0.8],   // Yellow-white (G-type, like our Sun)
      [1.0, 0.8, 0.6],   // Orange (K-type)
      [1.0, 0.6, 0.6],   // Red (M-type)
    ];

    const createStarLayer = (count, sizeRange, opacityRange) => {
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);

      for (let i = 0; i < count; i++) {
        // Distribute uniformly on a sphere
        const r = 800 + Math.random() * 1200;
        const theta = 2 * Math.PI * Math.random();
        const phi = Math.acos(2 * Math.random() - 1);

        pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        pos[i * 3 + 2] = r * Math.cos(phi);

        // Weigh towards white/yellow for realism
        let colorIndex = Math.floor(Math.random() * starPalette.length);
        if (Math.random() > 0.3) {
          colorIndex = Math.floor(2 + Math.random() * 2);
        }

        const brightness = 0.5 + Math.random() * 0.5;
        col[i * 3] = starPalette[colorIndex][0] * brightness;
        col[i * 3 + 1] = starPalette[colorIndex][1] * brightness;
        col[i * 3 + 2] = starPalette[colorIndex][2] * brightness;
      }

      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

      const mat = new THREE.PointsMaterial({
        size: sizeRange,
        vertexColors: true,
        map: starTexture,
        transparent: true,
        opacity: opacityRange,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true
      });

      return new THREE.Points(geo, mat);
    };

    const skyGroup = new THREE.Group();

    // Layer 1: Background tiny stars (Dense Milky Way dust)
    const layer1 = createStarLayer(12000, 1.2, 0.4); // Doubled count, slightly smaller
    skyGroup.add(layer1);

    // Layer 2: Medium stars (More dense)
    const layer2 = createStarLayer(3500, 2.5, 0.7); // More than doubled
    skyGroup.add(layer2);

    // Layer 3: Rare bright stars
    const layer3 = createStarLayer(500, 5.0, 1.0); // Increased amount of bright stars
    skyGroup.add(layer3);

    scene.add(skyGroup);

    /* ---- SHOOTING STARS (METEORS) ---- */
    let shootingActive = false;
    let shootingMesh = null;

    function spawnShootingStar() {
      if (shootingActive) return;
      shootingActive = true;

      // Realistic meteor trajectories
      const startX = (Math.random() - 0.5) * 1200;
      const startY = 300 + Math.random() * 500;
      const startZ = -500 + Math.random() * 200;
      const length = 150 + Math.random() * 150;
      const angle = (Math.PI / 4) + (Math.random() - 0.5) * 0.2; // roughly diagonal downwards

      const pts = [
        new THREE.Vector3(startX, startY, startZ),
        new THREE.Vector3(startX + Math.cos(angle) * length, startY - Math.sin(angle) * length, startZ)
      ];

      const sgeo = new THREE.BufferGeometry().setFromPoints(pts);
      // Fading tail effect via vertex colors (white to transparent)
      const scol = new Float32Array([
        1.0, 1.0, 1.0, // Head
        1.0, 1.0, 1.0  // Tail (will fade via material opacity)
      ]);
      sgeo.setAttribute('color', new THREE.BufferAttribute(scol, 3));

      const smat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 1.0,
        linewidth: 2,
        blending: THREE.AdditiveBlending
      });
      shootingMesh = new THREE.Line(sgeo, smat);
      scene.add(shootingMesh);

      // Animate
      let progress = 0;
      const speed = 0.05 + Math.random() * 0.05; // extremely fast
      const trail = shootingMesh;

      function animShoot() {
        progress += speed;
        // Fade out
        if (trail.material) {
          trail.material.opacity = Math.max(0, 1.0 - (progress * 1.5));
        }

        trail.position.x += Math.cos(angle) * speed * 200;
        trail.position.y -= Math.sin(angle) * speed * 200;

        if (progress < 1 && trail.material.opacity > 0) {
          requestAnimationFrame(animShoot);
        } else {
          scene.remove(trail);
          if (trail.geometry) trail.geometry.dispose();
          if (trail.material) trail.material.dispose();
          shootingMesh = null;
          shootingActive = false;
        }
      }
      animShoot();
    }

    function scheduleShoot() {
      const delay = 5000 + Math.random() * 10000;
      setTimeout(() => { spawnShootingStar(); scheduleShoot(); }, delay);
    }
    scheduleShoot();

    /* ---- MOUSE PARALLAX ---- */
    let mouseX = 0, mouseY = 0;
    let targetX = 0, targetY = 0;

    document.addEventListener('mousemove', (e) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    });

    /* ---- RESIZE ---- */
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    /* ---- RENDER LOOP ---- */
    let frame = 0;

    function animate() {
      requestAnimationFrame(animate);
      frame++;

      // Slow realistic celestial rotation (Earth rotation equivalent)
      // Moving right to left like the real night sky (east to west)
      skyGroup.rotation.y += 0.0003; // Increased speed slightly for visibility
      skyGroup.rotation.x += 0.0001; // Slight tilt


      // Twinkling effect: pulse opacity slightly
      const twinkle = Math.sin(frame * 0.02) * 0.1;
      layer2.material.opacity = 0.8 + twinkle;
      layer3.material.opacity = 0.9 + (Math.sin(frame * 0.05) * 0.1);

      // Smooth camera parallax following mouse
      targetX += (mouseX * 50 - targetX) * 0.05;
      targetY += (-mouseY * 30 - targetY) * 0.05;

      // Look slightly offset based on mouse
      camera.lookAt(
        new THREE.Vector3(targetX, targetY, -1000)
      );

      renderer.render(scene, camera);
    }

    animate();
  }
})();
