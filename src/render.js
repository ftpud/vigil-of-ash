// Renderer, atmosphere (height fog + eclipse sky), post stack.
import * as T from 'three';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, GodRaysEffect, SMAAEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect, Effect, KernelSize, BlendFunction } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';

export const SUN_DIR = new T.Vector3(.16, .30, -1).normalize();     // where the eclipse hangs
export const LIGHT_DIR = new T.Vector3(.62, .78, -.80).normalize(); // cheated key light: same side, higher
export const FOG = { color: new T.Color(0x323c4c), sun: new T.Color(0xd07a3c), density: .0042 };
const v3 = c => `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`, d3 = v => `vec3(${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)})`;

T.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG\n varying vec3 vFogView;\n#endif`;
T.ShaderChunk.fog_vertex = `#ifdef USE_FOG\n vFogView = mvPosition.xyz;\n#endif`;
T.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
 uniform vec3 fogColor; varying vec3 vFogView; uniform float fogDensity;
 vec4 heightFog(vec3 viewPos){ vec3 w = viewPos * mat3(viewMatrix); float d = length(w); vec3 rd = w / max(d, 1e-4);
  const float b = .055; float k = b * w.y; float I = exp(-b * max(cameraPosition.y + 6., -20.)) * (abs(k) > 1e-3 ? (1. - exp(-k)) / k : 1.);
  float f = 1. - exp(-(fogDensity + fogDensity * 5.5 * I) * d); float s = pow(max(dot(rd, ${d3(SUN_DIR)}), 0.), 9.);
  return vec4(mix(fogColor, ${v3(FOG.sun)}, s * .46), clamp(f, 0., 1.)); }
#endif`;
T.ShaderChunk.fog_fragment = `#ifdef USE_FOG\n { vec4 hf = heightFog(vFogView); gl_FragColor.rgb = mix(gl_FragColor.rgb, hf.rgb, hf.a); }\n#endif`;

class GradeEffect extends Effect {
  constructor() { super('Grade', `uniform float hurt, desat, flash, time; uniform vec3 tint;
   void mainImage(const in vec4 c, const in vec2 uv, out vec4 o){ vec3 x = c.rgb; float l = dot(x, vec3(.2126,.7152,.0722));
    x = mix(vec3(l), x, 1.06 - desat); vec3 sh = vec3(.92,.98,1.10), hi = vec3(1.06,1.0,.92); x *= mix(sh, hi, smoothstep(.0,.65,l)); x *= tint;
    x = pow(max(x, 0.), vec3(1.02)) * 1.22;
    float e = length(uv - .5); x = mix(x, vec3(.32,.01,.0) * (l + .25), hurt * smoothstep(.22,.8,e));
    float n = fract(sin(dot(uv * 913. + time, vec2(12.9898,78.233))) * 43758.5453); x *= 1. + (n - .5) * .07; x += flash; o = vec4(x, c.a); }`,
    { uniforms: new Map([['hurt', new T.Uniform(0)], ['desat', new T.Uniform(0)], ['flash', new T.Uniform(0)], ['time', new T.Uniform(0)], ['tint', new T.Uniform(new T.Color(1, 1, 1))]]) }); }
}

