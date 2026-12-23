import * as THREE from 'three';
import { getBackpack } from './backpacks';
import { getMount } from './mounts';
import { getSuit } from './suits';
import type {
  BackpackId,
  BiomeId,
  Boss,
  BossKind,
  Enemy,
  EnemyKind,
  MountId,
  PlayerState,
  SuitId,
} from './types';

export interface PlayerRig3D {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  torso: THREE.Mesh;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  mountGroup: THREE.Group;
  backpackGroup: THREE.Group;
  meleeArc: THREE.Mesh;
  auraMesh: THREE.Mesh;
  suitId: SuitId;
  mountId: MountId;
  backpackId: BackpackId;
  animatedParts: THREE.Object3D[];
}

export interface EnemyRig3D {
  root: THREE.Group;
  body: THREE.Group;
  webMesh: THREE.Mesh;
  kind: EnemyKind;
  animatedParts: THREE.Object3D[];
  flashMaterials: THREE.MeshStandardMaterial[];
}

export interface BossRig3D {
  root: THREE.Group;
  body: THREE.Group;
  aura: THREE.Mesh;
  kind: BossKind;
  animatedParts: THREE.Object3D[];
  flashMaterials: THREE.MeshStandardMaterial[];
}

export function createSurfaceTexture(
  baseHex: string,
  accentHex: string,
  pattern: 'brick' | 'grid' | 'stone' | 'ice' | 'sand' | 'magma' | 'cloud' | 'moss',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  if (pattern === 'brick') {
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    for (let y = 0; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = offset; x < 256; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 32);
        ctx.stroke();
      }
    }
  } else if (pattern === 'grid') {
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    for (let i = 0; i <= 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
  } else if (pattern === 'ice') {
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.28;
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 28, 0);
      ctx.lineTo(i * 28 + 14, 0);
      ctx.lineTo(i * 28 - 40, 256);
      ctx.lineTo(i * 28 - 54, 256);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (pattern === 'magma') {
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      const sx = (i * 47) % 256;
      const sy = (i * 83) % 256;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 28, sy + 18);
      ctx.lineTo(sx + 10, sy + 52);
      ctx.stroke();
    }
  } else if (pattern === 'sand' || pattern === 'cloud') {
    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 6;
    for (let y = 16; y < 256; y += 32) {
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 16) {
        const wy = y + Math.sin((x / 256) * Math.PI * 2) * 8;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = accentHex;
    for (let i = 0; i < 40; i++) {
      const rx = (i * 73) % 240;
      const ry = (i * 97) % 240;
      ctx.globalAlpha = 0.22;
      ctx.fillRect(rx, ry, 14 + (i % 16), 10 + (i % 12));
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWindowFacadeTexture(
  wallHex: string,
  litHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 256, 512);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let y = 14; y < 498; y += 22) {
    for (let x = 14; x < 242; x += 26) {
      const lit = rand() > 0.42;
      ctx.fillStyle = lit ? litHex : 'rgba(15, 23, 42, 0.72)';
      ctx.globalAlpha = lit ? 0.45 + rand() * 0.5 : 0.85;
      ctx.fillRect(x, y, 16, 12);
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeStdMat(
  color: string | number,
  roughness = 0.48,
  metalness = 0.15,
  emissive?: string | number,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: emissive !== undefined ? new THREE.Color(emissive) : new THREE.Color(0x000000),
    emissiveIntensity,
  });
}

function buildBackpack3D(backpackId: BackpackId, animatedParts: THREE.Object3D[]): THREE.Group {
  const group = new THREE.Group();
  const bp = getBackpack(backpackId);
  if (!bp) return group;

  const primaryMat = makeStdMat(bp.primary, 0.35, 0.25);
  const secondaryMat = makeStdMat(bp.secondary, 0.55, 0.2);
  const accentMat = makeStdMat(bp.accent, 0.22, 0.7, bp.glowColor, 0.45);

  // Main pack shell
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.42), primaryMat);
  pack.position.set(-0.24, 0.04, 0);
  pack.castShadow = true;
  group.add(pack);

  // Top flap / pocket
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.38), secondaryMat);
  flap.position.set(-0.25, 0.24, 0);
  group.add(flap);

  // Glowing emblem plate
  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), accentMat);
  emblem.position.set(-0.42, 0.05, 0);
  group.add(emblem);

  if (backpackId === 'docock') {
    const armMat = makeStdMat('#94a3b8', 0.22, 0.85);
    const clawMat = makeStdMat('#facc15', 0.2, 0.9, '#eab308', 0.5);
    const offsets: Array<[number, number]> = [
      [0.18, 0.2],
      [0.18, -0.2],
      [-0.12, 0.2],
      [-0.12, -0.2],
    ];
    offsets.forEach(([oy, oz], idx) => {
      const tentacle = new THREE.Group();
      tentacle.position.set(-0.34, oy, oz);
      const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.52, 8), armMat);
      seg1.rotation.z = Math.PI * 0.45;
      seg1.position.set(-0.22, oy > 0 ? 0.16 : -0.1, 0);
      tentacle.add(seg1);
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 6), clawMat);
      claw.rotation.z = Math.PI * 0.5;
      claw.position.set(-0.5, oy > 0 ? 0.24 : -0.16, 0);
      tentacle.add(claw);
      tentacle.userData = { animKind: 'tentacle', phase: idx * 1.4 };
      animatedParts.push(tentacle);
      group.add(tentacle);
    });
  } else if (backpackId === 'flower') {
    const petalMat = makeStdMat('#f472b6', 0.35, 0.1, '#f472b6', 0.4);
    const centerMat = makeStdMat('#fde047', 0.25, 0.3, '#facc15', 0.65);
    const flower = new THREE.Group();
    flower.position.set(-0.44, 0.08, 0);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), petalMat);
      petal.scale.set(0.45, 1, 1);
      petal.position.set(0, Math.sin(ang) * 0.15, Math.cos(ang) * 0.15);
      flower.add(petal);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), centerMat);
    flower.add(core);
    flower.userData = { animKind: 'spinX' };
    animatedParts.push(flower);
    group.add(flower);
  } else if (backpackId === 'zeus' || backpackId === 'gwen') {
    const wingMat = makeStdMat(bp.accent, 0.2, 0.7, bp.glowColor, 0.6);
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.22), wingMat);
      wing.position.set(-0.4, 0.15, side * 0.24);
      wing.rotation.x = side * 0.35;
      wing.rotation.z = 0.25;
      wing.userData = { animKind: 'wing', side };
      animatedParts.push(wing);
      group.add(wing);
    });
  }

  return group;
}

