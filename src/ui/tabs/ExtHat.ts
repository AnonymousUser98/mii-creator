import {
  FeatureSetType,
  MiiPagedFeatureSet,
} from "../components/MiiPagedFeatureSet";
import type { TabRenderInit } from "../../constants/TabRenderType";
import { ArrayNum } from "../../util/Numbers";
import { RenderPart } from "../../class/MiiEditor";
import { MiiFavoriteColorLookupTable } from "../../constants/ColorTables";
import { numToHex } from "../../util/NumberToHexString";
import {
  CUSTOM_HAT_ID_START,
  isCustomHatType,
  listCustomModels,
} from "../../util/CustomModels";
import { importHatFromFilePicker } from "../pages/library/customModelsDialog";
import Html from "@datkat21/html";
import { AddButtonSounds } from "../../util/AddButtonSounds";
import Modal from "../components/Modal";

const noneIcon =
  '<svg width="52" height="52" viewBox="0 0 52 52" fill="none" xmlns="http://www.w3.org/2000/svg">\n<g id="eyebrows-24">\n<path id="Vector" d="M25.9999 42.0501C34.8862 42.0501 42.0899 34.8464 42.0899 25.9601C42.0899 17.0739 34.8862 9.87012 25.9999 9.87012C17.1137 9.87012 9.90991 17.0739 9.90991 25.9601C9.90991 34.8464 17.1137 42.0501 25.9999 42.0501Z" fill="var(--icon-head-fill)" stroke="var(--icon-head-stroke)" stroke-width="2.48"/>\n</g>\n</svg>\n';

export async function ExtHatTab(data: TabRenderInit) {
  const customHats = await listCustomModels("hat");

  const builtInHats = ArrayNum(10)
    .slice(1)
    .map((k) => ({
      type: FeatureSetType.Icon as any,
      forceRender: true,
      value: k,
      icon: data.icons.hat[k - 1],
      part: RenderPart.Head,
    }));

  const customHatItems = customHats.map((h) => ({
    type: FeatureSetType.Icon as any,
    forceRender: true,
    value: h.id,
    // Simple letter badge for custom hats
    icon: `<div style="width:52px;height:52px;display:flex;align-items:center;justify-content:center;font-size:11px;text-align:center;line-height:1.1;padding:4px;box-sizing:border-box;word-break:break-word">${h.name.slice(0, 18)}</div>`,
    part: RenderPart.Head,
  }));

  data.container.append(
    MiiPagedFeatureSet({
      mii: data.mii,
      onChange: data.callback,
      entries: {
        extHatType: {
          label: "Hat",
          header:
            "Hat type is a CUSTOM property, and will not transfer to any other data formats. Custom imported .glb hats use IDs 100+.",
          items: [
            {
              type: FeatureSetType.Icon,
              forceRender: true,
              value: 0,
              icon: noneIcon,
              part: RenderPart.Head,
            },
            ...builtInHats,
            ...customHatItems,
          ],
        },
        extHatColor: {
          label: "Hat Color",
          header:
            "Hat color is a CUSTOM property, and will not transfer to any other data formats. Applies to built-in hats (custom GLBs keep their own textures unless tinted).",
          items: [
            {
              type: FeatureSetType.Icon,
              forceRender: true,
              value: 0,
              icon: noneIcon,
              part: RenderPart.Head,
            },
            ...ArrayNum(12).map((k) => ({
              type: FeatureSetType.Icon as any,
              forceRender: true,
              value: k + 1,
              color: numToHex(MiiFavoriteColorLookupTable[k]),
              part: RenderPart.Head,
            })),
          ],
        },
      },
    })
  );

  // Import button under the feature set
  const importRow = new Html("div")
    .class("flex-group")
    .style({
      "justify-content": "center",
      margin: "12px 0",
      gap: "8px",
      width: "100%",
    })
    .appendTo(data.container);

  AddButtonSounds(
    new Html("button")
      .text("Import custom hat (.glb)")
      .on("click", async () => {
        try {
          const entry = await importHatFromFilePicker();
          if (!entry) return;
          data.mii.extHatType = entry.id;
          data.callback(data.mii, true, RenderPart.Head);
          Modal.alert(
            "Custom hat imported",
            `"${entry.name}" is selected (id ${entry.id}). Re-open the Hat tab to see it in the list.`
          );
        } catch (e) {
          Modal.alert("Import failed", String(e));
        }
      })
      .appendTo(importRow)
  );

  // Ensure current custom selection still validates
  if (isCustomHatType(data.mii.extHatType)) {
    const exists = customHats.some((h) => h.id === data.mii.extHatType);
    if (!exists && data.mii.extHatType >= CUSTOM_HAT_ID_START) {
      // Keep selection; model may still be loadable if only index was stale
    }
  }
}
