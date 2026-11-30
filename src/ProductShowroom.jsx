import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const cleanName = (value = "") => String(value).toLowerCase().replace(/[\u200B-\u200F\uFEFF]/g, "");

function addMesh(group, geometry, material, position = [0, 0, 0], scale = [1, 1, 1]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function makeLeaf(group, position, rotation = 0, color = "#4b9b50", scale = 1) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.35, 0.52, 0.95, 0.52, 1.2, 0);
  shape.bezierCurveTo(0.88, -0.36, 0.32, -0.36, 0, 0);
  const leaf = addMesh(
    group,
    new THREE.ShapeGeometry(shape, 16),
    new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.78 }),
    position,
    [scale, scale, scale],
  );
  leaf.rotation.z = rotation;
  return leaf;
}

function createVegetableModel(product, group) {
  const name = cleanName(product.name);
  const green = new THREE.MeshStandardMaterial({ color: "#3f873e", roughness: 0.8 });
  const stem = new THREE.MeshStandardMaterial({ color: "#47783c", roughness: 0.9 });
  const leaf = new THREE.MeshStandardMaterial({ color: "#438d45", roughness: 0.82, side: THREE.DoubleSide });
  const tomato = new THREE.MeshStandardMaterial({ color: "#d94732", roughness: 0.55 });
  const potato = new THREE.MeshStandardMaterial({ color: "#a87945", roughness: 0.95 });
  const chili = new THREE.MeshStandardMaterial({ color: "#238344", roughness: 0.6 });

  if (/লাউ|bottle.?gourd|gourd/.test(name)) {
    const points = [
      new THREE.Vector2(0.02, -1.2), new THREE.Vector2(0.36, -1.05),
      new THREE.Vector2(0.48, -0.58), new THREE.Vector2(0.39, -0.08),
      new THREE.Vector2(0.31, 0.42), new THREE.Vector2(0.38, 0.92),
      new THREE.Vector2(0.22, 1.22), new THREE.Vector2(0.02, 1.28),
    ];
    addMesh(group, new THREE.LatheGeometry(points, 48), new THREE.MeshStandardMaterial({ color: "#83a94e", roughness: 0.72 }), [0, 0.2, 0], [1, 1, 0.9]);
    addMesh(group, new THREE.CylinderGeometry(0.035, 0.05, 0.3, 12), stem, [0, 1.55, 0]);
    makeLeaf(group, [-0.75, 1.2, 0.02], 2.7, "#3d8845", 0.9);
    makeLeaf(group, [0.65, 1.35, 0.02], 0.25, "#4d9a4b", 0.85);
    makeLeaf(group, [-0.9, -0.1, 0.05], 3.4, "#2f783d", 0.7);
  } else if (/মরিচ|chilli|chili|pepper/.test(name)) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.05, 1.05, 0), new THREE.Vector3(0.3, 0.65, 0.05),
      new THREE.Vector3(0.24, 0.05, 0.12), new THREE.Vector3(-0.08, -0.55, 0.08),
      new THREE.Vector3(-0.18, -1.0, 0.02),
    ]);
    const pepper = addMesh(group, new THREE.TubeGeometry(curve, 36, 0.16, 12, false), chili);
    pepper.scale.set(0.72, 1.05, 0.72);
    addMesh(group, new THREE.CylinderGeometry(0.025, 0.04, 0.22, 10), stem, [-0.05, 1.13, 0]);
    makeLeaf(group, [-0.65, 0.9, 0], 2.7, "#3c9147", 0.8);
    makeLeaf(group, [0.55, 0.65, 0], 0.2, "#4d9d4e", 0.7);
    makeLeaf(group, [0.65, -0.05, 0], -0.3, "#367d3d", 0.65);
    makeLeaf(group, [-0.7, -0.35, 0], 3.1, "#4c9847", 0.72);
  } else if (/আলু|potato/.test(name)) {
    addMesh(group, new THREE.SphereGeometry(0.82, 32, 24), potato, [0, -0.28, 0], [1.15, 0.72, 0.82]);
    addMesh(group, new THREE.SphereGeometry(0.53, 24, 20), potato, [0.62, -0.5, 0.3], [1.05, 0.75, 0.8]);
    addMesh(group, new THREE.CylinderGeometry(0.045, 0.06, 0.85, 8), stem, [0, 0.72, 0]);
    makeLeaf(group, [-0.72, 1.1, 0], 2.6, "#398346", 0.82);
    makeLeaf(group, [0.65, 1.28, 0], 0.4, "#4c9a4c", 0.85);
    makeLeaf(group, [0.02, 1.6, 0], 1.55, "#32783c", 0.72);
    makeLeaf(group, [-0.72, 0.35, 0], 3.2, "#4c9847", 0.58);
  } else if (/টমেটো|tomato/.test(name)) {
    addMesh(group, new THREE.SphereGeometry(0.88, 40, 32), tomato, [0, -0.12, 0], [1.05, 0.9, 0.98]);
    addMesh(group, new THREE.ConeGeometry(0.22, 0.34, 7), green, [0, 0.82, 0]);
    for (let i = 0; i < 5; i += 1) {
      const angle = (Math.PI * 2 * i) / 5;
      const sepal = makeLeaf(group, [Math.cos(angle) * 0.2, 0.77, Math.sin(angle) * 0.2], angle, "#3d8740", 0.34);
      sepal.rotation.x = -0.35;
    }
    addMesh(group, new THREE.CylinderGeometry(0.035, 0.045, 0.42, 9), stem, [0, 1.08, 0]);
    makeLeaf(group, [-0.8, 1.1, 0], 2.8, "#438e46", 0.72);
    makeLeaf(group, [0.78, 0.95, 0], 0.3, "#4c9c4c", 0.7);
  } else {
    const color = /পেঁয়াজ|পেঁয়াজ|onion/.test(name) ? "#b87b57" : /আদা|ginger/.test(name) ? "#c59a59" : /রসুন|garlic/.test(name) ? "#e9e1cf" : "#719a50";
    addMesh(group, new THREE.SphereGeometry(0.8, 32, 24), new THREE.MeshStandardMaterial({ color, roughness: 0.86 }), [0, 0, 0], [1.05, 0.82, 0.9]);
    addMesh(group, new THREE.CylinderGeometry(0.035, 0.05, 0.42, 9), stem, [0, 0.82, 0]);
    makeLeaf(group, [-0.68, 1.0, 0], 2.7, "#47894a", 0.75);
    makeLeaf(group, [0.62, 1.05, 0], 0.35, "#4e994b", 0.72);
  }
}

