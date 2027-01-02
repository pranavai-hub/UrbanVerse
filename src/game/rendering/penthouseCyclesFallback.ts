import {
  PENTHOUSE_ROOM_DIMS,
  type PenthouseAreaLightMeta,
  type PenthouseCameraPreset,
  type PenthouseSunMeta,
} from './penthouseScene';

export const PENTHOUSE_SLOW_MS_PER_SAMPLE_THRESHOLD = 350;

export interface GpuDetectionInput {
  rendererString?: string | null;
  msPerSample?: number | null;
}

export interface GpuDetectionResult {
  isTooSlow: boolean;
  reason: string | null;
  isSoftwareRenderer: boolean;
}

const SOFTWARE_RENDERER_PATTERN =
  /swiftshader|llvmpipe|softpipe|software rasterizer|basic render|warp|subzero/i;

export function detectSlowGpuForPathTracing(input: GpuDetectionInput): GpuDetectionResult {
  const rendererString = (input.rendererString ?? '').trim();
  const isSoftwareRenderer =
    rendererString.length > 0 && SOFTWARE_RENDERER_PATTERN.test(rendererString);

  if (isSoftwareRenderer) {
    return {
      isTooSlow: true,
      isSoftwareRenderer: true,
      reason: `Software WebGL renderer detected (${rendererString}). Export the Blender Cycles script for full-quality 500-sample renders.`,
    };
  }

  if (
    typeof input.msPerSample === 'number' &&
    Number.isFinite(input.msPerSample) &&
    input.msPerSample > PENTHOUSE_SLOW_MS_PER_SAMPLE_THRESHOLD
  ) {
    return {
      isTooSlow: true,
      isSoftwareRenderer: false,
      reason: `Path tracing is averaging ${Math.round(input.msPerSample)} ms/sample (above ${PENTHOUSE_SLOW_MS_PER_SAMPLE_THRESHOLD} ms). Export the Blender Cycles script to render offline.`,
    };
  }

  return {
    isTooSlow: false,
    isSoftwareRenderer: false,
    reason: null,
  };
}

export function readUnmaskedRendererString(gl: WebGLRenderingContext | WebGL2RenderingContext | null): string {
  if (!gl) return '';
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const val = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
      if (typeof val === 'string') return val;
    }
    const fallback = gl.getParameter(gl.RENDERER);
    return typeof fallback === 'string' ? fallback : '';
  } catch {
    return '';
  }
}

export interface CyclesExportParams {
  preset: PenthouseCameraPreset;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  cameraFovDeg: number;
  sunMeta: PenthouseSunMeta;
  areaLightMeta: readonly PenthouseAreaLightMeta[];
  bounces?: number;
  samples?: number;
  hdriFilename?: string;
}

function hexToLinearRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const value = Number.parseInt(clean.length === 6 ? clean : 'ffffff', 16);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return [
    Number(toLinear((value >> 16) & 255).toFixed(4)),
    Number(toLinear((value >> 8) & 255).toFixed(4)),
    Number(toLinear(value & 255).toFixed(4)),
  ];
}

/** Converts Three.js Y-up (x, y, z) to Blender Z-up (x, -z, y). */
function toBlenderPos(p: readonly [number, number, number]): [number, number, number] {
  return [Number(p[0].toFixed(3)), Number((-p[2]).toFixed(3)), Number(p[1].toFixed(3))];
}

function fmtVec(v: readonly [number, number, number]): string {
  return `(${v[0]}, ${v[1]}, ${v[2]})`;
}

