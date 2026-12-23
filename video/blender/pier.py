"""Stands one frame's layers in the level they were drawn over, and flies round them.

blender -b LEVEL.blend --python blender/pier.py -- LAYERS_DIR PICTURE OUT_DIR [first last step samples]

LEVEL.blend is Sorry We Missed You's out/raw/pier.blend. LAYERS_DIR comes from `mj record --layers`
with --margin, --by line, and --values for camX and mShake. The first frame has the game's own view, so the film can fade
from the watch's picture into this one.
"""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
layers, picture, out = Path(args[0]), int(args[1]), Path(args[2])
first, last, step, samples = (int(a) for a in (args[3:] + ["0", "599", "1", "40"][len(args) - 3:]))
FPS = 30
PX_PER_M, GROUND_PX, SCREEN, GAME_PITCH = 48, 348, 466, math.radians(14)  # art/kit.py
WATCH_PX = 860  # how wide the watch's screen is in the film's 1920 x 1080 picture

index = json.loads((layers / "layers.json").read_text())
margin = index["margin"]
shown = index["images"][picture]
# The game draws first and then moves its camera, so a frame was drawn where the frame before it ended up.
before = next(i for i in reversed(index["images"][:picture]) if i["frame"] != shown["frame"])["values"]
cam_x, shake = (next(v for k, v in before.items() if k.endswith(name)) for name in ("camX", "mShake"))

scene = bpy.context.scene
for o in [o for o in scene.objects if o.type == "CAMERA"]:
    bpy.data.objects.remove(o)


def height(row, y):
    """How high above the ground something y metres back shows up on this row of the watch's screen."""
    return ((GROUND_PX - row + shake) / PX_PER_M - y * math.sin(GAME_PITCH)) / math.cos(GAME_PITCH)


def card(layer, y):
    image = bpy.data.images.load(str(layers / layer["folder"] / f"{picture:05d}.png"))
    m = bpy.data.materials.new(layer["name"])
    m.use_nodes = True
    n, link = m.node_tree.nodes, m.node_tree.links
    n.clear()
    tex, glow, clear, mix, end = (n.new(f"ShaderNode{k}") for k in ("TexImage", "Emission", "BsdfTransparent", "MixShader", "OutputMaterial"))
    tex.image, tex.interpolation = image, "Closest"
    link.new(tex.outputs["Color"], glow.inputs["Color"])
    link.new(tex.outputs["Alpha"], mix.inputs["Fac"])
    link.new(clear.outputs[0], mix.inputs[1])
    link.new(glow.outputs[0], mix.inputs[2])
    link.new(mix.outputs[0], end.inputs["Surface"])
    x0, x1 = (cam_x - margin) / PX_PER_M, (cam_x + SCREEN + margin) / PX_PER_M
    bottom, top = height(SCREEN + margin, y), height(-margin, y)
    mesh = bpy.data.meshes.new(layer["name"])
    mesh.from_pydata([(x0, y, bottom), (x1, y, bottom), (x1, y, top), (x0, y, top)], [], [(0, 1, 2, 3)])
    uv = mesh.uv_layers.new()
    for i, at in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[i].uv = at
    mesh.materials.append(m)
    o = bpy.data.objects.new(layer["name"], mesh)
    o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
    scene.collection.objects.link(o)


CAST = ("Foes.", "Items.", "Hero.", "Shots.", "Fx.")
GLOW = "drawBitmap((place >> 12 & 0xFFFF) - camX - half"  # added light: on a card it would carry the wall behind it, and a lamp does it here
fx = (Path(bpy.data.filepath).parents[2] / "source/Fx.mc").read_text().splitlines()
glow_line = next(i for i, text in enumerate(fx, 1) if GLOW in text)
cast = [layer for layer in index["layers"] if layer["images"][picture] and layer["name"].startswith(CAST) and layer["source"] != [f"Fx.mc:{glow_line}"]]
drawn_by = list(dict.fromkeys(layer["name"].rsplit(".", 1)[0] for layer in cast))
for i, layer in enumerate(cast):
    card(layer, -0.1 - 0.14 * drawn_by.index(layer["name"].rsplit(".", 1)[0]) - 0.002 * i)


def lamp(name, colour, watts, radius):
    data = bpy.data.lights.new(name, "POINT")
    data.color, data.energy, data.shadow_soft_size = colour, watts, radius
    o = bpy.data.objects.new(name, data)
    scene.collection.objects.link(o)
    return o


