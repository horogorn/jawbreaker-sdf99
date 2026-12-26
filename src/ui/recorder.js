import { G } from '../core/state.js';
import { AudioEngine } from '../audio/audioEngine.js';

export function createClipRecorder(glCanvas, menuCanvas, duelCanvas, mapCanvas) {
  let rec = null, chunks = [], startT = 0, timerId = null;
  const btn = document.getElementById('btn-rec');

  function stop() {
    if (!rec || rec.state === 'inactive') return;
    rec.stop();
    clearInterval(timerId);
    btn.classList.remove('recording');
    btn.textContent = '[REC]';
  }

  function start() {
    if (typeof MediaRecorder === 'undefined') return;
    try {
      const activeCanvas = G.screen === 'menu'
        ? menuCanvas
        : (G.screen === 'duel2d' && duelCanvas
          ? duelCanvas
          : (G.screen === 'map' && mapCanvas ? mapCanvas : glCanvas));
      const vStream = activeCanvas.captureStream(60);
      const aStream = AudioEngine.getMediaStream();
      const tracks = [...vStream.getVideoTracks()];
      if (aStream) tracks.push(...aStream.getAudioTracks());
      const combined = new MediaStream(tracks);
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus' : 'video/webm';
      rec = new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: 4000000 });
      chunks = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `jawbreaker-clip-${AudioEngine.getSeedStr()}.webm`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      };
      rec.start();
      startT = performance.now();
      btn.classList.add('recording');
      timerId = setInterval(() => {
        const sec = Math.floor((performance.now() - startT) / 1000);
        btn.textContent = `● REC ${String(sec).padStart(2, '0')}s`;
        if (sec >= 30) stop();
      }, 250);
    } catch (e) {}
  }

  return {
    toggle() {
      if (rec && rec.state === 'recording') stop();
      else start();
    }
  };
}