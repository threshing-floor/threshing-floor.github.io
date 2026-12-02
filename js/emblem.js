/* Threshing Floor — WebGL hero
   Gold emblem (built in Blender → assets/emblem.glb) on a winnowing floor:
   chaff is carried away by the wind (scrolling faster = stronger wind), grain falls and stays. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const host = document.querySelector(".hero-canvas");
const hero = document.querySelector(".hero");
if (host && hero) init();

function init() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = matchMedia("(max-width: 700px)").matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) {
    return; // the static Blender render stays visible
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 8.4);

  // warm studio reflections: neutral room + tinted by the lights below
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.03).texture;

  const key = new THREE.DirectionalLight(0xffe2b8, 2.6); key.position.set(-3, 4, 5); scene.add(key);
  const rim = new THREE.PointLight(0xff6a1f, 60, 20, 1.6); rim.position.set(3, -1.5, -2.5); scene.add(rim);
  const top = new THREE.SpotLight(0xffd29a, 70, 20, 0.5, 0.7, 1.4); top.position.set(0, 7, 3); scene.add(top);
  scene.add(new THREE.AmbientLight(0x3a1a08, 0.6));

  const rig = new THREE.Group();     // scroll transforms
  const tilt = new THREE.Group();    // pointer tilt + idle sway
  rig.add(tilt); scene.add(rig);

  /* ---------- emblem ---------- */
  const goldCross = new THREE.MeshPhysicalMaterial({
    color: 0xf1b45c, metalness: 1, roughness: 0.24, clearcoat: 0.35, clearcoatRoughness: 0.25, envMapIntensity: 1.25,
  });
  const goldCrown = new THREE.MeshPhysicalMaterial({
    color: 0xe39a44, metalness: 1, roughness: 0.32, envMapIntensity: 1.1,
  });

  let emblem = null;
  new GLTFLoader().load(
    host.dataset.model,
    (gltf) => {
      emblem = gltf.scene;
      emblem.traverse((o) => {
        if (!o.isMesh) return;
        o.material = /crown/i.test(o.name) || /crown/i.test(o.material?.name || "") ? goldCrown : goldCross;
      });
      // normalise size (Blender exports ~2.1 units wide)
      const box = new THREE.Box3().setFromObject(emblem);
      const size = box.getSize(new THREE.Vector3());
      const c = box.getCenter(new THREE.Vector3());
      emblem.position.sub(c);
      const s = 2.15 / Math.max(size.x, size.y);
      const holder = new THREE.Group(); holder.scale.setScalar(s); holder.add(emblem);
      tilt.add(holder);
      hero.classList.add("gl-ready");
      intro();
    },
    undefined,
    () => { /* keep the static render */ }
  );

  /* ---------- winnowing particles ---------- */
  const W = 9, H = 6, D = 3;
  function makeField(count, kind) {
    const g = new THREE.BufferGeometry();
    const seed = new Float32Array(count * 4);
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
      pos.set([(Math.random() - 0.5) * W, (Math.random() - 0.5) * H, (Math.random() - 0.5) * D - 0.6], i * 3);
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("seed", new THREE.BufferAttribute(seed, 4));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 }, uWind: { value: 0 }, uGust: { value: 0 },
        uPR: { value: renderer.getPixelRatio() }, uSize: { value: kind === 0 ? 34 : 22 },
        uBox: { value: new THREE.Vector3(W, H, D) }, uKind: { value: kind }, uFade: { value: 1 },
      },
      vertexShader: /* glsl */ `
        attribute vec4 seed;
        uniform float uTime, uWind, uGust, uPR, uSize, uKind;
        uniform vec3 uBox;
        varying float vA; varying float vRot; varying float vKind;
        vec3 wrap(vec3 p){ return mod(p + uBox*0.5, uBox) - uBox*0.5; }
        void main(){
          vec3 p = position;
          float t = uTime;
          if (uKind < 0.5) {
            // chaff: light, carried by the wind, lifts and tumbles
            float lift = 0.12 + seed.y*0.25;
            p.x += uWind * (0.6 + seed.x*1.3);
            p.y += t*lift*0.35 + sin(t*0.6 + seed.z*6.28)*0.18 + uGust*seed.y*0.4;
            p.z += cos(t*0.45 + seed.w*6.28)*0.25;
          } else {
            // grain: heavy, falls straight, barely moved by wind
            p.y -= t*(0.16 + seed.y*0.22);
            p.x += uWind*0.06*seed.x + sin(t*0.8 + seed.z*6.28)*0.03;
          }
          p = wrap(p);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float sz = uSize * (0.35 + seed.w*0.9);
          gl_PointSize = sz * uPR / -mv.z;
          // fade near the box edges so wrap-around is invisible
          vec3 e = 1.0 - smoothstep(0.38, 0.5, abs(p) / uBox);
          vA = e.x*e.y*e.z * (0.35 + 0.65*seed.z);
          vRot = seed.x*6.28 + t*(seed.y-0.5)*2.0*(1.0-uKind);
          vKind = uKind;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uFade;
        varying float vA; varying float vRot; varying float vKind;
        void main(){
          vec2 q = gl_PointCoord - 0.5;
          float c = cos(vRot), s = sin(vRot);
          q = mat2(c,-s,s,c) * q;
          float a;
          vec3 col;
          if (vKind < 0.5) {
            // flake: thin sliver
            q.y *= 3.2;
            a = smoothstep(0.5, 0.15, length(q));
            col = vec3(1.0, 0.86, 0.62);
            a *= 0.55;
          } else {
            // grain: glowing seed
            float d = length(q * vec2(1.0, 1.5));
            a = smoothstep(0.5, 0.0, d);
            a = pow(a, 1.6);
            col = mix(vec3(1.0, 0.55, 0.18), vec3(1.0, 0.85, 0.5), a);
          }
          gl_FragColor = vec4(col, a * vA * uFade);
          if (gl_FragColor.a < 0.01) discard;
        }`,
    });
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false;
    return pts;
  }
  const chaff = makeField(small ? 700 : 1500, 0);
  const grain = makeField(small ? 160 : 320, 1);
  scene.add(chaff, grain);

  /* ---------- sizing ---------- */
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the emblem a sensible size on tall phones
    camera.position.z = w / h < 0.8 ? 14 : 8.4;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener("resize", resize);

  /* ---------- pointer ---------- */
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, speed: 0 };
  let lastPX = 0;
  addEventListener("pointermove", (e) => {
    ptr.tx = (e.clientX / innerWidth) * 2 - 1;
    ptr.ty = (e.clientY / innerHeight) * 2 - 1;
    ptr.speed = Math.min(Math.abs(e.clientX - lastPX), 80); lastPX = e.clientX;
  }, { passive: true });

  /* ---------- click / tap to winnow: a gust of wind + a turn of the emblem ---------- */
  let spinTarget = 0, spin = 0; // each click adds one full turn, so the emblem always lands facing front
  hero.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button, input, textarea, select")) return;
    window.TF = window.TF || {};
    window.TF.gust = (window.TF.gust || 0) + 7;
    if (!reduce) spinTarget += Math.PI * 2;
    hero.classList.add("winnowed");
  });

  /* ---------- intro ---------- */
  let introT = reduce ? 1 : 0;
  function intro() {
    if (reduce || !window.gsap) { introT = 1; return; }
    const o = { t: 0 };
    gsap.to(o, { t: 1, duration: 2.6, ease: "expo.out", delay: 0.6, onUpdate: () => (introT = o.t) });
  }

  /* ---------- loop ---------- */
  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(hero);

  const clock = new THREE.Clock();
  let windOffset = 0, gust = 0, t = 0;
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) { clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!reduce) t += dt;

    // wind: a constant breeze + scroll velocity + pointer sweeps
    const v = Math.abs(window.TF?.velocity || 0);
    const impulse = window.TF?.gust || 0;
    if (window.TF) window.TF.gust = impulse * 0.94;
    const target = 0.28 + Math.min(v * 0.22, 4.5) + ptr.speed * 0.01 + impulse;
    spin += (spinTarget - spin) * Math.min(1, dt * 3.2);
    gust += (target - gust) * 0.06;
    ptr.speed *= 0.9;
    if (!reduce) windOffset += gust * dt;

    for (const f of [chaff, grain]) {
      f.material.uniforms.uTime.value = t;
      f.material.uniforms.uWind.value = windOffset;
      f.material.uniforms.uGust.value = gust;
    }

    // scroll progress through the hero
    const r = hero.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / r.height));

    ptr.x += (ptr.tx - ptr.x) * 0.05;
    ptr.y += (ptr.ty - ptr.y) * 0.05;

    const ease = 1 - Math.pow(1 - introT, 3);
    tilt.rotation.y = ptr.x * 0.35 + Math.sin(t * 0.35) * 0.22 + (1 - ease) * -2.4 + spin;
    tilt.rotation.x = ptr.y * 0.22 + Math.sin(t * 0.27) * 0.05;
    tilt.position.y = Math.sin(t * 0.8) * 0.04;

    // composition: wide screens put the emblem right of the title; tall screens stack it above
    const isNarrow = camera.aspect < 0.8;
    const visW = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z * camera.aspect;
    const side = camera.aspect > 1.25 ? Math.min(visW * 0.21, 2.1) : 0;
    rig.position.x = side * (1 - p * 0.3);
    rig.position.y = (isNarrow ? 2.0 : side ? 0.28 : 0.55) + p * 1.6;
    rig.rotation.y = p * Math.PI * 0.9;
    rig.scale.setScalar((0.55 + 0.45 * ease) * (1 - p * 0.35));
    chaff.material.uniforms.uFade.value = 1 - p * 0.6;
    grain.material.uniforms.uFade.value = 1 - p * 0.4;

    rim.intensity = 50 + Math.sin(t * 1.3) * 10 + gust * 8;
    renderer.render(scene, camera);
  }
  frame();
}
