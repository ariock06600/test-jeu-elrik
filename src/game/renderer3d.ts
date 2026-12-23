import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildBossRig3D,
  buildEnemyRig3D,
  buildFpsHands3D,
  buildPlayerRig3D,
  createSurfaceTexture,
  createWindowFacadeTexture,
  updateFpsHands3D,
  updatePlayerRig3D,
  type BossRig3D,
  type EnemyRig3D,
  type FpsHandsRig3D,
  type PlayerRig3D,
} from './models3d';
import { getSuit } from './suits';
import type {
  BiomeId,
  Boss,
  Checkpoint,
  Hazard,
  LevelDef,
  Particle,
  Pickup,
  Platform,
  PlayerState,
  Projectile,
  RemotePlayerState,
  SwingAnchor,
} from './types';

/** 40 px in 2D engine coordinates = 1.0 Three.js world unit */
const WORLD_SCALE = 1 / 40;
const PLATFORM_DEPTH = 3.8;
const MAX_PARTICLES = 320;
const MAX_PROJECTILES = 64;

interface BiomeAtmosphere {
  bg: string;
  fog: string;
  fogDensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  rimColor: string;
  rimIntensity: number;
  floorColor: string;
  floorEmissive?: string;
  vistaPrimary: string;
  vistaSecondary: string;
  vistaLit: string;
  platBase: string;
  platAccent: string;
  platTop: string;
  platPattern: 'brick' | 'grid' | 'stone' | 'ice' | 'sand' | 'magma' | 'cloud' | 'moss';
}

const BIOME_ATMOSPHERE: Record<BiomeId, BiomeAtmosphere> = {
  city: {
    bg: '#1c1836',
    fog: '#2b2048',
    fogDensity: 0.0095,
    hemiSky: '#fde68a',
    hemiGround: '#1e1b4b',
    hemiIntensity: 0.9,
    keyColor: '#ffedd5',
    keyIntensity: 2.0,
    rimColor: '#f43f5e',
    rimIntensity: 0.85,
    floorColor: '#0f172a',
    vistaPrimary: '#1e1b3a',
    vistaSecondary: '#312e59',
    vistaLit: '#fbbf24',
    platBase: '#334155',
    platAccent: '#1e293b',
    platTop: '#64748b',
    platPattern: 'brick',
  },
  jungle: {
    bg: '#081b1a',
    fog: '#0d2927',
    fogDensity: 0.011,
    hemiSky: '#6ee7b7',
    hemiGround: '#052e16',
    hemiIntensity: 0.85,
    keyColor: '#a7f3d0',
    keyIntensity: 1.75,
    rimColor: '#a855f7',
    rimIntensity: 0.9,
    floorColor: '#05201a',
    vistaPrimary: '#0b2e26',
    vistaSecondary: '#134e4a',
    vistaLit: '#34d399',
    platBase: '#1f3a2e',
    platAccent: '#14532d',
    platTop: '#22c55e',
    platPattern: 'moss',
  },
  snow: {
    bg: '#162844',
    fog: '#243e63',
    fogDensity: 0.0085,
    hemiSky: '#e0f2fe',
    hemiGround: '#334155',
    hemiIntensity: 1.05,
    keyColor: '#f0f9ff',
    keyIntensity: 2.05,
    rimColor: '#38bdf8',
    rimIntensity: 0.95,
    floorColor: '#cbd5e1',
    vistaPrimary: '#1e3a5f',
    vistaSecondary: '#335c81',
    vistaLit: '#bae6fd',
    platBase: '#475569',
    platAccent: '#94a3b8',
    platTop: '#f8fafc',
    platPattern: 'ice',
  },
  desert: {
    bg: '#3f2213',
    fog: '#5e3219',
    fogDensity: 0.0088,
    hemiSky: '#fde68a',
    hemiGround: '#451a03',
    hemiIntensity: 0.95,
    keyColor: '#fef3c7',
    keyIntensity: 2.25,
    rimColor: '#f59e0b',
    rimIntensity: 0.85,
    floorColor: '#92400e',
    vistaPrimary: '#78350f',
    vistaSecondary: '#9a3412',
    vistaLit: '#fbbf24',
    platBase: '#b45309',
    platAccent: '#78350f',
    platTop: '#f59e0b',
    platPattern: 'sand',
  },
  jurassic: {
    bg: '#132419',
    fog: '#1e3824',
    fogDensity: 0.0105,
    hemiSky: '#bef264',
    hemiGround: '#1a2e05',
    hemiIntensity: 0.9,
    keyColor: '#fef08a',
    keyIntensity: 1.9,
    rimColor: '#f97316',
    rimIntensity: 0.85,
    floorColor: '#1a2e16',
    vistaPrimary: '#1c3823',
    vistaSecondary: '#365314',
    vistaLit: '#84cc16',
    platBase: '#3f3f2c',
    platAccent: '#365314',
    platTop: '#65a30d',
    platPattern: 'stone',
  },
  aquatic: {
    bg: '#062038',
    fog: '#083354',
    fogDensity: 0.0115,
    hemiSky: '#67e8f9',
    hemiGround: '#082f49',
    hemiIntensity: 1.0,
    keyColor: '#a5f3fc',
    keyIntensity: 1.8,
    rimColor: '#22d3ee',
    rimIntensity: 1.05,
    floorColor: '#0c4a6e',
    vistaPrimary: '#0e3c5e',
    vistaSecondary: '#155e75',
    vistaLit: '#22d3ee',
    platBase: '#0e7490',
    platAccent: '#164e63',
    platTop: '#38bdf8',
    platPattern: 'stone',
  },
  volcano: {
    bg: '#1c0c0a',
    fog: '#36130e',
    fogDensity: 0.0105,
    hemiSky: '#fb923c',
    hemiGround: '#450a0a',
    hemiIntensity: 0.9,
    keyColor: '#fed7aa',
    keyIntensity: 2.0,
    rimColor: '#ef4444',
    rimIntensity: 1.15,
    floorColor: '#7f1d1d',
    floorEmissive: '#ea580c',
    vistaPrimary: '#291513',
    vistaSecondary: '#451a14',
    vistaLit: '#f97316',
    platBase: '#292524',
    platAccent: '#f97316',
    platTop: '#57534e',
    platPattern: 'magma',
  },
  cloud: {
    bg: '#1e4e8c',
    fog: '#3b82f6',
    fogDensity: 0.007,
    hemiSky: '#ffffff',
    hemiGround: '#93c5fd',
    hemiIntensity: 1.15,
    keyColor: '#fffbeb',
    keyIntensity: 2.1,
    rimColor: '#facc15',
    rimIntensity: 0.9,
    floorColor: '#e0f2fe',
    vistaPrimary: '#bfdbfe',
    vistaSecondary: '#e0f2fe',
    vistaLit: '#fef08a',
    platBase: '#e2e8f0',
    platAccent: '#cbd5e1',
    platTop: '#ffffff',
    platPattern: 'cloud',
  },
  forest: {
    bg: '#15102b',
    fog: '#231947',
    fogDensity: 0.01,
    hemiSky: '#f5d0fe',
    hemiGround: '#1e1b4b',
    hemiIntensity: 0.95,
    keyColor: '#e9d5ff',
    keyIntensity: 1.85,
    rimColor: '#34d399',
    rimIntensity: 1.0,
    floorColor: '#17153b',
    vistaPrimary: '#241b4d',
    vistaSecondary: '#3b1d5e',
    vistaLit: '#f472b6',
    platBase: '#312e59',
    platAccent: '#10b981',
    platTop: '#34d399',
    platPattern: 'moss',
  },
};

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|Software|llvmpipe|Mesa OffScreen/i.test(renderer);
  } catch {
    return true;
  }
}

