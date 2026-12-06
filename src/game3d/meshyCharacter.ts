import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  buildHeldToolMesh,
  createHumanoidRig,
  type CharacterAppearance,
  type HumanoidAnimState,
  type HumanoidRig,
} from './characterRig';
import {
  buildAccessoryFashionMeshes,
  buildAuraFashionMesh,
  buildEyewearFashionMesh,
  buildHatFashionMesh,
  buildOutfitAccentMesh,
  disposeFashionGroup,
} from './fashionMesh';

export const MESHY_FARMER_GLB_URL = '/assets/models/cozy_farmer.glb';
export const MESHY_FEMALE_FARMER_GLB_URL = '/assets/models/cozy_farmer_female.glb';

export type CharacterModelId = 'farmer_male' | 'farmer_female';

export interface CharacterModelProfile {
  id: CharacterModelId;
  url: string;
  targetHeight: number;
  armRelaxAngle: number;
}

export const CHARACTER_MODEL_PROFILES: Record<CharacterModelId, CharacterModelProfile> = {
  farmer_male: {
    id: 'farmer_male',
    url: MESHY_FARMER_GLB_URL,
    targetHeight: 1.7,
    armRelaxAngle: 0.34,
  },
  farmer_female: {
    id: 'farmer_female',
    url: MESHY_FEMALE_FARMER_GLB_URL,
    targetHeight: 1.62,
    armRelaxAngle: 0.24,
  },
};

export interface EmbeddedClipInfo {
  name: string;
  duration: number;
  trackCount: number;
}

export interface MeshyInspectionReport {
  url: string;
  profileId: CharacterModelId;
  meshCount: number;
  vertexCount: number;
  triangleCount: number;
  hasEmbeddedSkeleton: boolean;
  hasEmbeddedSkinWeights: boolean;
  boneCount: number;
  boneNames: string[];
  hasEmbeddedMaterials: boolean;
  materialNames: string[];
  hasEmbeddedTextures: boolean;
  textureInfo: string[];
  embeddedAnimationNames: string[];
  embeddedClips: EmbeddedClipInfo[];
  reusedEmbeddedAnimations: Record<string, string>;
  synthesizedAnimationNames: string[];
  availableAnimationNames: string[];
  boundsMin: [number, number, number];
  boundsMax: [number, number, number];
  appliedScale: number;
}

interface PreparedGlbTemplate {
  scene: THREE.Group;
  embeddedClips: THREE.AnimationClip[];
  rawBoundsMin: THREE.Vector3;
  rawBoundsMax: THREE.Vector3;
  rawHeight: number;
  meshCount: number;
  vertexCount: number;
  triangleCount: number;
  hasEmbeddedSkeleton: boolean;
  hasEmbeddedSkinWeights: boolean;
  boneNames: string[];
  hasEmbeddedMaterials: boolean;
  materialNames: string[];
  hasEmbeddedTextures: boolean;
  textureInfo: string[];
}

type BoneRole =
  | 'hips'
  | 'spine'
  | 'spine1'
  | 'spine2'
  | 'neck'
  | 'head'
  | 'headTop'
  | 'headFront'
  | 'leftShoulder'
  | 'leftArm'
  | 'leftForeArm'
  | 'leftHand'
  | 'leftHandMid'
  | 'rightShoulder'
  | 'rightArm'
  | 'rightForeArm'
  | 'rightHand'
  | 'rightHandMid'
  | 'leftUpLeg'
  | 'leftLeg'
  | 'leftFoot'
  | 'leftToeBase'
  | 'leftToeEnd'
  | 'rightUpLeg'
  | 'rightLeg'
  | 'rightFoot'
  | 'rightToeBase'
  | 'rightToeEnd';

export type BoneMap = Partial<Record<BoneRole, THREE.Bone>>;

const ROLE_CANDIDATES: Record<BoneRole, string[]> = {
  hips: ['hips', 'pelvis'],
  spine: ['spine'],
  spine1: ['spine1'],
  spine2: ['spine2', 'upperchest', 'chest'],
  neck: ['neck'],
  head: ['head'],
  headTop: ['headtopend', 'headtop', 'headend'],
  headFront: ['headfront'],
  leftShoulder: ['leftshoulder', 'claviclel', 'shoulderl'],
  leftArm: ['leftarm', 'leftupperarm', 'upperarml'],
  leftForeArm: ['leftforearm', 'leftlowerarm', 'lowerarml'],
  leftHand: ['lefthand', 'handl'],
  leftHandMid: ['lefthandmiddle4', 'lefthandmiddle'],
  rightShoulder: ['rightshoulder', 'clavicler', 'shoulderr'],
  rightArm: ['rightarm', 'rightupperarm', 'upperarmr'],
  rightForeArm: ['rightforearm', 'rightlowerarm', 'lowerarmr'],
  rightHand: ['righthand', 'handr'],
  rightHandMid: ['righthandmiddle4', 'righthandmiddle'],
  leftUpLeg: ['leftupleg', 'leftthigh', 'leftupperleg', 'thighl'],
  leftLeg: ['leftleg', 'leftshin', 'leftlowerleg', 'shinl'],
  leftFoot: ['leftfoot', 'footl'],
  leftToeBase: ['lefttoebase', 'lefttoes', 'lefttoe'],
  leftToeEnd: ['lefttoeend', 'lefttoesend'],
  rightUpLeg: ['rightupleg', 'rightthigh', 'rightupperleg', 'thighr'],
  rightLeg: ['rightleg', 'rightshin', 'rightlowerleg', 'shinr'],
  rightFoot: ['rightfoot', 'footr'],
  rightToeBase: ['righttoebase', 'righttoes', 'righttoe'],
  rightToeEnd: ['righttoeend', 'righttoesend'],
};

const templateCache = new Map<string, Promise<PreparedGlbTemplate | null>>();

function normalizeBoneName(name: string): string {
  return name
    .replace(/^mixamorig[:_]?/i, '')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase();
}

export function resolveMixamoBoneMap(root: THREE.Object3D): { boneMap: BoneMap; allBones: THREE.Bone[] } {
  const allBones: THREE.Bone[] = [];
  const byNorm = new Map<string, THREE.Bone>();

  root.traverse((obj) => {
    if ((obj as THREE.Bone).isBone) {
      const bone = obj as THREE.Bone;
      allBones.push(bone);
      const norm = normalizeBoneName(bone.name);
      if (!byNorm.has(norm)) byNorm.set(norm, bone);
    }
  });

  const boneMap: BoneMap = {};
  (Object.keys(ROLE_CANDIDATES) as BoneRole[]).forEach((role) => {
    for (const cand of ROLE_CANDIDATES[role]) {
      const match = byNorm.get(cand);
      if (match) {
        boneMap[role] = match;
        break;
      }
    }
  });

  // Unity Humanoid rigs (e.g. SmartRigArmature) use Spine -> Chest -> UpperChest.
  // Map Chest to spine1 and UpperChest to spine2 cleanly without duplicating tracks.
  const chestBone = byNorm.get('chest');
  const upperChestBone = byNorm.get('upperchest');
  if (!boneMap.spine1 && chestBone && upperChestBone) {
    boneMap.spine1 = chestBone;
    boneMap.spine2 = upperChestBone;
  }

  return { boneMap, allBones };
}

