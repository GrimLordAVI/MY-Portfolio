/* ═══════════════════════════════════════════════════════
   MAIN.JS  —  GSAP-powered portfolio animations
   
   Flow:
   1. Loader (progress bar)
   2. Hero text reveal
   3. Box drops in + SHAKES (closed, on entry)
   4. ScrollTrigger PINS the scene
   5. As user scrolls → scrubbed timeline:
        a. Box shakes harder
        b. Flaps fly open (rotateX outward)
        c. Skill chips burst out like popcorn
        d. Box stays open while skills are visible
   6. About / Exp / Contact scroll reveals
═══════════════════════════════════════════════════════ */

gsap.registerPlugin(ScrollTrigger);

/* ──────────────────────────────────
   STEP 0: Build chip inner HTML
────────────────────────────────── */
document.querySelectorAll('.skill-chip').forEach(chip => {
  chip.innerHTML = `
    <div class="chip-icon">${chip.dataset.icon}</div>
    <div class="chip-name">${chip.dataset.name}</div>
    <div class="chip-sub">${chip.dataset.sub}</div>
  `;
});

/* ──────────────────────────────────
   STEP 1: LOADER
────────────────────────────────── */
const loader  = document.getElementById('loader');
const fill    = document.querySelector('.loader-fill');
const loaderSub = document.querySelector('.loader-sub');
const msgs = ['Unpacking the box…','Warming up the grid…','Charging animations…','Almost there…'];
let prog = 0, msgI = 0;

const iv = setInterval(() => {
  prog = Math.min(100, prog + Math.random() * 13 + 4);
  fill.style.width = prog + '%';
  if (prog > 30 && msgI === 0) { loaderSub.textContent = msgs[1]; msgI++; }
  if (prog > 58 && msgI === 1) { loaderSub.textContent = msgs[2]; msgI++; }
  if (prog > 82 && msgI === 2) { loaderSub.textContent = msgs[3]; msgI++; }
  if (prog >= 100) { clearInterval(iv); setTimeout(hideLoader, 350); }
}, 90);

function hideLoader() {
  gsap.to(loader, {
    opacity: 0, duration: .7, ease: 'power2.inOut',
    onComplete() { loader.style.display = 'none'; revealHero(); }
  });
}

/* ──────────────────────────────────
   STEP 2: HERO REVEAL
────────────────────────────────── */
function revealHero() {
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.to('#navbar',        { opacity:1, y:0, duration:.6 })
    .to('.hero-eyebrow',  { opacity:1, y:0, duration:.5 }, '-=.3')
    .to('.hero-name',     { opacity:1, y:0, duration:.7 }, '-=.35')
    .to('.hero-tagline',  { opacity:1, duration:.6 },       '-=.3')
    .to('.scroll-hint',   { opacity:1, duration:.5 },       '-=.2')
    .add(dropBox, '-=.1'); // box lands right after hero
}

/* ──────────────────────────────────
   STEP 3: BOX DROPS IN + IDLE SHAKE
────────────────────────────────── */
function dropBox() {
  // Start the box high up, invisible
  gsap.set('#the-box', { y: -300, opacity: 0 });

  const tl = gsap.timeline({
    onComplete: startIdleShake
  });

  // Drop with bounce
  tl.to('#the-box', {
    y: 0, opacity: 1, duration: .9,
    ease: 'bounce.out'
  })
  // Small landing squish on shadow
  .to('#box-shadow', {
    scaleX: 1.3, scaleY: .5, duration: .15, ease: 'power2.out',
    yoyo: true, repeat: 1
  }, '-=.25')
  // Quick shake burst on land
  .to('#the-box', {
    x: -6, duration: .05, ease: 'none', yoyo: true, repeat: 7
  }, '-=.1');
}

// Gentle idle wobble while waiting for scroll
let idleShakeTween;
function startIdleShake() {
  idleShakeTween = gsap.to('#the-box', {
    rotateZ: 1.2,
    duration: .18,
    ease: 'sine.inOut',
    yoyo: true,
    repeat: -1
  });

  // Also bob up/down slightly
  gsap.to('#box-wrap', {
    y: -8, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1
  });
}

function stopIdleShake() {
  if (idleShakeTween) { idleShakeTween.kill(); }
  gsap.to('#the-box', { rotateZ: 0, duration: .3 });
  gsap.killTweensOf('#box-wrap', 'y');
  gsap.to('#box-wrap', { y: 0, duration: .3 });
}