function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Line || child instanceof THREE.Points) {
      child.geometry?.dispose();
      const mat = child.material;
      if (Array.isArray(mat)) {
        for (const m of mat) {
          disposeMaterial(m);
        }
      } else if (mat) {
        disposeMaterial(mat);
      }
    }
  });
}

function disposeMaterial(mat: THREE.Material): void {
  const std = mat as THREE.MeshStandardMaterial;
  std.map?.dispose();
  std.normalMap?.dispose();
  std.roughnessMap?.dispose();
  std.emissiveMap?.dispose();
  mat.dispose();
}

// Reusable scratch objects (zero per-frame GC)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

interface PlatformBinding {
  platform: Platform;
  group: THREE.Group;
  materials: THREE.MeshStandardMaterial[];
}

interface PickupBinding {
  pickup: Pickup;
  mesh: THREE.Object3D;
}

interface CheckpointBinding {
  checkpoint: Checkpoint;
  beaconMat: THREE.MeshStandardMaterial;
  beam: THREE.Mesh;
}

interface AnchorBinding {
  anchor: SwingAnchor;
  group: THREE.Group;
}

interface HazardBinding {
  hazard: Hazard;
  group: THREE.Group;
  pulseMat?: THREE.MeshStandardMaterial;
}

export class GameRenderer3D {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private isSoftwareGl: boolean;
  private contextLost = false;
  private maxAnisotropy: number;

  // Lights
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;

  // Groups
  private levelGroup = new THREE.Group();
  private fpsSideVistaGroup = new THREE.Group();
  private dynamicGroup = new THREE.Group();

  // Cached level state
  private builtLevelId = -1;
  private platformBindings: PlatformBinding[] = [];
  private pickupBindings: PickupBinding[] = [];
  private checkpointBindings: CheckpointBinding[] = [];
  private anchorBindings: AnchorBinding[] = [];
  private hazardBindings: HazardBinding[] = [];
  private exitGroup: THREE.Group | null = null;
  private exitRingA: THREE.Mesh | null = null;
  private exitRingB: THREE.Mesh | null = null;

  // Dynamic entities
  private playerRig: PlayerRig3D | null = null;
  private fpsHandsRig: FpsHandsRig3D | null = null;
  private remoteRigs = new Map<
    string,
    {
      rig: PlayerRig3D;
      rope: THREE.Mesh;
      ropeMat: THREE.MeshStandardMaterial;
      label: THREE.Sprite;
      labelName: string;
    }
  >();
  private enemyRigs = new Map<string, EnemyRig3D>();
  private bossRig: BossRig3D | null = null;
  private bossKindBuilt: string | null = null;

  // Swing rope & nearest anchor indicator
  private swingRope: THREE.Mesh;
  private swingRopeMat: THREE.MeshStandardMaterial;
  private targetRing: THREE.Mesh;

  // Pooled projectiles
  private projectilePool: THREE.Mesh[] = [];
  private projectileGeo: THREE.SphereGeometry;

  // Instanced particles
  private particleMesh: THREE.InstancedMesh;

