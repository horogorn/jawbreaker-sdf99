export const MatrixTransition = (() => {
  const tc = document.getElementById('trans-canvas');
  const tctx = tc.getContext('2d');
  tc.width = 160;
  tc.height = 100;
  let active = false, timer = 0, fired = false, midCb = null;
  const cols = 32;
  const speeds = Array.from({ length: cols }, (_, i) => 0.7 + ((i * 37) % 10) * 0.08);

  return {
    trigger(cb) {
      active = true;
      timer = 0;
      fired = false;
      midCb = cb;
      tc.style.display = 'block';
    },
    update(dt) {
      if (!active) return;
      timer += dt;
      const dur = 0.30;
      const p = timer / dur;
      if (!fired && p >= 0.48) {
        fired = true;
        if (midCb) midCb();
      }
      if (p >= 1.0) {
        active = false;
        tc.style.display = 'none';
        return;
      }
      tctx.clearRect(0, 0, 160, 100);
      const alpha = p < 0.5 ? (p * 2.0) : ((1.0 - p) * 2.0);
      tctx.fillStyle = `rgba(0, 10, 4, ${Math.min(1, alpha * 1.15)})`;
      tctx.fillRect(0, 0, 160, 100);
      for (let c = 0; c < cols; c++) {
        const y = ((timer * 260 * speeds[c] + c * 23) % 120) - 20;
        tctx.fillStyle = '#00ff66';
        tctx.fillRect(c * 5, y, 4, 14);
        tctx.fillStyle = '#ccffdd';
        tctx.fillRect(c * 5, y + 12, 4, 4);
      }
    }
  };
})();