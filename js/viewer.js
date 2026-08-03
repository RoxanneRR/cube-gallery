import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';

// 共享 3D 查看器
// create(canvas, { autoRotate, background }) -> viewer
// viewer.setPuzzle(buildFn) 换一个魔方；setAutoRotate(on)；resetCamera()；dispose()
export function create(canvas, { autoRotate = true, background = 0x101014 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.autoRotate = autoRotate;
  controls.autoRotateSpeed = 2.0;

  // 灯光
  scene.add(new THREE.HemisphereLight(0xffffff, 0x40404a, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.0);
  key.position.set(4, 6, 5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.4);
  fill.position.set(-4, -1, -3);
  scene.add(fill);

  const root = new THREE.Group();
  scene.add(root);
  let puzzleController = null;
  const clock = new THREE.Clock();

  function resize() {
    const w = canvas.clientWidth || canvas.parentElement.clientWidth;
    const h = canvas.clientHeight || canvas.parentElement.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function fitCamera() {
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3()).length() || 1;
    const center = box.getCenter(new THREE.Vector3());
    root.position.sub(center);
    // 相机距离按包围球适配：物体直径占画面垂直方向约 90%
    const radius = size / 2;
    const dist = radius / (0.90 * Math.tan(THREE.MathUtils.degToRad(20)));
    camera.position.set(dist * 0.6, dist * 0.4, dist);
    camera.lookAt(0, 0, 0);
    controls.target.set(0, 0, 0);
    controls.update();
  }

  function setPuzzle(buildFn) {
    clearRoot();
    const built = buildFn();
    puzzleController = built && built.object3D ? built : null;
    root.add(puzzleController ? puzzleController.object3D : built);
    fitCamera();
    return puzzleController;
  }

  function clearRoot() {
    if (puzzleController && puzzleController.dispose) puzzleController.dispose();
    puzzleController = null;
    for (const child of [...root.children]) {
      root.remove(child);
      child.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
      });
    }
  }

  function setAutoRotate(on) {
    controls.autoRotate = on;
  }

  function resetCamera() {
    fitCamera();
  }

  function dispose() {
    cancelAnimationFrame(raf);
    controls.dispose();
    clearRoot();
    renderer.dispose();
  }

  function animate() {
    raf = requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);
    if (puzzleController && puzzleController.update) puzzleController.update(delta);
    controls.update();
    resize();
    renderer.render(scene, camera);
  }
  let raf = requestAnimationFrame(animate);

  return { setPuzzle, getPuzzleController: () => puzzleController, setAutoRotate, resetCamera, dispose, resize };
}