interface RestBoneData {
  bone: THREE.Bone;
  restLocalPos: THREE.Vector3;
  restLocalQuat: THREE.Quaternion;
  restWorldQuat: THREE.Quaternion;
  parentRestWorldQuat: THREE.Quaternion;
  parentRestWorldInv: THREE.Quaternion;
}

function captureRestPose(root: THREE.Object3D, allBones: THREE.Bone[]): Map<string, RestBoneData> {
  root.updateMatrixWorld(true);
  const map = new Map<string, RestBoneData>();
  for (const bone of allBones) {
    const restWorldQuat = new THREE.Quaternion();
    bone.getWorldQuaternion(restWorldQuat);
    const parentRestWorldQuat = new THREE.Quaternion();
    if (bone.parent) {
      bone.parent.getWorldQuaternion(parentRestWorldQuat);
    }
    map.set(bone.name, {
      bone,
      restLocalPos: bone.position.clone(),
      restLocalQuat: bone.quaternion.clone(),
      restWorldQuat,
      parentRestWorldQuat,
      parentRestWorldInv: parentRestWorldQuat.clone().invert(),
    });
  }
  return map;
}

const _deltaEuler = new THREE.Euler();
const _deltaWorldQ = new THREE.Quaternion();
const _localQ = new THREE.Quaternion();

/**
 * Converts a character-space Euler delta rotation (YXZ order: rx pitch forward/back, ry yaw left/right, rz roll)
 * into a local quaternion compatible with a Mixamo bone's non-identity rest-pose orientation.
 */
function worldDeltaToLocalQuat(
  rest: RestBoneData,
  rx: number,
  ry: number,
  rz: number
): [number, number, number, number] {
  _deltaEuler.set(rx, ry, rz, 'YXZ');
  _deltaWorldQ.setFromEuler(_deltaEuler);
  _localQ
    .copy(rest.parentRestWorldInv)
    .multiply(_deltaWorldQ)
    .multiply(rest.parentRestWorldQuat)
    .multiply(rest.restLocalQuat);
  return [_localQ.x, _localQ.y, _localQ.z, _localQ.w];
}

function restLocalQuatTuple(rest: RestBoneData): [number, number, number, number] {
  return [rest.restLocalQuat.x, rest.restLocalQuat.y, rest.restLocalQuat.z, rest.restLocalQuat.w];
}

type PoseOffsets = Partial<Record<BoneRole, [number, number, number]>>;

interface ClipKeyframe {
  time: number;
  hipsOffset?: [number, number, number];
  rot?: PoseOffsets;
}

function buildSkeletalClip(
  name: string,
  duration: number,
  keyframes: ClipKeyframe[],
  boneMap: BoneMap,
  allBones: THREE.Bone[],
  restMap: Map<string, RestBoneData>,
  armRelaxAngle: number
): THREE.AnimationClip {
  const tracks: THREE.KeyframeTrack[] = [];
  const times = keyframes.map((k) => k.time);

  // 1. Hips position track (always anchored relative to restLocalPos so character stays grounded)
  const hipsBone = boneMap.hips;
  const hipsRest = hipsBone ? restMap.get(hipsBone.name) : undefined;
  if (hipsBone && hipsRest) {
    const posValues: number[] = [];
    for (const kf of keyframes) {
      const [dx, dy, dz] = kf.hipsOffset ?? [0, 0, 0];
      posValues.push(
        hipsRest.restLocalPos.x + dx,
        hipsRest.restLocalPos.y + dy,
        hipsRest.restLocalPos.z + dz
      );
    }
    tracks.push(new THREE.VectorKeyframeTrack(`${hipsBone.name}.position`, times, posValues));
  }

  // 2. Role-mapped rotational tracks
  const rolesPresent = new Set<BoneRole>();
  for (const kf of keyframes) {
    if (!kf.rot) continue;
    (Object.keys(kf.rot) as BoneRole[]).forEach((r) => rolesPresent.add(r));
  }
  // Always keyframe arms so A-pose relaxes naturally unless explicitly posed
  rolesPresent.add('leftArm');
  rolesPresent.add('rightArm');
  rolesPresent.add('leftForeArm');
  rolesPresent.add('rightForeArm');

  const animatedBoneNames = new Set<string>();

  rolesPresent.forEach((role) => {
    const bone = boneMap[role];
    if (!bone) return;
    const rest = restMap.get(bone.name);
    if (!rest) return;
    animatedBoneNames.add(bone.name);

    const quatValues: number[] = [];
    for (const kf of keyframes) {
      let delta = kf.rot?.[role];
      if (!delta) {
        if (role === 'leftArm') delta = [0, 0, -armRelaxAngle];
        else if (role === 'rightArm') delta = [0, 0, armRelaxAngle];
        else if (role === 'leftForeArm') delta = [-0.14, 0, 0];
        else if (role === 'rightForeArm') delta = [-0.14, 0, 0];
        else delta = [0, 0, 0];
      }
      const q = worldDeltaToLocalQuat(rest, delta[0], delta[1], delta[2]);
      quatValues.push(q[0], q[1], q[2], q[3]);
    }
    tracks.push(new THREE.QuaternionKeyframeTrack(`${bone.name}.quaternion`, times, quatValues));
  });

  // 3. Keep remaining joints (e.g. toes, shoulders, neck, fingers) cleanly at rest pose
  // so crossfades out of full-body Walking/Running clips never leave residual twists.
  const holdTimes = [0, duration];
  for (const bone of allBones) {
    if (animatedBoneNames.has(bone.name)) continue;
    const rest = restMap.get(bone.name);
    if (!rest) continue;
    const q = restLocalQuatTuple(rest);
    tracks.push(
      new THREE.QuaternionKeyframeTrack(`${bone.name}.quaternion`, holdTimes, [
        q[0],
        q[1],
        q[2],
        q[3],
        q[0],
        q[1],
        q[2],
        q[3],
      ])
    );
  }

  return new THREE.AnimationClip(name, duration, tracks);
}

