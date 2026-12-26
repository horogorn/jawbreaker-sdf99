import { RES_PRESETS } from '../core/constants.js';
import { getActiveCharacter, getActiveCharacterModelIndex, getActiveCompanion, getChapterIdol, META } from '../core/storage.js';
import { G, getHeadCount, getOccupiedHeadCols } from '../core/state.js';
import { VERT_SRC } from './shaders/vert.glsl.js';
import { RAYMARCH_FRAG_SRC } from './shaders/raymarch.glsl.js';
import { POST_FRAG_SRC } from './shaders/post.glsl.js';

export function createRenderer(canvas, onFatal) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) {
    onFatal('WebGL2 is not supported in this browser.');
    return null;
  }

  let resIdx = 0;
  let fbo = null;
  let sceneTex = null;
  const vao = gl.createVertexArray();
  const rmU = {};
  const postU = {};
  const targetsBuf = new Float32Array(40);
  const metaBuf = new Float32Array(40);
  const headsBuf = new Float32Array(9);
  const jawsBuf = new Float32Array(3);
  const headMaskBuf = new Int32Array(3);

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error('Shader compile error:\n' + log);
    }
    return sh;
  }

  function createProgram(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error('Program link error:\n' + gl.getProgramInfoLog(p));
    }
    return p;
  }

  let rmProg, postProg;
  try {
    rmProg = createProgram(VERT_SRC, RAYMARCH_FRAG_SRC);
    postProg = createProgram(VERT_SRC, POST_FRAG_SRC);
  } catch (err) {
    onFatal(err.message);
    return null;
  }

  [
    'uRes','uTime','uMode','uEnvMode','uFever','uHeadPos','uHeadRot','uJawAngle',
    'uHeadCount','uPrimeHead','uHeads','uJaws','uHeadMask',
    'uBeatPulse','uShockTime','uBiteCam','uHandL','uHandR','uSlapFlash','uHandCurl','uHandTilt','uHasHands','uHasRibRing',
    'uCosShades','uCosHalo','uCosHorns','uCosGrillz','uCharTint','uCharModel','uCompanionId','uLoveColor',
    'uTargets','uTargetMeta','uBossActive','uBossPos','uBossHandL','uBossHandR','uBossFlash','uBossPhase2'
  ].forEach(n => { rmU[n] = gl.getUniformLocation(rmProg, n); });

  ['uScene','uRes','uTime','uGlitch','uBeatPulse','uDamageFlash','uMode','uEnvMode','uFever','uShake']
    .forEach(n => { postU[n] = gl.getUniformLocation(postProg, n); });

  function applyResolution() {
    const [w, h] = RES_PRESETS[resIdx];
    canvas.width = w;
    canvas.height = h;
    if (sceneTex) gl.deleteTexture(sceneTex);
    if (fbo) gl.deleteFramebuffer(fbo);
    sceneTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, sceneTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const btnRes = document.getElementById('btn-res');
    if (btnRes) btnRes.textContent = `${w}x${h}`;
  }
  applyResolution();

  function cycleResolution() {
    resIdx = (resIdx + 1) % RES_PRESETS.length;
    applyResolution();
  }

  function getCameraBasis() {
    const ro = [0.0, 1.05 - G.biteCam * 0.06, 3.25 - G.biteCam * 0.18];
    const ta = [0.0, -0.22, -2.5];
    const dx = ta[0] - ro[0], dy = ta[1] - ro[1], dz = ta[2] - ro[2];
    const cl = Math.hypot(dx, dy, dz) || 1;
    const cw = [dx / cl, dy / cl, dz / cl];
    const ux = -cw[2], uz = cw[0];
    const ul = Math.hypot(ux, uz) || 1;
    const cu = [ux / ul, 0, uz / ul];
    const cv = [
      cu[1] * cw[2] - cu[2] * cw[1],
      cu[2] * cw[0] - cu[0] * cw[2],
      cu[0] * cw[1] - cu[1] * cw[0]
    ];
    const fov = 1.38 + G.biteCam * 0.16;
    const aspect = canvas.width / Math.max(1, canvas.height);
    return { ro, cw, cu, cv, fov, aspect };
  }

  function projectCursorToStrikePlane(ndcX, ndcY, planeZ) {
    const { ro, cw, cu, cv, fov, aspect } = getCameraBasis();
    const uvx = ndcX * 0.5 * aspect;
    const uvy = ndcY * 0.5;
    let rx = uvx * cu[0] + uvy * cv[0] + fov * cw[0];
    let ry = uvx * cu[1] + uvy * cv[1] + fov * cw[1];
    let rz = uvx * cu[2] + uvy * cv[2] + fov * cw[2];
    const rl = Math.hypot(rx, ry, rz) || 1;
    rx /= rl; ry /= rl; rz /= rl;
    const t = (planeZ - ro[2]) / (Math.abs(rz) < 0.01 ? -0.01 : rz);
    return {
      x: Math.max(-0.95, Math.min(0.95, ro[0] + rx * t)),
      y: Math.max(-0.48, Math.min(0.48, ro[1] + ry * t))
    };
  }

  function projectWorldToScreen(wx, wy, wz) {
    const { ro, cw, cu, cv, fov, aspect } = getCameraBasis();
    const dx = wx - ro[0], dy = wy - ro[1], dz = wz - ro[2];
    const pz = dx * cw[0] + dy * cw[1] + dz * cw[2];
    if (pz <= 0.15) return null;
    const uvx = ((dx * cu[0] + dy * cu[1] + dz * cu[2]) * fov) / pz;
    const uvy = ((dx * cv[0] + dy * cv[1] + dz * cv[2]) * fov) / pz;
    return {
      x: (uvx / aspect + 0.5) * window.innerWidth,
      y: (0.5 - uvy) * window.innerHeight
    };
  }

  function render(elapsed) {
    targetsBuf.fill(0);
    metaBuf.fill(0);
    for (let i = 0; i < Math.min(10, G.targets.length); i++) {
      const tg = G.targets[i];
      const dz = Math.abs(tg.z - 0.85);
      const strikeFlash = dz < 1.35 ? (1.0 - dz / 1.35) : 0.0;
      targetsBuf[i * 4 + 0] = tg.x;
      targetsBuf[i * 4 + 1] = tg.y;
      targetsBuf[i * 4 + 2] = tg.z;
      targetsBuf[i * 4 + 3] = tg.type;
      metaBuf[i * 4 + 0] = tg.scale;
      metaBuf[i * 4 + 1] = strikeFlash;
      metaBuf[i * 4 + 2] = tg.holdLen || 0.0;
      metaBuf[i * 4 + 3] = (tg.row !== undefined) ? tg.row : 1.0;
    }

    const headCount = getHeadCount();
    const occupied = getOccupiedHeadCols();
    headMaskBuf.fill(0);
    occupied.forEach(c => { if (c >= 0 && c < 3) headMaskBuf[c] = 1; });
    for (let i = 0; i < 3; i++) {
      const hp = G.extraHeadPos[i] || G.headPos;
      headsBuf[i * 3 + 0] = hp[0];
      headsBuf[i * 3 + 1] = hp[1];
      headsBuf[i * 3 + 2] = hp[2];
      jawsBuf[i] = G.jawAngles[i] || G.jawAngle;
    }

    const envInt = G.envMode === 'construct' ? 1 : 0;
    const feverVal = G.feverActive ? 1.0 : 0.0;

    gl.bindVertexArray(vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(rmProg);
    gl.uniform2f(rmU.uRes, canvas.width, canvas.height);
    gl.uniform1f(rmU.uTime, elapsed);
    gl.uniform1i(rmU.uMode, G.mode);
    gl.uniform1i(rmU.uEnvMode, envInt);
    gl.uniform1f(rmU.uFever, feverVal);
    gl.uniform3fv(rmU.uHeadPos, G.headPos);
    gl.uniform2fv(rmU.uHeadRot, G.headRot);
    gl.uniform1f(rmU.uJawAngle, G.jawAngle);
    gl.uniform1i(rmU.uHeadCount, headCount);
    gl.uniform1i(rmU.uPrimeHead, G.primeHead);
    gl.uniform3fv(rmU.uHeads, headsBuf);
    gl.uniform1fv(rmU.uJaws, jawsBuf);
    gl.uniform1iv(rmU.uHeadMask, headMaskBuf);
    gl.uniform1f(rmU.uBeatPulse, G.beatPulse);
    gl.uniform1f(rmU.uShockTime, G.shockTime);
    gl.uniform1f(rmU.uBiteCam, G.biteCam);
    gl.uniform3fv(rmU.uHandL, G.handLPos);
    gl.uniform3fv(rmU.uHandR, G.handRPos);
    gl.uniform1f(rmU.uSlapFlash, Math.min(1.0, Math.max(G.slapTimerL, G.slapTimerR) * 6.0));
    gl.uniform1f(rmU.uHandCurl, G.handCurl);
    gl.uniform1f(rmU.uHandTilt, G.handTilt);
    gl.uniform1i(rmU.uHasHands, META.equippedArtifacts.phalanges ? 1 : 0);
    gl.uniform1i(rmU.uHasRibRing, G.runUpgrades.ribring ? 1 : 0);
    gl.uniform1i(rmU.uCosShades, META.equippedCosmetics.shades ? 1 : 0);
    gl.uniform1i(rmU.uCosHalo, META.equippedCosmetics.halo ? 1 : 0);
    gl.uniform1i(rmU.uCosHorns, META.equippedCosmetics.horns ? 1 : 0);
    gl.uniform1i(rmU.uCosGrillz, META.equippedCosmetics.grillz ? 1 : 0);
    const activeChar = getActiveCharacter();
    const ct = activeChar.tint || [0.0, 0.96, 1.0];
    gl.uniform3f(rmU.uCharTint, ct[0], ct[1], ct[2]);
    gl.uniform1i(rmU.uCharModel, getActiveCharacterModelIndex());
    gl.uniform1i(rmU.uCompanionId, getActiveCompanion().modelId || 0);
    const loveHex = (getChapterIdol(G.activeChapter).accent || '#ff4da6').replace('#', '');
    const lNum = parseInt(loveHex.length === 6 ? loveHex : 'ff4da6', 16);
    gl.uniform3f(rmU.uLoveColor, ((lNum >> 16) & 255) / 255, ((lNum >> 8) & 255) / 255, (lNum & 255) / 255);
    gl.uniform4fv(rmU.uTargets, targetsBuf);
    gl.uniform4fv(rmU.uTargetMeta, metaBuf);
    gl.uniform1i(rmU.uBossActive, G.bossActive ? 1 : 0);
    gl.uniform3fv(rmU.uBossPos, G.bossPos);
    gl.uniform3fv(rmU.uBossHandL, G.bossHandL);
    gl.uniform3fv(rmU.uBossHandR, G.bossHandR);
    gl.uniform1f(rmU.uBossFlash, G.bossFlash);
    gl.uniform1f(rmU.uBossPhase2, G.bossPhase2 ? 1.0 : 0.0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(postProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sceneTex);
    gl.uniform1i(postU.uScene, 0);
    gl.uniform2f(postU.uRes, canvas.width, canvas.height);
    gl.uniform1f(postU.uTime, elapsed);
    gl.uniform1f(postU.uGlitch, G.glitch);
    gl.uniform1f(postU.uBeatPulse, G.beatPulse);
    gl.uniform1f(postU.uDamageFlash, G.damageFlash);
    gl.uniform1i(postU.uMode, G.mode);
    gl.uniform1i(postU.uEnvMode, envInt);
    gl.uniform1f(postU.uFever, feverVal);
    gl.uniform2f(postU.uShake, G.shakeX, G.shakeY);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return {
    cycleResolution,
    projectCursorToStrikePlane,
    projectWorldToScreen,
    render
  };
}