function createRiceModel(group) {
  const glass = new THREE.MeshPhysicalMaterial({ color: "#d9ece0", transparent: true, opacity: 0.34, roughness: 0.12, metalness: 0, transmission: 0.25 });
  const points = [
    new THREE.Vector2(0.42, -1.05), new THREE.Vector2(0.55, -0.92),
    new THREE.Vector2(0.63, 0.52), new THREE.Vector2(0.55, 0.72),
    new THREE.Vector2(0.5, 0.8), new THREE.Vector2(0.5, 0.88),
  ];
  addMesh(group, new THREE.LatheGeometry(points, 48), glass, [0, 0.05, 0]);
  const riceMaterial = new THREE.MeshStandardMaterial({ color: "#f2ead5", roughness: 0.9 });
  for (let i = 0; i < 115; i += 1) {
    const angle = i * 2.399;
    const radius = 0.49 * Math.sqrt((i + 0.5) / 115);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = 0.34 + ((i * 17) % 13) * 0.022;
    addMesh(group, new THREE.SphereGeometry(0.045, 7, 5), riceMaterial, [x, y, z], [1.6, 0.55, 0.55]).rotation.z = angle;
  }
  addMesh(group, new THREE.TorusGeometry(0.52, 0.045, 10, 48), new THREE.MeshStandardMaterial({ color: "#d5e5dc", roughness: 0.25 }), [0, 0.92, 0]);
}