function createSynthesizedClips(
  boneMap: BoneMap,
  allBones: THREE.Bone[],
  restMap: Map<string, RestBoneData>,
  armRelaxAngle: number
): Record<Exclude<HumanoidAnimState, 'walk' | 'run'>, THREE.AnimationClip> {
  const A = armRelaxAngle;
  const clip = (name: string, duration: number, kfs: ClipKeyframe[]) =>
    buildSkeletalClip(name, duration, kfs, boneMap, allBones, restMap, A);

  return {
    idle: clip('idle', 2.8, [
      {
        time: 0,
        hipsOffset: [0, 0, 0],
        rot: {
          spine: [0.015, 0, 0],
          spine1: [0.015, 0, 0],
          spine2: [0.01, 0, 0],
          head: [0.01, -0.04, 0],
          leftArm: [0.03, 0, -A],
          rightArm: [0.03, 0, A],
          leftForeArm: [-0.16, 0, 0],
          rightForeArm: [-0.16, 0, 0],
        },
      },
      {
        time: 1.4,
        hipsOffset: [0, 0.01, 0],
        rot: {
          spine: [-0.01, 0, 0],
          spine1: [-0.015, 0, 0],
          spine2: [-0.015, 0, 0],
          head: [-0.02, 0.04, 0],
          leftArm: [-0.02, 0, -A - 0.025],
          rightArm: [-0.02, 0, A + 0.025],
          leftForeArm: [-0.2, 0, 0],
          rightForeArm: [-0.2, 0, 0],
        },
      },
      {
        time: 2.8,
        hipsOffset: [0, 0, 0],
        rot: {
          spine: [0.015, 0, 0],
          spine1: [0.015, 0, 0],
          spine2: [0.01, 0, 0],
          head: [0.01, -0.04, 0],
          leftArm: [0.03, 0, -A],
          rightArm: [0.03, 0, A],
          leftForeArm: [-0.16, 0, 0],
          rightForeArm: [-0.16, 0, 0],
        },
      },
    ]),

    turn: clip('turn', 0.42, [
      {
        time: 0,
        hipsOffset: [0, 0, 0],
        rot: {
          hips: [0, 0.04, 0],
          spine2: [0.04, 0.06, 0],
          leftUpLeg: [-0.14, 0, 0],
          leftLeg: [0.24, 0, 0],
          rightUpLeg: [0.08, 0, 0],
        },
      },
      {
        time: 0.21,
        hipsOffset: [0, 0.012, 0],
        rot: {
          hips: [0, -0.04, 0],
          spine2: [0.04, -0.06, 0],
          leftUpLeg: [0.08, 0, 0],
          rightUpLeg: [-0.14, 0, 0],
          rightLeg: [0.24, 0, 0],
        },
      },
      {
        time: 0.42,
        hipsOffset: [0, 0, 0],
        rot: {
          hips: [0, 0.04, 0],
          spine2: [0.04, 0.06, 0],
          leftUpLeg: [-0.14, 0, 0],
          leftLeg: [0.24, 0, 0],
          rightUpLeg: [0.08, 0, 0],
        },
      },
    ]),

    turn_left: clip('turn_left', 0.42, [
      {
        time: 0,
        hipsOffset: [0, 0, 0],
        rot: {
          hips: [0, 0.08, 0.02],
          spine1: [0.04, 0.14, 0],
          spine2: [0.04, 0.16, 0.02],
          head: [0, 0.22, 0],
          leftArm: [0.18, 0, -A - 0.04],
          rightArm: [-0.22, 0, A + 0.04],
          leftUpLeg: [-0.24, 0.1, 0],
          leftLeg: [0.34, 0, 0],
          rightUpLeg: [0.16, 0.04, 0],
          rightLeg: [0.12, 0, 0],
        },
      },
      {
        time: 0.21,
        hipsOffset: [0, 0.018, 0],
        rot: {
          hips: [0, 0.14, 0],
          spine1: [0.04, 0.18, 0],
          spine2: [0.04, 0.2, 0],
          head: [0, 0.24, 0],
          leftArm: [-0.16, 0, -A],
          rightArm: [0.16, 0, A],
          leftUpLeg: [0.12, 0.04, 0],
          leftLeg: [0.14, 0, 0],
          rightUpLeg: [-0.22, 0.1, 0],
          rightLeg: [0.32, 0, 0],
        },
      },
      {
        time: 0.42,
        hipsOffset: [0, 0, 0],
        rot: {
          hips: [0, 0.08, 0.02],
          spine1: [0.04, 0.14, 0],
          spine2: [0.04, 0.16, 0.02],
          head: [0, 0.22, 0],
          leftArm: [0.18, 0, -A - 0.04],
          rightArm: [-0.22, 0, A + 0.04],
          leftUpLeg: [-0.24, 0.1, 0],
          leftLeg: [0.34, 0, 0],
          rightUpLeg: [0.16, 0.04, 0],
          rightLeg: [0.12, 0, 0],
        },
      },
    ]),

    turn_right: clip('turn_right', 0.42, [
      {
        time: 0,
        hipsOffset: [0, 0, 0],
        rot: {
          hips: [0, -0.08, -0.02],
          spine1: [0.04, -0.14, 0],
          spine2: [0.04, -0.16, -0.02],
          head: [0, -0.22, 0],
          leftArm: [-0.22, 0, -A - 0.04],
          rightArm: [0.18, 0, A + 0.04],
          leftUpLeg: [0.16, -0.04, 0],
          leftLeg: [0.12, 0, 0],
          rightUpLeg: [-0.24, -0.1, 0],
          rightLeg: [0.34, 0, 0],
        },
      },
      {
        time: 0.21,
        hipsOffset: [0, 0.018, 0],
        rot: {
          hips: [0, -0.14, 0],
          spine1: [0.04, -0.18, 0],
          spine2: [0.04, -0.2, 0],
          head: [0, -0.24, 0],
          leftArm: [0.16, 0, -A],
          rightArm: [-0.16, 0, A],
          leftUpLeg: [-0.22, -0.1, 0],
          leftLeg: [0.32, 0, 0],
          rightUpLeg: [0.12, -0.04, 0],
          rightLeg: [0.14, 0, 0],
        },
      },
      {
        time: 0.42,
        hipsOffset: [0, 0, 0],
        rot: {
          hips: [0, -0.08, -0.02],
          spine1: [0.04, -0.14, 0],
          spine2: [0.04, -0.16, -0.02],
          head: [0, -0.22, 0],
          leftArm: [-0.22, 0, -A - 0.04],
          rightArm: [0.18, 0, A + 0.04],
          leftUpLeg: [0.16, -0.04, 0],
          leftLeg: [0.12, 0, 0],
          rightUpLeg: [-0.24, -0.1, 0],
          rightLeg: [0.34, 0, 0],
        },
      },
    ]),

    watering: clip('watering', 0.65, [
      { time: 0, hipsOffset: [0, 0, 0] },
      {
        time: 0.22,
        hipsOffset: [0, -0.02, 0.01],
        rot: {
          spine: [0.1, -0.06, 0],
          spine1: [0.12, -0.04, 0],
          spine2: [0.1, 0, 0],
          head: [0.14, 0, 0],
          rightArm: [-0.36, 0.12, A * 0.72],
          rightForeArm: [-0.32, 0, 0],
          rightHand: [0.75, 0.04, -0.08],
          leftArm: [0.12, 0, -A - 0.08],
          leftForeArm: [-0.25, 0, 0],
          leftUpLeg: [-0.16, 0, 0],
          leftLeg: [0.24, 0, 0],
          rightUpLeg: [0.08, 0, 0],
          rightLeg: [0.12, 0, 0],
        },
      },
      {
        time: 0.44,
        hipsOffset: [0, -0.02, 0.01],
        rot: {
          spine: [0.12, -0.08, 0],
          spine1: [0.14, -0.04, 0],
          spine2: [0.12, 0, 0],
          head: [0.18, 0, 0],
          rightArm: [-0.42, 0.14, A * 0.7],
          rightForeArm: [-0.36, 0, 0],
          rightHand: [0.95, 0.06, -0.1],
          leftArm: [0.16, 0, -A - 0.1],
          leftForeArm: [-0.28, 0, 0],
          leftUpLeg: [-0.16, 0, 0],
          leftLeg: [0.24, 0, 0],
          rightUpLeg: [0.08, 0, 0],
          rightLeg: [0.12, 0, 0],
        },
      },
      { time: 0.65, hipsOffset: [0, 0, 0] },
    ]),

    planting: clip('planting', 0.56, [
      { time: 0, hipsOffset: [0, 0, 0] },
      {
        time: 0.25,
        hipsOffset: [0, -0.085, 0],
        rot: {
          spine: [0.18, 0, 0],
          spine1: [0.2, 0, 0],
          spine2: [0.18, 0, 0],
          head: [0.14, 0, 0],
          leftArm: [-0.62, -0.18, -A * 0.6],
          leftForeArm: [-0.36, 0, 0],
          rightArm: [-0.72, 0.2, A * 0.6],
          rightForeArm: [-0.32, 0, 0],
          rightHand: [0.32, 0, 0],
          leftUpLeg: [-0.52, 0.06, 0],
          leftLeg: [0.92, 0, 0],
          leftFoot: [-0.36, 0, 0],
          rightUpLeg: [-0.52, -0.06, 0],
          rightLeg: [0.92, 0, 0],
          rightFoot: [-0.36, 0, 0],
        },
      },
      { time: 0.56, hipsOffset: [0, 0, 0] },
    ]),

    hoeing: clip('hoeing', 0.58, [
      { time: 0, hipsOffset: [0, 0, 0] },
      {
        time: 0.18,
        hipsOffset: [0, 0.01, -0.01],
        rot: {
          spine: [-0.08, -0.14, 0],
          spine1: [-0.1, -0.12, 0],
          spine2: [-0.06, -0.1, 0],
          head: [0.05, 0.14, 0],
          rightArm: [-2.15, 0.12, A * 0.45],
          rightForeArm: [-0.45, 0, 0],
          rightHand: [0.2, 0, 0],
          leftArm: [-1.75, -0.22, -A * 0.45],
          leftForeArm: [-0.55, 0, 0],
          leftUpLeg: [-0.12, 0, 0],
          leftLeg: [0.18, 0, 0],
          rightUpLeg: [0.1, 0, 0],
          rightLeg: [0.1, 0, 0],
        },
      },
      {
        time: 0.36,
        hipsOffset: [0, -0.05, 0.02],
        rot: {
          spine: [0.2, 0.14, 0],
          spine1: [0.22, 0.12, 0],
          spine2: [0.18, 0.08, 0],
          head: [0.14, -0.08, 0],
          rightArm: [-0.45, 0.18, A * 0.55],
          rightForeArm: [-0.22, 0, 0],
          rightHand: [0.45, 0, 0],
          leftArm: [-0.48, -0.22, -A * 0.5],
          leftForeArm: [-0.28, 0, 0],
          leftUpLeg: [-0.34, 0, 0],
          leftLeg: [0.58, 0, 0],
          leftFoot: [-0.22, 0, 0],
          rightUpLeg: [-0.26, 0, 0],
          rightLeg: [0.48, 0, 0],
          rightFoot: [-0.18, 0, 0],
        },
      },
      {
        time: 0.44,
        hipsOffset: [0, -0.04, 0.015],
        rot: {
          spine: [0.16, 0.1, 0],
          spine1: [0.16, 0.08, 0],
          spine2: [0.14, 0.05, 0],
          head: [0.1, -0.05, 0],
          rightArm: [-0.36, 0.14, A * 0.65],
          rightForeArm: [-0.2, 0, 0],
          rightHand: [0.35, 0, 0],
          leftArm: [-0.38, -0.16, -A * 0.6],
          leftForeArm: [-0.24, 0, 0],
          leftUpLeg: [-0.26, 0, 0],
          leftLeg: [0.44, 0, 0],
          leftFoot: [-0.16, 0, 0],
          rightUpLeg: [-0.2, 0, 0],
          rightLeg: [0.38, 0, 0],
          rightFoot: [-0.14, 0, 0],
        },
      },
      { time: 0.58, hipsOffset: [0, 0, 0] },
    ]),

    harvesting: clip('harvesting', 0.54, [
      { time: 0, hipsOffset: [0, 0, 0] },
      {
        time: 0.22,
        hipsOffset: [0, -0.075, 0],
        rot: {
          spine: [0.16, 0, 0],
          spine1: [0.18, 0, 0],
          spine2: [0.14, 0, 0],
          head: [0.14, 0, 0],
          leftArm: [-0.78, -0.2, -A * 0.6],
          leftForeArm: [-0.32, 0, 0],
          rightArm: [-0.78, 0.2, A * 0.6],
          rightForeArm: [-0.32, 0, 0],
          leftUpLeg: [-0.46, 0.05, 0],
          leftLeg: [0.82, 0, 0],
          leftFoot: [-0.32, 0, 0],
          rightUpLeg: [-0.46, -0.05, 0],
          rightLeg: [0.82, 0, 0],
          rightFoot: [-0.32, 0, 0],
        },
      },
      {
        time: 0.38,
        hipsOffset: [0, -0.025, 0],
        rot: {
          spine: [0.06, 0, 0],
          spine1: [0.06, 0, 0],
          leftArm: [-0.45, -0.26, -A * 0.7],
          leftForeArm: [-0.65, 0, 0],
          rightArm: [-0.45, 0.26, A * 0.7],
          rightForeArm: [-0.65, 0, 0],
          leftUpLeg: [-0.2, 0, 0],
          leftLeg: [0.36, 0, 0],
          rightUpLeg: [-0.2, 0, 0],
          rightLeg: [0.36, 0, 0],
        },
      },
      { time: 0.54, hipsOffset: [0, 0, 0] },
    ]),

    interacting: clip('interacting', 0.64, [
      { time: 0, hipsOffset: [0, 0, 0] },
      {
        time: 0.26,
        hipsOffset: [0, -0.008, 0],
        rot: {
          spine: [0.05, -0.05, 0],
          spine1: [0.06, -0.04, 0],
          spine2: [0.06, 0, 0],
          head: [0.12, 0.04, 0],
          rightArm: [-0.52, 0.14, A * 0.75],
          rightForeArm: [-0.45, 0, 0],
          rightHand: [0.2, 0, 0],
          leftArm: [-0.08, 0, -A],
          leftForeArm: [-0.24, 0, 0],
        },
      },
      {
        time: 0.44,
        hipsOffset: [0, 0, 0],
        rot: {
          spine: [0.03, 0, 0],
          spine1: [0.03, 0, 0],
          head: [-0.04, 0, 0],
          rightArm: [-0.42, 0.1, A * 0.8],
          rightForeArm: [-0.36, 0, 0],
          rightHand: [0.15, 0, 0],
          leftArm: [-0.04, 0, -A],
          leftForeArm: [-0.2, 0, 0],
        },
      },
      { time: 0.64, hipsOffset: [0, 0, 0] },
    ]),

    jump: clip('jump', 0.55, [
      { time: 0, hipsOffset: [0, 0, 0] },
      {
        time: 0.25,
        hipsOffset: [0, 0.05, 0],
        rot: {
          spine: [0.08, 0, 0],
          spine1: [0.08, 0, 0],
          leftArm: [-0.42, 0, 0.35],
          leftForeArm: [-0.36, 0, 0],
          rightArm: [-0.42, 0, -0.35],
          rightForeArm: [-0.36, 0, 0],
          leftUpLeg: [-0.48, 0, 0],
          leftLeg: [0.76, 0, 0],
          rightUpLeg: [-0.22, 0, 0],
          rightLeg: [0.46, 0, 0],
        },
      },
      { time: 0.55, hipsOffset: [0, 0, 0] },
    ]),

    fishing: clip('fishing', 1.8, [
      {
        time: 0,
        hipsOffset: [0, 0, 0],
        rot: {
          spine: [-0.02, 0, 0],
          spine2: [-0.03, 0, 0],
          rightArm: [-0.72, 0.14, A * 0.75],
          rightForeArm: [-0.42, 0, 0],
          leftArm: [-0.52, -0.24, -A * 0.7],
          leftForeArm: [-0.48, 0, 0],
        },
      },
      {
        time: 0.9,
        hipsOffset: [0, 0.008, 0],
        rot: {
          spine: [0.03, 0, 0],
          spine2: [0.04, 0, 0],
          rightArm: [-0.8, 0.14, A * 0.75],
          rightForeArm: [-0.46, 0, 0],
          leftArm: [-0.58, -0.24, -A * 0.7],
          leftForeArm: [-0.52, 0, 0],
        },
      },
      {
        time: 1.8,
        hipsOffset: [0, 0, 0],
        rot: {
          spine: [-0.02, 0, 0],
          spine2: [-0.03, 0, 0],
          rightArm: [-0.72, 0.14, A * 0.75],
          rightForeArm: [-0.42, 0, 0],
          leftArm: [-0.52, -0.24, -A * 0.7],
          leftForeArm: [-0.48, 0, 0],
        },
      },
    ]),

    petting: clip('petting', 0.62, [
      { time: 0, hipsOffset: [0, 0, 0] },
      {
        time: 0.22,
        hipsOffset: [0, -0.055, 0],
        rot: {
          spine: [0.14, 0, 0],
          spine1: [0.15, 0, 0],
          spine2: [0.12, 0, 0],
          head: [0.16, 0, 0],
          rightArm: [-0.68, 0.18, A * 0.75],
          rightForeArm: [-0.28, 0, 0],
          leftUpLeg: [-0.36, 0, 0],
          leftLeg: [0.64, 0, 0],
          leftFoot: [-0.24, 0, 0],
          rightUpLeg: [-0.36, 0, 0],
          rightLeg: [0.64, 0, 0],
          rightFoot: [-0.24, 0, 0],
        },
      },
      {
        time: 0.42,
        hipsOffset: [0, -0.055, 0],
        rot: {
          spine: [0.14, 0, 0],
          spine1: [0.15, 0, 0],
          spine2: [0.12, 0, 0],
          head: [0.14, 0, 0],
          rightArm: [-0.58, -0.08, A * 0.75],
          rightForeArm: [-0.34, 0, 0],
          leftUpLeg: [-0.36, 0, 0],
          leftLeg: [0.64, 0, 0],
          leftFoot: [-0.24, 0, 0],
          rightUpLeg: [-0.36, 0, 0],
          rightLeg: [0.64, 0, 0],
          rightFoot: [-0.24, 0, 0],
        },
      },
      { time: 0.62, hipsOffset: [0, 0, 0] },
    ]),

    work: clip('work', 1.4, [
      {
        time: 0,
        hipsOffset: [0, 0, 0],
        rot: {
          spine: [0.05, 0, 0],
          rightArm: [-0.46, 0, A * 0.85],
          rightForeArm: [-0.38, 0, 0],
          leftArm: [-0.38, 0, -A * 0.85],
          leftForeArm: [-0.35, 0, 0],
        },
      },
      {
        time: 0.7,
        hipsOffset: [0, -0.015, 0],
        rot: {
          spine: [0.12, 0, 0],
          rightArm: [-0.72, 0, A * 0.85],
          rightForeArm: [-0.48, 0, 0],
          leftArm: [-0.5, 0, -A * 0.85],
          leftForeArm: [-0.42, 0, 0],
        },
      },
      {
        time: 1.4,
        hipsOffset: [0, 0, 0],
        rot: {
          spine: [0.05, 0, 0],
          rightArm: [-0.46, 0, A * 0.85],
          rightForeArm: [-0.38, 0, 0],
          leftArm: [-0.38, 0, -A * 0.85],
          leftForeArm: [-0.35, 0, 0],
        },
      },
    ]),

    wave: clip('wave', 1.2, [
      {
        time: 0,
        hipsOffset: [0, 0, 0],
        rot: {
          head: [0, 0, 0.05],
          rightArm: [-0.35, 0, -1.65],
          rightForeArm: [-0.75, 0, -0.25],
          rightHand: [0, 0, -0.15],
        },
      },
      {
        time: 0.3,
        hipsOffset: [0, 0.008, 0],
        rot: {
          head: [0, 0, -0.05],
          rightArm: [-0.35, 0, -1.75],
          rightForeArm: [-0.45, 0, 0.28],
          rightHand: [0, 0, 0.18],
        },
      },
      {
        time: 0.6,
        hipsOffset: [0, 0, 0],
        rot: {
          head: [0, 0, 0.05],
          rightArm: [-0.35, 0, -1.65],
          rightForeArm: [-0.75, 0, -0.25],
          rightHand: [0, 0, -0.15],
        },
      },
      {
        time: 0.9,
        hipsOffset: [0, 0.008, 0],
        rot: {
          head: [0, 0, -0.05],
          rightArm: [-0.35, 0, -1.75],
          rightForeArm: [-0.45, 0, 0.28],
          rightHand: [0, 0, 0.18],
        },
      },
      {
        time: 1.2,
        hipsOffset: [0, 0, 0],
        rot: {
          head: [0, 0, 0.05],
          rightArm: [-0.35, 0, -1.65],
          rightForeArm: [-0.75, 0, -0.25],
          rightHand: [0, 0, -0.15],
        },
      },
    ]),
  };
}