export class Renderer {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NoToneMapping; r.info.autoReset = false;
    this.scene = new T.Scene(); this.scene.fog = new T.FogExp2(FOG.color.clone(), FOG.density);
    this.camera = new T.PerspectiveCamera(58, 1, .12, 1400); this.quality = 'high';
  }
  async init(tex) {
    const { scene, camera, r } = this;
    // ---- sky dome with eclipse
    tex.colorSpace = T.SRGBColorSpace; tex.wrapS = T.RepeatWrapping; tex.minFilter = T.LinearFilter; tex.generateMipmaps = false;
    this.skyMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { map: { value: tex }, time: { value: 0 }, fogC: { value: scene.fog.color }, rage: { value: 0 }, env: { value: 0 } },
      vertexShader: `varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
      fragmentShader: `varying vec3 d; uniform sampler2D map; uniform float time, rage, env; uniform vec3 fogC;
       float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
       void main(){ vec3 r = normalize(d); vec3 S = ${d3(SUN_DIR)}; float az = atan(r.x, -r.z) - atan(S.x, -S.z); vec2 uv = vec2(.5 + az / 6.28318, .5 + asin(clamp(r.y * .92 + .03, -1., 1.)) / 3.14159);
        uv.x += (n(uv * vec2(9., 14.) + time * .02) - .5) * .006; vec3 c = textureLod(map, uv, 0.).rgb; c = pow(c, vec3(1.15)) * 1.15; float near = smoothstep(-.2, .95, dot(r, S)); float lm = dot(c, vec3(.3,.6,.1)); c = mix(vec3(lm) * vec3(.80,.98,1.30) * 1.25, c, .22 + .55 * near);
        vec3 right = normalize(cross(S, vec3(0,1,0))), up = cross(right, S); vec2 q = vec2(dot(r, right), dot(r, up)); float a = length(q) / .088, th = atan(q.y, q.x); float front = step(0., dot(r, S));
        float streak = .55 + .9 * n(vec2(th * 5., a * .7 - time * .06)) * n(vec2(th * 13. + 4., a * 1.5)); 
        float cor = exp(-max(a - 1., 0.) * 2.3) * streak + .30 * exp(-max(a - 1., 0.) * .55); float ring = smoothstep(.93, 1., a) * exp(-max(a - 1., 0.) * 22.);
        vec3 warm = mix(vec3(1.5,.72,.28), vec3(1.7,.20,.10), rage); vec3 e = warm * cor * 1.5 + mix(vec3(6.,4.2,2.4), vec3(7.,1.6,.8), rage) * ring;
        c = mix(c, c * vec3(1.15,.45,.42), rage * .75); if (front > .5) { c = mix(c, vec3(.012,.012,.02) + warm * .02, 1. - smoothstep(.95, .985, a)); c += e * smoothstep(.93, 1.02, a) * (1. - env * .5); }
        float s = pow(max(dot(r, S), 0.), 9.); vec3 fc = mix(fogC, ${v3(FOG.sun)}, s * .46); c = mix(fc, c, smoothstep(-.03, .20, r.y)); gl_FragColor = vec4(c, 1.); }` });
    this.sky = new T.Mesh(new T.SphereGeometry(100, 48, 32), this.skyMat); this.sky.frustumCulled = false; this.sky.renderOrder = -1000; scene.add(this.sky);
    // ---- image based light from the sky
    const es = new T.Scene(); const em = this.skyMat.clone(); em.uniforms.env.value = 1; em.uniforms.map.value = tex; es.add(new T.Mesh(this.sky.geometry, em)); const pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(es, 0, .1, 200).texture; scene.environmentIntensity = .95; pm.dispose();
    // ---- lights
    this.sun = new T.DirectionalLight(0xffc08a, 3.6); this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(4096, 4096); const E = 46; Object.assign(s.camera, { left: -E, right: E, top: E, bottom: -E, near: 1, far: 260 }); s.bias = -.0004; s.normalBias = .045; s.radius = 2.2; scene.add(this.sun, this.sun.target);
    this.hemi = new T.HemisphereLight(0x8fa6cc, 0x4a4038, 1.35); scene.add(this.hemi);
    this.fill = new T.DirectionalLight(0x7f9ac8, 1.05); this.fill.position.set(-.5, .6, 1); scene.add(this.fill);
    // ---- post
    this.sunMesh = new T.Mesh(new T.RingGeometry(36, 50, 48), new T.MeshBasicMaterial({ color: 0xffa860, transparent: true, depthWrite: false, fog: false })); this.sunMesh.frustumCulled = false;
    this.composer = new EffectComposer(r, { frameBufferType: T.HalfFloatType, multisampling: 0 });
    this.composer.addPass(new RenderPass(scene, camera));
    this.ao = new N8AOPostPass(scene, camera, 2, 2); Object.assign(this.ao.configuration, { aoRadius: 1.6, distanceFalloff: 1.1, intensity: 2.6, halfRes: false, denoiseSamples: 8, denoiseRadius: 12, aoSamples: 16, depthAwareUpsampling: true, gammaCorrection: false }); this.ao.configuration.color = new T.Color(0x05070c); this.composer.addPass(this.ao);
    this.god = new GodRaysEffect(camera, this.sunMesh, { density: .95, decay: .945, weight: .42, exposure: .42, samples: 56, clampMax: .9, resolutionScale: .5, blur: true, kernelSize: KernelSize.SMALL });
    this.bloom = new BloomEffect({ intensity: .95, luminanceThreshold: .82, luminanceSmoothing: .25, mipmapBlur: true, radius: .72 });
    this.composer.addPass(new EffectPass(camera, this.god, this.bloom));
    this.grade = new GradeEffect(); this.tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
    this.composer.addPass(new EffectPass(camera, this.tone, this.grade, new VignetteEffect({ darkness: .55, offset: .28 })));
    this.composer.addPass(new EffectPass(camera, new SMAAEffect()));
    this.resize(); addEventListener('resize', () => this.resize());
  }
  setQuality(q) { this.quality = q; this.ao.enabled = q !== 'low'; this.ao.configuration.halfRes = q === 'medium'; this.sun.shadow.mapSize.setScalar(q === 'low' ? 2048 : 4096); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; this.resize(); }
  resize() { const w = innerWidth, h = innerHeight, cap = { low: .75, medium: 1, high: 1.35, ultra: 2 }[this.quality]; this.r.setPixelRatio(Math.min(devicePixelRatio, cap)); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.r.setSize(w, h, false); this.composer.setSize(w, h, false); }
  render(dt, focus, t) {
    const c = this.camera; this.skyMat.uniforms.time.value = t; this.grade.uniforms.get('time').value = t % 10;
    this.sky.position.copy(c.position); this.sunMesh.position.copy(c.position).addScaledVector(SUN_DIR, 560); this.sunMesh.lookAt(c.position); this.sunMesh.updateMatrixWorld();
    const f = c.getWorldDirection(new T.Vector3()).dot(SUN_DIR); this.god.blendMode.opacity.value = T.MathUtils.smoothstep(f, .25, .7) * .8;
    // shadow frustum follows the player, snapped to texels to stop shimmer
    const s = this.sun, texel = 92 / s.shadow.mapSize.x; const m = new T.Matrix4().lookAt(LIGHT_DIR, new T.Vector3(), new T.Vector3(0, 1, 0)), inv = m.clone().invert(); const p = focus.clone().applyMatrix4(inv); p.x = Math.round(p.x / texel) * texel; p.y = Math.round(p.y / texel) * texel; p.applyMatrix4(m);
    s.target.position.copy(p); s.position.copy(p).addScaledVector(LIGHT_DIR, 120); s.target.updateMatrixWorld();
    this.r.info.reset(); this.composer.render(dt);
  }
}
