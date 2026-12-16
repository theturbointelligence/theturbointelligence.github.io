"use client";

import { useEffect, useRef, useState } from "react";

type Props = { model: string; still: string; alt: string; label: string };
type State = "still" | "loading" | "ready" | "no-webgl" | "failed";

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * A real machine from ATX in 3D (atx-website-plan.md WSD20). The still shows until the visitor asks for the 3D view,
 * so nothing heavy loads with the page; then three.js and the model load, the machine turns under the pointer and a
 * slider sections it through its axis. With no WebGL the still stays, and says why.
 */
export function MachineViewerClient({ model, still, alt, label }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const cut = useRef<(f: number) => void>(() => {});
  const [state, setState] = useState<State>("still");
  const [section, setSection] = useState(100);
  // The scene's life follows the visitor's click, not the loading state, which changes as it loads.
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!started) return;
    let disposed = false;
    let stop = () => {};
    (async () => {
      const THREE = await import("three");
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
      const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
      const el = box.current;
      if (disposed || !el) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h);
      renderer.localClippingEnabled = true;
      el.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 10000);
      scene.add(new THREE.HemisphereLight(0xdfe9f5, 0x1e293b, 1.6));
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(1, 1.4, 1.2);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x4da3ff, 0.8);
      rim.position.set(-1.2, -0.4, -1);
      scene.add(rim);

      const gltf = await new GLTFLoader().loadAsync(model);
      if (disposed) return;
      const root = gltf.scene;
      // The section plane holds the machine's axis (z in ATX's export) and moves across it.
      const plane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
      root.traverse((o) => {
        const mesh = o as import("three").Mesh;
        if (!mesh.isMesh) return;
        mesh.material = new THREE.MeshStandardMaterial({
          color: 0xc3cad4,
          metalness: 0.35,
          roughness: 0.45,
          side: THREE.DoubleSide,
          clippingPlanes: [plane],
        });
      });
      // The axis (z in ATX's export) up the screen, then the machine centred on the origin as it now stands.
      root.rotation.x = Math.PI / 2; // on its back plate, the inlet up, as ATX presents a wheel
      scene.add(root);
      root.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(root);
      root.position.sub(bounds.getCenter(new THREE.Vector3()));
      root.updateMatrixWorld(true);
      const extent = bounds.getSize(new THREE.Vector3());
      const size = extent.length();
      const half = extent.x / 2;
      cut.current = (f: number) => {
        plane.constant = -half + 2 * half * f + 1e-3;
        renderer.render(scene, camera);
      };
      camera.position.set(size * 0.6, size * 0.5, size * 0.82);
      camera.lookAt(0, 0, 0);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.minDistance = size * 0.4;
      controls.maxDistance = size * 4;
      let frame = 0;
      const loop = () => {
        frame = requestAnimationFrame(loop);
        controls.update();
        renderer.render(scene, camera);
      };
      cut.current(1);
      loop();
      const resize = () => {
        const nw = el.clientWidth;
        const nh = el.clientHeight;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      };
      window.addEventListener("resize", resize);
      stop = () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", resize);
        controls.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
      setState("ready");
    })().catch(() => !disposed && setState("failed"));
    return () => {
      disposed = true;
      stop();
    };
  }, [started, model]);

  useEffect(() => {
    if (state === "ready") cut.current(section / 100);
  }, [section, state]);

  const start = () => {
    if (!hasWebGL()) return setState("no-webgl");
    setState("loading");
    setStarted(true);
  };
  const live = state === "loading" || state === "ready";

  return (
    <figure className="not-prose my-6" data-machine-viewer={state}>
      <div className="relative aspect-[16/10] overflow-hidden rounded-lg border border-line bg-viewer-bg">
        {!live || state === "loading" ? (
          // eslint-disable-next-line @next/next/no-img-element -- a static export serves the still as it is (WSD2)
          <img src={still} alt={alt} className="absolute inset-0 h-full w-full object-contain" loading="lazy" />
        ) : null}
        <div ref={box} className="absolute inset-0" aria-label={live ? alt : undefined} role={live ? "img" : undefined} />
        {state === "still" && (
          <button type="button" onClick={start} className="btn btn-primary absolute bottom-4 left-4">
            Turn it in 3D
          </button>
        )}
        {state === "loading" && (
          <span className="absolute bottom-4 left-4 rounded bg-navy/80 px-3 py-1.5 text-sm text-paper">Loading the model...</span>
        )}
      </div>
      <figcaption className="mt-3 flex flex-col gap-3 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <span>{label}</span>
        {state === "ready" && (
          <label className="flex items-center gap-3 text-slate">
            Section
            <input
              type="range"
              min={0}
              max={100}
              value={section}
              onChange={(e) => setSection(Number(e.target.value))}
              aria-label="Section the machine through its axis"
              className="w-40 accent-[var(--color-blue)]"
            />
          </label>
        )}
        {state === "no-webgl" && <span role="status">This browser has no WebGL, so the machine is shown as a picture.</span>}
        {state === "failed" && <span role="status">The 3D model could not be loaded, so the machine is shown as a picture.</span>}
      </figcaption>
    </figure>
  );
}
