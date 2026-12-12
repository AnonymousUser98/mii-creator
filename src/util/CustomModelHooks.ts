import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { GLTF } from "three/examples/jsm/Addons.js";
import {
  getActiveBodyModelId,
  getActiveFaceModelId,
  getCustomModelObjectURL,
  isCustomHatType,
} from "./CustomModels";

/** Returns a blob URL for a custom hat, or null to use built-in. */
export async function loadCustomHatUrl(
  extHatType: number
): Promise<string | null> {
  if (!isCustomHatType(extHatType)) return null;
  try {
    return await getCustomModelObjectURL("hat", extHatType);
  } catch (e) {
    console.warn("Custom hat load failed", e);
    return null;
  }
}

/** Returns blob URL for active custom body, or null. */
export async function loadCustomBodyUrls(): Promise<string | null> {
  try {
    const id = await getActiveBodyModelId();
    if (id == null) return null;
    return await getCustomModelObjectURL("body", id);
  } catch (e) {
    console.warn("Custom body load failed", e);
    return null;
  }
}

/** Load active custom face GLB if any. */
export async function loadCustomFaceGLB(
  loader: GLTFLoader
): Promise<GLTF | null> {
  try {
    const id = await getActiveFaceModelId();
    if (id == null) return null;
    const url = await getCustomModelObjectURL("face", id);
    if (!url) return null;
    const glb = await loader.loadAsync(url);
    URL.revokeObjectURL(url);
    glb.scene.name = "MiiHead";
    const anyGlb = glb as any;
    if (!anyGlb.asset) anyGlb.asset = { extras: {} };
    if (!anyGlb.asset.extras) anyGlb.asset.extras = {};
    if (!anyGlb.asset.extras.partsTransform) {
      anyGlb.asset.extras.partsTransform = { hatTranslate: [0, 0, 0] };
    }
    return glb;
  } catch (e) {
    console.warn("Custom face load failed", e);
    return null;
  }
}
