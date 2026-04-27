/* grid.js — dark 3D perspective grid, strong horizontal lines */
(function () {
  const canvas = document.getElementById('grid-canvas');
  const ctx = canvas.getContext('2d');
  let W, H;
  function resize() { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; }
  resize();
  window.addEventListener('resize', resize);
  let mx = 0, my = 0;
  document.addEventListener('mousemove', e => { mx = (e.clientX / W - .5) * 2; my = (e.clientY / H - .5) * 2; });
  let t = 0;
  function draw() {
    ctx.clearRect(0, 0, W, H);
    t += .0025;
    const horizon = H * .52 + my * 6;
    const vx = W * .5 + mx * 12;
    const nv = 28, nh = 24;
    // floor verticals
    for (let i = 0; i <= nv; i++) {
      const x = (i / nv) * W;
      const dist = Math.abs(i - nv / 2);
      const a = dist === 0 ? .09 : dist < 3 ? .045 : .018;
      ctx.beginPath(); ctx.moveTo(vx + (x - vx) * .01, horizon); ctx.lineTo(x, H);
      ctx.strokeStyle = `rgba(56,189,248,${a})`; ctx.lineWidth = dist === 0 ? .9 : .5; ctx.stroke();
    }
    // floor horizontals — evenly spaced, stronger alpha
    for (let i = 0; i <= nh; i++) {
      const p = Math.pow(i / nh, 1.7);
      const y = horizon + (H - horizon) * p;
      const a = i < 4 ? .055 : i < 12 ? .042 : .025;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y);
      ctx.strokeStyle = `rgba(56,189,248,${a})`; ctx.lineWidth = i < 4 ? .85 : .55; ctx.stroke();
    }
    // ceiling verticals
    for (let i = 0; i <= nv; i++) {
      const x = (i / nv) * W;
      ctx.beginPath(); ctx.moveTo(vx + (x - vx) * .01, horizon); ctx.lineTo(x, 0);
      ctx.strokeStyle = 'rgba(56,189,248,0.011)'; ctx.lineWidth = .4; ctx.stroke();
    }
    // ceiling horizontals
    for (let i = 1; i <= 10; i++) {
      const p = Math.pow(i / 10, 1.5);
      const y = horizon - horizon * p;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y);
      ctx.strokeStyle = 'rgba(56,189,248,0.013)'; ctx.lineWidth = .4; ctx.stroke();
    }
    // faint bottom glow
    const g = ctx.createRadialGradient(W/2, H*.92, 0, W/2, H*.92, H*.38);
    g.addColorStop(0, 'rgba(56,189,248,.022)'); g.addColorStop(1, 'transparent');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // scan line
    const sy = horizon + ((t * 42) % (H - horizon));
    const sg = ctx.createLinearGradient(0, sy-3, 0, sy+3);
    sg.addColorStop(0,'transparent'); sg.addColorStop(.5,'rgba(56,189,248,.03)'); sg.addColorStop(1,'transparent');
    ctx.fillStyle = sg; ctx.fillRect(0, sy-3, W, 6);
    requestAnimationFrame(draw);
  }
  draw();
})();