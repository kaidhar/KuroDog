/**
 * Indy as a rigged 3D model (src/assets/indy/indy.glb: Pixal3D mesh, rigged in Blender).
 *
 * The procedural engine keeps computing every behaviour (head turn, ears, blink, gaze, wag, paw targets on the
 * keys and the mouse). This class only turns those numbers into bone rotations each frame:
 *   - load once, pose the standing model into a seated pose, scale it into the old body's space;
 *   - per frame, reset to that seated pose and layer the engine's motion on top;
 *   - front legs reach their paw targets with two-bone IK.
 *
 * Model space: Y up, the dog faces +Z, his left (bones ending in L) is +X. GLTFLoader strips the dots from
 * Blender bone names ("ear1.L" -> "ear1L").
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import indyGlbUrl from './assets/indy/indy.glb?url';

export interface IndyDrive {
  /** Engine head rotation relative to the body (Euler YXZ; +pitch looks down). */
  headPitch: number;
  headYaw: number;
  headRoll: number;
  /** Spine lean in radians: about +X (head forward) and about +Z (head towards -X). */
  leanX: number;
  leanZ: number;
  /** Per ear [+X ear, -X ear]: lift about the forward axis (+ = up), tip about the side axis (+ = forward). */
  earLift: [number, number];
  earTip: [number, number];
  /** 0 open .. 1 closed. */
  lid: number;
  /** Engine gaze springs, roughly -1..1 (+X = towards +X, +Y = up). */
  gazeX: number;
  gazeY: number;
  /** Tail swing about the vertical (rad) and lift (rad, + = up). */
  tailWag: number;
  tailLift: number;
  /** World-space paw targets [+X paw, -X paw]; null keeps the seated rest. */
  paws: [THREE.Vector3 | null, THREE.Vector3 | null];
  /** 0 closed .. 1 wide open (yawn). */
  jaw: number;
  /** 0 in .. 1 hanging out over the lower lip (pant). */
  tongue: number;
  /** 0..1 while a paw works the desk mouse (beside the keyboard, -X): he shuffles over and turns to it. */
  mouseReach: number;
  /** 0..1: closed eyes curve up into a happy "^^" (more of the closing comes from the lower lid). */
  happyEyes: number;
  /** 0..1 while dizzy: the eyelids droop and wobble out of step. */
  dizzy: number;
}

const D = Math.PI / 180;
const SIDES = ['L', 'R'] as const;

/** Seated pose, as absolute side-plane angles in degrees (0 = pointing forward, 90 = up, -90 = down). */
const SIT_THETA = 54; // body pitch about the hips (upright sit)
/** Knees point outwards in a sit, so the haunches show beside the front legs (deg about the vertical). */
const THIGH_SPLAY = 30;
const SIT_TARGET: Record<string, number | 'keep'> = {
  neck1: 82,
  neck2: 86,
  head: 'keep',
  tail1: 'keep',
};
for (const s of SIDES) {
  Object.assign(SIT_TARGET, {
    [`upperarm${s}`]: -96,
    [`forearm${s}`]: -88,
    [`frontpaw${s}`]: 'keep',
    [`thigh${s}`]: 6,
    [`shin${s}`]: -146,
    [`hock${s}`]: -2,
    [`hindpaw${s}`]: 'keep',
  });
}
/** [bone, chain parent, child joint that gives the bone's direction] in parent-first order. */
const CHAIN: Array<[string, string | null, string | null]> = [
  ['pelvis', null, null],
  ['spine1', 'pelvis', 'spine2'],
  ['spine2', 'spine1', 'chest'],
  ['chest', 'spine2', 'neck1'],
  ['neck1', 'chest', 'neck2'],
  ['neck2', 'neck1', 'head'],
  ['head', 'neck2', null],
  ['tail1', 'pelvis', 'tail2'],
];
for (const s of SIDES) {
  CHAIN.push(
    [`upperarm${s}`, 'chest', `forearm${s}`],
    [`forearm${s}`, `upperarm${s}`, `frontpaw${s}`],
    [`frontpaw${s}`, `forearm${s}`, null],
    [`thigh${s}`, 'pelvis', `shin${s}`],
    [`shin${s}`, `thigh${s}`, `hock${s}`],
    [`hock${s}`, `shin${s}`, `hindpaw${s}`],
    [`hindpaw${s}`, `hock${s}`, null],
  );
}

/** Eye-line height the model is scaled to, in the old body's local units (its eye line sits near 1.69). */
const EYE_LINE_Y = 1.6;
/** Jaw opening at jaw = 1, and the tongue's swing and slide at tongue = 1. */
const JAW_OPEN = 24 * D;
/**
 * Ears: the engine's ear spring was made for small cartoon ears and gets hard kicks (dizzy, shake-off). Real ear
 * flaps tear and flicker if they follow those, so the angles are soft-limited and follow with a short lag.
 */