export function generateBlenderCyclesScript(params: CyclesExportParams): string {
  const bounces = params.bounces ?? 6;
  const samples = params.samples ?? 500;
  const hdriFilename = params.hdriFilename ?? 'qwantani_sunset_puresky_4k.hdr';
  const { width: W, depth: D, height: H, terraceDepth } = PENTHOUSE_ROOM_DIMS;
  const halfW = W / 2;
  const halfD = D / 2;

  const camPos = toBlenderPos(params.cameraPosition);
  const camTarget = toBlenderPos(params.cameraTarget);
  const sunPos = toBlenderPos(params.sunMeta.position);
  const sunTarget = toBlenderPos(params.sunMeta.target);
  const sunColor = hexToLinearRgb(params.sunMeta.colorHex);

  const areaLightBlocks = params.areaLightMeta
    .map((l) => {
      const pos = toBlenderPos(l.position);
      const look = toBlenderPos(l.lookAt);
      const rgb = hexToLinearRgb(l.colorHex);
      const energy = Number((l.intensity * l.width * l.height * 6.5).toFixed(1));
      return `add_area_light(
    name="${l.id}",
    location=${fmtVec(pos)},
    target=${fmtVec(look)},
    size_x=${l.width},
    size_y=${l.height},
    color=${fmtVec(rgb)},
    energy=${energy},
)`;
    })
    .join('\n\n');

  return `"""
Vice Bay Penthouse — Blender Cycles Fallback Render Script
Preset: ${params.preset.label} (${params.preset.id})

Run headless:
  blender --background --python penthouse_cycles_render.py

Matches the real-time WebGLPathTracer setup:
  - ${bounces} light bounces (diffuse / glossy / total)
  - ${samples} samples with OpenImageDenoise & indirect clamp (no bright dots)
  - Sun key light, equirectangular HDRI sky, and 3 real AREA lamps
  - Warm terracotta rug + amber oak floor bouncing light onto the matte ceiling
"""

import math
import os
import bpy
from mathutils import Vector

# ---------------------------------------------------------------------------
# Clean scene & configure Cycles
# ---------------------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "GPU"
scene.cycles.samples = ${samples}
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.015
scene.cycles.max_bounces = ${bounces}
scene.cycles.diffuse_bounces = ${bounces}
scene.cycles.glossy_bounces = ${Math.max(2, bounces - 2)}
scene.cycles.transmission_bounces = ${Math.max(4, bounces)}
scene.cycles.transparent_max_bounces = 8
scene.cycles.sample_clamp_direct = 0.0
scene.cycles.sample_clamp_indirect = 8.0
scene.cycles.blur_glossy = 0.5  # mirrors filterGlossyFactor = 0.5
scene.cycles.use_denoising = True
scene.cycles.denoiser = "OPENIMAGEDENOISE"
scene.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"

scene.render.resolution_x = 1920
scene.render.resolution_y = 1080
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = os.path.abspath("penthouse_${params.preset.id}_cycles.png")

scene.view_settings.view_transform = "AgX"
scene.view_settings.exposure = 0.0

# ---------------------------------------------------------------------------
# Helper builders
# ---------------------------------------------------------------------------
def make_pbr_mat(name, base_color, roughness=0.7, metallic=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
    return mat

def add_box(name, size_xyz, center_three, mat, rot_z=0.0):
    # Convert Three.js Y-up (x, y, z) to Blender Z-up (x, -z, y)
    bx, by, bz = center_three[0], -center_three[2], center_three[1]
    sx, sy, sz = size_xyz[0], size_xyz[2], size_xyz[1]
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(bx, by, bz))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (sx, sy, sz)
    obj.rotation_euler = (0.0, 0.0, rot_z)
    obj.data.materials.append(mat)
    return obj

def point_at(obj, target_xyz):
    direction = Vector(target_xyz) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

def add_area_light(name, location, target, size_x, size_y, color, energy):
    data = bpy.data.lights.new(name=name, type="AREA")
    data.shape = "RECTANGLE"
    data.size = size_x
    data.size_y = size_y
    data.color = color
    data.energy = energy
    data.spread = math.radians(110.0)
    obj = bpy.data.objects.new(name=name, object_data=data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    point_at(obj, target)
    return obj

# ---------------------------------------------------------------------------
# Materials (linear sRGB)
# ---------------------------------------------------------------------------
mat_floor = make_pbr_mat("amber_oak_floor", ${fmtVec(hexToLinearRgb('#c87f3d'))}, roughness=0.38, metallic=0.02)
mat_rug = make_pbr_mat("terracotta_rug", ${fmtVec(hexToLinearRgb('#c94f2d'))}, roughness=0.95)
mat_ceiling = make_pbr_mat("matte_ceiling", ${fmtVec(hexToLinearRgb('#f4f3ef'))}, roughness=0.92)
mat_wall = make_pbr_mat("warm_plaster_wall", ${fmtVec(hexToLinearRgb('#eae5dc'))}, roughness=0.88)
mat_travertine = make_pbr_mat("travertine", ${fmtVec(hexToLinearRgb('#dccfb9'))}, roughness=0.72)
mat_brass = make_pbr_mat("brushed_brass", ${fmtVec(hexToLinearRgb('#c9a05c'))}, roughness=0.28, metallic=0.92)
mat_walnut = make_pbr_mat("walnut_wood", ${fmtVec(hexToLinearRgb('#563925'))}, roughness=0.44, metallic=0.03)
mat_bronze = make_pbr_mat("dark_bronze", ${fmtVec(hexToLinearRgb('#26211d'))}, roughness=0.36, metallic=0.78)
mat_boucle = make_pbr_mat("cream_boucle", ${fmtVec(hexToLinearRgb('#efe9df'))}, roughness=0.95)
mat_cognac = make_pbr_mat("cognac_cushion", ${fmtVec(hexToLinearRgb('#b84c2b'))}, roughness=0.78)
mat_glass = make_pbr_mat("window_glass", ${fmtVec(hexToLinearRgb('#cbe2ec'))}, roughness=0.04, metallic=0.08, alpha=0.06)

# ---------------------------------------------------------------------------
# Penthouse Room Architecture
# ---------------------------------------------------------------------------
add_box("floor_amber_oak", (${W + 0.4}, 0.16, ${D + 0.4}), (0, -0.08, 0), mat_floor)
add_box("terrace_slab", (${W + 0.4}, 0.16, ${terraceDepth}), (0, -0.09, ${-(halfD + terraceDepth / 2)}), mat_travertine)
add_box("ceiling_matte_tray", (${W + 0.4}, 0.18, ${D + 0.4}), (0, ${H + 0.09}, 0), mat_ceiling)
add_box("soffit_back", (${W}, 0.24, 0.72), (0, ${H - 0.12}, ${halfD - 0.36}), mat_ceiling)
add_box("soffit_left", (0.65, 0.24, ${D - 1.44}), (${-halfW + 0.325}, ${H - 0.12}, 0), mat_ceiling)
add_box("soffit_right", (0.65, 0.24, ${D - 1.44}), (${halfW - 0.325}, ${H - 0.12}, 0), mat_ceiling)
add_box("soffit_front_header", (${W}, 0.2, 0.56), (0, ${H - 0.1}, ${-halfD + 0.28}), mat_ceiling)
add_box("wall_back_plaster", (${W + 0.4}, ${H}, 0.2), (0, ${H / 2}, ${halfD + 0.1}), mat_wall)
add_box("wall_left_plaster", (0.2, ${H}, ${D + 0.4}), (${-halfW - 0.1}, ${H / 2}, 0), mat_wall)
add_box("wall_right_solid", (0.2, ${H}, 4.4), (${halfW + 0.1}, ${H / 2}, 1.8), mat_wall)
add_box("wall_back_travertine", (4.4, ${H - 0.28}, 0.07), (-0.5, ${(H - 0.28) / 2}, ${halfD - 0.035}), mat_travertine)

for mx in [-4.94, -2.5, 0.0, 2.5, 4.94]:
    add_box(f"window_mullion_{mx}", (0.065, ${H - 0.2}, 0.09), (mx, ${(H - 0.2) / 2}, ${-halfD + 0.04}), mat_brass)
add_box("window_glass_front", (${W - 0.16}, ${H - 0.34}, 0.02), (0, ${(H - 0.34) / 2 + 0.06}, ${-halfD + 0.04}), mat_glass)

# Statement terracotta rug & core furniture
add_box("rug_terracotta", (5.6, 0.022, 4.1), (-0.45, 0.011, -0.65), mat_rug)
add_box("sofa_base_main", (3.4, 0.28, 0.96), (-0.8, 0.14, 1.35), mat_walnut)
add_box("sofa_seat_main", (3.32, 0.18, 0.88), (-0.8, 0.36, 1.35), mat_boucle)
add_box("sofa_back_main", (3.38, 0.52, 0.22), (-0.8, 0.62, 1.74), mat_boucle)
add_box("sofa_base_chaise", (1.0, 0.28, 1.55), (0.42, 0.14, 0.32), mat_walnut)
add_box("sofa_seat_chaise", (0.96, 0.18, 1.5), (0.42, 0.36, 0.32), mat_boucle)
add_box("cushion_cognac_1", (0.48, 0.42, 0.14), (-1.95, 0.62, 1.52), mat_cognac)
add_box("coffee_table_top", (1.75, 0.08, 0.92), (-0.85, 0.38, -0.25), mat_travertine)
add_box("coffee_table_leg_l", (0.1, 0.34, 0.72), (-1.52, 0.17, -0.25), mat_bronze)
add_box("coffee_table_leg_r", (0.1, 0.34, 0.72), (-0.18, 0.17, -0.25), mat_bronze)
add_box("dining_table_top", (2.0, 0.07, 1.08), (2.75, 0.74, 1.55), mat_walnut)
add_box("pendant_housing", (1.65, 0.08, 0.26), (2.75, 2.28, 1.55), mat_brass)
add_box("credenza_body", (0.48, 0.56, 2.55), (-4.64, 0.46, 0.35), mat_walnut)

# ---------------------------------------------------------------------------
# World HDRI (drop ${hdriFilename} next to this script for exact sky match)
# ---------------------------------------------------------------------------
world = bpy.data.worlds.new("PenthouseWorld")
scene.world = world
world.use_nodes = True
wnodes = world.node_tree.nodes
wlinks = world.node_tree.links
wnodes.clear()
w_out = wnodes.new("ShaderNodeOutputWorld")
w_bg = wnodes.new("ShaderNodeBackground")
w_bg.inputs["Strength"].default_value = 0.85
hdri_path = os.path.abspath("${hdriFilename}")
if os.path.exists(hdri_path):
    w_env = wnodes.new("ShaderNodeTexEnvironment")
    w_env.image = bpy.data.images.load(hdri_path)
    wlinks.new(w_env.outputs["Color"], w_bg.inputs["Color"])
else:
    w_bg.inputs["Color"].default_value = (0.95, 0.62, 0.38, 1.0)
wlinks.new(w_bg.outputs["Background"], w_out.inputs["Surface"])

# ---------------------------------------------------------------------------
# Sun Key Light & Real Area Lamps
# ---------------------------------------------------------------------------
sun_data = bpy.data.lights.new(name="penthouse_sun_key", type="SUN")
sun_data.color = ${fmtVec(sunColor)}
sun_data.energy = ${Number((params.sunMeta.intensity * 1.15).toFixed(2))}
sun_data.angle = math.radians(0.65)
sun_obj = bpy.data.objects.new(name="penthouse_sun_key", object_data=sun_data)
bpy.context.collection.objects.link(sun_obj)
sun_obj.location = ${fmtVec(sunPos)}
point_at(sun_obj, ${fmtVec(sunTarget)})

${areaLightBlocks}

# ---------------------------------------------------------------------------
# Camera
# ---------------------------------------------------------------------------
cam_data = bpy.data.cameras.new(name="penthouse_camera")
cam_data.lens_unit = "FOV"
cam_data.angle = math.radians(${Number(params.cameraFovDeg.toFixed(2))})
cam_obj = bpy.data.objects.new(name="penthouse_camera", object_data=cam_data)
bpy.context.collection.objects.link(cam_obj)
cam_obj.location = ${fmtVec(camPos)}
point_at(cam_obj, ${fmtVec(camTarget)})
scene.camera = cam_obj

# ---------------------------------------------------------------------------
# Render
# ---------------------------------------------------------------------------
bpy.ops.render.render(write_still=True)
print(f"Saved Cycles render to {scene.render.filepath}")
`;
}