function findEmbeddedClip(
  clips: THREE.AnimationClip[],
  keywords: string[]
): THREE.AnimationClip | undefined {
  for (const kw of keywords) {
    const exact = clips.find((c) => c.name.toLowerCase() === kw);
    if (exact) return exact;
  }
  for (const kw of keywords) {
    const partial = clips.find((c) => c.name.toLowerCase().includes(kw));
    if (partial) return partial;
  }
  return undefined;
}

function markTextureShared(tex: THREE.Texture | null | undefined, label: string, outInfo: string[]): void {
  if (!tex) return;
  tex.userData.sharedAsset = true;
  const img = tex.image as { width?: number; height?: number } | undefined;
  const dims = img?.width && img?.height ? `${img.width}x${img.height}` : 'embedded';
  outInfo.push(`${label}:${dims}`);
}

export async function loadGlbCharacterTemplate(
  url = MESHY_FARMER_GLB_URL
): Promise<PreparedGlbTemplate | null> {
  const cached = templateCache.get(url);
  if (cached) return cached;

  const promise = (async (): Promise<PreparedGlbTemplate | null> => {
    const response = await fetch(url);
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (!response.ok || contentType.includes('text/html')) {
      return null;
    }

    const buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (bytes.length < 4) {
      return null;
    }
    const isGlb = bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46;
    const firstNonSpace = String.fromCharCode(...bytes.slice(0, Math.min(32, bytes.length))).trimStart();
    if (!isGlb && !firstNonSpace.startsWith('{')) {
      return null;
    }

    const loader = new GLTFLoader();
    const gltf = await loader.parseAsync(buffer, url);

    let meshCount = 0;
    let vertexCount = 0;
    let triangleCount = 0;
    let hasEmbeddedSkeleton = false;
    let hasEmbeddedSkinWeights = false;
    let hasEmbeddedMaterials = false;
    let hasEmbeddedTextures = false;
    const boneSet = new Set<string>();
    const materialSet = new Set<string>();
    const textureInfoSet = new Set<string>();

    gltf.scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(gltf.scene);

    gltf.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      meshCount++;

      const skinned = obj as THREE.SkinnedMesh;
      if (skinned.isSkinnedMesh && skinned.skeleton) {
        hasEmbeddedSkeleton = true;
        for (const b of skinned.skeleton.bones) {
          boneSet.add(b.name);
        }
      }

      const geo = mesh.geometry;
      if (geo) {
        geo.userData.sharedAsset = true;
        const pos = geo.attributes.position;
        if (pos) vertexCount += pos.count;
        if (geo.index) triangleCount += Math.floor(geo.index.count / 3);
        else if (pos) triangleCount += Math.floor(pos.count / 3);
        if (geo.attributes.skinIndex && geo.attributes.skinWeight) {
          hasEmbeddedSkinWeights = true;
        }
      }

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!m) continue;
        m.userData.sharedAsset = true;
        if (m.name) {
          hasEmbeddedMaterials = true;
          materialSet.add(m.name);
        }
        const std = m as THREE.MeshStandardMaterial;
        const texLogs: string[] = [];
        markTextureShared(std.map, 'baseColor', texLogs);
        markTextureShared(std.normalMap, 'normal', texLogs);
        markTextureShared(std.roughnessMap, 'roughness', texLogs);
        markTextureShared(std.metalnessMap, 'metalness', texLogs);
        markTextureShared(std.aoMap, 'ao', texLogs);
        markTextureShared(std.emissiveMap, 'emissive', texLogs);
        if (texLogs.length > 0) {
          hasEmbeddedTextures = true;
          hasEmbeddedMaterials = true;
          for (const t of texLogs) textureInfoSet.add(t);
        }
      }
    });

    if (meshCount === 0) {
      throw new Error(`No mesh found inside ${url}`);
    }
    if (!hasEmbeddedSkeleton || !hasEmbeddedSkinWeights) {
      throw new Error(`Rigged skeleton or skin weights missing inside ${url}`);
    }

    const rawHeight = Math.max(0.001, box.max.y - box.min.y);

    return {
      scene: gltf.scene,
      embeddedClips: gltf.animations,
      rawBoundsMin: box.min.clone(),
      rawBoundsMax: box.max.clone(),
      rawHeight,
      meshCount,
      vertexCount,
      triangleCount,
      hasEmbeddedSkeleton,
      hasEmbeddedSkinWeights,
      boneNames: Array.from(boneSet),
      hasEmbeddedMaterials,
      materialNames: Array.from(materialSet),
      hasEmbeddedTextures,
      textureInfo: Array.from(textureInfoSet),
    };
  })();

  templateCache.set(url, promise);
  return promise;
}

