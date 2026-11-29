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
}

const D = Math.PI / 180;
const SIDES = ['L', 'R'] as const;

/** Seated pose, as absolute side-plane angles in degrees (0 = pointing forward, 90 = up, -90 = down). */
const SIT_THETA = 42; // body pitch about the hips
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
    [`thigh${s}`]: -12,
    [`shin${s}`]: -150,
    [`hock${s}`]: -8,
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
  private readonly baseParentQ = new Map<string, THREE.Quaternion>();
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
          std.envMapIntensity = 0.55;
          std.needsUpdate = true;
        }
      }
    });
    const hemi = new THREE.HemisphereLight(0xfff4e8, 0x8a7a6a, 1.15);
    const key = new THREE.DirectionalLight(0xfff1e0, 1.6);
    key.position.set(-1.2, 2.4, 2.6);
    const rim = new THREE.DirectionalLight(0xffe2c4, 0.7);
    rim.position.set(1.6, 1.8, -2.2);
    this.root.add(hemi, key, rim, key.target, rim.target);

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
    m.updateMatrixWorld(true);
    for (const [n, b] of this.bones) {
      this.baseLocal.set(n, b.quaternion.clone());
      this.baseParentQ.set(n, this.modelQ(b.parent!, new THREE.Quaternion()));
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

  /** Scale and place the seated model where the old body sat (eye line at EYE_LINE_Y, rump on the floor). */
  private placeInBodySpace(): void {
    const eye = this.bone('eyeL') ?? this.bone('head');
    if (!eye) return;
    const eyeY = this.modelPos(eye, this.v1).y;
    let floor = Infinity;
    for (const n of ['hindpawL', 'hindpawR', 'hockL', 'hockR']) {
      const b = this.bone(n);
      if (b) floor = Math.min(floor, this.modelPos(b, this.v2).y);
    }
    floor -= 0.035;
    const s = EYE_LINE_Y / Math.max(0.2, eyeY - floor);
    const chest = this.modelPos(this.bone('chest')!, this.v3);
    const pelvis = this.modelPos(this.bone('pelvis')!, this.v4);
    this.root.scale.setScalar(s);
    this.root.position.set(0, -floor * s, -((chest.z + pelvis.z) / 2) * s - 0.05);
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
    for (const [n, b] of this.bones) b.quaternion.copy(this.baseLocal.get(n)!);

    // spine lean, spread over the back
    for (const [n, w] of [['spine1', 0.3], ['spine2', 0.35], ['chest', 0.35]] as const) {
      this.rotBase(n, AX, d.leanX * w);
      this.rotBase(n, AZ, d.leanZ * w);
    }
    // head turn, shared between the upper neck and the head
    this.e1.set(d.headPitch, d.headYaw, d.headRoll, 'YXZ');
    this.q3.setFromEuler(this.e1);
    const qNeck = new THREE.Quaternion().slerp(this.q3, 0.35);
    const qHead = new THREE.Quaternion().slerp(this.q3, 0.65);
    this.rotBaseQ('neck2', qNeck);
    this.rotBaseQ('head', qHead);
    // ears: lift about the forward axis (mirrored), tip about the side axis
    this.rotBase('ear1L', AZ, d.earLift[0] * 1.25);
    this.rotBase('ear1R', AZ, -d.earLift[1] * 1.25);
    this.rotBase('ear2L', AZ, d.earLift[0] * 0.45);
    this.rotBase('ear2R', AZ, -d.earLift[1] * 0.45);
    this.rotBase('ear1L', AX, d.earTip[0]);
    this.rotBase('ear1R', AX, d.earTip[1]);
    // eyes and lids
    const yaw = THREE.MathUtils.clamp(d.gazeX, -1, 1) * 0.42;
    const pitch = -THREE.MathUtils.clamp(d.gazeY, -1, 1) * 0.3;
    for (const s of SIDES) {
      this.rotBase(`eye${s}`, AY, yaw);
      this.rotBase(`eye${s}`, AX, pitch);
      this.rotBase(`lid${s}`, AX, THREE.MathUtils.clamp(d.lid, 0, 1) * 100 * D);
    }
    // tail: wag swings from the root, lift raises the curl
    this.rotBase('tail1', AY, d.tailWag * 0.55);
    this.rotBase('tail2', AY, d.tailWag * 0.3);
    this.rotBase('tail3', AY, d.tailWag * 0.2);
    this.rotBase('tail1', AX, -d.tailLift);

    this.model.updateMatrixWorld(true);
    SIDES.forEach((s, i) => {
      const t = d.paws[i];
      if (t) this.reach(s, i, t);
    });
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
    const maxY = S.y + 0.06 * reachMax;
    if (T.y > maxY) {
      const over = T.y - maxY;
      T.y = maxY;
      T.z = Math.max(T.z, S.z + 0.45 * reachMax + 0.3 * over);
    }
    const dx = T.x - S.x; // outward is +X for the left paw, -X for the right
    T.x =
      S.x +
      (s === 'L'
        ? THREE.MathUtils.clamp(dx, -0.25 * reachMax, 0.6 * reachMax)
        : THREE.MathUtils.clamp(dx, -0.6 * reachMax, 0.25 * reachMax));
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
}