function buildMount3D(mountId: MountId, animatedParts: THREE.Object3D[]): THREE.Group {
  const group = new THREE.Group();
  const mount = getMount(mountId);
  if (!mount) return group;

  const primaryMat = makeStdMat(mount.primary, 0.32, 0.35);
  const secondaryMat = makeStdMat(mount.secondary, 0.45, 0.25);
  const accentMat = makeStdMat(mount.accent, 0.2, 0.75, mount.glowColor, 0.55);
  const tireMat = makeStdMat('#111827', 0.8, 0.1);

  if (mountId === 'moto') {
    // Chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.42, 0.62), primaryMat);
    chassis.position.set(0, 0.42, 0);
    chassis.castShadow = true;
    group.add(chassis);
    // Windshield / fairing
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.38, 0.56), secondaryMat);
    cowl.position.set(0.45, 0.66, 0);
    cowl.rotation.z = -0.35;
    group.add(cowl);
    // Wheels
    [-0.58, 0.58].forEach((wx) => {
      const wheel = new THREE.Group();
      wheel.position.set(wx, 0.28, 0);
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.09, 10, 18), tireMat);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 10), accentMat);
      rim.rotation.x = Math.PI / 2;
      wheel.add(tire, rim);
      wheel.userData = { animKind: 'wheel' };
      animatedParts.push(wheel);
      group.add(wheel);
    });
    // Exhaust flame
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 8), accentMat);
    flame.rotation.z = Math.PI / 2;
    flame.position.set(-0.98, 0.4, 0);
    flame.userData = { animKind: 'pulse' };
    animatedParts.push(flame);
    group.add(flame);
  } else if (mountId === 'jet') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.24, 0.7), primaryMat);
    body.position.set(0, 0.28, 0);
    body.castShadow = true;
    group.add(body);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.1, 1.9), secondaryMat);
    wing.position.set(-0.1, 0.28, 0);
    group.add(wing);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 8), accentMat);
    nose.rotation.z = -Math.PI / 2;
    nose.position.set(1.05, 0.28, 0);
    group.add(nose);
    [-0.25, 0.25].forEach((tz) => {
      const thruster = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.46, 8), accentMat);
      thruster.rotation.z = Math.PI / 2;
      thruster.position.set(-1.05, 0.26, tz);
      thruster.userData = { animKind: 'pulse' };
      animatedParts.push(thruster);
      group.add(thruster);
    });
  } else if (mountId === 'trex' || mountId === 'dragon') {
    // Dino / Dragon body
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.62, 0.72), primaryMat);
    body.position.set(0, 0.56, 0);
    body.castShadow = true;
    group.add(body);
    // Head + jaw
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.56), primaryMat);
    head.position.set(0.76, 0.88, 0);
    group.add(head);
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.58), accentMat);
    eye.position.set(0.88, 0.96, 0);
    group.add(eye);
    // Tail
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.15, 8), secondaryMat);
    tail.rotation.z = Math.PI * 0.56;
    tail.position.set(-1.05, 0.58, 0);
    tail.userData = { animKind: 'tail' };
    animatedParts.push(tail);
    group.add(tail);
    // Legs
    [-0.26, 0.26].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.22), secondaryMat);
      leg.position.set(-0.08, 0.22, lz);
      group.add(leg);
    });
    if (mountId === 'dragon') {
      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 1.15), accentMat);
        wing.position.set(-0.05, 0.86, side * 0.72);
        wing.userData = { animKind: 'wing', side };
        animatedParts.push(wing);
        group.add(wing);
      });
    }
  } else if (mountId === 'shark') {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 1.1, 6, 12), primaryMat);
    body.rotation.z = Math.PI / 2;
    body.position.set(0, 0.45, 0);
    body.castShadow = true;
    group.add(body);
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 6), secondaryMat);
    dorsal.position.set(-0.05, 0.88, 0);
    dorsal.rotation.z = 0.25;
    group.add(dorsal);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.62, 6), secondaryMat);
    tail.rotation.z = Math.PI / 2;
    tail.position.set(-1.02, 0.48, 0);
    tail.userData = { animKind: 'tail' };
    animatedParts.push(tail);
    group.add(tail);
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.64), accentMat);
    eyes.position.set(0.65, 0.54, 0);
    group.add(eyes);
  } else if (mountId === 'falcon') {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.9, 6, 10), primaryMat);
    body.rotation.z = Math.PI / 2;
    body.position.set(0, 0.48, 0);
    group.add(body);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 6), accentMat);
    beak.rotation.z = -Math.PI / 2;
    beak.position.set(0.84, 0.54, 0);
    group.add(beak);
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 1.3), secondaryMat);
      wing.position.set(0, 0.6, side * 0.78);
      wing.userData = { animKind: 'wing', side };
      animatedParts.push(wing);
      group.add(wing);
    });
  } else {
    // lightning_sheep or unicorn
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.85, 8, 12), primaryMat);
    body.rotation.z = Math.PI / 2;
    body.position.set(0, 0.5, 0);
    body.castShadow = true;
    group.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.38), secondaryMat);
    head.position.set(0.7, 0.78, 0);
    group.add(head);
    if (mountId === 'unicorn') {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.52, 8), accentMat);
      horn.rotation.z = -0.55;
      horn.position.set(0.95, 1.05, 0);
      group.add(horn);
      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.16), makeStdMat('#f472b6', 0.3, 0.2, '#ec4899', 0.4));
      mane.position.set(0.32, 0.92, 0);
      group.add(mane);
    } else {
      [-1, 1].forEach((side) => {
        const bolt = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.36, 5), accentMat);
        bolt.position.set(0.66, 1.04, side * 0.22);
        bolt.rotation.x = side * 0.35;
        group.add(bolt);
      });
    }
    [
      [-0.36, -0.2],
      [-0.36, 0.2],
      [0.36, -0.2],
      [0.36, 0.2],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.44, 8), secondaryMat);
      leg.position.set(lx, 0.22, lz);
      group.add(leg);
    });
  }

  return group;
}

