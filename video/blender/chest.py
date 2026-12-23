"""The real chest from Vitrine 2, turning exactly as it did on the watch, and small pictures of all 216 views.

blender -b CHEST.blend --python blender/chest.py -- ORBIT_DIR POSES.json OUT_DIR turn|views

CHEST.blend comes from monkeyjump's demos/vitrine2/art/props.py -- save chest, and ORBIT_DIR is that folder.
"""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

orbit, poses, out, task = sys.argv[sys.argv.index("--") + 1:]
sys.path.append(orbit)
import orbit as O

HEIGHT, HALF, _, _ = O.PROPS["chest"]
SIZE, SAMPLES, HALF = (840, 48, HALF * 1.12) if task == "turn" else (180, 32, HALF)
scene = bpy.context.scene
data = bpy.data.cameras.new("film")
data.sensor_width, data.lens = 36, 36 * O.DISTANCE / (2 * HALF)
cam = bpy.data.objects.new("film", data)
scene.collection.objects.link(cam)
scene.camera = cam
for k in range(O.LIGHTS):
    bpy.data.objects[f"lamp{k}"].hide_render = k != 14
prefs = bpy.context.preferences.addons["cycles"].preferences
for kind in ("OPTIX", "CUDA", "METAL", "HIP"):
    try:
        prefs.compute_device_type = kind
    except TypeError:
        continue
    prefs.get_devices()
    if any(d.type == kind for d in prefs.devices):
        for d in prefs.devices:
            d.use = d.type == kind
        scene.cycles.device = "GPU"
        break
scene.render.engine = "CYCLES"
scene.cycles.samples, scene.cycles.use_denoising = SAMPLES, True
if prefs.compute_device_type == "OPTIX":
    scene.cycles.denoiser = "OPTIX"
scene.cycles.max_bounces = 6
scene.render.use_persistent_data = True
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = SIZE
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = "Standard"
image = scene.render.image_settings
image.media_type, image.file_format, image.color_mode, image.compression = "IMAGE", "PNG", "RGBA", 30


def render(yaw, pitch, path):
    if path.exists():
        return
    eye, right, up = (Vector(v) for v in O.basis(yaw, pitch))
    m = Matrix((right, up, eye)).transposed().to_4x4()
    m.translation = Vector((0, 0, HEIGHT)) + eye * O.DISTANCE
    cam.matrix_world = m
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


out = Path(out)
out.mkdir(parents=True, exist_ok=True)
if task == "turn":
    for i, (yaw, pitch) in enumerate(json.loads(Path(poses).read_text())["poses"]):
        render(yaw, pitch, out / f"{i:05d}.png")
else:
    for i, (row, k) in enumerate(O.VIEWS):
        render(math.tau * k / O.YAWS, math.radians(O.PITCHES[row]), out / f"{i:05d}.png")