function createPackModel(product, group, scene) {
  const name = cleanName(product.name);
  const isBottle = /তেল|oil|শ্যাম্পু|shampoo|লিকুইড|liquid|বোতল/.test(name);
  const isSoap = /সাবান|soap/.test(name);
  const baseColor = isSoap ? "#f2e8dc" : /ডিটারজেন্ট|detergent|ওয়াশ|wash/.test(name) ? "#e8edf8" : "#f3f5ef";
  const side = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.62 });
  const top = new THREE.MeshStandardMaterial({ color: "#dce8df", roughness: 0.65 });
  const front = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.72 });
  if (isBottle) {
    addMesh(group, new THREE.CylinderGeometry(0.62, 0.72, 2.25, 48), new THREE.MeshPhysicalMaterial({ color: "#d7e7a8", roughness: 0.22, metalness: 0.02, transparent: true, opacity: 0.92 }), [0, -0.1, 0]);
    addMesh(group, new THREE.CylinderGeometry(0.25, 0.32, 0.38, 32), side, [0, 1.22, 0]);
    addMesh(group, new THREE.CylinderGeometry(0.28, 0.28, 0.2, 32), new THREE.MeshStandardMaterial({ color: "#247a48", roughness: 0.4 }), [0, 1.52, 0]);
    addMesh(group, new THREE.PlaneGeometry(1.05, 0.88), front, [0, -0.08, 0.715]);
  } else {
    const width = isSoap ? 1.85 : 2.05;
    const height = isSoap ? 1.05 : 2.55;
    const depth = isSoap ? 0.72 : 0.52;
    const materials = [side, side, top, top, front, side];
    addMesh(group, new THREE.BoxGeometry(width, height, depth), materials, [0, 0, 0]);
    addMesh(group, new THREE.BoxGeometry(width * 0.93, 0.055, depth * 1.02), top, [0, height / 2 + 0.02, 0]);
  }

  if (product.image_url) {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(
      product.image_url,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        front.map = texture;
        front.color.set("#ffffff");
        front.needsUpdate = true;
        scene.userData.textures.push(texture);
      },
      undefined,
      () => {},
    );
  } else {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#f7fbf7";
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = "#087f45";
      ctx.font = "bold 48px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(product.name || "BazarBondhu").slice(0, 14), 256, 256);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      front.map = texture;
      front.needsUpdate = true;
      scene.userData.textures.push(texture);
    }
  }
}

function buildProductModel(product, scene) {
  const group = new THREE.Group();
  group.position.y = -0.08;
  const name = cleanName(product.name);
  if (/চাল|rice|ডাল|lentil|মসুর|মুগ|ছোলা|বুট/.test(name)) createRiceModel(group);
  else if (/লাউ|মরিচ|মরীচ|আলু|টমেটো|পেঁয়াজ|পেঁয়াজ|আদা|রসুন|সবজি|শাক|বেগুন|ঢেঁড়স|কুমড়া|কুমড়া|শসা|ধনেপাতা|কাঁচা/.test(name)) createVegetableModel(product, group);
  else createPackModel(product, group, scene);
  return group;
}

