"""Blender + MPFB script: build one MakeHuman character from a JSON spec and export it as GLB.

Usage: blender -b --factory-startup=false -P gen_char.py -- spec.json out.glb
"""
import json
import os
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:]
spec = json.load(open(argv[0]))
out = argv[1]

from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.exportservice import ExportService
from bl_ext.user_default.mpfb.services.targetservice import TargetService

bpy.ops.wm.read_factory_settings(use_empty=True)

info = HumanService._create_default_human_info_dict()
info["name"] = spec["id"]
info["phenotype"].update(spec["phenotype"])
info["rig"] = "game_engine"
info["eyes"] = "high-poly/high-poly.mhclo"
info["eyes_material_type"] = "MAKESKIN"
info["eyebrows"] = spec.get("eyebrows", "eyebrow001") + ".mhclo"
info["eyelashes"] = "eyelashes01.mhclo"
info["teeth"] = ""
info["hair"] = spec["hair"] + ".mhclo" if spec.get("hair") else ""
info["proxy"] = spec.get("proxy", "")
info["clothes"] = [c + ".mhclo" for c in spec["clothes"]]
info["skin_mhmat"] = spec["skin"] + ".mhmat"
info["skin_material_type"] = "GAMEENGINE"
info["clothes_material_type"] = "MAKESKIN"
info["alternative_materials"] = {}

settings = HumanService.get_default_deserialization_settings()
settings["subdiv_levels"] = 0
settings["material_instances"] = "NEVER"
basemesh = HumanService.deserialize_from_dict(info, settings)

for obj in [basemesh] + [c for c in basemesh.parent.children if c.type == "MESH"]:
    if obj.data.shape_keys:
        bpy.context.view_layer.objects.active = obj
        TargetService.bake_targets(obj)
ExportService.bake_modifiers_remove_helpers(basemesh, bake_masks=True, bake_subdiv=False, remove_helpers=True, also_proxy=True)
for obj in list(bpy.data.objects):
    if obj.type == "MESH" and any(m.type == "MASK" for m in obj.modifiers):
        for m in [m for m in obj.modifiers if m.type == "MASK"]:
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.modifier_apply(modifier=m.name)
print("OBJECTS", [(o.name, o.type, len(o.data.vertices) if o.type == "MESH" else 0, bool(o.type == "MESH" and o.data.shape_keys)) for o in bpy.data.objects])

import numpy as np

MPFB_DATA = os.path.expanduser("~/.config/blender/4.2/extensions/.user/user_default/mpfb/data")
TMP = os.path.join(os.path.dirname(os.path.abspath(out)), "_tex_" + spec["id"])
os.makedirs(TMP, exist_ok=True)


def diffuse_images(obj):
    imgs = []
    for slot in obj.material_slots:
        if slot.material and slot.material.node_tree:
            for n in slot.material.node_tree.nodes:
                if n.type == "TEX_IMAGE" and n.image and not any(k in n.image.name.lower() for k in ("normal", "bump", "rough", "spec", "_nm", "ao")):
                    imgs.append(n.image)
    return imgs


def recolor(img, rgb, name):
    """Recolour keeping the texture's light/dark detail; alpha is preserved."""
    w, h = img.size
    px = np.array(img.pixels[:], dtype=np.float32).reshape(-1, 4)
    lum = px[:, :3] @ np.array([0.3, 0.59, 0.11], dtype=np.float32)
    mask = px[:, 3] > 0.5
    ref = float(np.median(lum[mask])) if mask.any() else 0.5
    k = np.clip(lum / max(ref, 1e-3), 0, 2.2)[:, None]
    target = np.array(rgb, dtype=np.float32) / 255.0
    px[:, :3] = np.clip(target[None, :] * k, 0, 1)
    new = bpy.data.images.new(name, w, h, alpha=True)
    new.pixels[:] = px.ravel()
    new.filepath_raw = os.path.join(TMP, name + ".png")
    new.file_format = "PNG"
    new.save()
    return new


def swap(obj, old, new):
    for slot in obj.material_slots:
        if slot.material and slot.material.node_tree:
            for n in slot.material.node_tree.nodes:
                if n.type == "TEX_IMAGE" and n.image == old:
                    n.image = new


tints = dict(spec.get("tints", {}))
if spec.get("hair_rgb") and spec.get("hair"):
    tints[spec["hair"]] = spec["hair_rgb"]
if spec.get("hair_rgb"):
    tints.setdefault(spec.get("eyebrows", "eyebrow001"), [int(c * 0.8) for c in spec["hair_rgb"]])
for obj in [o for o in bpy.data.objects if o.type == "MESH"]:
    key = next((k for k in tints if obj.name.lower().endswith(k.lower())), None)
    if key:
        for i, img in enumerate(diffuse_images(obj)):
            swap(obj, img, recolor(img, tints[key], f"{key}_{i}"))
    if obj.name.endswith("high-poly") and spec.get("eyes"):
        path = os.path.join(MPFB_DATA, "eyes", "materials", spec["eyes"] + "_eye.png")
        for img in diffuse_images(obj):
            img.filepath = path
            img.reload()

for obj in bpy.data.objects:
    if obj.type != "MESH":
        continue
    for m in obj.modifiers:
        if m.type == "SUBSURF":
            obj.modifiers.remove(m)

# Downscale textures for the web
max_px = spec.get("max_texture", 1024)
for img in bpy.data.images:
    if img.size[0] > max_px:
        ratio = max_px / img.size[0]
        img.scale(max_px, max(1, int(img.size[1] * ratio)))

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(
    filepath=out,
    export_format="GLB",
    use_selection=True,
    export_apply=False,
    export_skins=True,
    export_animations=False,
    export_morph=False,
    export_image_format="JPEG",
    export_jpeg_quality=80,
)
print("EXPORTED", out, os.path.getsize(out))
