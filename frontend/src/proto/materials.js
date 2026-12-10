import * as THREE from "three";

export function skinMaterial(src, v2 = false) {
  const m = new THREE.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, roughness: v2 ? 0.86 : 0.68, metalness: 0 });
  m.normalScale = new THREE.Vector2(0.55, 0.55);
  m.userData.u = { uUnder: { value: new THREE.Color("#2A2928") }, uPull: { value: 0 }, uCargo: { value: 0 }, uLowY: { value: 1.05 }, uBeard: { value: 0 }, uBouc: { value: 0 }, uBeardCol: { value: new THREE.Color("#2A2018") }, uPel: { value: 0 }, uBust: { value: 0 }, uFem: { value: 0 } };
  const tint = v2
    ? "float lu = dot(mk.rgb, vec3(0.299, 0.587, 0.114));\ndiffuseColor.rgb *= pow(clamp(lu / 0.5, 0.0, 2.0), 0.5);\nfloat hb = fract(sin(dot(floor(vMapUv * 2600.0), vec2(12.9898, 78.233))) * 43758.5453);\nfloat bd = vBeard * mix(1.0, vBouc, uBouc) * uBeard * (0.8 + 0.2 * hb);\ndiffuseColor.rgb = mix(diffuseColor.rgb, uBeardCol, clamp(bd, 0.0, 0.72));\nfloat briefs = smoothstep(uPel - 0.118, uPel - 0.11, vUnderY) * (1.0 - smoothstep(uPel + 0.052, uPel + 0.06, vUnderY));\nfloat bra = uFem * smoothstep(uBust - 0.088, uBust - 0.08, vUnderY) * (1.0 - smoothstep(uBust + 0.042, uBust + 0.05, vUnderY));\ndiffuseColor.rgb = mix(diffuseColor.rgb, uUnder, step(0.5, vUnder) * max(briefs, bra));"
    : "diffuseColor.rgb = mix(uUnder, diffuseColor.rgb, max(smoothstep(0.2, 0.8, mk.r), step(0.5, vLow)));";
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aPull;\nattribute float aCargo;\nattribute float aShoe;\nattribute float aBeard;\nattribute float aBouc;\nattribute float aUnder;\nvarying float vUnder;\nvarying float vUnderY;\nvarying float vCov;\nvarying float vLow;\nvarying float vBeard;\nvarying float vBouc;\nuniform float uPull;\nuniform float uCargo;\nuniform float uLowY;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCov = max(max(aPull * uPull, aCargo * uCargo), aShoe);\nvLow = uCargo * step(position.y, uLowY);\nvBeard = aBeard;\nvBouc = aBouc;\nvUnder = aUnder;\nvUnderY = position.y;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vUnder;\nvarying float vUnderY;\nuniform float uPel;\nuniform float uBust;\nuniform float uFem;\nvarying float vCov;\nvarying float vLow;\nvarying float vBeard;\nvarying float vBouc;\nuniform vec3 uUnder;\nuniform float uBeard;\nuniform float uBouc;\nuniform vec3 uBeardCol;")
      .replace("#include <map_fragment>", "if (vCov > 0.995) discard;\nvec4 mk = texture2D(map, vMapUv);\n" + tint);
  };
  return m;
}

export function eyeMaterial(src) {
  const m = new THREE.MeshStandardMaterial({ map: src.map, roughness: 0.3, metalness: 0 });
  m.userData.u = { uIris: { value: new THREE.Color("#5A3E2B") } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.u);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uIris;")
      .replace("#include <map_fragment>", "vec4 e = texture2D(map, vMapUv);\ndiffuseColor.rgb = mix(vec3(0.86, 0.84, 0.8) * (0.85 + 0.15 * e.r), uIris * (0.25 + 0.95 * e.r), e.a);");
  };
  return m;
}

export function tintMaterial(src) {
  // fresh material with a fixed feature set so brows, lashes and every hair style share one shader program
  const m = new THREE.MeshLambertMaterial({ map: src.map, side: THREE.DoubleSide, transparent: true, alphaTest: 0.05 });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "vec4 hc = texture2D(map, vMapUv);\ndiffuseColor.rgb *= 1.6 * dot(hc.rgb, vec3(0.299, 0.587, 0.114)) + 0.15;\ndiffuseColor.a *= hc.a;");
  };
  return m;
}

export function hairMaterial(src) {
  return new THREE.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, roughness: 0.62, metalness: 0, side: THREE.DoubleSide });
}

export function garmentMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  m.userData.u = {
    tF: { value: null }, tB: { value: null }, tS: { value: null },
    uHas: { value: new THREE.Vector3(1, 1, 1) }, uBase: { value: new THREE.Color("#1A1A1A") },
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 uvF;\nattribute vec2 uvB;\nattribute vec2 uvS;\nattribute vec3 wts;\nvarying vec2 vF;\nvarying vec2 vB;\nvarying vec2 vS;\nvarying vec3 vW;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvF = uvF; vB = uvB; vS = uvS; vW = wts;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D tF;\nuniform sampler2D tB;\nuniform sampler2D tS;\nuniform vec3 uHas;\nuniform vec3 uBase;\nvarying vec2 vF;\nvarying vec2 vB;\nvarying vec2 vS;\nvarying vec3 vW;")
      .replace("#include <map_fragment>", `vec3 w = max(vW, 0.0);
float tot = w.x + w.y + w.z;
vec3 col = uBase * (w.x * (1.0 - uHas.x) + w.y * (1.0 - uHas.y) + w.z * (1.0 - uHas.z));
if (uHas.x > 0.5 && w.x > 0.001) col += texture2D(tF, vF).rgb * w.x;
if (uHas.y > 0.5 && w.y > 0.001) col += texture2D(tB, vB).rgb * w.y;
if (uHas.z > 0.5 && w.z > 0.001) col += texture2D(tS, vS).rgb * w.z;
diffuseColor.rgb = tot < 0.01 ? uBase : col / tot;
if (!gl_FrontFacing) diffuseColor.rgb *= 0.82;`);
  };
  return m;
}

const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
white.needsUpdate = true;
// plain lit material shared by eyes and shoes (one program)
export const plainMaterial = (map, color = "#FFFFFF") => new THREE.MeshLambertMaterial({ map: map || white, color });