export default function ProductShowroom({ products = [], onOpenProduct }) {
  const canvasHost = useRef(null);
  const sceneState = useRef(null);
  const gesture = useRef({ pointers: new Map(), startX: 0, startY: 0, lastX: 0, lastY: 0, startTime: 0, moved: false, pinchDistance: 0 });
  const visibleProducts = useMemo(
    () => products.filter((product) => product && product.is_active !== false && Number(product.stock) > 0),
    [products],
  );
  const [index, setIndex] = useState(0);
  const currentProduct = visibleProducts.length ? visibleProducts[index % visibleProducts.length] : null;

  useEffect(() => {
    setIndex(0);
  }, [visibleProducts.length]);

  useEffect(() => {
    const host = canvasHost.current;
    if (!host || !currentProduct) return undefined;
    let renderer;
    let frame = 0;
    let observer;
    let model;
    let disposed = false;
    const scene = new THREE.Scene();
    scene.userData.textures = [];
    const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 100);
    camera.position.set(0, 0.15, 7.2);
    camera.lookAt(0, 0, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc9d9ca, 2.1));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
    keyLight.position.set(-3, 5, 6);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xe7f5e9, 1.25);
    fillLight.position.set(4, 1, -4);
    scene.add(fillLight);
    const rimLight = new THREE.PointLight(0xc9f0d3, 0.9, 16);
    rimLight.position.set(0, 2, -3);
    scene.add(rimLight);
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(1.55, 64),
      new THREE.MeshBasicMaterial({ color: "#51775c", transparent: true, opacity: 0.12, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -1.55;
    shadow.scale.set(1.15, 0.42, 1);
    scene.add(shadow);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.72, 0.012, 8, 100),
      new THREE.MeshBasicMaterial({ color: "#b6d9bd", transparent: true, opacity: 0.55 }),
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = -1.5;
    scene.add(halo);
    model = buildProductModel(currentProduct, scene);
    scene.add(model);

    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
      renderer.setClearColor(0xffffff, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      host.replaceChildren(renderer.domElement);
      renderer.domElement.setAttribute("aria-label", currentProduct.name + " 3D মডেল; আঙুল দিয়ে ঘোরান, ট্যাপ করলে পণ্য দেখুন");
      renderer.domElement.setAttribute("role", "img");
      const resize = () => {
        if (!renderer || disposed) return;
        const width = Math.max(host.clientWidth, 1);
        const height = Math.max(host.clientHeight, 1);
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      };
      observer = new ResizeObserver(resize);
      observer.observe(host);
      resize();
      const render = () => {
        if (disposed) return;
        renderer.render(scene, camera);
        frame = window.requestAnimationFrame(render);
      };
      render();
      sceneState.current = { scene, camera, renderer, model };
    } catch {
      host.dataset.webglUnavailable = "true";
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      scene.userData.textures.forEach((texture) => texture.dispose());
      sceneState.current = null;
    };
  }, [currentProduct]);

  const goTo = (direction) => {
    if (!visibleProducts.length) return;
    setIndex((value) => (value + direction + visibleProducts.length) % visibleProducts.length);
  };

  const handlePointerDown = (event) => {
    const state = gesture.current;
    state.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    state.startX = event.clientX;
    state.startY = event.clientY;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    state.startTime = performance.now();
    state.moved = false;
    if (state.pointers.size === 2) {
      const points = [...state.pointers.values()];
      state.pinchDistance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
    }
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event) => {
    const state = gesture.current;
    if (!state.pointers.has(event.pointerId)) return;
    const previous = state.pointers.get(event.pointerId);
    state.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (state.pointers.size >= 2 && sceneState.current) {
      const points = [...state.pointers.values()];
      const distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      if (state.pinchDistance > 0) {
        const delta = state.pinchDistance - distance;
        sceneState.current.camera.position.z = THREE.MathUtils.clamp(sceneState.current.camera.position.z + delta * 0.012, 4.1, 10);
      }
      state.pinchDistance = distance;
      state.moved = true;
      return;
    }
    const dx = event.clientX - previous.x;
    const dy = event.clientY - previous.y;
    if (Math.abs(event.clientX - state.startX) + Math.abs(event.clientY - state.startY) > 5) state.moved = true;
    if (sceneState.current) {
      sceneState.current.model.rotation.y += dx * 0.012;
      sceneState.current.model.rotation.x = THREE.MathUtils.clamp(sceneState.current.model.rotation.x + dy * 0.009, -0.85, 0.85);
    }
    state.lastX = event.clientX;
    state.lastY = event.clientY;
  };

  const handlePointerUp = (event) => {
    const state = gesture.current;
    const wasTwoFinger = state.pointers.size > 1;
    state.pointers.delete(event.pointerId);
    if (wasTwoFinger) return;
    const dx = event.clientX - state.startX;
    const elapsed = Math.max(performance.now() - state.startTime, 1);
    if (!state.moved) {
      onOpenProduct?.(currentProduct);
    } else if (Math.abs(dx) > 105 && elapsed < 420) {
      goTo(dx < 0 ? 1 : -1);
    }
  };

  const handleWheel = (event) => {
    if (!sceneState.current) return;
    sceneState.current.camera.position.z = THREE.MathUtils.clamp(
      sceneState.current.camera.position.z + event.deltaY * 0.004,
      4.1,
      10,
    );
  };

  if (!currentProduct) {
    return <main className="bb-3d-showroom bb-3d-showroom-empty" aria-label="3D পণ্য গ্যালারি"><span>🧺</span></main>;
  }

  return (
    <main className="bb-3d-showroom" aria-label="BazarBondhu 3D পণ্য গ্যালারি">
      <div className="bb-3d-stage">
        <div className="bb-3d-stage-glow" aria-hidden="true" />
        <div
          ref={canvasHost}
          className="bb-3d-canvas-host"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          onContextMenu={(event) => event.preventDefault()}
          role="presentation"
        >
          {currentProduct.image_url && <img className="bb-3d-fallback-image" src={currentProduct.image_url} alt="" />}
        </div>
        <button type="button" className="bb-3d-arrow bb-3d-arrow-prev" onClick={() => goTo(-1)} aria-label="আগের পণ্য">‹</button>
        <button type="button" className="bb-3d-arrow bb-3d-arrow-next" onClick={() => goTo(1)} aria-label="পরের পণ্য">›</button>
        <div className="bb-3d-product-count" aria-live="polite">
          {index + 1} / {visibleProducts.length}
        </div>
        <div className="bb-3d-dots" aria-hidden="true">
          {Array.from({ length: Math.min(visibleProducts.length, 7) }, (_, dotIndex) => {
            const start = Math.max(0, Math.min(visibleProducts.length - 7, index - 3));
            const actualIndex = start + dotIndex;
            return <span key={actualIndex} className={actualIndex === index ? "is-active" : ""} />;
          })}
        </div>
      </div>
    </main>
  );
}