export function buildPlayerRig3D(
  suitId: SuitId,
  mountId: MountId,
  backpackId: BackpackId
): PlayerRig3D {
  const spec = getSuit(suitId);
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const animatedParts: THREE.Object3D[] = [];

  const isMetallicSuit =
    suitId === 'iron' || suitId === 'zeus' || suitId === 'omega' || suitId === 'pharaoh';
  const primaryMat = makeStdMat(
    spec.primary,
    isMetallicSuit ? 0.24 : 0.52,
    isMetallicSuit ? 0.78 : 0.18
  );
  const secondaryMat = makeStdMat(
    spec.secondary,
    isMetallicSuit ? 0.28 : 0.62,
    isMetallicSuit ? 0.72 : 0.12
  );
  const accentMat = makeStdMat(spec.accent, 0.32, 0.55);
  const eyeMat = makeStdMat(spec.eyeColor, 0.12, 0.2, spec.eyeColor, 0.65);
  const emblemMat = makeStdMat(spec.emblemColor, 0.25, 0.6, spec.emblemColor, 0.2);

  // Pelvis / hips
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.42), secondaryMat);
  pelvis.position.set(0, 0.64, 0);
  pelvis.castShadow = true;
  bodyGroup.add(pelvis);

  // Torso (broad heroic V-taper)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.52, 0.5), primaryMat);
  torso.position.set(0, 0.96, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Belt accent
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.52), accentMat);
  belt.position.set(0, 0.74, 0);
  bodyGroup.add(belt);

  // Chest Spider Emblem (front + side read)
  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), emblemMat);
  emblem.scale.set(0.4, 1.15, 0.9);
  emblem.position.set(0.22, 1.0, 0);
  bodyGroup.add(emblem);

  // Head + Expressive Angled Spider Lenses
  const head = new THREE.Group();
  head.position.set(0, 1.38, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), primaryMat);
  skull.scale.set(0.96, 1.08, 0.94);
  skull.castShadow = true;
  head.add(skull);

  [-1, 1].forEach((side) => {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.15), accentMat);
    rim.position.set(0.17, 0.03, side * 0.09);
    rim.rotation.x = side * -0.26;
    head.add(rim);

    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.085, 0.115), eyeMat);
    lens.position.set(0.185, 0.03, side * 0.09);
    lens.rotation.x = side * -0.26;
    head.add(lens);
  });
  bodyGroup.add(head);

  // Arms (articulated at shoulders)
  const makeArm = (zOff: number): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(0, 1.14, zOff);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.24, 6, 8), primaryMat);
    upper.position.set(0, -0.14, 0);
    upper.castShadow = true;
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.22, 6, 8), secondaryMat);
    fore.position.set(0.04, -0.38, 0);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 8), accentMat);
    cuff.position.set(0.05, -0.45, 0);
    arm.add(upper, fore, cuff);
    return arm;
  };
  const leftArm = makeArm(0.32);
  const rightArm = makeArm(-0.32);
  bodyGroup.add(leftArm, rightArm);

  // Legs (articulated at hips)
  const makeLeg = (zOff: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(0, 0.58, zOff);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.26, 6, 8), secondaryMat);
    thigh.position.set(0, -0.18, 0);
    thigh.castShadow = true;
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.26, 6, 8), primaryMat);
    boot.position.set(0, -0.44, 0);
    boot.castShadow = true;
    leg.add(thigh, boot);
    return leg;
  };
  const leftLeg = makeLeg(0.14);
  const rightLeg = makeLeg(-0.14);
  bodyGroup.add(leftLeg, rightLeg);

  // Backpack
  const backpackGroup = buildBackpack3D(backpackId, animatedParts);
  backpackGroup.position.set(0, 0.96, 0);
  bodyGroup.add(backpackGroup);

  // Mount
  const mountGroup = buildMount3D(mountId, animatedParts);
  if (mountId !== 'none') {
    bodyGroup.position.y = 0.55;
  }

  // Melee energy slash arc (hidden until attackTimer > 0)
  const meleeMat = new THREE.MeshBasicMaterial({
    color: spec.webColor,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  const meleeArc = new THREE.Mesh(new THREE.RingGeometry(0.45, 1.05, 16, 1, -1.0, 2.0), meleeMat);
  meleeArc.position.set(0.65, 0.9, 0);
  meleeArc.visible = false;
  bodyGroup.add(meleeArc);

  // Subtle suit aura ring for high-tier suits
  const auraColor = spec.auraColor ? spec.webColor : spec.primary;
  const auraMat = new THREE.MeshBasicMaterial({
    color: auraColor,
    transparent: true,
    opacity: spec.auraColor ? 0.28 : 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const auraMesh = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.82, 24), auraMat);
  auraMesh.rotation.x = Math.PI / 2;
  auraMesh.position.y = 0.04;
  auraMesh.visible = Boolean(spec.auraColor);

  root.add(mountGroup, bodyGroup, auraMesh);

  return {
    root,
    bodyGroup,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    mountGroup,
    backpackGroup,
    meleeArc,
    auraMesh,
    suitId,
    mountId,
    backpackId,
    animatedParts,
  };
}

export function updatePlayerRig3D(rig: PlayerRig3D, player: PlayerState, worldTime: number): void {
  const speed = Math.abs(player.vx);
  const running = player.grounded && speed > 22;

  // Facing rotation smoothly snapped around Y (facing +1 = +X, facing -1 = -X)
  rig.root.rotation.y = player.facing === 1 ? 0 : Math.PI;

  // Squash, stretch & crouch
  const crouchScaleY = player.crouching ? 0.66 : 1.0;
  rig.bodyGroup.scale.set(player.squashX, player.squashY * crouchScaleY, 1);

  // Run / Air / Swing animation
  if (player.swingAnchor) {
    rig.bodyGroup.rotation.z = THREE.MathUtils.clamp(-player.vx * 0.0007 * player.facing, -0.5, 0.5);
    rig.leftArm.rotation.z = 2.45;
    rig.rightArm.rotation.z = -0.55;
    rig.leftLeg.rotation.z = 0.45;
    rig.rightLeg.rotation.z = -0.35;
  } else if (running) {
    const stride = Math.sin(player.animTime * 14);
    rig.bodyGroup.rotation.z = -0.14;
    rig.leftLeg.rotation.z = stride * 0.78;
    rig.rightLeg.rotation.z = -stride * 0.78;
    rig.leftArm.rotation.z = -stride * 0.68;
    rig.rightArm.rotation.z = stride * 0.68;
  } else if (!player.grounded) {
    const airTilt = THREE.MathUtils.clamp(-player.vy * 0.0005, -0.28, 0.28);
    rig.bodyGroup.rotation.z = airTilt;
    rig.leftLeg.rotation.z = 0.52;
    rig.rightLeg.rotation.z = -0.42;
    rig.leftArm.rotation.z = 1.15;
    rig.rightArm.rotation.z = -0.6;
  } else {
    const breathe = Math.sin(worldTime * 3.2) * 0.04;
    rig.bodyGroup.rotation.z = 0;
    rig.leftLeg.rotation.z = 0;
    rig.rightLeg.rotation.z = 0;
    rig.leftArm.rotation.z = 0.1 + breathe;
    rig.rightArm.rotation.z = -0.1 - breathe;
  }

  // Melee attack burst
  if (player.attackTimer > 0) {
    rig.rightArm.rotation.z = 1.65;
    rig.meleeArc.visible = true;
    const t = 1 - player.attackTimer / 0.2;
    rig.meleeArc.rotation.z = -0.8 + t * 1.9;
    rig.meleeArc.scale.setScalar(0.85 + t * 0.45);
  } else {
    rig.meleeArc.visible = false;
  }

  // Animate backpack & mount sub-parts
  for (const part of rig.animatedParts) {
    const kind = part.userData.animKind as string | undefined;
    if (kind === 'wheel') {
      part.rotation.z -= (speed * 0.008 + 0.08);
    } else if (kind === 'wing') {
      const side = (part.userData.side as number) || 1;
      part.rotation.x = side * (0.2 + Math.sin(worldTime * 11) * 0.42);
    } else if (kind === 'tail') {
      part.rotation.y = Math.sin(worldTime * 7) * 0.28;
    } else if (kind === 'pulse') {
      const s = 0.8 + Math.sin(worldTime * 22) * 0.25;
      part.scale.set(s, s, s);
    } else if (kind === 'spinX') {
      part.rotation.x = worldTime * 2.5;
    } else if (kind === 'tentacle') {
      const phase = (part.userData.phase as number) || 0;
      part.rotation.z = Math.sin(worldTime * 4.5 + phase) * 0.22;
      part.rotation.y = Math.cos(worldTime * 3.2 + phase) * 0.18;
    }
  }

  if (rig.auraMesh.visible) {
    rig.auraMesh.rotation.z = worldTime * 1.8;
  }

  // Invulnerability blink
  rig.root.visible = !(player.invulnTimer > 0 && Math.floor(worldTime * 20) % 2 === 0);
}

export function buildEnemyRig3D(enemy: Enemy, biome: BiomeId): EnemyRig3D {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const animatedParts: THREE.Object3D[] = [];
  const flashMaterials: THREE.MeshStandardMaterial[] = [];

  const accentHex =
    biome === 'jungle'
      ? '#4ade80'
      : biome === 'snow'
      ? '#38bdf8'
      : biome === 'desert'
      ? '#f59e0b'
      : biome === 'volcano'
      ? '#f97316'
      : biome === 'forest'
      ? '#f472b6'
      : '#f43f5e';

  const darkMat = makeStdMat('#1e293b', 0.35, 0.65);
  const armorMat = makeStdMat('#475569', 0.28, 0.72);
  const glowMat = makeStdMat(accentHex, 0.2, 0.2, accentHex, 0.85);
  flashMaterials.push(darkMat, armorMat);

  if (enemy.kind === 'drone') {
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 12), darkMat);
    core.castShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 8, 18), armorMat);
    ring.rotation.x = Math.PI / 2;
    ring.userData = { animKind: 'spinY' };
    animatedParts.push(ring);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), glowMat);
    eye.position.set(0.36, 0, 0);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.36, 6), armorMat);
    antenna.position.set(0, 0.55, 0);
    body.add(core, ring, eye, antenna);
  } else if (enemy.kind === 'turret') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 0.42, 10), darkMat);
    base.position.y = -0.25;
    base.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.56), armorMat);
    head.position.y = 0.16;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.68, 8), darkMat);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(0.44, 0.18, 0);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), glowMat);
    lens.position.set(0.78, 0.18, 0);
    body.add(base, head, barrel, lens);
  } else if (enemy.kind === 'stalker') {
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.46, 6, 10), darkMat);
    torso.rotation.z = -0.35;
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), armorMat);
    head.position.set(0.28, 0.32, 0);
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.34), glowMat);
    eyes.position.set(0.45, 0.36, 0);
    const claws = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 6), glowMat);
    claws.rotation.z = -Math.PI * 0.45;
    claws.position.set(0.48, -0.05, 0);
    body.add(torso, head, eyes, claws);
  } else {
    // thug
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.52, 0.48), darkMat);
    legs.position.y = -0.36;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.58, 0.62), armorMat);
    torso.position.y = 0.14;
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), darkMat);
    head.position.y = 0.56;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.32), glowMat);
    visor.position.set(0.18, 0.58, 0);
    const blaster = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.14), darkMat);
    blaster.position.set(0.42, 0.12, 0.28);
    body.add(legs, torso, head, visor, blaster);
  }

  // Webbed cocoon overlay
  const webMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.7,
    metalness: 0.05,
    wireframe: true,
    transparent: true,
    opacity: 0.85,
  });
  const webMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), webMat);
  webMesh.visible = false;

  root.add(body, webMesh);
  return { root, body, webMesh, kind: enemy.kind, animatedParts, flashMaterials };
}

