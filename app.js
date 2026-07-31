/* ==========================================================================
   SPRITE 3D CINEMATIC EXPERIENCE - MAIN APPLICATION ENGINE
   ========================================================================== */

(function () {
  'use strict';

  // CONFIGURATION & CONSTANTS
  const TOTAL_FRAMES = 240;
  const FRAME_DIR = './sprite_frames/';
  const FRAME_PREFIX = 'ezgif-frame-';
  const FRAME_EXT = '.png';

  // APP STATE
  const state = {
    framesLoaded: 0,
    currentFrame: 0,
    targetFrame: 0,
    isLoaded: false,
    soundEnabled: true,
    audioCtx: null,
    scrollProgress: 0
  };

  // DOM ELEMENTS
  const dom = {
    loaderScreen: document.getElementById('loaderScreen'),
    loaderBar: document.getElementById('loaderBar'),
    loaderPercent: document.getElementById('loaderPercent'),
    loaderStatus: document.getElementById('loaderStatus'),
    frameCanvas: document.getElementById('frameCanvas'),
    webglCanvas: document.getElementById('webglCanvas'),
    scrollProgressBar: document.getElementById('scrollProgressBar'),
    soundToggle: document.getElementById('soundToggle'),
    soundIcon: document.getElementById('soundIcon'),
    soundLabel: document.getElementById('soundLabel'),
    soundWave: document.getElementById('soundWave'),
    gaugeValue: document.getElementById('gaugeValue'),
    gaugeFill: document.getElementById('gaugeFill'),
    liveTemp: document.getElementById('liveTemp'),
    fizzTriggerBtn: document.getElementById('fizzTriggerBtn'),
    heroCtaBtn: document.getElementById('heroCtaBtn'),
    finalCtaBtn: document.getElementById('finalCtaBtn'),
    openModalBtn: document.getElementById('openModalBtn'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    modalTriggerFooter: document.getElementById('modalTriggerFooter'),
    orderModal: document.getElementById('orderModal'),
    customCursor: document.getElementById('customCursor'),
    cursorDot: document.getElementById('cursorDot')
  };

  const frameContext = dom.frameCanvas.getContext('2d');
  const images = [];

  // ==========================================================================
  // 1. FRAME PRELOADER ENGINE
  // ==========================================================================
  function getFramePath(index) {
    const padded = String(index).padStart(3, '0');
    return `${FRAME_DIR}${FRAME_PREFIX}${padded}${FRAME_EXT}`;
  }

  function preloadFrames() {
    return new Promise((resolve) => {
      let loaded = 0;

      for (let i = 1; i <= TOTAL_FRAMES; i++) {
        const img = new Image();
        img.src = getFramePath(i);

        img.onload = () => {
          loaded++;
          state.framesLoaded = loaded;
          const percent = Math.floor((loaded / TOTAL_FRAMES) * 100);

          // Update loader UI
          if (dom.loaderBar) {
            const dashOffset = 264 - (264 * percent) / 100;
            dom.loaderBar.style.strokeDashoffset = dashOffset;
          }
          if (dom.loaderPercent) {
            dom.loaderPercent.textContent = `${percent}%`;
          }
          if (dom.loaderStatus) {
            if (percent < 30) dom.loaderStatus.textContent = 'CHILLING THE PRODUCT...';
            else if (percent < 70) dom.loaderStatus.textContent = 'CHARGING CARBONATION...';
            else if (percent < 99) dom.loaderStatus.textContent = 'STABILIZING SUB-ZERO TEMP...';
            else dom.loaderStatus.textContent = 'READY FOR UNLOCK';
          }

          if (loaded === TOTAL_FRAMES) {
            state.isLoaded = true;
            setTimeout(resolve, 400);
          }
        };

        img.onerror = () => {
          // Soft fallback to handle missing frame
          loaded++;
          if (loaded === TOTAL_FRAMES) {
            state.isLoaded = true;
            resolve();
          }
        };

        images.push(img);
      }
    });
  }

  // ==========================================================================
  // 2. CANVAS FRAME RENDERER & INTERPOLATION
  // ==========================================================================
  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;

    dom.frameCanvas.width = width * dpr;
    dom.frameCanvas.height = height * dpr;
    frameContext.scale(dpr, dpr);

    renderFrame(Math.round(state.currentFrame));
  }

  function renderFrame(index) {
    if (!images[index] || !images[index].complete) return;

    const canvas = dom.frameCanvas;
    const width = window.innerWidth;
    const height = window.innerHeight;

    const img = images[index];
    const imgRatio = img.width / img.height;
    const canvasRatio = width / height;

    let renderW, renderH, offsetX, offsetY;

    // Contain scale with padding for crisp product presentation
    if (canvasRatio > imgRatio) {
      renderH = height * 0.92;
      renderW = renderH * imgRatio;
    } else {
      renderW = width * 0.92;
      renderH = renderW / imgRatio;
    }

    offsetX = (width - renderW) / 2;
    offsetY = (height - renderH) / 2;

    frameContext.clearRect(0, 0, width, height);
    frameContext.drawImage(img, offsetX, offsetY, renderW, renderH);
  }

  function updateFrameLoop() {
    if (state.isLoaded) {
      // Smooth lerp for buttery scrubbing
      const diff = state.targetFrame - state.currentFrame;
      state.currentFrame += diff * 0.15;

      const frameToDraw = Math.min(
        TOTAL_FRAMES - 1,
        Math.max(0, Math.round(state.currentFrame))
      );

      renderFrame(frameToDraw);
    }
    requestAnimationFrame(updateFrameLoop);
  }

  // ==========================================================================
  // 3. THREE.JS WEBGL VOLUMETRIC PARTICLE LAYER
  // ==========================================================================
  let particleSystem, particleGeo, particleMat;
  let mouseX = 0, mouseY = 0;

  function initWebGLParticles() {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 300;

    const renderer = new THREE.WebGLRenderer({
      canvas: dom.webglCanvas,
      alpha: true,
      antialias: true
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Particle Geometry (Bubbles & Cold Mist)
    const particleCount = 250;
    particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const scales = new Float32Array(particleCount);
    const speeds = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 800;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 800;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 400;

      scales[i] = Math.random() * 4 + 1;
      speeds[i] = Math.random() * 0.5 + 0.2;
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('scale', new THREE.BufferAttribute(scales, 1));

    // Custom Glowing Particle Texture
    const canvasMat = document.createElement('canvas');
    canvasMat.width = 32;
    canvasMat.height = 32;
    const ctx = canvasMat.getContext('2d');
    const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(124, 252, 0, 0.9)');
    grad.addColorStop(0.4, 'rgba(0, 155, 58, 0.4)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(16, 16, 16, 0, Math.PI * 2);
    ctx.fill();

    const texture = new THREE.CanvasTexture(canvasMat);

    particleMat = new THREE.PointsMaterial({
      size: 12,
      map: texture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.6
    });

    particleSystem = new THREE.Points(particleGeo, particleMat);
    scene.add(particleSystem);

    // Mouse Movement Parallax
    window.addEventListener('mousemove', (e) => {
      mouseX = (e.clientX - window.innerWidth / 2) * 0.05;
      mouseY = (e.clientY - window.innerHeight / 2) * 0.05;
    });

    // Animation Loop
    function animateParticles() {
      requestAnimationFrame(animateParticles);

      const positions = particleGeo.attributes.position.array;

      for (let i = 0; i < particleCount; i++) {
        // Float particles upward like sparkling carbonation
        positions[i * 3 + 1] += speeds[i] * (1 + state.scrollProgress * 2);

        // Reset when out of bounds
        if (positions[i * 3 + 1] > 400) {
          positions[i * 3 + 1] = -400;
          positions[i * 3] = (Math.random() - 0.5) * 800;
        }
      }
      particleGeo.attributes.position.needsUpdate = true;

      // Parallax rotation
      particleSystem.rotation.y += (mouseX * 0.001 - particleSystem.rotation.y) * 0.05;
      particleSystem.rotation.x += (-mouseY * 0.001 - particleSystem.rotation.x) * 0.05;

      renderer.render(scene, camera);
    }

    animateParticles();

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  // Trigger Burst Effect for Fizz Pop
  function triggerParticleBurst() {
    if (!particleGeo) return;
    const positions = particleGeo.attributes.position.array;
    for (let i = 0; i < positions.length / 3; i++) {
      positions[i * 3 + 1] += (Math.random() - 0.5) * 150;
      positions[i * 3] += (Math.random() - 0.5) * 150;
    }
    particleGeo.attributes.position.needsUpdate = true;
  }

  // ==========================================================================
  // 4. WEB AUDIO API SYNTHESIZER (CAN POP & FIZZ)
  // ==========================================================================
  function initAudio() {
    if (!state.audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      state.audioCtx = new AudioCtx();
    }
  }

  function playCanPopSound() {
    if (!state.soundEnabled) return;
    initAudio();
    const ctx = state.audioCtx;
    if (ctx.state === 'suspended') ctx.resume();

    // Synthesize Uncap Pop (Frequency Drop)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(450, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.12);

    gain.gain.setValueAtTime(0.8, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.12);

    // Synthesize Carbonation Hiss (Filtered Noise)
    const bufferSize = ctx.sampleRate * 0.6;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3000, ctx.currentTime);
    filter.Q.setValueAtTime(3, ctx.currentTime);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.3, ctx.currentTime + 0.05);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    noise.start(ctx.currentTime + 0.05);
  }

  function playHoverChime() {
    if (!state.soundEnabled) return;
    initAudio();
    const ctx = state.audioCtx;
    if (ctx.state === 'suspended') ctx.resume();

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  }

  // ==========================================================================
  // 5. GSAP SCROLLTRIGGER & LENIS SMOOTH SCROLL
  // ==========================================================================
  function initScrollAnimations() {
    gsap.registerPlugin(ScrollTrigger);

    // Lenis Smooth Scroll Setup
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5
    });

    lenis.on('scroll', ScrollTrigger.update);

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });

    gsap.ticker.lagSmoothing(0);

    // Main 3D Canvas Frame Scrubbing Timeline
    ScrollTrigger.create({
      trigger: '#scrollContainer',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.5,
      onUpdate: (self) => {
        state.scrollProgress = self.progress;
        state.targetFrame = Math.min(
          TOTAL_FRAMES - 1,
          Math.floor(self.progress * (TOTAL_FRAMES - 1))
        );

        // Update Scroll Progress Bar
        if (dom.scrollProgressBar) {
          dom.scrollProgressBar.style.width = `${self.progress * 100}%`;
        }

        // Dynamic Temperature Gauge Calculation
        const temp = (-2.0 + (1 - self.progress) * 0.5).toFixed(1);
        if (dom.gaugeValue) dom.gaugeValue.textContent = `${temp}°C`;
        if (dom.liveTemp) dom.liveTemp.textContent = `${temp}°C CHILLED`;

        // Update Step Items in Interaction Sequence
        const stepIndex = Math.floor(self.progress * 4);
        const steps = document.querySelectorAll('.step-item');
        steps.forEach((step, idx) => {
          if (idx <= stepIndex) step.classList.add('active');
          else step.classList.remove('active');
        });
      }
    });

    // Navigation Active Link Binding
    const sections = document.querySelectorAll('.scroll-section');
    sections.forEach((sec) => {
      ScrollTrigger.create({
        trigger: sec,
        start: 'top center',
        end: 'bottom center',
        onEnter: () => updateNavActive(sec.id),
        onEnterBack: () => updateNavActive(sec.id)
      });
    });

    function updateNavActive(id) {
      document.querySelectorAll('.nav-item').forEach((link) => {
        if (link.getAttribute('href') === `#${id}`) {
          link.classList.add('active');
        } else {
          link.classList.remove('active');
        }
      });
    }

    // Micro-Animations for UI elements
    gsap.from('.hero-content > *', {
      opacity: 0,
      y: 40,
      duration: 1,
      stagger: 0.15,
      ease: 'power3.out'
    });
  }

  // ==========================================================================
  // 6. UI INTERACTION & EVENT LISTENERS
  // ==========================================================================
  function initEvents() {
    // Window Resize
    window.addEventListener('resize', resizeCanvas);

    // Custom Cursor Movement
    window.addEventListener('mousemove', (e) => {
      if (dom.customCursor && dom.cursorDot) {
        dom.customCursor.style.left = `${e.clientX}px`;
        dom.customCursor.style.top = `${e.clientY}px`;
        dom.cursorDot.style.left = `${e.clientX}px`;
        dom.cursorDot.style.top = `${e.clientY}px`;
      }
    });

    // Magnetic Cursor Hover States
    const interactiveEls = document.querySelectorAll('button, a, .ingredient-card, .scene-glass-card');
    interactiveEls.forEach((el) => {
      el.addEventListener('mouseenter', () => {
        if (dom.customCursor) dom.customCursor.classList.add('active');
        playHoverChime();
      });
      el.addEventListener('mouseleave', () => {
        if (dom.customCursor) dom.customCursor.classList.remove('active');
      });
    });

    // Sound Toggle
    if (dom.soundToggle) {
      dom.soundToggle.addEventListener('click', () => {
        state.soundEnabled = !state.soundEnabled;
        if (state.soundEnabled) {
          dom.soundLabel.textContent = 'SFX ON';
          dom.soundWave.style.opacity = '1';
          playCanPopSound();
        } else {
          dom.soundLabel.textContent = 'SFX OFF';
          dom.soundWave.style.opacity = '0.3';
        }
      });
    }

    // Fizz Trigger Button
    if (dom.fizzTriggerBtn) {
      dom.fizzTriggerBtn.addEventListener('click', () => {
        playCanPopSound();
        triggerParticleBurst();
      });
    }

    // Hero CTA & Final CTA
    if (dom.heroCtaBtn) {
      dom.heroCtaBtn.addEventListener('click', () => {
        playCanPopSound();
        window.scrollTo({ top: window.innerHeight * 1.2, behavior: 'smooth' });
      });
    }

    if (dom.finalCtaBtn) {
      dom.finalCtaBtn.addEventListener('click', () => {
        playCanPopSound();
        openModal();
      });
    }

    // Modal Control
    function openModal() {
      if (dom.orderModal) dom.orderModal.classList.add('open');
    }
    function closeModal() {
      if (dom.orderModal) dom.orderModal.classList.remove('open');
    }

    if (dom.openModalBtn) dom.openModalBtn.addEventListener('click', openModal);
    if (dom.closeModalBtn) dom.closeModalBtn.addEventListener('click', closeModal);
    if (dom.modalTriggerFooter) dom.modalTriggerFooter.addEventListener('click', openModal);

    if (dom.orderModal) {
      dom.orderModal.addEventListener('click', (e) => {
        if (e.target === dom.orderModal) closeModal();
      });
    }

    // Lucide Icons Initialization
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  // ==========================================================================
  // 7. INITIALIZATION ENTRY POINT
  // ==========================================================================
  async function init() {
    resizeCanvas();
    updateFrameLoop();

    // Load 240 frames
    await preloadFrames();

    // Hide loader screen when frames are cached
    if (dom.loaderScreen) {
      dom.loaderScreen.classList.add('fade-out');
    }

    // Initialize 3D particles & GSAP ScrollTrigger
    initWebGLParticles();
    initScrollAnimations();
    initEvents();

    // Render initial hero frame
    renderFrame(0);
  }

  // Launch on DOM Ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