export async function loadMeshyFarmerTemplate(): Promise<PreparedGlbTemplate | null> {
  return loadGlbCharacterTemplate(MESHY_FARMER_GLB_URL);
}

export async function preloadCharacterProfile(
  profileId: CharacterModelId
): Promise<PreparedGlbTemplate | null> {
  const profile = CHARACTER_MODEL_PROFILES[profileId] || CHARACTER_MODEL_PROFILES.farmer_male;
  return loadGlbCharacterTemplate(profile.url);
}

export interface CreateGlbPlayerRigOptions {
  profileId?: CharacterModelId;
  modelUrl?: string;
  targetHeight?: number;
  armRelaxAngle?: number;
  fallbackAppearance?: Partial<CharacterAppearance>;
  onReady?: (report: MeshyInspectionReport) => void;
  onFallbackCreated?: (fallbackRoot: THREE.Group, fallbackRig: HumanoidRig) => void;
  onGlbCloned?: (clonedScene: THREE.Object3D, boneMap: BoneMap) => void;
}

function disposeNonSharedSubtree(node: THREE.Object3D): void {
  node.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !mesh.geometry.userData?.sharedAsset) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((mat) => {
          if (mat && !mat.userData?.sharedAsset) mat.dispose();
        });
      } else if (!mesh.material.userData?.sharedAsset) {
        mesh.material.dispose();
      }
    }
    const skinned = obj as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh && skinned.skeleton) {
      skinned.skeleton.dispose();
    }
  });
}