const EAR_LIFT_MAX = 0.5;
const EAR_TIP_MAX = 0.3;
const EAR_LAG_S = 0.09;
/**
 * Head: the engine's head springs take hard kicks too (the dizzy roll, the shake-off). The model's head follows
 * them through a soft limit [pitch, yaw, roll] and a short lag, so it sways instead of snapping.
 */
const HEAD_MAX = [0.75, 1.0, 0.42];
const HEAD_LAG_S = 0.07;
/** An open lid is squashed flat against the eye's edge. */
const LID_MIN = 0.001;
/** Upper lid at rest: it covers the top of the eye a little, so he looks relaxed instead of startled. */
const LID_REST = 0.46;
/** The tongue slides forward over the lower lip, lifting a little to clear it; its tip (tongue2) then droops. */
const TONGUE_SLIDE = 0.075;
const TONGUE_LIFT = 0.01;
const TONGUE_DROOP = 55 * D;
/** While using the desk mouse: sideways shuffle (body units) and turn (rad) towards it. */
const MOUSE_SHIFT = 0.42;
const MOUSE_TURN = 0.3;
/**
 * Seated tail, as in the approved sitting sheet: it lies on the floor behind him, sweeps round to his left
 * (+X, screen right) and curls up at the tip. One direction per tail bone, in model space (Y up, +Z forward).
 */
const TAIL_DIRS: Array<[number, number, number]> = [
  [0.3, -0.8, -0.52],
  [0.7, -0.3, -0.65],
  [1.0, -0.02, -0.1],
  [0.8, 0.1, 0.59],
  [0.45, 0.45, 0.77],
  [0.1, 0.75, 0.65],
];
/** Collar radius around the neck, in model metres (measured: the neck ring is ~0.12 m out from its axis). */
const NECK_R = 0.118;
/** Where along neck1 -> neck2 the collar sits. */
const COLLAR_AT = 0.62;

/**
 * The app renders with no tone mapping (its own shaders are unlit). Lit PBR materials then clip and oversaturate, so
 * the model's materials apply the ACES filmic curve themselves (same fit three.js uses), before the sRGB encode.
 */
