// v35 · Camera AR for iPhone and iPad. Safari has no WebXR, so this stands in for an XR session: the rear camera is
// the background, the gyroscope turns the view, a finger is the pointer. It follows turning only, not walking.
export const isAppleTouch = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

// vertical field of view of what is on screen when the video covers it; iPhone main camera ≈ 67° on the video's long side
export function coverFov(videoW, videoH, screenW, screenH, longFov = 67) {
  const long = Math.max(videoW, videoH), k = Math.max(screenW / videoW, screenH / videoH), f = long / 2 / Math.tan(longFov * Math.PI / 360);
  return 2 * Math.atan(screenH / k / 2 / f) * 180 / Math.PI;
}

// DeviceOrientation angles (degrees) → camera quaternion
export function orientQuat(THREE, alpha, beta, gamma, screenAngle, out) {
  const r = Math.PI / 180;
  out.setFromEuler(new THREE.Euler(beta * r, alpha * r, -gamma * r, 'YXZ'));
  out.multiply(new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2)); // the camera looks out of the back of the phone
  return out.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -screenAngle * r));
}

// call straight from a tap: iOS only grants motion access inside one
export async function openCameraAR(THREE, ui) {
  const D = window.DeviceOrientationEvent;
  const motion = D && D.requestPermission ? D.requestPermission().catch(() => 'denied') : Promise.resolve('granted');
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
  const video = document.createElement('video');
  video.id = 'cam-ar'; video.muted = true; video.playsInline = true; video.setAttribute('playsinline', ''); video.srcObject = stream;
  document.body.appendChild(video); document.body.classList.add('camar');
  await video.play().catch(() => {});
  const turns = (await motion) === 'granted';

  const camera = new THREE.PerspectiveCamera(60, 1, 0.01, 100), on = {}, ray = new THREE.Raycaster(), quat = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, -1);
  const emit = (type, e = {}) => (on[type] || []).forEach((f) => f(e));
  let raf = 0, ready, seen = false, id = null, x = 0, y = 0, x0 = 0, y0 = 0, moved = false, ended = false, step = null;
  const firstTurn = new Promise((r) => { ready = r; setTimeout(r, turns ? 1500 : 0); });
  const turn = (e) => { if (e.beta == null) return; orientQuat(THREE, e.alpha || 0, e.beta, e.gamma || 0, screen.orientation?.angle ?? window.orientation ?? 0, camera.quaternion); camera.updateMatrixWorld(); if (!seen) { seen = true; ready(); } };
  addEventListener('deviceorientation', turn);
  const source = { targetRaySpace: {} };
  const frame = {
    getHitTestResults: () => [],
    getPose: () => {
      camera.updateMatrixWorld(); ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera);
      quat.setFromUnitVectors(Z, ray.ray.direction);
      return { transform: { position: ray.ray.origin, orientation: quat } };
    },
  };
  const onBar = (e) => e.target.closest && e.target.closest('.ar-bar');
  const down = (e) => { if (id !== null || onBar(e)) return; e.preventDefault(); id = e.pointerId; x = x0 = e.clientX; y = y0 = e.clientY; moved = false; try { ui.setPointerCapture(id); } catch (_) {} emit('selectstart', { inputSource: source }); };
  const move = (e) => { if (e.pointerId !== id) return; e.preventDefault(); x = e.clientX; y = e.clientY; if (Math.hypot(x - x0, y - y0) > 8) moved = true; step?.(performance.now(), frame); };
  const up = (e) => { if (e.pointerId !== id) return; step?.(performance.now(), frame); id = null; emit('selectend'); if (!moved && e.type === 'pointerup') emit('select'); };
  const handlers = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]];
  for (const [t, f] of handlers) ui.addEventListener(t, f);
  const wake = () => { if (!document.hidden) video.play().catch(() => {}); };
  document.addEventListener('visibilitychange', wake);

  const session = {
    addEventListener: (type, f) => (on[type] ||= []).push(f),
    end: async () => {
      if (ended) return; ended = true; cancelAnimationFrame(raf); step = null;
      removeEventListener('deviceorientation', turn); document.removeEventListener('visibilitychange', wake);
      for (const [t, f] of handlers) ui.removeEventListener(t, f);
      stream.getTracks().forEach((t) => t.stop()); video.remove(); document.body.classList.remove('camar');
      emit('end');
    },
  };
  return {
    session, camera, turns, firstTurn,
    loop: (fn) => {
      step = fn;
      const tick = (t) => {
        if (ended) return;
        const aspect = innerWidth / innerHeight, fov = video.videoWidth ? coverFov(video.videoWidth, video.videoHeight, innerWidth, innerHeight) : 60;
        if (Math.abs(camera.aspect - aspect) > 1e-3 || Math.abs(camera.fov - fov) > 0.1) { camera.aspect = aspect; camera.fov = fov; camera.updateProjectionMatrix(); }
        fn(t, frame); raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    },
  };
}