  // Smooth camera state
  private camCurX = 0;
  private camCurY = 0;
  private camInit = false;
  private fpsFacingAngle = 0; // 0 = looking along +X, Math.PI = looking along -X
  private fpsRoll = 0;

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAnisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.08, 240);
    // Add camera to scene so attached First-Person viewmodel hands render cleanly
    this.scene.add(this.camera);

    // Environment map for physically plausible metallic & glossy reads
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const roomEnv = new RoomEnvironment();
      this.envRT = pmrem.fromScene(roomEnv, 0.04);
      this.scene.environment = this.envRT.texture;
      roomEnv.dispose();
      pmrem.dispose();
    } catch {
      // Non-fatal fallback if PMREM fails in constrained WebGL context
    }

    // Lighting rig (warm key + cool fill hemisphere + dramatic rim)
    this.hemiLight = new THREE.HemisphereLight('#fde68a', '#1e1b4b', 0.95);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#ffedd5', 2.0);
    this.keyLight.position.set(14, 24, 18);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 2;
      this.keyLight.shadow.camera.far = 75;
      this.keyLight.shadow.camera.left = -24;
      this.keyLight.shadow.camera.right = 24;
      this.keyLight.shadow.camera.top = 18;
      this.keyLight.shadow.camera.bottom = -18;
      this.keyLight.shadow.bias = -0.0008;
    }
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight('#f43f5e', 0.85);
    this.rimLight.position.set(-14, 10, -14);
    this.scene.add(this.rimLight);

    this.scene.add(this.levelGroup);
    this.scene.add(this.fpsSideVistaGroup);
    this.scene.add(this.dynamicGroup);

    // Web swing rope
    this.swingRopeMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: '#e2e8f0',
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.1,
    });
    this.swingRope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 1, 6),
      this.swingRopeMat
    );
    this.swingRope.visible = false;
    this.dynamicGroup.add(this.swingRope);

    // Nearest swing anchor target ring
    const targetMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    this.targetRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 24), targetMat);
    this.targetRing.visible = false;
    this.dynamicGroup.add(this.targetRing);

    // Pooled projectiles
    this.projectileGeo = new THREE.SphereGeometry(1, 10, 8);
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        emissive: '#38bdf8',
        emissiveIntensity: 0.75,
        roughness: 0.2,
        metalness: 0.25,
      });
      const mesh = new THREE.Mesh(this.projectileGeo, mat);
      mesh.visible = false;
      this.dynamicGroup.add(mesh);
      this.projectilePool.push(mesh);
    }

    // Instanced particles
    const partGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const partMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    this.particleMesh = new THREE.InstancedMesh(partGeo, partMat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.count = 0;
    this.dynamicGroup.add(this.particleMesh);
  }

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
  };

  private onContextRestored = (): void => {
    this.contextLost = false;
  };

  public isSoftwareWebGL(): boolean {
    return this.isSoftwareGl;
  }

  /** Software-WebGL-safe frame pacing using gl.fenceSync with an 80ms timeout */
  public afterDraw(cb: () => void): number {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      return window.setTimeout(cb, 16);
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      return window.setTimeout(cb, 16);
    }
    gl.flush();
    const deadline = performance.now() + 80;
    const poll = (): void => {
      const status = gl.clientWaitSync(sync, 0, 0);
      if (status !== gl.TIMEOUT_EXPIRED || performance.now() > deadline) {
        gl.deleteSync(sync);
        cb();
      } else {
        window.setTimeout(poll, 4);
      }
    };
    return window.setTimeout(poll, 4);
  }

  public setVisible(visible: boolean): void {
    this.container.style.display = visible ? 'block' : 'none';
  }

  public resize(w: number, h: number): void {
    const safeW = Math.max(320, Math.floor(w));
    const safeH = Math.max(240, Math.floor(h));
    this.camera.aspect = safeW / safeH;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(safeW, safeH, false);
  }

  private clearLevelScene(): void {
    while (this.levelGroup.children.length > 0) {
      const child = this.levelGroup.children[0];
      this.levelGroup.remove(child);
      disposeObject3D(child);
    }
    while (this.fpsSideVistaGroup.children.length > 0) {
      const child = this.fpsSideVistaGroup.children[0];
      this.fpsSideVistaGroup.remove(child);
      disposeObject3D(child);
    }
    for (const rig of this.enemyRigs.values()) {
      this.dynamicGroup.remove(rig.root);
      disposeObject3D(rig.root);
    }
    this.enemyRigs.clear();

    if (this.bossRig) {
      this.dynamicGroup.remove(this.bossRig.root);
      disposeObject3D(this.bossRig.root);
      this.bossRig = null;
      this.bossKindBuilt = null;
    }

    this.platformBindings = [];
    this.pickupBindings = [];
    this.checkpointBindings = [];
    this.anchorBindings = [];
    this.hazardBindings = [];
    this.exitGroup = null;
    this.exitRingA = null;
    this.exitRingB = null;
    this.camInit = false;
  }

  private buildLevelScene(level: LevelDef): void {
    this.clearLevelScene();
    this.builtLevelId = level.id;

    const atmo = BIOME_ATMOSPHERE[level.biome];
    this.scene.background = new THREE.Color(atmo.bg);
    this.scene.fog = new THREE.FogExp2(atmo.fog, atmo.fogDensity);

    this.hemiLight.color.set(atmo.hemiSky);
    this.hemiLight.groundColor.set(atmo.hemiGround);
    this.hemiLight.intensity = atmo.hemiIntensity;
    this.keyLight.color.set(atmo.keyColor);
    this.keyLight.intensity = atmo.keyIntensity;
    this.rimLight.color.set(atmo.rimColor);
    this.rimLight.intensity = atmo.rimIntensity;

    const worldW = level.width * WORLD_SCALE;
    const worldH = level.height * WORLD_SCALE;

    // 1. Distant abyss / sea / lava / cloud deck floor plane
    const floorMat = new THREE.MeshStandardMaterial({
      color: atmo.floorColor,
      emissive: atmo.floorEmissive ?? '#000000',
      emissiveIntensity: atmo.floorEmissive ? 0.55 : 0,
      roughness: level.biome === 'aquatic' || level.biome === 'snow' ? 0.3 : 0.85,
      metalness: level.biome === 'aquatic' ? 0.2 : 0.08,
    });
    const floorPlane = new THREE.Mesh(new THREE.PlaneGeometry(worldW + 120, 140), floorMat);
    floorPlane.rotation.x = -Math.PI / 2;
    floorPlane.position.set(worldW * 0.5, -(level.killY * WORLD_SCALE) + 1.5, -20);
    this.levelGroup.add(floorPlane);

    // 2. 3D Parallax Biome Vista Backdrop (-Z side always visible, +Z side visible in FPS corridor mode)
    this.buildBiomeVista(level.biome, worldW, worldH, atmo, -1, this.levelGroup);
    this.buildBiomeVista(level.biome, worldW, worldH, atmo, 1, this.fpsSideVistaGroup);

    // 3. Shared Biome Platform Textures
    const platTex = createSurfaceTexture(
      atmo.platBase,
      atmo.platAccent,
      atmo.platPattern,
      this.maxAnisotropy
    );
    const steelTex = createSurfaceTexture('#334155', '#0f172a', 'grid', this.maxAnisotropy);
    const movingTex = createSurfaceTexture('#1e3a5f', '#38bdf8', 'grid', this.maxAnisotropy);
    const crumbleTex = createSurfaceTexture('#57534e', '#f97316', 'stone', this.maxAnisotropy);

    // 4. Extruded 3D Platforms + Biome Props
    for (const plat of level.platforms) {
      const pw = Math.max(0.25, plat.w * WORLD_SCALE);
      const ph = Math.max(0.22, plat.h * WORLD_SCALE);
      const group = new THREE.Group();
      const materials: THREE.MeshStandardMaterial[] = [];

      const isMoving = plat.kind === 'moving';
      const isCrumble = plat.kind === 'crumble';
      const isSteel = plat.kind === 'steel';
      const isIce = plat.kind === 'ice';
      const isCloud = plat.kind === 'cloud';

      const baseTex = isMoving
        ? movingTex.clone()
        : isCrumble
        ? crumbleTex.clone()
        : isSteel
        ? steelTex.clone()
        : platTex.clone();
      baseTex.needsUpdate = true;
      baseTex.repeat.set(Math.max(1, pw * 0.45), Math.max(1, ph * 0.45));

      const bodyMat = new THREE.MeshStandardMaterial({
        map: baseTex,
        color: isIce ? '#bae6fd' : isCloud ? '#f8fafc' : '#ffffff',
        roughness: isIce ? 0.14 : isSteel || isMoving ? 0.32 : 0.72,
        metalness: isSteel || isMoving ? 0.65 : isIce ? 0.15 : 0.08,
        transparent: isCrumble,
        opacity: 1,
      });
      materials.push(bodyMat);

      const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, PLATFORM_DEPTH), bodyMat);
      bodyMesh.receiveShadow = true;
      bodyMesh.castShadow = !isCloud;
      group.add(bodyMesh);

      // Top ledge cap for sharp platforming readability
      const capH = Math.min(0.22, ph * 0.35);
      const capColor = isMoving
        ? '#38bdf8'
        : isCrumble
        ? '#fb923c'
        : isSteel
        ? '#94a3b8'
        : atmo.platTop;
      const capMat = new THREE.MeshStandardMaterial({
        color: capColor,
        emissive: isMoving ? '#0284c7' : isCrumble ? '#9a3412' : '#000000',
        emissiveIntensity: isMoving ? 0.35 : isCrumble ? 0.2 : 0,
        roughness: isIce ? 0.15 : 0.48,
        metalness: isSteel || isMoving ? 0.55 : 0.1,
        transparent: isCrumble,
        opacity: 1,
      });
      materials.push(capMat);

      const capMesh = new THREE.Mesh(
        new THREE.BoxGeometry(pw + 0.08, capH, PLATFORM_DEPTH + 0.14),
        capMat
      );
      capMesh.position.y = ph * 0.5 - capH * 0.35;
      capMesh.receiveShadow = true;
      group.add(capMesh);

      // Optional 3D decorative prop sitting neatly on top back edge (z = -0.75 so it never blocks Spider-Man)
      if (plat.decor && plat.decor !== 'none' && pw >= 2.2) {
        const prop = this.buildPlatformDecor3D(plat.decor, atmo);
        if (prop) {
          prop.position.set(pw * 0.22, ph * 0.5, -0.78);
          group.add(prop);
        }
      }

      group.position.set(
        (plat.x + plat.w * 0.5) * WORLD_SCALE,
        -(plat.y + plat.h * 0.5) * WORLD_SCALE,
        0
      );
      this.levelGroup.add(group);
      this.platformBindings.push({ platform: plat, group, materials });
    }

    // Dispose template textures (clones remain owned by meshes)
    platTex.dispose();
    steelTex.dispose();
    movingTex.dispose();
    crumbleTex.dispose();

    // 5. Swing Anchors
    for (const anchor of level.anchors) {
      const g = new THREE.Group();
      const postMat = new THREE.MeshStandardMaterial({
        color: '#64748b',
        roughness: 0.35,
        metalness: 0.7,
      });
      const glowHex =
        anchor.kind === 'vine' || anchor.kind === 'magic_vine'
          ? '#4ade80'
          : anchor.kind === 'thunder_ring'
          ? '#facc15'
          : anchor.kind === 'icicle' || anchor.kind === 'buoy'
          ? '#38bdf8'
          : '#f59e0b';
      const ringMat = new THREE.MeshStandardMaterial({
        color: glowHex,
        emissive: glowHex,
        emissiveIntensity: 0.65,
        roughness: 0.25,
        metalness: 0.5,
      });
      const torus = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 16), ringMat);
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 6), postMat);
      strut.position.set(0, 0.7, -0.5);
      strut.rotation.x = 0.35;
      g.add(torus, strut);
      g.position.set(anchor.x * WORLD_SCALE, -anchor.y * WORLD_SCALE, 0);
      this.levelGroup.add(g);
      this.anchorBindings.push({ anchor, group: g });
    }

    // 6. Hazards
    for (const hz of level.hazards) {
      const hw = Math.max(0.4, hz.w * WORLD_SCALE);
      const hh = Math.max(0.3, hz.h * WORLD_SCALE);
      const g = new THREE.Group();
      const hzColor =
        hz.kind === 'electric' || hz.kind === 'lightning_arc'
          ? '#38bdf8'
          : hz.kind === 'lava'
          ? '#f97316'
          : hz.kind === 'acid' || hz.kind === 'thorns' || hz.kind === 'bramble'
          ? '#22c55e'
          : hz.kind === 'jellyfish'
          ? '#e879f9'
          : '#f43f5e';
      const pulseMat = new THREE.MeshStandardMaterial({
        color: hzColor,
        emissive: hzColor,
        emissiveIntensity: 0.75,
        roughness: 0.25,
        metalness: 0.3,
      });

      if (hz.kind === 'spikes' || hz.kind === 'icicles' || hz.kind === 'thorns' || hz.kind === 'bramble') {
        const count = Math.max(2, Math.min(12, Math.floor(hw / 0.45)));
        const spikeGeo = new THREE.ConeGeometry(0.18, hh, 5);
        for (let i = 0; i < count; i++) {
          const spike = new THREE.Mesh(spikeGeo, pulseMat);
          const t = count === 1 ? 0 : i / (count - 1) - 0.5;
          spike.position.set(t * (hw - 0.3), 0, 0);
          g.add(spike);
        }
      } else {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, 1.5), pulseMat);
        g.add(bar);
      }

      g.position.set(
        (hz.x + hz.w * 0.5) * WORLD_SCALE,
        -(hz.y + hz.h * 0.5) * WORLD_SCALE,
        0
      );
      this.levelGroup.add(g);
      this.hazardBindings.push({ hazard: hz, group: g, pulseMat });
    }

    // 7. Pickups (Tokens, Health, Web)
    for (const pk of level.pickups) {
      let mesh: THREE.Object3D;
      if (pk.kind === 'token') {
        const coinMat = new THREE.MeshStandardMaterial({
          color: '#fbbf24',
          emissive: '#d97706',
          emissiveIntensity: 0.45,
          roughness: 0.2,
          metalness: 0.85,
        });
        const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 14), coinMat);
        coin.rotation.x = Math.PI / 2;
        mesh = coin;
      } else if (pk.kind === 'health') {
        const grp = new THREE.Group();
        const hpMat = new THREE.MeshStandardMaterial({
          color: '#f43f5e',
          emissive: '#e11d48',
          emissiveIntensity: 0.55,
          roughness: 0.25,
          metalness: 0.2,
        });
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.56, 0.18), hpMat);
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.18), hpMat);
        grp.add(vBar, hBar);
        mesh = grp;
      } else {
        const webMat = new THREE.MeshStandardMaterial({
          color: '#38bdf8',
          emissive: '#0ea5e9',
          emissiveIntensity: 0.65,
          roughness: 0.2,
          metalness: 0.4,
        });
        mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), webMat);
      }
      mesh.position.set(pk.x * WORLD_SCALE, -pk.y * WORLD_SCALE, 0);
      this.levelGroup.add(mesh);
      this.pickupBindings.push({ pickup: pk, mesh });
    }

    // 8. Checkpoints
    for (const cp of level.checkpoints) {
      const grp = new THREE.Group();
      const poleMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.3, metalness: 0.75 });
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.9, 8), poleMat);
      pole.position.y = 0.95;

      const beaconMat = new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.6,
        roughness: 0.2,
        metalness: 0.3,
      });
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), beaconMat);
      orb.position.y = 2.05;

      const beamMat = new THREE.MeshBasicMaterial({
        color: '#34d399',
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 7, 10), beamMat);
      beam.position.y = 3.5;
      beam.visible = cp.activated;

      grp.add(pole, orb, beam);
      grp.position.set(cp.x * WORLD_SCALE, -cp.y * WORLD_SCALE, -0.55);
      this.levelGroup.add(grp);
      this.checkpointBindings.push({ checkpoint: cp, beaconMat, beam });
    }

    // 9. Exit Portal
    const exitGroup = new THREE.Group();
    const outerMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 0.9,
      roughness: 0.15,
      metalness: 0.7,
    });
    const innerMat = new THREE.MeshStandardMaterial({
      color: '#f43f5e',
      emissive: '#fb7185',
      emissiveIntensity: 1.0,
      roughness: 0.15,
      metalness: 0.6,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.13, 10, 28), outerMat);
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.1, 8, 22), innerMat);
    const core = new THREE.Mesh(new THREE.CircleGeometry(0.72, 20), coreMat);
    exitGroup.add(ringA, ringB, core);
    exitGroup.position.set(
      (level.exit.x + level.exit.w * 0.5) * WORLD_SCALE,
      -(level.exit.y + level.exit.h * 0.5) * WORLD_SCALE,
      0
    );
    this.levelGroup.add(exitGroup);
    this.exitGroup = exitGroup;
    this.exitRingA = ringA;
    this.exitRingB = ringB;
  }

  private buildBiomeVista(
    biome: BiomeId,
    worldW: number,
    worldH: number,
    atmo: BiomeAtmosphere,
    zSign: -1 | 1,
    targetGroup: THREE.Group
  ): void {
    const count = Math.min(72, Math.max(28, Math.floor(worldW / 3.5)));
    const baseY = -worldH * 0.85;

    if (biome === 'city' || biome === 'snow') {
      const facadeTex = createWindowFacadeTexture(
        atmo.vistaPrimary,
        atmo.vistaLit,
        this.maxAnisotropy
      );
      facadeTex.repeat.set(1, 2);
      const bldgMat = new THREE.MeshStandardMaterial({
        map: facadeTex,
        roughness: 0.55,
        metalness: 0.25,
      });
      const bldgGeo = new THREE.BoxGeometry(1, 1, 1);
      const inst = new THREE.InstancedMesh(bldgGeo, bldgMat, count);
      for (let i = 0; i < count; i++) {
        const x = (i / count) * (worldW + 40) - 18 + Math.sin(i * 7.3 + zSign) * 2.5;
        const z = zSign * (10.5 + (i % 4) * 7.5);
        const bw = 3.2 + ((i * 19) % 5) * 0.85;
        const bh = 14 + ((i * 31) % 16) * 1.4;
        _vA.set(x, baseY + bh * 0.5 - 4, z);
        _scale.set(bw, bh, bw * 0.85);
        _quat.identity();
        _mat4.compose(_vA, _quat, _scale);
        inst.setMatrixAt(i, _mat4);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      targetGroup.add(inst);
    } else if (biome === 'desert' || biome === 'volcano' || biome === 'jurassic') {
      const peakMat = new THREE.MeshStandardMaterial({
        color: atmo.vistaPrimary,
        roughness: 0.85,
        metalness: 0.08,
      });
      const peakGeo =
        biome === 'desert'
          ? new THREE.ConeGeometry(1, 1, 4)
          : new THREE.ConeGeometry(1, 1, 6);
      const inst = new THREE.InstancedMesh(peakGeo, peakMat, count);
      for (let i = 0; i < count; i++) {
        const x = (i / count) * (worldW + 50) - 22;
        const z = zSign * (12 + (i % 4) * 8);
        const r = 4.5 + ((i * 17) % 6) * 1.4;
        const h = 11 + ((i * 23) % 10) * 1.8;
        _vA.set(x, baseY + h * 0.5 - 4, z);
        _scale.set(r, h, r);
        _quat.setFromAxisAngle(_up, (i * 0.7) % Math.PI);
        _mat4.compose(_vA, _quat, _scale);
        inst.setMatrixAt(i, _mat4);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      targetGroup.add(inst);
    } else if (biome === 'cloud') {
      const cloudMat = new THREE.MeshStandardMaterial({
        color: '#f1f5f9',
        roughness: 0.9,
        metalness: 0.0,
      });
      const cloudGeo = new THREE.DodecahedronGeometry(1, 1);
      const inst = new THREE.InstancedMesh(cloudGeo, cloudMat, count);
      for (let i = 0; i < count; i++) {
        const x = (i / count) * (worldW + 50) - 20;
        const z = zSign * (9.5 + (i % 5) * 6.5);
        const y = baseY + 6 + ((i * 29) % 18);
        const sx = 3.5 + (i % 4) * 1.6;
        const sy = 1.4 + (i % 3) * 0.6;
        _vA.set(x, y, z);
        _scale.set(sx, sy, sx * 0.6);
        _quat.identity();
        _mat4.compose(_vA, _quat, _scale);
        inst.setMatrixAt(i, _mat4);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      targetGroup.add(inst);
    } else {
      // Jungle, Aquatic, Enchanted Forest — tall organic silhouettes / coral spires / crystal trees
      const spireMat = new THREE.MeshStandardMaterial({
        color: atmo.vistaSecondary,
        emissive: atmo.vistaLit,
        emissiveIntensity: 0.16,
        roughness: 0.65,
        metalness: 0.12,
      });
      const spireGeo = new THREE.CylinderGeometry(0.45, 1.1, 1, 7);
      const inst = new THREE.InstancedMesh(spireGeo, spireMat, count);
      for (let i = 0; i < count; i++) {
        const x = (i / count) * (worldW + 40) - 18;
        const z = zSign * (9.5 + (i % 4) * 7);
        const rad = 1.4 + (i % 3) * 0.7;
        const h = 13 + ((i * 19) % 14) * 1.2;
        _vA.set(x, baseY + h * 0.5 - 3, z);
        _scale.set(rad, h, rad);
        _quat.identity();
        _mat4.compose(_vA, _quat, _scale);
        inst.setMatrixAt(i, _mat4);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      targetGroup.add(inst);
    }
  }

  private buildPlatformDecor3D(
    decor: NonNullable<Platform['decor']>,
    atmo: BiomeAtmosphere
  ): THREE.Group | null {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.38, metalness: 0.7 });
    const glow = new THREE.MeshStandardMaterial({
      color: atmo.vistaLit,
      emissive: atmo.vistaLit,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    });

    if (decor === 'watertower') {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 10), metal);
      tank.position.y = 1.15;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.42, 10), metal);
      roof.position.y = 1.8;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.75, 6), metal);
      leg.position.y = 0.37;
      g.add(tank, roof, leg);
    } else if (decor === 'antenna' || decor === 'lightning_rod') {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 2.2, 6), metal);
      mast.position.y = 1.1;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), glow);
      tip.position.y = 2.25;
      g.add(mast, tip);
    } else if (decor === 'pine') {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.16, 0.6, 6),
        new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 })
      );
      trunk.position.y = 0.3;
      const foliage = new THREE.Mesh(
        new THREE.ConeGeometry(0.65, 1.8, 7),
        new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.85 })
      );
      foliage.position.y = 1.35;
      g.add(trunk, foliage);
    } else if (decor === 'cactus') {
      const cMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.8 });
      const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 1.1, 4, 8), cMat);
      stem.position.y = 0.7;
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.45, 4, 6), cMat);
      arm.position.set(0.28, 0.85, 0);
      arm.rotation.z = -0.6;
      g.add(stem, arm);
    } else if (decor === 'glow_shroom' || decor === 'mushrooms') {
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.18, 0.65, 8),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.7 })
      );
      stem.position.y = 0.32;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.42, 10), glow);
      cap.position.y = 0.78;
      g.add(stem, cap);
    } else if (decor === 'pillar' || decor === 'obelisk' || decor === 'obsidian_spire') {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.34, 2.0, 8),
        new THREE.MeshStandardMaterial({ color: atmo.platTop, roughness: 0.45, metalness: 0.2 })
      );
      col.position.y = 1.0;
      g.add(col);
    } else if (decor === 'lantern' || decor === 'lampost' || decor === 'fairy_lantern' || decor === 'ember_pot') {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.6, 6), metal);
      post.position.y = 0.8;
      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), glow);
      lamp.position.y = 1.72;
      g.add(post, lamp);
    } else {
      const crystal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), glow);
      crystal.position.y = 0.34;
      g.add(crystal);
    }

    return g;
  }

  private ensurePlayerRig(player: PlayerState): PlayerRig3D {
    if (
      !this.playerRig ||
      this.playerRig.suitId !== player.suitId ||
      this.playerRig.mountId !== player.mountId ||
      this.playerRig.backpackId !== player.backpackId
    ) {
      if (this.playerRig) {
        this.dynamicGroup.remove(this.playerRig.root);
        disposeObject3D(this.playerRig.root);
      }
      this.playerRig = buildPlayerRig3D(player.suitId, player.mountId, player.backpackId);
      this.dynamicGroup.add(this.playerRig.root);
    }
    return this.playerRig;
  }

  private ensureFpsHandsRig(player: PlayerState): FpsHandsRig3D {
    if (
      !this.fpsHandsRig ||
      this.fpsHandsRig.suitId !== player.suitId ||
      this.fpsHandsRig.mountId !== player.mountId
    ) {
      if (this.fpsHandsRig) {
        this.camera.remove(this.fpsHandsRig.root);
        disposeObject3D(this.fpsHandsRig.root);
      }
      this.fpsHandsRig = buildFpsHands3D(player.suitId, player.mountId);
      this.camera.add(this.fpsHandsRig.root);
    }
    return this.fpsHandsRig;
  }

  private createNameplateSprite(name: string, colorHex: string): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 64);

    ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(10, 10, 236, 44, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.arc(32, 32, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(name.slice(0, 15), 48, 33);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(2.4, 0.6, 1);
    return sprite;
  }

  private clearRemoteRigs(): void {
    for (const entry of this.remoteRigs.values()) {
      this.dynamicGroup.remove(entry.rig.root, entry.rope, entry.label);
      disposeObject3D(entry.rig.root);
      entry.rope.geometry.dispose();
      entry.ropeMat.dispose();
      (entry.label.material as THREE.SpriteMaterial).map?.dispose();
      entry.label.material.dispose();
    }
    this.remoteRigs.clear();
  }

  public render(
    w: number,
    h: number,
    worldTime: number,
    camX: number,
    camY: number,
    shakeX: number,
    shakeY: number,
    level: LevelDef,
    player: PlayerState,
    boss: Boss | null,
    projectiles: Projectile[],
    particles: Particle[],
    nearestAnchor: SwingAnchor | null,
    isFps = false,
    fpsAimYaw = 0,
    fpsAimPitch = 0,
    remotePlayers: RemotePlayerState[] = []
  ): void {
    if (this.contextLost) return;

    if (this.builtLevelId !== level.id) {
      this.buildLevelScene(level);
    }

    // Show +Z corridor vista only in FPS mode so side-view 3D is never occluded
    this.fpsSideVistaGroup.visible = isFps;

    const pxW = (player.x + player.w * 0.5) * WORLD_SCALE;
    const pyW = -(player.y + player.h * 0.5) * WORLD_SCALE;

    // 1. Update camera (First-Person FPS mode vs Side-View 3D mode)
    if (isFps) {
      const speed = Math.hypot(player.vx, player.vy);
      const targetFov =
        player.dashTimer > 0 ? 86 : player.swingAnchor ? 82 : 74 + Math.min(6, speed * 0.012);
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov += (targetFov - this.camera.fov) * 0.16;
        this.camera.updateProjectionMatrix();
      }

      // Smoothly turn 180° when player changes facing direction
      const desiredFacingAngle = player.facing === 1 ? 0 : Math.PI;
      let deltaAngle = desiredFacingAngle - this.fpsFacingAngle;
      while (deltaAngle > Math.PI) deltaAngle -= Math.PI * 2;
      while (deltaAngle < -Math.PI) deltaAngle += Math.PI * 2;
      this.fpsFacingAngle += deltaAngle * 0.22;

      // Eye height right inside Spider-Man's mask + subtle sprint head-bob
      const running = player.grounded && Math.abs(player.vx) > 30;
      const headBobY = running ? Math.abs(Math.sin(worldTime * 11.5)) * 0.08 : 0;
      const eyeOffsetY = player.crouching ? 0.72 : player.mountId !== 'none' ? 1.72 : 1.28;
      const eyeX = pxW + shakeX * WORLD_SCALE * 0.35;
      const eyeY = -(player.y + player.h) * WORLD_SCALE + eyeOffsetY + headBobY + shakeY * WORLD_SCALE * 0.35;

      this.camera.position.set(eyeX, eyeY, 0);

      // Look direction down the X corridor + smooth mouse aim yaw/pitch + slight downward pitch so platform edges are crystal clear
      const totalYaw = this.fpsFacingAngle + fpsAimYaw;
      const totalPitch = THREE.MathUtils.clamp(fpsAimPitch - 0.1, -0.78, 0.72);
      const lookDist = 12;
      const cosP = Math.cos(totalPitch);
      const lookX = eyeX + Math.cos(totalYaw) * cosP * lookDist;
      const lookY = eyeY + Math.sin(totalPitch) * lookDist;
      const lookZ = Math.sin(totalYaw) * cosP * lookDist;

      this.camera.lookAt(lookX, lookY, lookZ);

      // Subtle dynamic banking roll when swinging or running at high speed
      const targetRoll = player.swingAnchor
        ? THREE.MathUtils.clamp(-player.vx * 0.00028, -0.14, 0.14)
        : -fpsAimYaw * 0.09;
      this.fpsRoll += (targetRoll - this.fpsRoll) * 0.16;
      this.camera.rotateZ(this.fpsRoll);
      this.camera.updateMatrixWorld(true);
    } else {
      const viewHUnits = Math.max(10, h * WORLD_SCALE);
      const targetFov = player.dashTimer > 0 ? 50 : 46;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov += (targetFov - this.camera.fov) * 0.18;
        this.camera.updateProjectionMatrix();
      }
      const halfFovRad = THREE.MathUtils.degToRad(this.camera.fov * 0.5);
      const camZ = (viewHUnits * 0.5) / Math.tan(halfFovRad);

      const centerX = (camX + w * 0.5 + shakeX) * WORLD_SCALE;
      const centerY = -(camY + h * 0.5 + shakeY) * WORLD_SCALE;

      if (!this.camInit) {
        this.camCurX = centerX;
        this.camCurY = centerY;
        this.camInit = true;
      } else {
        this.camCurX += (centerX - this.camCurX) * 0.35;
        this.camCurY += (centerY - this.camCurY) * 0.35;
      }

      const leadX = player.facing * 0.55;
      this.camera.position.set(this.camCurX + leadX, this.camCurY + 1.45, camZ);
      this.camera.lookAt(this.camCurX + leadX * 0.45, this.camCurY - 0.15, 0);
    }

    // Move shadow-casting key light along with the player
    this.keyLight.position.set(pxW + 12, pyW + 22, 16);
    this.keyLight.target.position.set(pxW, pyW, 0);

    // 2. Sync dynamic platforms (moving / crumbling)
    for (const pb of this.platformBindings) {
      const p = pb.platform;
      pb.group.visible = !p.broken;
      if (!p.broken) {
        let jx = 0;
        if (p.kind === 'crumble' && p.crumbleTimer && p.crumbleTimer > 0) {
          jx = Math.sin(worldTime * 55) * 0.08;
        }
        pb.group.position.set(
          (p.x + p.w * 0.5) * WORLD_SCALE + jx,
          -(p.y + p.h * 0.5) * WORLD_SCALE,
          0
        );
      }
    }

    // 3. Animate Swing Anchors + Nearest Target Indicator
    for (const ab of this.anchorBindings) {
      ab.group.rotation.y = isFps
        ? Math.PI / 2 + Math.sin(worldTime * 2.2 + ab.anchor.x * 0.02) * 0.25
        : Math.sin(worldTime * 2.2 + ab.anchor.x * 0.02) * 0.25;
    }
    if (nearestAnchor && !player.swingAnchor) {
      this.targetRing.visible = true;
      this.targetRing.position.set(
        nearestAnchor.x * WORLD_SCALE,
        -nearestAnchor.y * WORLD_SCALE,
        isFps ? 0 : 0.22
      );
      const pulse = 1 + Math.sin(worldTime * 10) * 0.14;
      this.targetRing.scale.set(pulse, pulse, 1);
      this.targetRing.rotation.set(0, isFps ? Math.PI / 2 : 0, worldTime * 2.5);
    } else {
      this.targetRing.visible = false;
    }

    // 4. Player Rig (3rd-person body in 3D, attached First-Person hands in FPS)
    const pRig = this.ensurePlayerRig(player);
    if (isFps) {
      pRig.root.visible = false;
      const hands = this.ensureFpsHandsRig(player);
      hands.root.visible = true;
      updateFpsHands3D(hands, player, worldTime, fpsAimYaw, fpsAimPitch);
      this.camera.updateMatrixWorld(true);
    } else {
      if (this.fpsHandsRig) this.fpsHandsRig.root.visible = false;
      pRig.root.position.set(
        (player.x + player.w * 0.5) * WORLD_SCALE,
        -(player.y + player.h) * WORLD_SCALE,
        0
      );
      updatePlayerRig3D(pRig, player, worldTime);
    }

    // 5. Live 3D Web Swing Rope (shoots from FPS left wrist in FPS mode, or 3D torso in 3D mode)
    if (player.swingAnchor) {
      const suit = getSuit(player.suitId);
      this.swingRopeMat.color.set(suit.webColor);
      this.swingRopeMat.emissive.set(suit.webColor);

      if (isFps && this.fpsHandsRig) {
        this.fpsHandsRig.leftNozzle.getWorldPosition(_vA);
      } else {
        _vA.set(
          (player.x + player.w * 0.5) * WORLD_SCALE,
          -(player.y + player.h * 0.25) * WORLD_SCALE,
          0.08
        );
      }
      _vB.set(player.swingAnchor.x * WORLD_SCALE, -player.swingAnchor.y * WORLD_SCALE, 0);
      _vDir.subVectors(_vB, _vA);
      const len = Math.max(0.05, _vDir.length());
      this.swingRope.position.copy(_vA).addScaledVector(_vDir, 0.5);
      this.swingRope.scale.set(1, len, 1);
      this.swingRope.quaternion.setFromUnitVectors(_up, _vDir.normalize());
      this.swingRope.visible = true;
    } else {
      this.swingRope.visible = false;
    }

    // 6. Animate Pickups, Checkpoints, Hazards, Exit Portal
    for (const pk of this.pickupBindings) {
      pk.mesh.visible = !pk.pickup.collected;
      if (!pk.pickup.collected) {
        pk.mesh.position.y =
          -pk.pickup.y * WORLD_SCALE + Math.sin(worldTime * 4.2 + pk.pickup.bobOffset) * 0.16;
        pk.mesh.rotation.y = worldTime * 2.6 + pk.pickup.bobOffset;
      }
    }

    for (const cp of this.checkpointBindings) {
      cp.beam.visible = cp.checkpoint.activated;
      if (cp.checkpoint.activated) {
        cp.beaconMat.color.set('#34d399');
        cp.beaconMat.emissive.set('#10b981');
      }
    }

    for (const hb of this.hazardBindings) {
      if (hb.pulseMat) {
        hb.pulseMat.emissiveIntensity =
          0.55 + Math.sin(worldTime * 6 + (hb.hazard.pulseOffset ?? 0)) * 0.35;
      }
    }

    if (this.exitGroup && this.exitRingA && this.exitRingB) {
      this.exitGroup.visible = level.exit.active;
      if (level.exit.active) {
        this.exitGroup.rotation.y = isFps ? Math.PI / 2 : 0;
        this.exitRingA.rotation.z = worldTime * 2.1;
        this.exitRingA.rotation.y = Math.sin(worldTime * 1.4) * 0.35;
        this.exitRingB.rotation.z = -worldTime * 3.2;
        this.exitRingB.rotation.x = Math.cos(worldTime * 1.8) * 0.4;
      }
    }

    // 6b. Remote Multiplayer Teammates (3D animated rigs + web ropes + nameplates)
    const activeRemoteIds = new Set<string>();
    remotePlayers.forEach((rp, idx) => {
      activeRemoteIds.add(rp.id);
      let entry = this.remoteRigs.get(rp.id);
      const displayName = rp.isHost ? `★ ${rp.name}` : rp.name;
      if (
        !entry ||
        entry.rig.suitId !== rp.suitId ||
        entry.rig.mountId !== rp.mountId ||
        entry.rig.backpackId !== rp.backpackId ||
        entry.labelName !== displayName
      ) {
        if (entry) {
          this.dynamicGroup.remove(entry.rig.root, entry.rope, entry.label);
          disposeObject3D(entry.rig.root);
          entry.rope.geometry.dispose();
          entry.ropeMat.dispose();
          (entry.label.material as THREE.SpriteMaterial).map?.dispose();
          entry.label.material.dispose();
        }
        const rig = buildPlayerRig3D(rp.suitId, rp.mountId, rp.backpackId);
        const ropeMat = new THREE.MeshStandardMaterial({
          color: getSuit(rp.suitId).webColor,
          emissive: getSuit(rp.suitId).webColor,
          emissiveIntensity: 0.45,
          roughness: 0.35,
        });
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 6), ropeMat);
        rope.visible = false;
        const label = this.createNameplateSprite(displayName, rp.color);
        this.dynamicGroup.add(rig.root, rope, label);
        entry = { rig, rope, ropeMat, label, labelName: displayName };
        this.remoteRigs.set(rp.id, entry);
      }

      const zLane = ((idx % 2 === 0 ? 1 : -1) * (0.48 + Math.floor(idx / 2) * 0.36));
      const rH = rp.crouching ? 34 : 56;
      const rxW = (rp.x + 16) * WORLD_SCALE;
      const ryFeetW = -(rp.y + rH) * WORLD_SCALE;

      entry.rig.root.visible = !rp.dead;
      entry.label.visible = !rp.dead;
      if (rp.dead) {
        entry.rope.visible = false;
        return;
      }

      entry.rig.root.position.set(rxW, ryFeetW, zLane);
      const synthetic: PlayerState = {
        ...player,
        x: rp.x,
        y: rp.y,
        w: 32,
        h: rH,
        vx: rp.vx,
        vy: rp.vy,
        facing: rp.facing,
        grounded: Math.abs(rp.vy) < 12,
        crouching: rp.crouching,
        invulnTimer: 0,
        attackTimer: rp.attackTimer,
        shootCooldown: rp.shootCooldown,
        squashX: 1,
        squashY: 1,
        suitId: rp.suitId,
        mountId: rp.mountId,
        backpackId: rp.backpackId,
        swingAnchor:
          rp.swingX !== null && rp.swingY !== null
            ? { id: 'remote', x: rp.swingX, y: rp.swingY, kind: 'beam' }
            : null,
      };
      updatePlayerRig3D(entry.rig, synthetic, worldTime);
      entry.rig.root.visible = true;

      entry.label.position.set(rxW, ryFeetW + (rp.mountId !== 'none' ? 2.55 : 2.0), zLane);

      if (rp.swingX !== null && rp.swingY !== null) {
        _vA.set(rxW, ryFeetW + 1.1, zLane);
        _vB.set(rp.swingX * WORLD_SCALE, -rp.swingY * WORLD_SCALE, 0);
        _vDir.subVectors(_vB, _vA);
        const len = Math.max(0.05, _vDir.length());
        entry.rope.position.copy(_vA).addScaledVector(_vDir, 0.5);
        entry.rope.scale.set(1, len, 1);
        entry.rope.quaternion.setFromUnitVectors(_up, _vDir.normalize());
        entry.rope.visible = true;
      } else {
        entry.rope.visible = false;
      }
    });

    for (const [id, entry] of Array.from(this.remoteRigs.entries())) {
      if (!activeRemoteIds.has(id)) {
        this.dynamicGroup.remove(entry.rig.root, entry.rope, entry.label);
        disposeObject3D(entry.rig.root);
        entry.rope.geometry.dispose();
        entry.ropeMat.dispose();
        (entry.label.material as THREE.SpriteMaterial).map?.dispose();
        entry.label.material.dispose();
        this.remoteRigs.delete(id);
      }
    }

    // 7. Enemies 3D Rigs
    for (const enemy of level.enemies) {
      let rig = this.enemyRigs.get(enemy.id);
      if (!rig && enemy.alive) {
        rig = buildEnemyRig3D(enemy, level.biome);
        this.enemyRigs.set(enemy.id, rig);
        this.dynamicGroup.add(rig.root);
      }
      if (!rig) continue;

      rig.root.visible = enemy.alive;
      if (!enemy.alive) continue;

      const hoverBob = enemy.kind === 'drone' ? Math.sin(worldTime * 5 + enemy.x * 0.03) * 0.14 : 0;
      rig.root.position.set(
        (enemy.x + enemy.w * 0.5) * WORLD_SCALE,
        -(enemy.y + enemy.h * 0.5) * WORLD_SCALE + hoverBob,
        0
      );
      rig.body.rotation.y = enemy.facing === 1 ? 0 : Math.PI;
      rig.webMesh.visible = enemy.webbedTimer > 0;
      if (rig.webMesh.visible) {
        rig.webMesh.rotation.y = worldTime * 2.2;
      }

      const hitFlash = enemy.flashTimer > 0;
      for (const m of rig.flashMaterials) {
        m.emissive.set(hitFlash ? '#ffffff' : '#000000');
        m.emissiveIntensity = hitFlash ? 0.9 : 0;
      }

      for (const part of rig.animatedParts) {
        if (part.userData.animKind === 'spinY') {
          part.rotation.z = worldTime * 6;
        }
      }
    }

    // 8. Boss 3D Rig
    if (boss && !boss.defeated) {
      if (!this.bossRig || this.bossKindBuilt !== boss.kind) {
        if (this.bossRig) {
          this.dynamicGroup.remove(this.bossRig.root);
          disposeObject3D(this.bossRig.root);
        }
        this.bossRig = buildBossRig3D(boss);
        this.bossKindBuilt = boss.kind;
        this.dynamicGroup.add(this.bossRig.root);
      }

      const bRig = this.bossRig;
      bRig.root.visible = true;
      bRig.root.position.set(
        (boss.x + boss.w * 0.5) * WORLD_SCALE,
        -(boss.y + boss.h * 0.5) * WORLD_SCALE,
        0
      );
      bRig.body.rotation.y = boss.facing === 1 ? 0 : Math.PI;
      const phaseScale = 1 + (boss.phase - 1) * 0.08;
      bRig.body.scale.setScalar(phaseScale);
      bRig.aura.rotation.z = worldTime * (1.8 + boss.phase * 0.9);
      const auraScale = boss.state === 'telegraph' ? 1.35 + Math.sin(worldTime * 24) * 0.18 : 1;
      bRig.aura.scale.set(auraScale, auraScale, 1);

      const bFlash = boss.flashTimer > 0;
      for (const m of bRig.flashMaterials) {
        m.emissive.set(bFlash ? '#ffffff' : boss.state === 'telegraph' ? '#f43f5e' : '#000000');
        m.emissiveIntensity = bFlash ? 1.0 : boss.state === 'telegraph' ? 0.35 : 0;
      }

      for (const part of bRig.animatedParts) {
        const k = part.userData.animKind as string | undefined;
        if (k === 'wing') {
          const side = (part.userData.side as number) || 1;
          part.rotation.x = side * (0.2 + Math.sin(worldTime * 9) * 0.48);
        } else if (k === 'tail') {
          part.rotation.y = Math.sin(worldTime * 6) * 0.35;
        } else if (k === 'pulse') {
          const s = 0.85 + Math.sin(worldTime * 18) * 0.25;
          part.scale.set(s, s, s);
        }
      }
    } else if (this.bossRig) {
      this.bossRig.root.visible = false;
    }

    // 9. Pooled 3D Projectiles
    const projCount = Math.min(MAX_PROJECTILES, projectiles.length);
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const mesh = this.projectilePool[i];
      if (i < projCount) {
        const pr = projectiles[i];
        mesh.visible = true;
        mesh.position.set(pr.x * WORLD_SCALE, -pr.y * WORLD_SCALE, 0.1);
        const rad = Math.max(0.14, pr.radius * WORLD_SCALE * 1.15);
        mesh.scale.set(rad, rad, rad);

        const mat = mesh.material as THREE.MeshStandardMaterial;
        const pColor =
          pr.kind === 'web'
            ? getSuit(player.suitId).webColor
            : pr.kind === 'pumpkin' || pr.kind === 'fireball' || pr.kind === 'meteor'
            ? '#f97316'
            : pr.kind === 'iceshard' || pr.kind === 'tide'
            ? '#38bdf8'
            : pr.kind === 'lightning'
            ? '#facc15'
            : pr.kind === 'spore' || pr.kind === 'tendril'
            ? '#4ade80'
            : '#f43f5e';
        mat.color.set(pColor);
        mat.emissive.set(pColor);
      } else {
        mesh.visible = false;
      }
    }

    // 10. Instanced 3D Particles
    const pCount = Math.min(MAX_PARTICLES, particles.length);
    this.particleMesh.count = pCount;
    for (let i = 0; i < pCount; i++) {
      const pt = particles[i];
      const lifeRatio = Math.max(0.1, pt.life / Math.max(0.01, pt.maxLife));
      const s = Math.max(0.08, pt.size * WORLD_SCALE * 1.2 * lifeRatio);
      _vA.set(pt.x * WORLD_SCALE, -pt.y * WORLD_SCALE, ((i % 7) - 3) * 0.08);
      _scale.set(s, s, s);
      _quat.setFromAxisAngle(_up, worldTime * 4 + i);
      _mat4.compose(_vA, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
      try {
        _color.set(pt.color);
      } catch {
        _color.set('#ffffff');
      }
      this.particleMesh.setColorAt(i, _color);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    this.clearLevelScene();
    this.clearRemoteRigs();
    if (this.playerRig) {
      this.dynamicGroup.remove(this.playerRig.root);
      disposeObject3D(this.playerRig.root);
      this.playerRig = null;
    }
    if (this.fpsHandsRig) {
      this.camera.remove(this.fpsHandsRig.root);
      disposeObject3D(this.fpsHandsRig.root);
      this.fpsHandsRig = null;
    }
    disposeObject3D(this.dynamicGroup);
    this.projectileGeo.dispose();
    this.envRT?.dispose();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
