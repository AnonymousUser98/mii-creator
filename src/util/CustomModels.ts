import localforage from "localforage";

export type CustomModelKind = "hat" | "body" | "face";

export type CustomModelEntry = {
  id: number;
  name: string;
  kind: CustomModelKind;
  /** Base64-encoded GLB bytes */
  data: string;
  createdAt: number;
};

const PREFIX = "customModel:";
const INDEX_KEY = "customModel_index";

/** Built-in hats use types 1–9; custom hats start at this value. */
export const CUSTOM_HAT_ID_START = 100;

function keyFor(kind: CustomModelKind, id: number) {
  return `${PREFIX}${kind}:${id}`;
}

async function getIndex(): Promise<Record<CustomModelKind, number[]>> {
  const idx = (await localforage.getItem(INDEX_KEY)) as Record<
    CustomModelKind,
    number[]
  > | null;
  return idx ?? { hat: [], body: [], face: [] };
}

async function setIndex(idx: Record<CustomModelKind, number[]>) {
  await localforage.setItem(INDEX_KEY, idx);
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

/** Read a user-selected .glb/.gltf file and store it. Returns the new entry. */
export async function importCustomModel(
  file: File,
  kind: CustomModelKind,
  name?: string
): Promise<CustomModelEntry> {
  const buffer = await file.arrayBuffer();
  const data = arrayBufferToBase64(buffer);
  const idx = await getIndex();
  const nextId =
    kind === "hat"
      ? Math.max(CUSTOM_HAT_ID_START - 1, ...(idx.hat.length ? idx.hat : [CUSTOM_HAT_ID_START - 1])) +
        1
      : Math.max(0, ...(idx[kind].length ? idx[kind] : [0])) + 1;

  const entry: CustomModelEntry = {
    id: nextId,
    name: name || file.name.replace(/\.(glb|gltf)$/i, "") || `Custom ${kind} ${nextId}`,
    kind,
    data,
    createdAt: Date.now(),
  };

  await localforage.setItem(keyFor(kind, nextId), entry);
  if (!idx[kind].includes(nextId)) {
    idx[kind].push(nextId);
    await setIndex(idx);
  }
  return entry;
}

export async function listCustomModels(
  kind?: CustomModelKind
): Promise<CustomModelEntry[]> {
  const idx = await getIndex();
  const kinds: CustomModelKind[] = kind ? [kind] : ["hat", "body", "face"];
  const out: CustomModelEntry[] = [];
  for (const k of kinds) {
    for (const id of idx[k] ?? []) {
      const entry = (await localforage.getItem(
        keyFor(k, id)
      )) as CustomModelEntry | null;
      if (entry) out.push(entry);
    }
  }
  return out.sort((a, b) => a.id - b.id);
}

export async function getCustomModel(
  kind: CustomModelKind,
  id: number
): Promise<CustomModelEntry | null> {
  return (await localforage.getItem(keyFor(kind, id))) as CustomModelEntry | null;
}

export async function deleteCustomModel(
  kind: CustomModelKind,
  id: number
): Promise<void> {
  await localforage.removeItem(keyFor(kind, id));
  const idx = await getIndex();
  idx[kind] = (idx[kind] ?? []).filter((x) => x !== id);
  await setIndex(idx);

  // Clear active overrides if they pointed at this model
  if (kind === "body") {
    const active = await localforage.getItem("customModel_active_body");
    if (active === id) await localforage.removeItem("customModel_active_body");
  }
  if (kind === "face") {
    const active = await localforage.getItem("customModel_active_face");
    if (active === id) await localforage.removeItem("customModel_active_face");
  }
}

/** Blob URL for loading with GLTFLoader. Caller should revoke when done if desired. */
export function customModelToObjectURL(entry: CustomModelEntry): string {
  const buffer = base64ToArrayBuffer(entry.data);
  const blob = new Blob([buffer], { type: "model/gltf-binary" });
  return URL.createObjectURL(blob);
}

export async function getCustomModelObjectURL(
  kind: CustomModelKind,
  id: number
): Promise<string | null> {
  const entry = await getCustomModel(kind, id);
  if (!entry) return null;
  return customModelToObjectURL(entry);
}

export async function setActiveBodyModel(id: number | null) {
  if (id === null) await localforage.removeItem("customModel_active_body");
  else await localforage.setItem("customModel_active_body", id);
}

export async function getActiveBodyModelId(): Promise<number | null> {
  return (await localforage.getItem("customModel_active_body")) as number | null;
}

export async function setActiveFaceModel(id: number | null) {
  if (id === null) await localforage.removeItem("customModel_active_face");
  else await localforage.setItem("customModel_active_face", id);
}

export async function getActiveFaceModelId(): Promise<number | null> {
  return (await localforage.getItem("customModel_active_face")) as number | null;
}

export function isCustomHatType(type: number): boolean {
  return type >= CUSTOM_HAT_ID_START;
}