export function buildBossRig3D(boss: Boss): BossRig3D {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const animatedParts: THREE.Object3D[] = [];
  const flashMaterials: THREE.MeshStandardMaterial[] = [];

  const palettes: Record<BossKind, { primary: string; secondary: string; glow: string }> = {
    goblin: { primary: '#15803d', secondary: '#581c87', glow: '#f97316' },
    hunter: { primary: '#065f46', secondary: '#1e1b4b', glow: '#4ade80' },
    frost: { primary: '#0284c7', secondary: '#e0f2fe', glow: '#38bdf8' },
    scorpion: { primary: '#b45309', secondary: '#451a03', glow: '#fbbf24' },
    trex: { primary: '#991b1b', secondary: '#3f6212', glow: '#f97316' },
    venomshark: { primary: '#0f172a', secondary: '#1e293b', glow: '#22d3ee' },
    dragon: { primary: '#991b1b', secondary: '#1c1917', glow: '#f97316' },
    zeus: { primary: '#f8fafc', secondary: '#0369a1', glow: '#facc15' },
    hedgehog: { primary: '#7e22ce', secondary: '#065f46', glow: '#f472b6' },
  };

  const pal = palettes[boss.kind];
  const primaryMat = makeStdMat(pal.primary, 0.34, 0.42);
  const secondaryMat = makeStdMat(pal.secondary, 0.42, 0.35);
  const glowMat = makeStdMat(pal.glow, 0.18, 0.35, pal.glow, 0.85);
  flashMaterials.push(primaryMat, secondaryMat);

  // Primary silhouette
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.45, 1.35), primaryMat);
  torso.castShadow = true;
  body.add(torso);

  // Shoulders / crest
  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.48, 1.75), secondaryMat);
  shoulders.position.y = 0.56;
  body.add(shoulders);

  // Head + glowing eyes
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), primaryMat);
  head.position.set(0.32, 1.08, 0);
  head.castShadow = true;
  body.add(head);

  const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.68), glowMat);
  eyes.position.set(0.72, 1.15, 0);
  body.add(eyes);

  // Boss-specific signature 3D appendages
  if (boss.kind === 'goblin' || boss.kind === 'zeus') {
    const glider = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 1.5), secondaryMat);
    glider.position.y = -0.95;
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.15, 0.5, 10), glowMat);
    glow.position.y = -1.2;
    glow.userData = { animKind: 'pulse' };
    animatedParts.push(glow);
    body.add(glider, glow);
  }

  if (boss.kind === 'dragon' || boss.kind === 'zeus') {
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 2.2), glowMat);
      wing.position.set(-0.3, 0.55, side * 1.45);
      wing.userData = { animKind: 'wing', side };
      animatedParts.push(wing);
      body.add(wing);
    });
  }

  if (boss.kind === 'scorpion' || boss.kind === 'trex' || boss.kind === 'venomshark') {
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.0, 8), secondaryMat);
    tail.rotation.z = boss.kind === 'scorpion' ? 0.65 : Math.PI * 0.54;
    tail.position.set(-1.3, boss.kind === 'scorpion' ? 0.6 : -0.1, 0);
    tail.userData = { animKind: 'tail' };
    animatedParts.push(tail);
    body.add(tail);
  }

  if (boss.kind === 'hedgehog') {
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const quill = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 6), glowMat);
      quill.position.set(Math.cos(ang) * 0.95, Math.sin(ang) * 0.95, 0);
      quill.rotation.z = ang - Math.PI / 2;
      body.add(quill);
    }
  }

  // Boss power aura ring
  const auraMat = new THREE.MeshBasicMaterial({
    color: pal.glow,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const aura = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.75, 28), auraMat);
  aura.rotation.x = Math.PI / 2;
  aura.position.y = -0.95;

  root.add(body, aura);
  return { root, body, aura, kind: boss.kind, animatedParts, flashMaterials };
}

