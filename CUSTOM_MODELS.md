# Custom 3D model import

This fork adds support for importing custom `.glb` models as **hats**, **body**, and **face** replacements in the 3D editor.

## What was added

| Path | Purpose |
|------|---------|
| `src/util/CustomModels.ts` | Store/list/delete custom models in IndexedDB (localforage) |
| `src/util/CustomModelHooks.ts` | Helpers used by the 3D scene to load custom GLBs |
| `src/ui/pages/library/customModelsDialog.ts` | UI to import/manage models |
| `src/ui/tabs/ExtHat.ts` | Hat tab: list custom hats + **Import custom hat** button |
| `src/constants/Extensions.ts` | `resolveHatType()` for custom hat IDs (100+) |
| `patches/3DScene-custom-models.patch` | Patch to wire hooks into `3DScene.ts` |

## Important: restore `3DScene.ts`

A tooling size limit corrupted `src/class/3DScene.ts` on main. Restore it, then apply the patch:

```bash
# From the repo root
git checkout 681afb9c6e600823534f8e151a1ba26708ceb5b6 -- src/class/3DScene.ts

# Apply custom model hooks
git apply patches/3DScene-custom-models.patch

# Optional: restore build.ts if you want the stock build script
git checkout 681afb9c6e600823534f8e151a1ba26708ceb5b6 -- build.ts

# Rebuild client bundle
bun i
bun run build-ts
```

## How to use

### Hats / accessories
1. Open a Mii in the editor → **Hat** tab.
2. Click **Import custom hat (.glb)**.
3. The hat is stored locally and selected automatically (IDs start at 100).
4. Re-open the Hat tab to see it in the list.

Hat models should be authored around the head origin (same space as the built-in `hat_*.glb` files under `public/assets/models/`).

### Body / face
1. Open **Settings** → **Custom 3D Models** → **Manage custom models**  
   (if that entry is missing, import the dialog from code or call `openCustomModelsDialog()` from the console after a rebuild).
2. Import a `.glb` as body or face and click **Use**.
3. Re-open the editor so the 3D scene reloads.

**Body notes:** Prefer models with a similar scale to the built-in bodies. For best results include objects named `m`/`f`, `body_m`/`body_f`, etc. Arbitrary GLBs still load but may not receive Mii clothing colors.

**Face notes:** Replaces the server-generated head mesh (experimental). Position/scale your model like a Mii head.

## Limits

- Custom models are stored **in the browser only** (not inside `.miic` files).
- They do not appear on 2D renders from the remote API.
- Sharing a Mii does not share its custom GLBs.