/* ──────────────────────────────────
   STEP 4 & 5: SCROLL-PINNED BOX SCENE
   
   We pin #skills-section for a long stretch
   and scrub through a master timeline:
     0→15%  : violent pre-open shake
     15→35% : flaps blast open
     35→100%: chips fly out one by one
────────────────────────────────── */

// Each chip's final position relative to scene center (px)
// positive x = right, negative x = left
// negative y = up
const CHIP_TARGETS = {
  'sk-cpp':  { x: -380, y:  90 },   // left, just below center
  'sk-html': { x: -360, y:  10 },   // left, center
  'sk-css':  { x: -370, y: -70 },   // left, just above center
  'sk-java': { x:  380, y:  90 },   // right, just below center
  'sk-react':{ x:  360, y:  10 },   // right, center
  'sk-js':   { x:  370, y: -70 },   // right, just above center
  'sk-soc':  { x: -140, y: -195 },  // top, left of center
  'sk-fe':   { x:    0, y: -240 },  // top, center
  'sk-pm':   { x:  140, y: -195 },  // top, right of center
};

// Mobile offsets (smaller spread)
function isMobile() { return window.innerWidth < 768; }
function isSmall()  { return window.innerWidth < 480; }

function scaledTarget(id) {
  const t = CHIP_TARGETS[id];
  const m = isSmall() ? .45 : isMobile() ? .6 : 1;
  return { x: t.x * m, y: t.y * m };
}

// Convert center-relative px to top/left CSS (chips are position:absolute in scene)
function chipCSS(id) {
  const scene = document.getElementById('box-scene');
  const sw = scene.offsetWidth;
  const sh = scene.offsetHeight;
  const t  = scaledTarget(id);
  return {
    left: sw / 2 + t.x - 70, // 70 = half chip width
    top:  sh / 2 + t.y - 55  // 55 = half chip height
  };
}

window.addEventListener('load', buildScrollScene);
window.addEventListener('resize', () => {
  ScrollTrigger.refresh();
});

function buildScrollScene() {
  const masterTL = gsap.timeline({ paused: true });

  // ── Phase 1: intense shake before opening (0→15%) ──
  masterTL.to('#the-box', {
    keyframes: [
      { x: -8,  rotateZ:  2, duration: .04 },
      { x:  8,  rotateZ: -2, duration: .04 },
      { x: -10, rotateZ:  3, duration: .04 },
      { x:  10, rotateZ: -3, duration: .04 },
      { x: -8,  rotateZ:  2, duration: .04 },
      { x:  8,  rotateZ: -2, duration: .04 },
      { x: 0,   rotateZ:  0, duration: .04 },
    ]
  }, 0);

  // ── Phase 2: Flaps open (0.15→0.50) ──
  // Front flap rotates backward (away from viewer)
  masterTL.to('#flap-front', {
    rotateX: -130,
    duration: .6,
    ease: 'back.out(1.4)'
  }, .15);

  // Back flap rotates forward (into viewer = positive rotateX in its local space)
  masterTL.to('#flap-back', {
    rotateX: -130,
    duration: .6,
    ease: 'back.out(1.4)'
  }, .2);

  // Left flap rotates left
  masterTL.to('#flap-left', {
    rotateX: -130,
    duration: .55,
    ease: 'back.out(1.2)'
  }, .25);

  // Right flap rotates right
  masterTL.to('#flap-right', {
    rotateX: -130,
    duration: .55,
    ease: 'back.out(1.2)'
  }, .28);

  // ── Phase 3: Skill chips fly out (0.35→1.0) ──
  const chipOrder = [
    'sk-fe',     // top center first (big one, center of spray)
    'sk-soc',    // top left
    'sk-pm',     // top right
    'sk-html',   // left center
    'sk-react',  // right center
    'sk-cpp',    // left below
    'sk-java',   // right below
    'sk-css',    // left above
    'sk-js',     // right above
  ];

  chipOrder.forEach((id, i) => {
    const el = document.getElementById(id);
    const startT = .35 + i * .075;

    // Pre-position chip at box center
    gsap.set(el, {
      left: '50%',
      top:  '50%',
      xPercent: -50,
      yPercent: -50,
      scale: 0,
      opacity: 0,
      rotation: gsap.utils.random(-25, 25)
    });

    // Final target
    const tgt = scaledTarget(id);

    masterTL.to(el, {
      x: tgt.x,
      y: tgt.y,
      scale: 1,
      opacity: 1,
      rotation: 0,
      duration: .55,
      ease: 'back.out(2)',
    }, startT);
  });

  // ── ScrollTrigger: PIN the scene ──
  ScrollTrigger.create({
    trigger: '#skills-section',
    start: 'top top',
    end: '+=2200',          // stay pinned for 2200px of scroll
    pin: '#box-scene',
    pinSpacing: true,
    scrub: 1.2,             // smooth 1.2s catch-up
    animation: masterTL,
    onEnter() {
      stopIdleShake();
    },
    onLeaveBack() {
      // reset chips when scrolled back up
      document.querySelectorAll('.skill-chip').forEach(c => {
        gsap.to(c, { x: 0, y: 0, scale: 0, opacity: 0, duration: .3 });
      });
      // close flaps
      gsap.to(['#flap-front','#flap-back','#flap-left','#flap-right'], {
        rotateX: 0, duration: .4
      });
      startIdleShake();
    }
  });
}

