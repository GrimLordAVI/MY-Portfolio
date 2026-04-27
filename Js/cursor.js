/* ═══════════════════════════════════════════════════
   cursor.js  —  Anti-gravity / zero-gravity cursor
   
   Effect:
   • Custom cursor dot + trailing ring
   • Small floating particles drift across the page
   • On mousemove: nearby particles repel away (anti-gravity push)
   • Particles slowly drift back toward their origin (like elastic zero-G)
   • Click: burst of new particles launches outward
   • Cursor dot has a trailing "comet tail"
═══════════════════════════════════════════════════ */
(function () {

  /* ── 1. CURSOR DOT ── */
  const dot  = document.createElement('div');
  const ring = document.createElement('div');
  dot.id  = 'cursor-dot';
  ring.id = 'cursor-ring';
  document.body.appendChild(dot);
  document.body.appendChild(ring);

  let cx = -100, cy = -100;     // actual mouse pos
  let rx = -100, ry = -100;     // ring (lerped)

  document.addEventListener('mousemove', e => { cx = e.clientX; cy = e.clientY; });

  // Lerp ring toward cursor
  function lerpRing() {
    rx += (cx - rx) * .12;
    ry += (cy - ry) * .12;
    dot.style.transform  = `translate(${cx}px, ${cy}px)`;
    ring.style.transform = `translate(${rx}px, ${ry}px)`;
    requestAnimationFrame(lerpRing);
  }
  lerpRing();

  // Cursor scale on hover
  document.addEventListener('mouseover', e => {
    if (e.target.closest('a, button, .skill-chip, .contact-card, .exp-card')) {
      ring.classList.add('ring-hover');
    }
  });
  document.addEventListener('mouseout', e => {
    if (e.target.closest('a, button, .skill-chip, .contact-card, .exp-card')) {
      ring.classList.remove('ring-hover');
    }
  });

  /* ── 2. ANTI-GRAVITY PARTICLE SYSTEM ── */
  const PARTICLE_COUNT = 55;
  const INFLUENCE_RADIUS = 140;   // px: how far cursor pushes particles
  const PUSH_STRENGTH    = 2800;  // repulsion force
  const RETURN_SPEED     = 0.022; // how fast they drift back to origin
  const DAMPING          = 0.88;  // velocity dampening per frame

  const canvas = document.createElement('canvas');
  canvas.id = 'cursor-canvas';
  canvas.style.cssText = `
    position: fixed; inset: 0; z-index: 9990;
    pointer-events: none; width: 100%; height: 100%;
  `;
  document.body.appendChild(canvas);
  const pctx = canvas.getContext('2d');

  let PW, PH;
  function resizeCanvas() {
    PW = canvas.width  = window.innerWidth;
    PH = canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // Particle constructor
  class Particle {
    constructor(forceX, forceY) {
      this.reset(forceX, forceY);
    }

    reset(forceX, forceY) {
      // Origin — random spread across whole viewport
      this.ox = forceX !== undefined ? forceX : Math.random() * PW;
      this.oy = forceY !== undefined ? forceY : Math.random() * PH;
      this.x  = this.ox;
      this.y  = this.oy;
      this.vx = (Math.random() - .5) * (forceX !== undefined ? 6 : .8);
      this.vy = (Math.random() - .5) * (forceY !== undefined ? 6 : .8);
      this.radius = Math.random() * 1.8 + .6;
      // Colours: mostly cyan accent, some purple, some amber
      const hues = ['56,189,248', '167,139,250', '245,158,11'];
      this.color = hues[Math.floor(Math.random() * hues.length)];
      this.alpha = Math.random() * .45 + .15;
      this.life  = 1;
      this.decay = forceX !== undefined ? .018 + Math.random()*.012 : 0; // burst particles fade
    }

    update() {
      // Push away from cursor
      const dx = this.x - cx;
      const dy = this.y - cy;
      const distSq = dx * dx + dy * dy;
      const dist   = Math.sqrt(distSq) || 1;

      if (dist < INFLUENCE_RADIUS) {
        const force = (INFLUENCE_RADIUS - dist) / INFLUENCE_RADIUS;
        const fx = (dx / dist) * force * force * PUSH_STRENGTH * .001;
        const fy = (dy / dist) * force * force * PUSH_STRENGTH * .001;
        this.vx += fx;
        this.vy += fy;
      }

      // Return to origin (elastic/spring)
      this.vx += (this.ox - this.x) * RETURN_SPEED;
      this.vy += (this.oy - this.y) * RETURN_SPEED;

      // Damping
      this.vx *= DAMPING;
      this.vy *= DAMPING;

      this.x += this.vx;
      this.y += this.vy;

      if (this.decay > 0) {
        this.life -= this.decay;
      }
    }

    draw() {
      if (this.life <= 0) return;
      pctx.save();
      pctx.globalAlpha = this.alpha * this.life;
      pctx.beginPath();
      pctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      pctx.fillStyle = `rgba(${this.color},1)`;
      pctx.fill();
      // Soft glow
      const grd = pctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius * 3.5);
      grd.addColorStop(0, `rgba(${this.color},.3)`);
      grd.addColorStop(1, 'transparent');
      pctx.fillStyle = grd;
      pctx.beginPath();
      pctx.arc(this.x, this.y, this.radius * 3.5, 0, Math.PI * 2);
      pctx.fill();
      pctx.restore();
    }
  }

  // Initialise ambient particles
  const particles = Array.from({ length: PARTICLE_COUNT }, () => new Particle());

  // Burst particles array (click effect)
  const bursts = [];

  // Click → launch burst
  document.addEventListener('click', e => {
    for (let i = 0; i < 18; i++) {
      bursts.push(new Particle(e.clientX, e.clientY));
    }
  });

  /* ── 3. CURSOR COMET TRAIL ── */
  const trail = [];
  const TRAIL_LEN = 14;
  document.addEventListener('mousemove', e => {
    trail.push({ x: e.clientX, y: e.clientY, a: 1 });
    if (trail.length > TRAIL_LEN) trail.shift();
  });

  /* ── 4. ANIMATION LOOP ── */
  function animate() {
    pctx.clearRect(0, 0, PW, PH);

    // Draw comet trail
    for (let i = 0; i < trail.length; i++) {
      const pt  = trail[i];
      const t   = i / trail.length;
      const r   = t * 4;
      pctx.save();
      pctx.globalAlpha = t * .35;
      pctx.beginPath();
      pctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      pctx.fillStyle = `rgba(56,189,248,1)`;
      pctx.fill();
      pctx.restore();
    }

    // Ambient particles
    for (const p of particles) {
      p.update();
      p.draw();
    }

    // Burst particles
    for (let i = bursts.length - 1; i >= 0; i--) {
      bursts[i].update();
      bursts[i].draw();
      if (bursts[i].life <= 0) bursts.splice(i, 1);
    }

    requestAnimationFrame(animate);
  }
  animate();

})();