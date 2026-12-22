import { T, scene } from "./core.js";
import { GLTFLoader } from "./vendor/GLTFLoader.js";
import { groundMaterial } from "./terrain.js";
import { dry, plow } from "./field.js";
import { asphaltMaterial, gravelMaterial } from "./countryside.js";

const loader = new GLTFLoader();
const cache = new Map();
const textures = new T.TextureLoader();

function useTexture(material, url, { roughness = 0.8, repeat = 8 } = {}) {
  textures.load(url, (texture) => {
    texture.colorSpace = T.SRGBColorSpace;
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.repeat.set(repeat, repeat);
    material.map = texture;
    material.roughness = roughness;
    material.needsUpdate = true;
  });
}

function prepare(root, target = 1) {
  const bounds = new T.Box3().setFromObject(root);
  const size = bounds.getSize(new T.Vector3());
  const largest = Math.max(size.x, size.y, size.z) || 1;
  root.scale.multiplyScalar(target / largest);
  const after = new T.Box3().setFromObject(root);
  root.position.y -= after.min.y;
  root.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = true;
    node.receiveShadow = true;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    materials.forEach((material) => {
      if (!material) return;
      material.envMapIntensity = material.metalness > 0.2 ? 1.25 : 0.7;
      if (material.roughness === undefined) material.roughness = 0.8;
      if (material.metalness === undefined) material.metalness = 0;
    });
    const name = (node.name || "").toLowerCase();
    if (/wheel|tire|tyre|rueda|front|rear/.test(name)) node.userData.vehicleWheel = true;
  });
  return root;
}

export function loadModel(url, { target = 1 } = {}) {
  if (cache.has(url)) return cache.get(url).then((root) => root.clone(true));
  const pending = new Promise((resolve, reject) => {
    loader.load(url, (gltf) => resolve(prepare(gltf.scene, target)), undefined, reject);
  });
  cache.set(url, pending);
  return pending.then((root) => root.clone(true));
}

export async function loadWorldAssets() {
  useTexture(groundMaterial, "./textures/grass_ground.jpg", { repeat: 10, roughness: 0.96 });
  useTexture(dry, "./textures/grass_ground.jpg", { repeat: 4, roughness: 0.92 });
  useTexture(plow, "./textures/aerial_mud_1.jpg", { repeat: 5, roughness: 0.62 });
  useTexture(asphaltMaterial, "./textures/asphalt_01.jpg", { repeat: 12, roughness: 0.82 });
  useTexture(gravelMaterial, "./textures/stony_dirt_path.jpg", { repeat: 12, roughness: 0.9 });
  const mounts = [
    ["./models/boulder_01/boulder_01_1k.gltf", [44, 0, -39], 3.6],
    ["./models/boulder_01/boulder_01_1k.gltf", [-43, 0, 42], 2.8],
    ["./models/modular_chainlink_fence/modular_chainlink_fence_1k.gltf", [-44, 0, -8], 7],
    ["./models/covered_car/covered_car_1k.gltf", [43, 0, -47], 4.2],
  ];
  document.documentElement.dataset.assets = "loading";
  const loaded = await Promise.allSettled(
    mounts.map(async ([url, position, target]) => {
      const root = await Promise.race([
        loadModel(url, { target }),
        new Promise((_, reject) => setTimeout(() => reject(Error("asset timeout")), 20000)),
      ]);
      root.position.set(...position);
      root.rotation.y = (position[0] < 0 ? Math.PI / 2 : -Math.PI / 2);
      scene.add(root);
      return root;
    }),
  );
  document.documentElement.dataset.assets = loaded.some((item) => item.status === "fulfilled") ? "ready" : "fallback";
  return loaded;
}