export function createGlbPlayerRig(options: CreateGlbPlayerRigOptions = {}): HumanoidRig {
  const profile = CHARACTER_MODEL_PROFILES[options.profileId || 'farmer_male'];
  const modelUrl = options.modelUrl || profile.url;
  const targetHeight = options.targetHeight ?? profile.targetHeight;
  const armRelaxAngle = options.armRelaxAngle ?? profile.armRelaxAngle;

  const root = new THREE.Group();
  root.name = 'GlbPlayerRoot';

  const mixer = new THREE.AnimationMixer(root);
  const actions = {} as Record<HumanoidAnimState, THREE.AnimationAction>;

  let currentState: HumanoidAnimState = 'idle';
  let desiredState: HumanoidAnimState = 'idle';
  let desiredFade = 0.14;
  let currentToolId = '';
  let loaded = false;
  let useFallback = true;
  let disposed = false;
  let toolSocket: THREE.Group = new THREE.Group();
  let ownedSkeletons: THREE.Skeleton[] = [];

  // Calibrated 3D fashion sockets attached to GLB bones
  const headHatSocket = new THREE.Group();
  const headEyewearSocket = new THREE.Group();
  const neckFashionSocket = new THREE.Group();
  const backFashionSocket = new THREE.Group();
  const torsoFashionSocket = new THREE.Group();
  const waistFashionSocket = new THREE.Group();
  const auraFashionSocket = new THREE.Group();
  let animatedFashionParts: THREE.Object3D[] = [];
  let fashionAnimTime = 0;

  let latestAppearance: CharacterAppearance = {
    shirtColor: options.fallbackAppearance?.shirtColor || '#d97706',
    hatStyle: options.fallbackAppearance?.hatStyle || 'straw',
    outfitStyle: options.fallbackAppearance?.outfitStyle || 'overalls',
    accessory: options.fallbackAppearance?.accessory || 'none',
    eyewear: options.fallbackAppearance?.eyewear || 'none',
    aura: options.fallbackAppearance?.aura || 'none',
    hairColor: options.fallbackAppearance?.hairColor,
    skinColor: options.fallbackAppearance?.skinColor,
    pantsColor: options.fallbackAppearance?.pantsColor,
    apronColor: options.fallbackAppearance?.apronColor,
    isFemale: options.fallbackAppearance?.isFemale ?? profile.id === 'farmer_female',
  };
  let appliedAppearanceSig = '';

  const fallbackRig: HumanoidRig = createHumanoidRig(latestAppearance);
  root.add(fallbackRig.root);
  options.onFallbackCreated?.(fallbackRig.root, fallbackRig);

  const clipTimeScale: Partial<Record<HumanoidAnimState, number>> = {
    walk: 1.3,
    run: 1.12,
  };

  const disposeToolChildren = () => {
    while (toolSocket.children.length > 0) {
      const child = toolSocket.children[0];
      toolSocket.remove(child);
      child.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) {
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
    }
  };

  const clearAllFashionSockets = () => {
    disposeFashionGroup(headHatSocket);
    disposeFashionGroup(headEyewearSocket);
    disposeFashionGroup(neckFashionSocket);
    disposeFashionGroup(backFashionSocket);
    disposeFashionGroup(torsoFashionSocket);
    disposeFashionGroup(waistFashionSocket);
    disposeFashionGroup(auraFashionSocket);
    animatedFashionParts = [];
  };

  const applyFashionToGlb = (app: CharacterAppearance) => {
    const sig = `${app.shirtColor}|${app.hatStyle}|${app.outfitStyle}|${app.accessory}|${app.eyewear || 'none'}|${app.aura || 'none'}`;
    if (sig === appliedAppearanceSig) return;
    appliedAppearanceSig = sig;
    clearAllFashionSockets();

    const accent = app.shirtColor || '#d97706';
    const hatMesh = buildHatFashionMesh(app.hatStyle || 'straw', accent);
    if (hatMesh) headHatSocket.add(hatMesh);

    const eyeMesh = buildEyewearFashionMesh(app.eyewear || 'none');
    if (eyeMesh) headEyewearSocket.add(eyeMesh);

    const outfitAccents = buildOutfitAccentMesh(app.outfitStyle || 'overalls', accent);
    if (outfitAccents.torsoGroup) torsoFashionSocket.add(outfitAccents.torsoGroup);
    if (outfitAccents.waistGroup) waistFashionSocket.add(outfitAccents.waistGroup);

    const accBuild = buildAccessoryFashionMeshes(app.accessory || 'none', accent);
    if (accBuild.neckGroup) neckFashionSocket.add(accBuild.neckGroup);
    if (accBuild.backGroup) backFashionSocket.add(accBuild.backGroup);
    if (accBuild.waistGroup) waistFashionSocket.add(accBuild.waistGroup);
    if (accBuild.animatedParts.length > 0) {
      animatedFashionParts.push(...accBuild.animatedParts);
    }

    const auraMesh = buildAuraFashionMesh(app.aura || 'none');
    if (auraMesh) auraFashionSocket.add(auraMesh);
  };

  const applyToolToSocket = (toolId: string) => {
    disposeToolChildren();
    if (toolId) {
      const toolMesh = buildHeldToolMesh(toolId);
      toolSocket.add(toolMesh);
    }
  };

  const playAnimation = (state: HumanoidAnimState, fadeDuration = 0.14) => {
    desiredState = state;
    desiredFade = fadeDuration;
    if (useFallback) {
      fallbackRig.playAnimation(state, fadeDuration);
      currentState = fallbackRig.currentState;
      return;
    }
    if (!loaded || !actions[state]) return;

    const targetScale = clipTimeScale[state] ?? 1;

    if (state === currentState) {
      const active = actions[state];
      if (active.loop === THREE.LoopOnce && !active.isRunning()) {
        active.stopFading().reset().setEffectiveTimeScale(targetScale).setEffectiveWeight(1).play();
      }
      return;
    }

    const prev = actions[currentState];
    const next = actions[state];
    const fade = Math.max(0, fadeDuration);

    next.enabled = true;
    next.stopFading().reset().setEffectiveTimeScale(targetScale).setEffectiveWeight(1).play();

    if (fade <= 0.001) {
      (Object.keys(actions) as HumanoidAnimState[]).forEach((k) => {
        if (k !== state) {
          actions[k].stopFading().stop();
        }
      });
    } else {
      if (prev && prev !== next) {
        prev.enabled = true;
        prev.crossFadeTo(next, fade, false);
      }
      (Object.keys(actions) as HumanoidAnimState[]).forEach((k) => {
        const other = actions[k];
        if (other !== next && other !== prev && other.isRunning()) {
          other.fadeOut(fade);
        }
      });
    }
    currentState = state;
  };

  loadGlbCharacterTemplate(modelUrl)
    .then((tpl) => {
      if (disposed || !tpl) return;

      useFallback = false;
      root.remove(fallbackRig.root);
      fallbackRig.mixer.stopAllAction();
      fallbackRig.mixer.uncacheRoot(fallbackRig.root);
      disposeNonSharedSubtree(fallbackRig.root);

      const cloned = SkeletonUtils.clone(tpl.scene);
      const scaleFactor = Math.abs(tpl.rawHeight - targetHeight) < 0.04 ? 1 : targetHeight / tpl.rawHeight;
      cloned.scale.setScalar(scaleFactor);
      cloned.position.set(0, -tpl.rawBoundsMin.y * scaleFactor, 0);

      cloned.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.frustumCulled = false;
        }
        const skinned = obj as THREE.SkinnedMesh;
        if (skinned.isSkinnedMesh && skinned.skeleton) {
          ownedSkeletons.push(skinned.skeleton);
        }
      });

      root.add(cloned);

      // Inspect cloned skeleton and build rest-pose conjugation map
      const { boneMap, allBones } = resolveMixamoBoneMap(cloned);
      options.onGlbCloned?.(cloned, boneMap);
      const restMap = captureRestPose(cloned, allBones);

      // Calibrate upright fashion sockets onto Head, Neck, UpperChest (Spine2), and Hips
      const alignSocketToUprightBone = (
        socket: THREE.Group,
        bone: THREE.Object3D,
        offsetWorldX: number,
        offsetWorldY: number,
        offsetWorldZ: number
      ) => {
        const boneWorldQ = new THREE.Quaternion();
        bone.getWorldQuaternion(boneWorldQ);
        const invQ = boneWorldQ.clone().invert();
        socket.quaternion.copy(invQ);
        const localOffset = new THREE.Vector3(offsetWorldX, offsetWorldY, offsetWorldZ)
          .divideScalar(scaleFactor)
          .applyQuaternion(invQ);
        socket.position.copy(localOffset);
        socket.scale.setScalar(1 / scaleFactor);
        bone.add(socket);
      };

      const headBone = boneMap.head || cloned;
      let headSpanWorld = 0.25 * scaleFactor;
      if (boneMap.head && boneMap.headTop) {
        const hw = new THREE.Vector3();
        const tw = new THREE.Vector3();
        boneMap.head.getWorldPosition(hw);
        boneMap.headTop.getWorldPosition(tw);
        const measured = tw.y - hw.y;
        if (measured > 0.14 && measured < 0.42) headSpanWorld = measured;
      }
      alignSocketToUprightBone(headHatSocket, headBone, 0, headSpanWorld * 0.84, -0.006);
      alignSocketToUprightBone(
        headEyewearSocket,
        headBone,
        0,
        headSpanWorld * 0.5,
        profile.id === 'farmer_female' ? 0.128 : 0.134
      );
      alignSocketToUprightBone(
        neckFashionSocket,
        boneMap.neck || boneMap.spine2 || cloned,
        0,
        0.01,
        0.008
      );
      alignSocketToUprightBone(
        backFashionSocket,
        boneMap.spine2 || boneMap.spine1 || cloned,
        0,
        0.035,
        -0.11
      );
      alignSocketToUprightBone(
        torsoFashionSocket,
        boneMap.spine2 || boneMap.spine1 || cloned,
        0,
        -0.02,
        0
      );
      alignSocketToUprightBone(waistFashionSocket, boneMap.hips || cloned, 0, 0.0, 0);
      root.add(auraFashionSocket);

      // Attach held tool socket to the actual RightHand bone and calibrate orientation
      // against the relaxed standing arm pose so held tools point naturally forward.
      const handBone = boneMap.rightHand || boneMap.leftHand || cloned;
      toolSocket = new THREE.Group();
      toolSocket.name = 'RightHandToolSocket';
      if (boneMap.rightHand) {
        const handWorldQ = new THREE.Quaternion();
        boneMap.rightHand.getWorldQuaternion(handWorldQ);
        const relaxRotZ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), armRelaxAngle);
        const relaxedHandWorldQ = relaxRotZ.multiply(handWorldQ);
        toolSocket.position.set(0, 0.055, 0.015);
        toolSocket.quaternion.copy(relaxedHandWorldQ).invert();
      } else {
        toolSocket.position.set(0, -0.04, 0.02);
      }
      handBone.add(toolSocket);

      // Reuse embedded Walking / Running clips directly; synthesize remaining farming & life states
      const embeddedWalk = findEmbeddedClip(tpl.embeddedClips, ['walking', 'walk']);
      const embeddedRun = findEmbeddedClip(tpl.embeddedClips, ['running', 'run']);
      const synthClips = createSynthesizedClips(boneMap, allBones, restMap, armRelaxAngle);

      const fallbackWalk = synthClips.turn;
      const fallbackRun = synthClips.turn;

      const allClips: Record<HumanoidAnimState, THREE.AnimationClip> = {
        ...synthClips,
        walk: embeddedWalk || fallbackWalk,
        run: embeddedRun || fallbackRun,
      };

      const onceStates = new Set<HumanoidAnimState>([
        'hoeing',
        'watering',
        'planting',
        'harvesting',
        'interacting',
        'petting',
        'jump',
      ]);

      (Object.keys(allClips) as HumanoidAnimState[]).forEach((key) => {
        const action = mixer.clipAction(allClips[key], cloned);
        if (onceStates.has(key)) {
          action.setLoop(THREE.LoopOnce, 1);
          action.clampWhenFinished = true;
        }
        actions[key] = action;
      });

      const report: MeshyInspectionReport = {
        url: modelUrl,
        profileId: profile.id,
        meshCount: tpl.meshCount,
        vertexCount: tpl.vertexCount,
        triangleCount: tpl.triangleCount,
        hasEmbeddedSkeleton: tpl.hasEmbeddedSkeleton,
        hasEmbeddedSkinWeights: tpl.hasEmbeddedSkinWeights,
        boneCount: tpl.boneNames.length,
        boneNames: tpl.boneNames,
        hasEmbeddedMaterials: tpl.hasEmbeddedMaterials,
        materialNames: tpl.materialNames,
        hasEmbeddedTextures: tpl.hasEmbeddedTextures,
        textureInfo: tpl.textureInfo,
        embeddedAnimationNames: tpl.embeddedClips.map((c) => c.name),
        embeddedClips: tpl.embeddedClips.map((c) => ({
          name: c.name,
          duration: Number(c.duration.toFixed(4)),
          trackCount: c.tracks.length,
        })),
        reusedEmbeddedAnimations: {
          ...(embeddedWalk ? { walk: embeddedWalk.name } : {}),
          ...(embeddedRun ? { run: embeddedRun.name } : {}),
        },
        synthesizedAnimationNames: Object.keys(synthClips),
        availableAnimationNames: Object.keys(allClips),
        boundsMin: [
          Number((tpl.rawBoundsMin.x * scaleFactor).toFixed(4)),
          0,
          Number((tpl.rawBoundsMin.z * scaleFactor).toFixed(4)),
        ],
        boundsMax: [
          Number((tpl.rawBoundsMax.x * scaleFactor).toFixed(4)),
          Number((tpl.rawHeight * scaleFactor).toFixed(4)),
          Number((tpl.rawBoundsMax.z * scaleFactor).toFixed(4)),
        ],
        appliedScale: Number(scaleFactor.toFixed(4)),
      };

      if (typeof window !== 'undefined') {
        const w = window as unknown as Record<string, unknown>;
        w.__MESHY_GLB_REPORT__ = report;
        w.__PLAYER_GLB_REPORT__ = report;
      }

      loaded = true;
      currentState = 'idle';
      if (actions[desiredState]) {
        const ts = clipTimeScale[desiredState] ?? 1;
        actions[desiredState].reset().setEffectiveTimeScale(ts).setEffectiveWeight(1).play();
        currentState = desiredState;
      } else {
        actions.idle.play();
      }
      mixer.update(0);
      applyFashionToGlb(latestAppearance);
      if (currentToolId) {
        applyToolToSocket(currentToolId);
      }
      options.onReady?.(report);
    })
    .catch((err) => {
      console.warn('[GlbCharacter] Using procedural farmer rig fallback:', err);
    });

  return {
    root,
    mixer,
    actions,
    get currentState() {
      return useFallback ? fallbackRig.currentState : currentState;
    },
    setAppearance(appearance: CharacterAppearance) {
      latestAppearance = { ...latestAppearance, ...appearance };
      if (useFallback) {
        fallbackRig.setAppearance(latestAppearance);
      } else if (loaded) {
        applyFashionToGlb(latestAppearance);
      }
    },
    setHeldTool(toolId: string) {
      if (toolId === currentToolId) return;
      currentToolId = toolId;
      if (useFallback) {
        fallbackRig.setHeldTool(toolId);
      } else if (loaded) {
        applyToolToSocket(toolId);
      }
    },
    playAnimation(state: HumanoidAnimState, fadeDuration = 0.14) {
      playAnimation(state, fadeDuration);
    },
    update(delta: number) {
      fashionAnimTime += delta;
      if (useFallback) {
        fallbackRig.update(delta);
      } else if (loaded) {
        mixer.update(delta);
        for (let i = 0; i < animatedFashionParts.length; i++) {
          const part = animatedFashionParts[i];
          if (part.userData.isWing) {
            const side = (part.userData.wingSide as number) || 1;
            part.rotation.y = side * (0.12 + Math.sin(fashionAnimTime * 4.2) * 0.14);
          } else if (part.userData.isCape) {
            part.rotation.x = 0.08 + Math.sin(fashionAnimTime * 3.1) * 0.06;
          } else if (part.userData.isTail) {
            part.rotation.y = Math.sin(fashionAnimTime * 4.5) * 0.25;
          }
        }
        if (auraFashionSocket.children.length > 0) {
          const auraObj = auraFashionSocket.children[0];
          auraObj.rotation.y += delta * 0.9;
          for (let i = 0; i < auraObj.children.length; i++) {
            const c = auraObj.children[i];
            if (typeof c.userData.auraPhase === 'number') {
              c.position.y += Math.sin(fashionAnimTime * 2.6 + c.userData.auraPhase) * delta * 0.14;
            }
          }
        }
      }
    },
    dispose() {
      disposed = true;
      fallbackRig.mixer.stopAllAction();
      fallbackRig.mixer.uncacheRoot(fallbackRig.root);
      disposeNonSharedSubtree(fallbackRig.root);
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
      disposeToolChildren();
      clearAllFashionSockets();
      for (const skel of ownedSkeletons) {
        skel.dispose();
      }
      ownedSkeletons = [];
    },
  };
}

export function createMeshyPlayerRig(
  onReady?: (report: MeshyInspectionReport) => void,
  profileId: CharacterModelId = 'farmer_male'
): HumanoidRig {
  return createGlbPlayerRig({ profileId, onReady });
}
