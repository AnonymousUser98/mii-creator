
export const ExtHatNameList = [
  "Cap",
  "Beanie",
  "Top Hat",
  "Ribbon",
  "Bow",
  "Cat Ears",
  "Straw Hat",
  "Hijab",
  "Bike Helmet",
];

export enum HatType {
  HEAD,
  HAT,
  FACE_ONLY,
  BALD,
}

export const HatTypeList = [
  HatType.HEAD, // Hat type 0 is no hat.
  HatType.HAT, // Cap
  HatType.HAT, // Beanie
  HatType.HAT, // Top Hat
  HatType.HEAD, // Ribbon
  HatType.HEAD, // Bow
  HatType.HEAD, // Cat Ears
  HatType.HAT, // Straw Hat
  HatType.BALD, // Hijab
  HatType.HAT, // Bike Helmet
];

/** For custom hats (id >= 100), treat as HAT attachment. */
export function resolveHatType(extHatType: number): HatType {
  if (extHatType >= 100) return HatType.HAT;
  return HatTypeList[extHatType] ?? HatType.HEAD;
}

export const ExtHatFullHeadList = [4, 5, 6];