export interface FpsHandsRig3D {
  root: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftNozzle: THREE.Object3D;
  rightNozzle: THREE.Object3D;
  muzzleFlash: THREE.Mesh;
  meleeSlash: THREE.Mesh;
  mountCockpit: THREE.Group;
  suitId: SuitId;
  mountId: MountId;
}

export function buildFpsHands3D(suitId: SuitId, mountId: MountId): FpsHandsRig3D {
  const spec = getSuit(suitId);
  const root = new THREE.Group();

  const isMetallic =
    suitId === 'iron' || suitId === 'zeus' || suitId === 'omega' || suitId === 'pharaoh';
  const primaryMat = makeStdMat(spec.primary, isMetallic ? 0.24 : 0.48, isMetallic ? 0.78 : 0.18);
  const secondaryMat = makeStdMat(spec.secondary, isMetallic ? 0.28 : 0.56, isMetallic ? 0.72 : 0.14);
  const accentMat = makeStdMat(spec.accent, 0.26, 0.68);
  const webGlowMat = makeStdMat(spec.webColor, 0.15, 0.2, spec.webColor, 0.95);

  const buildArm = (side: -1 | 1): { arm: THREE.Group; nozzle: THREE.Object3D } => {
    const arm = new THREE.Group();

    // Forearm sleeve reaching from lower corner toward center-forward (-Z)
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.42, 6, 10), secondaryMat);
    forearm.rotation.x = Math.PI * 0.42;
    forearm.rotation.z = side * 0.14;
    forearm.position.set(0, -0.06, 0.16);
    arm.add(forearm);

    // Glove cuff
    const gloveSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.068, 0.14, 10), primaryMat);
    gloveSleeve.rotation.x = Math.PI * 0.42;
    gloveSleeve.position.set(0, -0.01, -0.02);
    arm.add(gloveSleeve);

    // Mechanical Web-Shooter gauntlet on inner/lower wrist
    const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, 0.11), accentMat);
    gauntlet.position.set(-side * 0.02, -0.055, -0.06);
    arm.add(gauntlet);

    const webCore = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 8), webGlowMat);
    webCore.position.set(-side * 0.02, -0.075, -0.08);
    arm.add(webCore);

    const nozzleTip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.06, 8), accentMat);
    nozzleTip.rotation.x = Math.PI / 2;
    nozzleTip.position.set(-side * 0.01, -0.05, -0.14);
    arm.add(nozzleTip);

    // Hand palm + sculpted fingers (Spider-Man agile open/thwip pose)
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.12), primaryMat);
    palm.position.set(0, 0.01, -0.13);
    arm.add(palm);

    // Index & pinky extended slightly forward, middle fingers curled
    const f1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.07, 4, 6), primaryMat);
    f1.rotation.x = Math.PI * 0.36;
    f1.position.set(-side * 0.032, 0.035, -0.21);

    const f2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.045, 4, 6), accentMat);
    f2.rotation.x = Math.PI * 0.65;
    f2.position.set(-side * 0.008, 0.005, -0.19);

    const f3 = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.045, 4, 6), accentMat);
    f3.rotation.x = Math.PI * 0.65;
    f3.position.set(side * 0.015, 0.005, -0.19);

    const f4 = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.065, 4, 6), primaryMat);
    f4.rotation.x = Math.PI * 0.34;
    f4.position.set(side * 0.036, 0.035, -0.205);

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.055, 4, 6), primaryMat);
    thumb.rotation.z = side * 0.75;
    thumb.rotation.x = Math.PI * 0.35;
    thumb.position.set(-side * 0.055, 0.015, -0.15);

    arm.add(f1, f2, f3, f4, thumb);

    const nozzle = new THREE.Object3D();
    nozzle.position.set(-side * 0.01, -0.04, -0.2);
    arm.add(nozzle);

    return { arm, nozzle };
  };

  const leftBuilt = buildArm(-1);
  const rightBuilt = buildArm(1);

  leftBuilt.arm.position.set(-0.4, -0.34, -0.62);
  rightBuilt.arm.position.set(0.4, -0.34, -0.62);

  // Web muzzle flash on right web-shooter
  const flashMat = new THREE.MeshBasicMaterial({
    color: spec.webColor,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  const muzzleFlash = new THREE.Mesh(new THREE.RingGeometry(0.025, 0.11, 12), flashMat);
  muzzleFlash.position.set(-0.01, -0.03, -0.23);
  muzzleFlash.visible = false;
  rightBuilt.arm.add(muzzleFlash);

  // First-person melee punch energy slash
  const slashMat = new THREE.MeshBasicMaterial({
    color: spec.webColor,
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide,
  });
  const meleeSlash = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.34, 16, 1, -0.9, 1.8), slashMat);
  meleeSlash.position.set(0, -0.05, -0.78);
  meleeSlash.visible = false;
  root.add(meleeSlash);

  // Foreground mount cockpit / handlebars / creature crest when riding a mount
  const mountCockpit = new THREE.Group();
  mountCockpit.position.set(0, -0.58, -0.98);
  if (mountId === 'moto') {
    const barMat = makeStdMat('#1e293b', 0.3, 0.8);
    const fairingMat = makeStdMat('#dc2626', 0.24, 0.55);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.82, 8), barMat);
    bar.rotation.z = Math.PI / 2;
    const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.36), fairingMat);
    fairing.position.set(0, -0.06, -0.14);
    const dashGlow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.04), webGlowMat);
    dashGlow.position.set(0, 0.04, -0.02);
    mountCockpit.add(bar, fairing, dashGlow);
  } else if (mountId === 'jet') {
    const hullMat = makeStdMat('#e11d48', 0.22, 0.72);
    const glassMat = makeStdMat('#38bdf8', 0.1, 0.25, '#0284c7', 0.35);
    const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 0.32), hullMat);
    consoleBox.position.set(0, -0.06, -0.08);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.04), glassMat);
    screen.position.set(0, 0.05, -0.06);
    mountCockpit.add(consoleBox, screen);
  } else if (mountId !== 'none') {
    const beastColor =
      mountId === 'trex'
        ? '#b91c1c'
        : mountId === 'shark'
        ? '#0f172a'
        : mountId === 'dragon'
        ? '#991b1b'
        : mountId === 'lightning_sheep'
        ? '#f8fafc'
        : mountId === 'falcon'
        ? '#92400e'
        : '#f8fafc';
    const hornColor =
      mountId === 'unicorn'
        ? '#f472b6'
        : mountId === 'lightning_sheep'
        ? '#facc15'
        : '#f97316';
    const bMat = makeStdMat(beastColor, 0.55, 0.18);
    const hMat = makeStdMat(hornColor, 0.22, 0.65, hornColor, 0.55);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.52), bMat);
    crest.position.set(0, -0.04, -0.15);
    mountCockpit.add(crest);
    if (mountId === 'unicorn') {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.42, 8), hMat);
      horn.rotation.x = -Math.PI * 0.32;
      horn.position.set(0, 0.18, -0.36);
      mountCockpit.add(horn);
    } else {
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 6), hMat);
        ear.position.set(side * 0.16, 0.14, -0.18);
        ear.rotation.z = -side * 0.32;
        mountCockpit.add(ear);
      });
    }
  }

  root.add(leftBuilt.arm, rightBuilt.arm, mountCockpit);

  return {
    root,
    leftArm: leftBuilt.arm,
    rightArm: rightBuilt.arm,
    leftNozzle: leftBuilt.nozzle,
    rightNozzle: rightBuilt.nozzle,
    muzzleFlash,
    meleeSlash,
    mountCockpit,
    suitId,
    mountId,
  };
}

