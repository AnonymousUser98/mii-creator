import Html from "@datkat21/html";
import Modal from "../../components/Modal";
import {
  deleteCustomModel,
  getActiveBodyModelId,
  getActiveFaceModelId,
  importCustomModel,
  listCustomModels,
  setActiveBodyModel,
  setActiveFaceModel,
  type CustomModelEntry,
  type CustomModelKind,
} from "../../../util/CustomModels";
import { AddButtonSounds } from "../../../util/AddButtonSounds";

function pickGlbFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".glb,.gltf,model/gltf-binary,model/gltf+json";
    input.onchange = () => {
      resolve(input.files?.[0] ?? null);
    };
    input.click();
  });
}

async function refreshList(
  container: Html,
  kind: CustomModelKind,
  onChanged?: () => void
) {
  container.clear();
  const models = await listCustomModels(kind);
  const activeBody = await getActiveBodyModelId();
  const activeFace = await getActiveFaceModelId();

  if (models.length === 0) {
    container.append(
      new Html("small").text(`No custom ${kind} models yet. Import a .glb file.`)
    );
    return;
  }

  for (const m of models) {
    const row = new Html("div")
      .class("flex-group")
      .style({
        "justify-content": "flex-start",
        "align-items": "center",
        gap: "8px",
        width: "100%",
      });

    const label = new Html("span")
      .style({ flex: "1", "text-align": "left" })
      .text(`${m.name} (#${m.id})`);

    row.append(label);

    if (kind === "body" || kind === "face") {
      const isActive =
        kind === "body" ? activeBody === m.id : activeFace === m.id;
      row.append(
        AddButtonSounds(
          new Html("button")
            .text(isActive ? "Active" : "Use")
            .class(isActive ? "selected-setting" : (undefined as any))
            .on("click", async () => {
              if (kind === "body") {
                await setActiveBodyModel(isActive ? null : m.id);
              } else {
                await setActiveFaceModel(isActive ? null : m.id);
              }
              await refreshList(container, kind, onChanged);
              onChanged?.();
            })
        )
      );
    }

    row.append(
      AddButtonSounds(
        new Html("button")
          .class("danger")
          .text("Delete")
          .on("click", async () => {
            const ok = await Modal.prompt(
              "Delete model",
              `Delete "${m.name}"? This cannot be undone.`,
              "body"
            );
            if (!ok) return;
            await deleteCustomModel(kind, m.id);
            await refreshList(container, kind, onChanged);
            onChanged?.();
          })
      )
    );

    container.append(row);
  }
}

export function openCustomModelsDialog(onChanged?: () => void) {
  const modal = Modal.modal(
    "Custom 3D Models",
    "Import .glb models to use as custom hats, body, or face in the 3D editor.",
    "body",
    { text: "Close" }
  );

  const body = modal.qs(".modal-body")!;
  body.qsa("span")?.forEach((s) => s?.cleanup());
  modal.qs(".modal-content")!.style({ "max-width": "640px", "max-height": "90vh" });

  const content = new Html("div").class("col").style({ gap: "1rem", width: "100%" });

  const kinds: { kind: CustomModelKind; title: string; hint: string }[] = [
    {
      kind: "hat",
      title: "Hats / Accessories",
      hint: "Imported hats appear in the Hat tab (IDs 100+). Position/scale your GLB around the head origin.",
    },
    {
      kind: "body",
      title: "Body",
      hint: "Active body replaces the default body models in the 3D editor. Prefer models with similar scale to the built-in bodies.",
    },
    {
      kind: "face",
      title: "Face / Head",
      hint: "Active face replaces the generated head mesh in the 3D editor (experimental).",
    },
  ];

  for (const section of kinds) {
    const list = new Html("div").class("col").style({ gap: "6px", width: "100%" });
    const header = new Html("div").class("col").style({ gap: "4px" }).appendMany(
      new Html("strong").text(section.title),
      new Html("small").text(section.hint)
    );

    const importBtn = AddButtonSounds(
      new Html("button")
        .text(`Import ${section.kind} .glb`)
        .on("click", async () => {
          const file = await pickGlbFile();
          if (!file) return;
          try {
            await importCustomModel(file, section.kind);
            await refreshList(list, section.kind, onChanged);
            onChanged?.();
            Modal.alert("Imported", `Added "${file.name}" as a custom ${section.kind}.`);
          } catch (e) {
            Modal.alert("Import failed", String(e));
          }
        })
    );

    content.append(
      new Html("div").class("col").style({ gap: "8px", width: "100%" }).appendMany(
        header,
        importBtn,
        list
      )
    );

    refreshList(list, section.kind, onChanged);
  }

  body.prepend(content);
}

/** Quick import used from the Hat tab: imports as hat and returns the new entry. */
export async function importHatFromFilePicker(): Promise<CustomModelEntry | null> {
  const file = await pickGlbFile();
  if (!file) return null;
  return importCustomModel(file, "hat");
}