/* ──────────────────────────────────
   STEP 6: ABOUT section reveal
────────────────────────────────── */
ScrollTrigger.create({
  trigger: '#about',
  start: 'top 70%',
  once: true,
  onEnter() {
    gsap.to('.about-img-side',  { opacity:1, x:0, duration:.8, ease:'power3.out' });
    gsap.to('.about-blog-side', { opacity:1, x:0, duration:.8, delay:.15, ease:'power3.out' });
  }
});

/* ──────────────────────────────────
   STEP 7: EXPERIENCE reveal + JS auto-scroll
────────────────────────────────── */
ScrollTrigger.create({
  trigger: '#experience',
  start: 'top 70%',
  once: true,
  onEnter() {
    const tl = gsap.timeline({ defaults:{ ease:'power3.out' } });
    tl.to('.exp-header',     { opacity:1, y:0, duration:.7 })
      .to('.exp-track-wrap', { opacity:1, y:0, duration:.7 }, '-=.4');
    startExpScroll();
  }
});

function startExpScroll() {
  const track = document.getElementById('exp-track');
  if (!track) return;
  // Clone cards for seamless infinite scroll
  [...track.children].forEach(c => track.appendChild(c.cloneNode(true)));

  let pos = 0, paused = false;
  const wrap = document.querySelector('.exp-track-wrap');
  wrap.addEventListener('mouseenter', () => paused = true);
  wrap.addEventListener('mouseleave', () => paused = false);

  const half = track.scrollHeight / 2;
  (function tick() {
    if (!paused) {
      pos += .55;
      if (pos >= half) pos = 0;
      track.style.transform = `translateY(-${pos}px)`;
    }
    requestAnimationFrame(tick);
  })();
}

/* ──────────────────────────────────
   STEP 8: CONTACT reveal
────────────────────────────────── */
ScrollTrigger.create({
  trigger: '#contact',
  start: 'top 75%',
  once: true,
  onEnter() {
    gsap.to('.contact-inner', { opacity:1, y:0, duration:.8, ease:'power3.out' });
    gsap.from('.contact-card', {
      opacity:0, y:30, scale:.92,
      stagger:.12, duration:.6, delay:.3,
      ease:'back.out(1.5)'
    });
  }
});

/* ──────────────────────────────────
   MOBILE BURGER NAV
────────────────────────────────── */
const burger = document.getElementById('burger');
const drawer = document.getElementById('drawer');
burger.addEventListener('click', () => {
  const open = drawer.classList.toggle('open');
  const [s1,,s3] = burger.querySelectorAll('span');
  if (open) {
    gsap.to(s1, { rotation:45, y:7, duration:.3 });
    gsap.to(burger.querySelectorAll('span')[1], { opacity:0, duration:.2 });
    gsap.to(s3, { rotation:-45, y:-7, duration:.3 });
  } else {
    gsap.to(s1, { rotation:0, y:0, duration:.3 });
    gsap.to(burger.querySelectorAll('span')[1], { opacity:1, duration:.2 });
    gsap.to(s3, { rotation:0, y:0, duration:.3 });
  }
});
drawer.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  drawer.classList.remove('open');
  const spans = burger.querySelectorAll('span');
  gsap.to(spans[0], { rotation:0, y:0, duration:.3 });
  gsap.to(spans[1], { opacity:1, duration:.2 });
  gsap.to(spans[2], { rotation:0, y:0, duration:.3 });
}));

/* ──────────────────────────────────
   NAVBAR scroll style
────────────────────────────────── */
window.addEventListener('scroll', () => {
  document.getElementById('navbar').style.borderBottomColor =
    window.scrollY > 50 ? 'rgba(56,189,248,.15)' : 'rgba(255,255,255,.07)';
});