export function updateFpsHands3D(
  rig: FpsHandsRig3D,
  player: PlayerState,
  worldTime: number,
  aimYaw: number,
  aimPitch: number
): void {
  const speed = Math.abs(player.vx);
  const running = player.grounded && speed > 30;
  const bobFreq = running ? 11.5 : 2.6;
  const bobAmpY = running ? 0.032 : 0.008;
  const bobAmpX = running ? 0.022 : 0.005;
  const bobX = Math.cos(worldTime * bobFreq * 0.5) * bobAmpX;
  const bobY = Math.abs(Math.sin(worldTime * bobFreq)) * bobAmpY;
  const airLift = THREE.MathUtils.clamp(-player.vy * 0.00018, -0.08, 0.08);
  const crouchDrop = player.crouching ? -0.06 : 0;

  // Subtle weapon sway opposite to look angle
  const swayX = -aimYaw * 0.08;
  const swayY = -aimPitch * 0.06;

  // Base resting positions
  let lx = -0.38 + bobX + swayX;
  let ly = -0.33 - bobY + airLift + crouchDrop + swayY;
  let lz = -0.6;
  let lRotX = 0.08 + aimPitch * 0.35;
  let lRotY = 0.18 + aimYaw * 0.25;
  let lRotZ = 0;

  let rx = 0.38 - bobX + swayX;
  let ry = -0.33 - bobY + airLift + crouchDrop + swayY;
  let rz = -0.6;
  let rRotX = 0.08 + aimPitch * 0.35;
  let rRotY = -0.18 + aimYaw * 0.25;
  let rRotZ = 0;

  // Left arm shoots upward when web-swinging
  if (player.swingAnchor) {
    lx = -0.26;
    ly = -0.08;
    lz = -0.72;
    lRotX = 0.65;
    lRotY = 0.05;
    lRotZ = -0.25;
  }

  // Right arm "thwip" web-shot recoil + flash
  if (player.shootCooldown > 0.04) {
    const recoil = Math.min(1, player.shootCooldown / 0.2);
    rx = 0.24;
    ry = -0.22 + recoil * 0.08;
    rz = -0.72 + recoil * 0.1;
    rRotX = 0.42 + recoil * 0.35;
    rRotZ = -0.35;
    rig.muzzleFlash.visible = recoil > 0.58;
    rig.muzzleFlash.rotation.z = worldTime * 28;
    const fs = 0.8 + recoil * 0.7;
    rig.muzzleFlash.scale.set(fs, fs, 1);
  } else {
    rig.muzzleFlash.visible = false;
  }

  // Alternating FPS melee punches!
  if (player.attackTimer > 0) {
    const t = 1 - player.attackTimer / 0.2;
    const thrust = Math.sin(t * Math.PI);
    const useRight = player.comboStep % 2 === 0;
    if (useRight) {
      rx = 0.32 - thrust * 0.3;
      ry = -0.25 + thrust * 0.16;
      rz = -0.62 - thrust * 0.32;
      rRotX = 0.2 + thrust * 0.4;
      rRotZ = thrust * 0.65;
    } else {
      lx = -0.32 + thrust * 0.3;
      ly = -0.25 + thrust * 0.16;
      lz = -0.62 - thrust * 0.32;
      lRotX = 0.2 + thrust * 0.4;
      lRotZ = -thrust * 0.65;
    }
    rig.meleeSlash.visible = true;
    rig.meleeSlash.rotation.z = (useRight ? -0.9 : 0.9) + (useRight ? 1 : -1) * t * 1.9;
    rig.meleeSlash.scale.setScalar(0.85 + thrust * 0.4);
  } else {
    rig.meleeSlash.visible = false;
  }

  rig.leftArm.position.set(lx, ly, lz);
  rig.leftArm.rotation.set(lRotX, lRotY, lRotZ);
  rig.rightArm.position.set(rx, ry, rz);
  rig.rightArm.rotation.set(rRotX, rRotY, rRotZ);

  if (rig.mountId !== 'none') {
    rig.mountCockpit.position.set(
      swayX * 0.4,
      -0.58 - bobY * 0.55 + airLift * 0.6,
      -0.98
    );
    rig.mountCockpit.rotation.z = -aimYaw * 0.12;
  }
}