const FILMIC_GLSL = `
vec3 indyRRT( vec3 v ) { vec3 a = v * ( v + 0.0245786 ) - 0.000090537; vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081; return a / b; }
vec3 indyFilmic( vec3 color ) {
  const mat3 inM = mat3( vec3( 0.59719, 0.07600, 0.02840 ), vec3( 0.35458, 0.90834, 0.13383 ), vec3( 0.04823, 0.01566, 0.83777 ) );
  const mat3 outM = mat3( vec3( 1.60475, -0.10208, -0.00327 ), vec3( -0.53108, 1.10813, -0.07276 ), vec3( -0.07367, -0.00605, 1.07602 ) );
  color *= 1.0 / 0.6;
  return clamp( outM * indyRRT( inM * color ), 0.0, 1.0 );
}
`;
function applyFilmicTone(mat: THREE.Material): void {
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${FILMIC_GLSL}
void main() {`)
      .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = indyFilmic( gl_FragColor.rgb );');
  };
  mat.customProgramCacheKey = () => 'indy-filmic';
}

const AX = new THREE.Vector3(1, 0, 0);
const AY = new THREE.Vector3(0, 1, 0);
const AZ = new THREE.Vector3(0, 0, 1);

export class IndyGlbModel {
  /** Add this to the pet root; it carries the scale and placement. */
  readonly root = new THREE.Group();
  ready = false;
  failed = false;

  private model: THREE.Object3D | null = null;
  private readonly bones = new Map<string, THREE.Bone>();
  private readonly baseLocal = new Map<string, THREE.Quaternion>();
  private readonly basePos = new Map<string, THREE.Vector3>();
  private readonly baseParentQ = new Map<string, THREE.Quaternion>();
  private readonly headBaseQ = new THREE.Quaternion();
  /** Chosen with the user on 2026-11-29 from a 1.0/1.2/1.35/1.5 comparison: 1.35 sits right next to the keyboard. */
  private size = 1.35;
  private lastApplyMs = 0;
  private readonly earLiftS = [0, 0];
  private readonly earTipS = [0, 0];
  private readonly headS = [0, 0, 0];
  private readonly rootBase = new THREE.Vector3();
  private readonly seat = { eyeY: 1, floor: 0, midZ: 0 };
  private readonly eyeRel = new THREE.Vector3(0, 0.06, 0.1);
  private readonly jawRel = new THREE.Vector3(0, -0.013, 0.045);
  private readonly noseRel = new THREE.Vector3(0, 0.033, 0.25);
  private readonly tailPts = Array.from({ length: 7 }, () => new THREE.Vector3());
  private readonly tailCurveW = new THREE.CatmullRomCurve3(this.tailPts, false, 'centripetal');
  private readonly pawBaseQ: THREE.Quaternion[] = [new THREE.Quaternion(), new THREE.Quaternion()];
  private readonly legLen: Array<[number, number]> = [
    [0, 0],
    [0, 0],
  ];
  private loading: Promise<void> | null = null;

  // scratch
  private readonly q1 = new THREE.Quaternion();
  private readonly q2 = new THREE.Quaternion();
  private readonly q3 = new THREE.Quaternion();
  private readonly qm = new THREE.Quaternion();
  private readonly v1 = new THREE.Vector3();
  private readonly v2 = new THREE.Vector3();
  private readonly v3 = new THREE.Vector3();
  private readonly v4 = new THREE.Vector3();
  private readonly v5 = new THREE.Vector3();
  private readonly e1 = new THREE.Euler();

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    this.root.visible = false;
  }

  load(): Promise<void> {
    if (this.loading) return this.loading;
    this.loading = new GLTFLoader()
      .loadAsync(indyGlbUrl)
      .then((gltf) => this.setup(gltf.scene))
      .catch((err) => {
        this.failed = true;
        console.warn('[indy] model failed to load, keeping the procedural body', err);
      });
    return this.loading;
  }

  private setup(model: THREE.Object3D): void {
    this.model = model;
    model.traverse((o) => {
      if ((o as THREE.Bone).isBone) this.bones.set(o.name, o as THREE.Bone);
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) mesh.frustumCulled = false;
    });

    // Lighting for this model only: the rest of the scene is unlit shader work.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    model.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const std = m as THREE.MeshStandardMaterial;
        if (std.isMeshStandardMaterial) {
          std.envMap = env;
          std.envMapIntensity = std.name === 'indy_eye' ? 0.35 : 1.0;
          if (std.name === 'indy_tongue') {
            // a fuller pink: the exported tone washed out under the room light
            std.color.set('#d8566a');
            std.roughness = 0.55;
            (std as THREE.MeshPhysicalMaterial).clearcoat = 0;
          }
          applyFilmicTone(std);
          std.needsUpdate = true;
        }
      }
    });
    // Matches the neutral viewer the model was approved in: without the filmic curve the app's plain output
    // clipped his golden coat to a saturated orange.
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(2, 4, 3);
    const ambient = new THREE.AmbientLight(0xffffff, 0.35);
    this.root.add(key, key.target, ambient);

    this.root.add(model);
    this.root.updateMatrixWorld(true);
    this.poseSeated();
    this.placeInBodySpace();
    this.ready = true;
  }

  // ---- seated base pose -------------------------------------------------------------------------------------

  private bone(name: string): THREE.Bone | undefined {
    return this.bones.get(name);
  }

  /** Model-space quaternion of an object (relative to the loaded scene). */
  private modelQ(o: THREE.Object3D, out: THREE.Quaternion): THREE.Quaternion {
    const m = this.model!;
    o.getWorldQuaternion(out);
    m.getWorldQuaternion(this.qm);
    return out.premultiply(this.qm.invert());
  }

  private modelPos(o: THREE.Object3D, out: THREE.Vector3): THREE.Vector3 {
    o.getWorldPosition(out);
    return this.model!.worldToLocal(out);
  }

  /** Rotate a bone about a model-space axis through its joint, using its parent's current orientation. */
  private rotateModel(b: THREE.Bone, q: THREE.Quaternion): void {
    const p = this.modelQ(b.parent!, this.q1);
    this.q2.copy(p).invert().multiply(q).multiply(p);
    b.quaternion.premultiply(this.q2);
    b.updateMatrixWorld(true);
  }

  private sidePitch(name: string, child: string): number {
    const a = this.modelPos(this.bone(name)!, this.v1);
    const c = this.modelPos(this.bone(child)!, this.v2);
    return Math.atan2(c.y - a.y, c.z - a.z) / D;
  }

  private poseSeated(): void {
    const m = this.model!;
    m.updateMatrixWorld(true);
    // rest pitches from the standing joints, before anything moves
    const rest: Record<string, number> = {};
    for (const [n, , child] of CHAIN) if (child && this.bone(n) && this.bone(child)) rest[n] = this.sidePitch(n, child);
    const spin: Record<string, number> = {};
    for (const [n, par] of CHAIN) {
      const b = this.bone(n);
      if (!b) continue;
      const inherited = par ? spin[par] ?? 0 : 0;
      let phi = 0;
      if (n === 'pelvis') phi = -SIT_THETA;
      else if (SIT_TARGET[n] === 'keep') phi = -inherited;
      else if (typeof SIT_TARGET[n] === 'number' && rest[n] !== undefined) phi = rest[n] - (SIT_TARGET[n] as number) - inherited;
      spin[n] = inherited + phi;
      if (phi) this.rotateModel(b, this.q3.setFromAxisAngle(AX, phi * D));
    }
    SIDES.forEach((sd) => {
      const th = this.bone(`thigh${sd}`);
      if (th) this.rotateModel(th, this.q3.setFromAxisAngle(AY, (sd === 'L' ? THIGH_SPLAY : -THIGH_SPLAY) * D));
    });
    // lay the tail on the floor: aim each tail bone (its +Y runs along the bone) at its seated direction
    TAIL_DIRS.forEach((dir, i) => {
      const b = this.bone(`tail${i + 1}`);
      if (!b) return;
      const cur = this.v1.set(0, 1, 0).applyQuaternion(this.modelQ(b, this.q2)).normalize();
      const want = this.v2.set(dir[0], dir[1], dir[2]).normalize();
      this.rotateModel(b, this.q3.setFromUnitVectors(cur, want));
    });
    m.updateMatrixWorld(true);
    for (const [n, b] of this.bones) {
      this.baseLocal.set(n, b.quaternion.clone());
      this.basePos.set(n, b.position.clone());
      this.baseParentQ.set(n, this.modelQ(b.parent!, new THREE.Quaternion()));
    }
    const head = this.bone('head');
    if (head) {
      this.modelQ(head, this.headBaseQ);
      this.measureFace(head);
    }
    SIDES.forEach((s, i) => {
      const ua = this.bone(`upperarm${s}`);
      const fa = this.bone(`forearm${s}`);
      const pw = this.bone(`frontpaw${s}`);
      if (!ua || !fa || !pw) return;
      const S = this.modelPos(ua, new THREE.Vector3());
      const E = this.modelPos(fa, new THREE.Vector3());
      const W = this.modelPos(pw, new THREE.Vector3());
      this.legLen[i] = [S.distanceTo(E), E.distanceTo(W)];
      this.modelQ(pw, this.pawBaseQ[i]);
    });
  }

  /**
   * Face landmarks for tap zones, in the seated head frame relative to the head joint (model metres): eye line,
   * jaw hinge, and the nose tip (the frontmost posed vertex above the jaw).
   */
  private skinned(): THREE.SkinnedMesh[] {
    const out: THREE.SkinnedMesh[] = [];
    this.model?.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) out.push(o as THREE.SkinnedMesh);
    });
    return out;
  }

  private measureFace(head: THREE.Bone): void {
    const hp = this.modelPos(head, new THREE.Vector3());
    const eL = this.bone('eyeL');
    const eR = this.bone('eyeR');
    const jaw = this.bone('jaw');
    if (eL && eR) this.eyeRel.copy(this.modelPos(eL, this.v1)).add(this.modelPos(eR, this.v2)).multiplyScalar(0.5).sub(hp);
    if (jaw) this.jawRel.copy(this.modelPos(jaw, this.v1)).sub(hp);
    const minY = hp.y + this.jawRel.y;
    let bestZ = -Infinity;
    for (const sm of this.skinned()) {
      sm.skeleton.update();
      const n = sm.geometry.attributes.position.count;
      for (let i = 0; i < n; i++) {
        sm.getVertexPosition(i, this.v3); // skinned, in the mesh's space (the model's space here)
        if (this.v3.y > minY && this.v3.z > bestZ) {
          bestZ = this.v3.z;
          this.noseRel.copy(this.v3);
        }
      }
    }
    this.noseRel.sub(hp);
  }

  /** World position of the front of the mouth (where a treat is held), following the head; false if not ready. */
  mouthWorld(out: THREE.Vector3): boolean {
    const head = this.bone('head');
    if (!this.ready || !head || !this.model) return false;
    const hp = this.modelPos(head, this.v2);
    const cur = this.modelQ(head, this.q1);
    const delta = this.q2.copy(cur).multiply(this.q3.copy(this.headBaseQ).invert());
    // just under and behind the nose tip, at the lips
    out.copy(this.noseRel).add(this.v3.set(0, -0.05, -0.035)).applyQuaternion(delta).add(hp);
    this.model.localToWorld(out);
    return true;
  }

  /**
   * Tap zone for a world-space point on the model, using the face landmarks in the head's own frame so the
   * zones turn with the head.
   */
  classify(pointWorld: THREE.Vector3): 'nose' | 'chin' | 'head' | 'body' {
    const head = this.bone('head');
    if (!head || !this.model) return 'body';
    const p = this.model.worldToLocal(this.v1.copy(pointWorld));
    const hp = this.modelPos(head, this.v2);
    const cur = this.modelQ(head, this.q1);
    const delta = this.q2.copy(cur).multiply(this.q3.copy(this.headBaseQ).invert());
    const rel = p.sub(hp).applyQuaternion(delta.invert());
    if (rel.distanceTo(this.noseRel) < 0.07) return 'nose';
    // chin: under the jaw down to the upper throat, in front of the hinge
    if (rel.y < this.jawRel.y + 0.005 && rel.y > this.jawRel.y - 0.11 && rel.z > this.jawRel.z - 0.05) return 'chin';
    if (rel.y > this.eyeRel.y - 0.05 || rel.length() < 0.12) return 'head';
    return 'body';
  }

  /** Scale and place the seated model where the old body sat (eye line at EYE_LINE_Y, rump on the floor). */
  private placeInBodySpace(): void {
    const eye = this.bone('eyeL') ?? this.bone('head');
    if (!eye) return;
    const eyeY = this.modelPos(eye, this.v1).y;
    const floor = this.hindFloorY();
    const chest = this.modelPos(this.bone('chest')!, this.v3);
    const pelvis = this.modelPos(this.bone('pelvis')!, this.v4);
    this.seat.eyeY = eyeY;
    this.seat.floor = floor;
    this.seat.midZ = (chest.z + pelvis.z) / 2;
    this.applySize();
  }

  /** Lowest point of the seated hindquarters (rump, hind legs and feet) in model space: that is what rests on the floor. */
  private hindFloorY(): number {
    let floor = Infinity;
    for (const sm of this.skinned()) {
      sm.skeleton.update();
      const hind = sm.skeleton.bones.map((b) => /^(pelvis|thigh|shin|hock|hindpaw)/.test(b.name));
      const si = sm.geometry.attributes.skinIndex;
      const sw = sm.geometry.attributes.skinWeight;
      for (let i = 0; i < si.count; i++) {
        let best = 0;
        let bw = -1;
        for (let k = 0; k < 4; k++) {
          const w = sw.getComponent(i, k);
          if (w > bw) {
            bw = w;
            best = si.getComponent(i, k);
          }
        }
        if (!hind[best]) continue;
        sm.getVertexPosition(i, this.v3);
        if (this.v3.y < floor) floor = this.v3.y;
      }
    }
    if (!Number.isFinite(floor)) {
      for (const n of ['hindpawL', 'hindpawR', 'hockL', 'hockR']) {
        const b = this.bone(n);
        if (b) floor = Math.min(floor, this.modelPos(b, this.v2).y - 0.035);
      }
    }
    return floor;
  }

  /** Overall size relative to the default fit (1 = eye line at EYE_LINE_Y). */
  setSize(k: number): void {
    this.size = Math.max(0.5, Math.min(2, k));
    if (this.ready) this.applySize();
  }

  private applySize(): void {
    const { eyeY, floor, midZ } = this.seat;
    const s = (EYE_LINE_Y * this.size) / Math.max(0.2, eyeY - floor);
    this.root.scale.setScalar(s);
    this.root.position.set(0, -floor * s, -midZ * s - 0.05);
    this.rootBase.copy(this.root.position);
    this.root.updateMatrixWorld(true);
  }

  // ---- per frame --------------------------------------------------------------------------------------------

  /** Rotation about a model axis, read in the parent's seated frame (so it rides along with the parent). */
  private rotBase(name: string, axis: THREE.Vector3, angle: number): void {
    if (!angle) return;
    const b = this.bone(name);
    const p = this.baseParentQ.get(name);
    if (!b || !p) return;
    this.q1.setFromAxisAngle(axis, angle);
    this.q2.copy(p).invert().multiply(this.q1).multiply(p);
    b.quaternion.premultiply(this.q2);
  }

  private rotBaseQ(name: string, q: THREE.Quaternion): void {
    const b = this.bone(name);
    const p = this.baseParentQ.get(name);
    if (!b || !p) return;
    this.q2.copy(p).invert().multiply(q).multiply(p);
    b.quaternion.premultiply(this.q2);
  }

  apply(d: IndyDrive): void {
    if (!this.ready || !this.model) return;
    // using the desk mouse: slide towards it and turn a little to face it
    const mr = THREE.MathUtils.clamp(d.mouseReach, 0, 1);
    this.root.position.copy(this.rootBase).add(this.v1.set(-MOUSE_SHIFT * mr, 0, MOUSE_SHIFT * 0.35 * mr));
    this.root.rotation.y = -MOUSE_TURN * mr;
    this.root.updateMatrixWorld(true);
    for (const [n, b] of this.bones) {
      b.quaternion.copy(this.baseLocal.get(n)!);
      b.position.copy(this.basePos.get(n)!);
      b.scale.set(1, 1, 1);
    }

    // spine lean, spread over the back
    for (const [n, w] of [['spine1', 0.3], ['spine2', 0.35], ['chest', 0.35]] as const) {
      this.rotBase(n, AX, d.leanX * w);
      this.rotBase(n, AZ, d.leanZ * w);
    }
    const now = performance.now();
    const dt = Math.min(0.1, Math.max(0.001, (now - this.lastApplyMs) / 1000));
    this.lastApplyMs = now;
    // head turn, shared between the upper neck and the head; soft-limited and slightly lagged (see HEAD_LAG_S)
    const hf = 1 - Math.exp(-dt / HEAD_LAG_S);
    const want = [d.headPitch, d.headYaw, d.headRoll];
    for (let i = 0; i < 3; i++) {
      const lim = HEAD_MAX[i];
      this.headS[i] += (lim * Math.tanh(want[i] / lim) - this.headS[i]) * hf;
    }
    this.e1.set(this.headS[0], this.headS[1], this.headS[2], 'YXZ');
    this.q3.setFromEuler(this.e1);
    const qNeck = new THREE.Quaternion().slerp(this.q3, 0.35);
    const qHead = new THREE.Quaternion().slerp(this.q3, 0.65);
    this.rotBaseQ('neck2', qNeck);
    this.rotBaseQ('head', qHead);
    // ears: lift about the forward axis (mirrored), tip about the side axis
    const follow = 1 - Math.exp(-dt / EAR_LAG_S);
    for (let i = 0; i < 2; i++) {
      const lift = EAR_LIFT_MAX * Math.tanh((d.earLift[i] * 1.25) / EAR_LIFT_MAX);
      const tip = EAR_TIP_MAX * Math.tanh(d.earTip[i] / EAR_TIP_MAX);
      this.earLiftS[i] += (lift - this.earLiftS[i]) * follow;
      this.earTipS[i] += (tip - this.earTipS[i]) * follow;
    }
    this.rotBase('ear1L', AZ, this.earLiftS[0]);
    this.rotBase('ear1R', AZ, -this.earLiftS[1]);
    this.rotBase('ear2L', AZ, this.earLiftS[0] * 0.36);
    this.rotBase('ear2R', AZ, -this.earLiftS[1] * 0.36);
    this.rotBase('ear1L', AX, this.earTipS[0]);
    this.rotBase('ear1R', AX, this.earTipS[1]);
    // Lids: the eyes are painted on this head, and each lid is a shutter over it. The lid bone's length runs from
    // the eye's edge to where the lids meet, so scaling the bone along its length opens (0) and closes (1) it.
    // happy (chin scratch, treat, petting) shuts the eyes into the same smiling arcs as a blink
    const lid = Math.max(THREE.MathUtils.clamp(d.lid, 0, 1), THREE.MathUtils.clamp(d.happyEyes, 0, 1));
    const dz = THREE.MathUtils.clamp(d.dizzy, 0, 1);
    for (const s of SIDES) {
      const up = this.bone(`lid${s}`);
      const lo = this.bone(`lidlo${s}`);
      // dizzy: the upper lids sag and wobble, one after the other
      const woozy = dz > 0 ? dz * (0.2 + 0.14 * Math.sin(now * 0.0075 + (s === 'L' ? 0 : 2.2))) : 0;
      if (up) up.scale.set(1, Math.max(LID_MIN, Math.min(1, LID_REST + (1 - LID_REST) * lid + woozy)), 1);
      if (lo) lo.scale.set(1, Math.max(LID_MIN, lid * lid), 1);
    }
    // tail: it rests on the floor (see TAIL_DIRS); wagging sweeps it side to side from the root
    this.rotBase('tail1', AY, d.tailWag * 0.55);
    this.rotBase('tail2', AY, d.tailWag * 0.3);
    this.rotBase('tail3', AY, d.tailWag * 0.2);
    this.rotBase('tail1', AX, -d.tailLift);
    // mouth: the lower jaw drops; the tongue slides out over the lower lip and its tip droops
    const jaw = THREE.MathUtils.clamp(d.jaw, 0, 1);
    const tongue = THREE.MathUtils.clamp(d.tongue, 0, 1);
    this.rotBase('jaw', AX, jaw * JAW_OPEN);
    const tb = this.bone('tongue');
    const tp = this.baseParentQ.get('tongue');
    if (tb && tp && tongue > 0) {
      // forward (+Z) in the jaw's seated frame
      this.v1.set(0, TONGUE_LIFT * tongue, TONGUE_SLIDE * tongue).applyQuaternion(this.q1.copy(tp).invert());
      tb.position.add(this.v1);
    }
    this.rotBase('tongue2', AX, THREE.MathUtils.smoothstep(tongue, 0.45, 1) * TONGUE_DROOP);

    this.model.updateMatrixWorld(true);
    this.leanToReach(d.paws);
    SIDES.forEach((s, i) => {
      const t = d.paws[i];
      if (t) this.reach(s, i, t);
    });
  }

  /**
   * When a paw target is beyond the leg (the desk mouse sits off to the side), swing the upper back towards it so
   * the shoulder closes the gap, the way a dog leans over to reach. Only the worst overshoot counts.
   */
  private leanToReach(paws: IndyDrive['paws']): void {
    const sp = this.bone('spine2');
    if (!sp || !this.model) return;
    let worst = 0;
    let side = -1;
    SIDES.forEach((s, i) => {
      const t = paws[i];
      const ua = this.bone(`upperarm${s}`);
      if (!t || !ua) return;
      const reachMax = this.legLen[i][0] + this.legLen[i][1];
      const S = this.modelPos(ua, this.v1);
      const T = this.model!.worldToLocal(this.v2.copy(t));
      const over = S.distanceTo(T) - 0.95 * reachMax;
      if (over > worst) {
        worst = over;
        side = i;
      }
    });
    if (side < 0) return;
    const s = SIDES[side];
    const P = this.modelPos(sp, new THREE.Vector3());
    const S = this.modelPos(this.bone(`upperarm${s}`)!, new THREE.Vector3());
    const T = this.model.worldToLocal(new THREE.Vector3().copy(paws[side]!));
    const reachMax = this.legLen[side][0] + this.legLen[side][1];
    const full = this.q3.setFromUnitVectors(S.sub(P).normalize(), T.sub(P).normalize());
    const f = THREE.MathUtils.clamp(worst / reachMax, 0, 0.26);
    this.rotateModel(sp, new THREE.Quaternion().slerp(full, f));
    this.model.updateMatrixWorld(true);
  }

  /** Two-bone IK: upper arm + forearm put the wrist above the target, the paw stays level. */
  private reach(s: 'L' | 'R', i: number, targetWorld: THREE.Vector3): void {
    const ua = this.bone(`upperarm${s}`);
    const fa = this.bone(`forearm${s}`);
    const pw = this.bone(`frontpaw${s}`);
    if (!ua || !fa || !pw) return;
    const [L1, L2] = this.legLen[i];
    const S = this.modelPos(ua, this.v1);
    const T = this.model!.worldToLocal(this.v2.copy(targetWorld));
    // wrist sits a little above and behind the pad contact
    T.y += 0.045;
    T.z -= 0.035;
    // A dog's front leg can't reach the face the way the old body's arms could (privacy cover, holding a
    // treat): cap the height near the shoulder, keep raised paws in front of the chest, limit the side reach.
    const reachMax = L1 + L2;
    // out of reach (the desk mouse): aim for the near edge of the target instead of its centre
    const gap = S.distanceTo(T) - 0.97 * reachMax;
    if (gap > 0) T.lerp(S, Math.min(0.05, gap) / Math.max(1e-4, S.distanceTo(T)));
    const maxY = S.y - 0.14 * reachMax;
    if (T.y > maxY) {
      const over = T.y - maxY;
      T.y = maxY;
      T.z = Math.max(T.z, S.z + 0.45 * reachMax + 0.3 * over);
    }
    const dx = T.x - S.x; // outward is +X for the left paw, -X for the right
    T.x =
      S.x +
      (s === 'L'
        ? THREE.MathUtils.clamp(dx, -0.25 * reachMax, 0.95 * reachMax)
        : THREE.MathUtils.clamp(dx, -0.95 * reachMax, 0.25 * reachMax));
    const dir = this.v3.copy(T).sub(S);
    const dist = THREE.MathUtils.clamp(dir.length(), (L1 + L2) * 0.25, (L1 + L2) * 0.995);
    dir.normalize();
    // elbow bends back and slightly out
    const pole = this.v4.set(s === 'L' ? 0.2 : -0.2, -0.35, -1).normalize();
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const a = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist);
    const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const elbow = this.v5.copy(S).addScaledVector(dir, a).addScaledVector(pole, h);
    const wrist = new THREE.Vector3().copy(S).addScaledVector(dir, dist);

    // aim the upper arm at the elbow
    const curE = this.modelPos(fa, new THREE.Vector3());
    const from = curE.sub(S).normalize();
    const to = new THREE.Vector3().copy(elbow).sub(S).normalize();
    this.rotateModel(ua, this.q3.setFromUnitVectors(from, to));
    // aim the forearm at the wrist
    const E = this.modelPos(fa, new THREE.Vector3());
    const W = this.modelPos(pw, new THREE.Vector3());
    const from2 = W.sub(E).normalize();
    const to2 = wrist.sub(E).normalize();
    this.rotateModel(fa, this.q3.setFromUnitVectors(from2, to2));
    // paw keeps its seated, level orientation
    const p = this.modelQ(fa, this.q1);
    pw.quaternion.copy(p.invert().multiply(this.pawBaseQ[i]));
    pw.updateMatrixWorld(true);
  }

  setVisible(v: boolean): void {
    this.root.visible = v && this.ready;
  }

  /**
   * Collar placement in `space`'s local frame: centre between the two neck joints, +Y along the neck.
   * Returns the neck radius in that frame's units, or 0 if the model isn't ready.
   */
  neckFrame(space: THREE.Object3D, outPos: THREE.Vector3, outQ: THREE.Quaternion): number {
    const n1 = this.bone('neck1');
    const n2 = this.bone('neck2');
    if (!this.ready || !n1 || !n2) return 0;
    const a = n1.getWorldPosition(this.v1);
    const b = n2.getWorldPosition(this.v2);
    outPos.copy(a).lerp(b, COLLAR_AT);
    space.worldToLocal(outPos);
    space.getWorldQuaternion(this.q1).invert();
    const dir = this.v3.copy(b).sub(a).normalize().applyQuaternion(this.q1);
    outQ.setFromUnitVectors(AY, dir);
    return NECK_R * this.root.scale.x;
  }

  /**
   * Head anchor in `space`'s local frame for head-worn props: skull centre, and the head's rotation away from
   * its seated orientation. Returns the scale that fits a prop sized for the old (wider) head, or 0.
   */
  headFrame(space: THREE.Object3D, outPos: THREE.Vector3, outQ: THREE.Quaternion): number {
    const head = this.bone('head');
    const eL = this.bone('ear1L');
    const eR = this.bone('ear1R');
    if (!this.ready || !head || !eL || !eR) return 0;
    const a = eL.getWorldPosition(this.v1);
    const b = eR.getWorldPosition(this.v2);
    const width = a.distanceTo(b);
    outPos.copy(a).lerp(b, 0.5);
    // drop from the ear roots to the skull centre, along the head's own up axis
    this.modelQ(head, this.q2);
    const delta = this.q3.copy(this.q2).multiply(this.q1.copy(this.headBaseQ).invert());
    this.model!.getWorldQuaternion(this.q1);
    const upW = this.v3.set(0, 1, 0).applyQuaternion(delta).applyQuaternion(this.q1);
    outPos.addScaledVector(upW, -0.36 * width);
    space.worldToLocal(outPos);
    // rotation: model delta expressed in `space`
    space.getWorldQuaternion(this.q2);
    outQ.copy(this.q2).invert().multiply(this.q1).multiply(delta).multiply(this.q1.invert()).multiply(this.q2);
    space.getWorldScale(this.v4);
    // the props were sized for the old head (about 1.3 wide); the cups must clear the dog's ear flaps, which hang
    // out to ~1.4x the spacing of the ear roots (the ear1 joints)
    return ((width / this.v4.x) * 1.4) / 1.3;
  }

  /**
   * Taps against what is actually drawn: raycast the posed model and report the first surface point and whether
   * it lies on the tail. Costs one skinned raycast, so call it on taps, not every frame.
   */
  raycastBody(raycaster: THREE.Raycaster): { point: THREE.Vector3; onTail: boolean } | null {
    if (!this.ready || !this.model) return null;
    let best: THREE.Intersection | null = null;
    this.model.traverse((o) => {
      const sm = o as THREE.SkinnedMesh;
      if (!sm.isSkinnedMesh || !o.visible) return;
      sm.computeBoundingSphere();
      const hits = raycaster.intersectObject(sm, false);
      if (hits.length && (!best || hits[0].distance < best.distance)) best = hits[0];
    });
    if (!best) return null;
    const point = (best as THREE.Intersection).point.clone();
    const curve = this.tailCurve();
    let onTail = false;
    if (curve) {
      // within ~1.8 tail radii of the tail's centre line, past the rump
      const tailR = 0.05 * this.root.getWorldScale(this.v4).x;
      let dmin = Infinity;
      for (let i = 3; i <= 24; i++) dmin = Math.min(dmin, curve.getPoint(i / 24, this.v5).distanceTo(point));
      onTail = dmin < tailR * 1.8;
    }
    return { point, onTail };
  }

  /** World-space curve through the tail joints (for tail pokes), or null. */
  tailCurve(): THREE.CatmullRomCurve3 | null {
    if (!this.ready) return null;
    for (let i = 0; i < 6; i++) {
      const b = this.bone(`tail${i + 1}`);
      if (!b) return null;
      b.getWorldPosition(this.tailPts[i]);
    }
    // the tip: extend past the last joint by the last segment
    this.tailPts[6].copy(this.tailPts[5]).multiplyScalar(2).sub(this.tailPts[4]);
    return this.tailCurveW;
  }
}