FIRE = (1.0, 0.42, 0.12)
box = next(layer["images"][picture]["box"] for layer in cast if layer["name"].startswith("Fx.drawBooms."))
blast = lamp("blast", FIRE, 420, 0.25)
blast.location = ((cam_x + box[0] + box[2] / 2) / PX_PER_M, -0.9, height(box[1] + box[3] / 2, -0.9))
torch = lamp("torch", FIRE, 0, 0.16)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.16, segments=24, ring_count=12)
ball = bpy.context.object
ball.visible_shadow = False
hot = bpy.data.materials.new("hot")
hot.use_nodes = True
hot.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (1.0, 0.55, 0.2, 1)
hot.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 2.4
ball.data.materials.append(hot)

cam = bpy.data.cameras.new("film")
cam.sensor_width, cam.clip_end = 36, 3000
eye = bpy.data.objects.new("film", cam)
scene.collection.objects.link(eye)
scene.camera = eye

middle = (cam_x + SCREEN / 2) / PX_PER_M
up = Vector((0, math.sin(GAME_PITCH), math.cos(GAME_PITCH)))
GAME = dict(yaw=0.0, pitch=14.0, wide=1920 / WATCH_PX * SCREEN / PX_PER_M, far=900.0, at=Vector((middle, 0, 0)) + up * ((GROUND_PX + shake - SCREEN / 2) / PX_PER_M))
ROUND = dict(yaw=-44.0, pitch=13.0, wide=19.0, far=17.0, at=Vector((middle + 2.2, 0.6, 2.1)))
ALONG = dict(yaw=-30.0, pitch=9.0, wide=14.5, far=14.0, at=Vector((middle + 0.4, 0.8, 2.3)))
KEYS = [(0.0, GAME), (1.6, GAME), (6.4, ROUND), (9.0, ROUND), (11.6, ALONG), (16.0, ALONG), (19.0, GAME), (99, GAME)]


def smooth(t):
    return t * t * t * (t * (6 * t - 15) + 10)


def view(s):
    (t0, a), (t1, b) = next(pair for pair in zip(KEYS, KEYS[1:]) if pair[0][0] <= s < pair[1][0])
    t = smooth((s - t0) / (t1 - t0))
    mix = lambda k: a[k] + (b[k] - a[k]) * t
    far = math.exp(math.log(a["far"]) + (math.log(b["far"]) - math.log(a["far"])) * t)
    return mix("yaw"), mix("pitch"), mix("wide"), far, a["at"].lerp(b["at"], t)


def pose(frame):
    s = frame / FPS
    yaw, pitch, wide, far, at = view(s)
    yaw, pitch = math.radians(yaw), math.radians(pitch)
    back = Vector((math.sin(yaw) * math.cos(pitch), -math.cos(yaw) * math.cos(pitch), math.sin(pitch)))
    eye.location = at + back * far
    eye.rotation_euler = (math.pi / 2 - pitch, 0, yaw)
    cam.lens = 36 * far / wide
    cam.clip_start = max(0.05, far - 60)
    # The torch goes along the wall and back while the narrator talks about light.
    t = min(max((s - 9.8) / 6.2, 0), 1)
    on = smooth(min(t * 8, 1)) * smooth(min((1 - t) * 8, 1))
    torch.location = (middle - 1.3 - 3.1 * math.cos(t * math.tau), 0.35, 2.75 + 0.5 * math.sin(t * math.tau * 2))
    ball.location = torch.location
    ball.scale = [max(on, 0.001)] * 3
    ball.hide_render = on < 0.01
    torch.data.energy = 420 * on
    blast.data.energy = 420 * (1 - on)


scene.render.engine = "CYCLES"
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
scene.cycles.samples, scene.cycles.use_denoising = samples, True
if scene.cycles.device == "GPU" and prefs.compute_device_type == "OPTIX":
    scene.cycles.denoiser = "OPTIX"
scene.cycles.transparent_max_bounces = 48
scene.render.use_persistent_data = True
scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = 1920, 1080, 100
scene.view_settings.view_transform = "Standard"
image = scene.render.image_settings
image.media_type, image.file_format, image.color_mode = "IMAGE", "PNG", "RGBA"
image.compression = 30
out.mkdir(parents=True, exist_ok=True)
print("camera at", cam_x, "shake", shake, "cast", [layer["name"] for layer in cast])
for frame in range(first, last + 1, step):
    path = out / f"{frame:05d}.png"
    if path.exists():
        continue
    pose(frame)
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
