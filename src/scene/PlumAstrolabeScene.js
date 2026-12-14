import * as THREE from 'three';
import { HEXAGRAMS } from '../data/hexagrams.js';
import { TRIGRAMS } from '../data/trigrams.js';

/**
 * 3D 寒梅星仪（Plum Blossom & Bagua Celestial Astrolabe）
 * 融合宋代夜梅墨韵与浑天仪鎏金八卦星轨，提供蓄力散梅、流光轮转、灵光聚卦三段式抽卦特效。
 */
export class PlumAstrolabeScene {
  constructor(container) {
    this.container = container;
    this.disposed = false;
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;

    this.pointerTarget = { x: 0, y: 0 };
    this.pointerSmooth = { x: 0, y: 0 };

    this.chargeTarget = 0; // 0 = 静赏, 1 = 按住蓄力散梅
    this.chargeLevel = 0;
    this.castState = null; // { start, duration, phase, fromRot, toRot, onPhase, onComplete }
    this.paused = false;

    // 确定性装饰随机数（仅用于场景树枝花瓣排布，不影响抽卦的 CSPRNG）
    this._decorSeed = 20260518;
    this._init();
  }

  _rnd() {
    this._decorSeed = (this._decorSeed * 1664525 + 1013904223) >>> 0;
    return this._decorSeed / 4294967296;
  }

  _init() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x061217, 0.018);

    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 120);
    this.cameraBaseZ = 12.6;
    this.camera.position.set(0, 0.2, this.cameraBaseZ);
    this.camera.lookAt(0, 0.1, 0);

    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.domElement.style.pointerEvents = 'none';
    this.container.appendChild(this.renderer.domElement);

    this._setupLights();
    this._createTextures();

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this._buildAstrolabeRings();
    this._buildPlumBranchAndBlossoms();
    this._buildHexagramSpiral();
    this._buildStarlightGlimmers();
    this._buildDriftingPetals();
    this._buildBokehAndCore();
    this._buildBurstParticles();

    this._bindResize();
    this._resize();

    this._lastTime = performance.now();
    this._raf = requestAnimationFrame((t) => this._animate(t));
  }

  _setupLights() {
    const ambient = new THREE.AmbientLight(0x88beb4, 1.35);
    this.scene.add(ambient);

    this.keyLight = new THREE.PointLight(0xffd28a, 90, 28);
    this.keyLight.position.set(4.5, 5.5, 6.5);
    this.scene.add(this.keyLight);

    const rimLight = new THREE.PointLight(0x52a8a0, 55, 24);
    rimLight.position.set(-5.2, -1.8, -4.5);
    this.scene.add(rimLight);

    const blossomLight = new THREE.PointLight(0xf39ca8, 32, 16);
    blossomLight.position.set(-2.5, 3.2, 4.0);
    this.scene.add(blossomLight);

    this.coreLight = new THREE.PointLight(0xffe19c, 24, 14);
    this.coreLight.position.set(0, 0.1, 0.5);
    this.scene.add(this.coreLight);
  }

  _createTextures() {
    // 1. 柔光星晕贴图
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = glowCanvas.height = 128;
    const gx = glowCanvas.getContext('2d');
    const gg = gx.createRadialGradient(64, 64, 0, 64, 64, 62);
    gg.addColorStop(0, 'rgba(255, 252, 236, 1)');
    gg.addColorStop(0.18, 'rgba(255, 224, 152, 0.85)');
    gg.addColorStop(0.45, 'rgba(232, 180, 96, 0.28)');
    gg.addColorStop(1, 'rgba(232, 180, 96, 0)');
    gx.fillStyle = gg;
    gx.fillRect(0, 0, 128, 128);
    this.glowTex = new THREE.CanvasTexture(glowCanvas);
    this.glowTex.colorSpace = THREE.SRGBColorSpace;

    // 2. 朱砂火星贴图（动爻特效用）
    const cinCanvas = document.createElement('canvas');
    cinCanvas.width = cinCanvas.height = 64;
    const cx = cinCanvas.getContext('2d');
    const cg = cx.createRadialGradient(32, 32, 0, 32, 32, 31);
    cg.addColorStop(0, 'rgba(255, 244, 228, 1)');
    cg.addColorStop(0.24, 'rgba(242, 114, 88, 0.92)');
    cg.addColorStop(0.6, 'rgba(205, 58, 42, 0.35)');
    cg.addColorStop(1, 'rgba(180, 40, 30, 0)');
    cx.fillStyle = cg;
    cx.fillRect(0, 0, 64, 64);
    this.cinnabarTex = new THREE.CanvasTexture(cinCanvas);
    this.cinnabarTex.colorSpace = THREE.SRGBColorSpace;

    // 3. 飘落梅瓣贴图
    const petalCanvas = document.createElement('canvas');
    petalCanvas.width = petalCanvas.height = 64;
    const px = petalCanvas.getContext('2d');
    px.translate(32, 34);
    const pg = px.createRadialGradient(0, -4, 2, 0, 0, 26);
    pg.addColorStop(0, 'rgba(255, 248, 246, 0.96)');
    pg.addColorStop(0.55, 'rgba(244, 198, 208, 0.88)');
    pg.addColorStop(1, 'rgba(218, 134, 152, 0.15)');
    px.fillStyle = pg;
    px.beginPath();
    px.moveTo(0, 16);
    px.bezierCurveTo(-20, 8, -22, -18, 0, -24);
    px.bezierCurveTo(22, -18, 20, 8, 0, 16);
    px.fill();
    this.petalTex = new THREE.CanvasTexture(petalCanvas);
    this.petalTex.colorSpace = THREE.SRGBColorSpace;
  }

  _makeGlyphTexture(text, subText = '', accent = '#f7e1b2') {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 160, 160);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (subText) {
      // 八卦徽章样式：柔和金环 + 卦符 + 卦名
      ctx.strokeStyle = 'rgba(234, 196, 126, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(80, 80, 66, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(8, 24, 28, 0.58)';
      ctx.beginPath();
      ctx.arc(80, 80, 63, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowColor = 'rgba(255, 214, 135, 0.85)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = accent;
      ctx.font = '600 54px "Segoe UI Symbol", "Apple Symbols", "Noto Sans Symbols 2", serif';
      ctx.fillText(text, 80, 66);

      ctx.shadowBlur = 4;
      ctx.fillStyle = '#e7ca91';
      ctx.font = '500 28px "Noto Serif SC", "Songti SC", serif';
      ctx.fillText(subText, 80, 118);
    } else {
      // 六十四卦星轨符号：双三画叠排
      ctx.shadowColor = 'rgba(255, 222, 158, 0.9)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = accent;
      ctx.font = 'bold 64px "Segoe UI Symbol", "Apple Symbols", "Noto Sans Symbols 2", serif';
      if (text.length === 2) {
        ctx.fillText(text[0], 80, 50);
        ctx.fillText(text[1], 80, 108);
      } else {
        ctx.fillText(text, 80, 80);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _buildAstrolabeRings() {
    this.astrolabeGroup = new THREE.Group();
    this.root.add(this.astrolabeGroup);

    this.goldMat = new THREE.MeshStandardMaterial({
      color: 0xe6c07b,
      metalness: 0.78,
      roughness: 0.24,
      emissive: 0x6e4a18,
      emissiveIntensity: 0.22,
    });

    const jadeRingMat = new THREE.MeshPhysicalMaterial({
      color: 0x2a6c64,
      metalness: 0.18,
      roughness: 0.22,
      transparent: true,
      opacity: 0.45,
      emissive: 0x16443f,
      emissiveIntensity: 0.25,
    });

    // 外层先天八卦主星环
    this.outerRingGroup = new THREE.Group();
    this.outerRingGroup.rotation.x = 0.26;
    this.outerRingGroup.rotation.z = -0.14;
    this.astrolabeGroup.add(this.outerRingGroup);

    const outerTorus = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.022, 12, 128), this.goldMat);
    this.outerRingGroup.add(outerTorus);

    const outerSubTorus = new THREE.Mesh(new THREE.TorusGeometry(3.08, 0.01, 8, 128), jadeRingMat);
    this.outerRingGroup.add(outerSubTorus);

    // 72 刻度星针
    const tickGeo = new THREE.BoxGeometry(0.012, 0.11, 0.012);
    const tickInst = new THREE.InstancedMesh(tickGeo, this.goldMat, 72);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const r = i % 9 === 0 ? 3.16 : 3.2;
      dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      dummy.rotation.set(0, 0, a + Math.PI / 2);
      dummy.scale.set(1, i % 9 === 0 ? 1.55 : 0.75, 1);
      dummy.updateMatrix();
      tickInst.setMatrixAt(i, dummy.matrix);
    }
    tickInst.instanceMatrix.needsUpdate = true;
    this.outerRingGroup.add(tickInst);

    // 八卦方位星徽（先天八卦排布）
    this.trigramSprites = [];
    for (let i = 1; i <= 8; i++) {
      const tri = TRIGRAMS[i];
      const angle = ((i - 1) / 8) * Math.PI * 2 + Math.PI / 2;
      const tex = this._makeGlyphTexture(tri.symbol, tri.name);
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
        })
      );
      const r = 3.25;
      sp.position.set(Math.cos(angle) * r, Math.sin(angle) * r, 0.08);
      sp.scale.set(0.62, 0.62, 1);
      this.outerRingGroup.add(sp);
      this.trigramSprites.push({
        sp,
        base: sp.position.clone(),
        radial: new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0.12),
      });
    }

    // 中层交错浑仪环
    this.midRingGroup = new THREE.Group();
    this.midRingGroup.rotation.y = 0.65;
    this.midRingGroup.rotation.x = -0.58;
    this.astrolabeGroup.add(this.midRingGroup);

    const midTorus = new THREE.Mesh(
      new THREE.TorusGeometry(2.58, 0.015, 10, 112),
      new THREE.MeshStandardMaterial({
        color: 0xd9b372,
        metalness: 0.72,
        roughness: 0.28,
        transparent: true,
        opacity: 0.82,
      })
    );
    this.midRingGroup.add(midTorus);

    // 内层子午金环
    this.innerRingGroup = new THREE.Group();
    this.innerRingGroup.rotation.x = 1.15;
    this.innerRingGroup.rotation.y = -0.35;
    this.astrolabeGroup.add(this.innerRingGroup);

    const innerTorus = new THREE.Mesh(
      new THREE.TorusGeometry(1.92, 0.012, 8, 96),
      new THREE.MeshStandardMaterial({
        color: 0xf0d295,
        metalness: 0.8,
        roughness: 0.2,
        transparent: true,
        opacity: 0.7,
      })
    );
    this.innerRingGroup.add(innerTorus);
  }

  _buildPlumBranchAndBlossoms() {
    this.plumGroup = new THREE.Group();
    this.plumGroup.position.set(0, -0.35, 0);
    this.root.add(this.plumGroup);

    const barkMat = new THREE.MeshStandardMaterial({
      color: 0x382824,
      roughness: 0.72,
      metalness: 0.16,
      emissive: 0x1a100c,
      emissiveIntensity: 0.35,
    });

    // 主梅干：苍劲曲折的宋画 S 型折枝
    const branchSpecs = [
      {
        radius: 0.075,
        pts: [
          [-1.75, -2.05, -0.35],
          [-1.05, -1.25, -0.15],
          [-0.25, -0.55, 0.18],
          [0.52, 0.25, 0.25],
          [0.12, 1.12, 0.05],
          [-0.55, 1.85, -0.18],
          [-0.12, 2.38, -0.05],
        ],
      },
      {
        radius: 0.044,
        pts: [
          [-0.52, -0.78, 0.05],
          [-1.25, -0.35, 0.35],
          [-1.75, 0.38, 0.25],
          [-1.58, 1.05, 0.05],
        ],
      },
      {
        radius: 0.042,
        pts: [
          [0.42, 0.15, 0.22],
          [1.22, 0.45, 0.12],
          [1.82, 1.02, -0.22],
          [2.05, 1.55, -0.32],
        ],
      },
      {
        radius: 0.032,
        pts: [
          [0.16, 1.02, 0.08],
          [0.88, 1.48, 0.28],
          [1.35, 2.02, 0.15],
        ],
      },
      {
        radius: 0.028,
        pts: [
          [-0.98, -1.12, -0.12],
          [-0.15, -1.35, 0.38],
          [0.72, -1.18, 0.48],
          [1.28, -0.68, 0.32],
        ],
      },
    ];

    const blossomAnchors = [];

    for (const spec of branchSpecs) {
      const curve = new THREE.CatmullRomCurve3(spec.pts.map((p) => new THREE.Vector3(...p)));
      const tubularSegments = 48;
      const geo = new THREE.TubeGeometry(curve, tubularSegments, spec.radius, 8, false);
      // 沿曲线渐细，模拟真实梅枝末梢
      const pos = geo.attributes.position;
      const tmp = new THREE.Vector3();
      const center = new THREE.Vector3();
      for (let i = 0; i <= tubularSegments; i++) {
        const t = i / tubularSegments;
        curve.getPointAt(t, center);
        const taper = 1 - t * 0.68;
        for (let j = 0; j <= 8; j++) {
          const idx = i * 9 + j;
          tmp.fromBufferAttribute(pos, idx);
          tmp.sub(center).multiplyScalar(taper).add(center);
          pos.setXYZ(idx, tmp.x, tmp.y, tmp.z);
        }
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, barkMat);
      this.plumGroup.add(mesh);

      // 沿枝干采样梅花着生点
      const count = spec.radius > 0.05 ? 11 : 6;
      for (let i = 1; i <= count; i++) {
        const t = Math.min(0.97, 0.16 + (i / (count + 0.5)) * 0.82);
        const pt = curve.getPointAt(t);
        blossomAnchors.push({
          pos: pt.clone().add(
            new THREE.Vector3(
              (this._rnd() - 0.5) * 0.24,
              (this._rnd() - 0.5) * 0.22,
              (this._rnd() - 0.5) * 0.22
            )
          ),
          scale: 0.58 + this._rnd() * 0.68,
        });
      }
    }

    // 构造 3D 五瓣梅花
    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, 0);
    petalShape.bezierCurveTo(-0.095, 0.05, -0.125, 0.19, 0, 0.23);
    petalShape.bezierCurveTo(0.125, 0.19, 0.095, 0.05, 0, 0);
    const petalGeo = new THREE.ShapeGeometry(petalShape, 12);

    const petalMats = [
      new THREE.MeshStandardMaterial({
        color: 0xfae6e8,
        emissive: 0x7a3846,
        emissiveIntensity: 0.24,
        roughness: 0.42,
        metalness: 0.05,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      }),
      new THREE.MeshStandardMaterial({
        color: 0xf4c4ce,
        emissive: 0x84384a,
        emissiveIntensity: 0.28,
        roughness: 0.45,
        metalness: 0.04,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      }),
      new THREE.MeshStandardMaterial({
        color: 0xf8e5c8,
        emissive: 0x805626,
        emissiveIntensity: 0.26,
        roughness: 0.38,
        metalness: 0.1,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      }),
    ];

    const stamenMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });
    const budGeo = new THREE.SphereGeometry(0.032, 8, 6);

    this.blossoms = [];
    blossomAnchors.forEach((anchor, idx) => {
      const flower = new THREE.Group();
      flower.position.copy(anchor.pos);
      flower.rotation.set(
        (this._rnd() - 0.5) * 1.1,
        (this._rnd() - 0.5) * 1.6,
        (this._rnd() - 0.5) * Math.PI
      );
      flower.scale.setScalar(anchor.scale);

      const mat = petalMats[idx % petalMats.length];
      for (let p = 0; p < 5; p++) {
        const angle = (p * Math.PI * 2) / 5;
        const holder = new THREE.Group();
        holder.rotation.z = angle;
        const petal = new THREE.Mesh(petalGeo, mat);
        petal.rotation.x = -0.34; // 微翘杯状花瓣
        holder.add(petal);
        flower.add(holder);
      }

      const centerBud = new THREE.Mesh(budGeo, stamenMat);
      centerBud.position.z = 0.025;
      flower.add(centerBud);

      this.plumGroup.add(flower);
      this.blossoms.push({
        group: flower,
        baseRotZ: flower.rotation.z,
        phase: this._rnd() * Math.PI * 2,
      });
    });
  }

  _buildHexagramSpiral() {
    this.spiralGroup = new THREE.Group();
    this.root.add(this.spiralGroup);

    // 螺旋流光缎带细丝
    const turns = 3.2;
    const steps = 320;
    const ribbonPts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = -2.45 + t * 5.05;
      const radius = 2.65 + Math.sin(t * Math.PI) * 1.05;
      const angle = t * turns * Math.PI * 2;
      ribbonPts.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    }
    const curve = new THREE.CatmullRomCurve3(ribbonPts);
    const silkGeo = new THREE.TubeGeometry(curve, 320, 0.011, 5, false);
    this.silkMat = new THREE.MeshBasicMaterial({
      color: 0xf4cf8b,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const silkMesh = new THREE.Mesh(silkGeo, this.silkMat);
    this.spiralGroup.add(silkMesh);

    // 六十四卦悬浮符号星轨
    this.hexSprites = [];
    for (let i = 0; i < HEXAGRAMS.length; i++) {
      const h = HEXAGRAMS[i];
      const upperSym = TRIGRAMS[h.upper].symbol;
      const lowerSym = TRIGRAMS[h.lower].symbol;
      const t = (i + 0.5) / 64;
      const y = -2.4 + t * 4.95;
      const radius = 2.75 + Math.sin(t * Math.PI) * 1.1;
      const angle = t * turns * Math.PI * 2;

      const tex = this._makeGlyphTexture(upperSym + lowerSym);
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          opacity: 0.82,
          depthWrite: false,
        })
      );
      const basePos = new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      sp.position.copy(basePos);
      sp.scale.set(0.36, 0.36, 1);
      this.spiralGroup.add(sp);

      this.hexSprites.push({
        sp,
        base: basePos,
        angle,
        radius,
        y,
        scatterDir: new THREE.Vector3(
          Math.cos(angle) * (1.35 + (i % 5) * 0.22),
          (this._rnd() - 0.5) * 1.6,
          Math.sin(angle) * (1.35 + (i % 5) * 0.22)
        ),
        phase: this._rnd() * Math.PI * 2,
      });
    }
  }

  _buildStarlightGlimmers() {
    const count = 420;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const warmth = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const r = 1.1 + this._rnd() * 4.6;
      const theta = this._rnd() * Math.PI * 2;
      const y = (this._rnd() - 0.5) * 6.4;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * r;
      sizes[i] = 0.35 + this._rnd() * 0.85;
      phases[i] = this._rnd() * Math.PI * 2;
      warmth[i] = this._rnd();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aWarmth', new THREE.BufferAttribute(warmth, 1));

    this.glimmerMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uBoost: { value: 0 },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aPhase;
        attribute float aWarmth;
        varying float vPhase;
        varying float vSize;
        varying float vWarmth;
        uniform float uBoost;
        void main() {
          vPhase = aPhase;
          vSize = aSize;
          vWarmth = aWarmth;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = min(14.0, aSize * (66.0 + uBoost * 36.0) / max(1.0, -mv.z));
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uBoost;
        varying float vPhase;
        varying float vSize;
        varying float vWarmth;
        void main() {
          vec2 p = gl_PointCoord - 0.5;
          float d = length(p);
          float core = exp(-d * d * 140.0);
          float crossStar = exp(-abs(p.x) * 80.0) * exp(-abs(p.y) * 9.0)
                          + exp(-abs(p.y) * 80.0) * exp(-abs(p.x) * 9.0);
          float twinkle = pow(0.5 + 0.5 * sin(uTime * (1.2 + vSize * 0.7) + vPhase), 3.0);
          float alpha = (core * 0.92 + crossStar * 0.22) * (0.18 + 0.82 * twinkle + uBoost * 0.35);
          vec3 goldCol = vec3(1.0, 0.88, 0.62);
          vec3 jadeCol = vec3(0.72, 0.94, 0.92);
          vec3 col = mix(jadeCol, goldCol, step(0.35, vWarmth));
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        }
      `,
    });

    this.glimmers = new THREE.Points(geo, this.glimmerMat);
    this.root.add(this.glimmers);
  }

  _buildDriftingPetals() {
    this.petalSprites = [];
    const count = 64;
    for (let i = 0; i < count; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.petalTex,
          color: i % 4 === 0 ? 0xffdfca : 0xffd2dc,
          transparent: true,
          opacity: 0.45 + this._rnd() * 0.42,
          depthWrite: false,
        })
      );
      const r = 1.4 + this._rnd() * 3.8;
      const angle = this._rnd() * Math.PI * 2;
      const y = (this._rnd() - 0.5) * 6.8;
      sp.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      const scale = 0.1 + this._rnd() * 0.14;
      sp.scale.set(scale, scale, 1);
      this.scene.add(sp);

      this.petalSprites.push({
        sp,
        angle,
        radius: r,
        y,
        fallSpeed: 0.18 + this._rnd() * 0.26,
        orbitSpeed: (0.08 + this._rnd() * 0.15) * (i % 2 === 0 ? 1 : -1),
        phase: this._rnd() * Math.PI * 2,
      });
    }
  }

  _buildBokehAndCore() {
    this.coreGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTex,
        color: 0xffe2a2,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.coreGlow.position.set(0, 0.05, -0.4);
    this.coreGlow.scale.set(4.2, 4.2, 1);
    this.root.add(this.coreGlow);

    this.backAura = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTex,
        color: 0x3f9d8c,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.backAura.position.set(0, 0.2, -3.5);
    this.backAura.scale.set(9.5, 9.5, 1);
    this.scene.add(this.backAura);
  }

  _buildBurstParticles() {
    // 动爻激活时的朱砂金芒汇聚与绽放粒子
    this.burstSprites = [];
    for (let i = 0; i < 48; i++) {
      const isCinnabar = i % 3 === 0;
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: isCinnabar ? this.cinnabarTex : this.glowTex,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      const s = 0.12 + (i % 5) * 0.04;
      sp.scale.set(s, s, 1);
      this.scene.add(sp);
      const theta = i * 2.399963;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 48);
      this.burstSprites.push({
        sp,
        dir: new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        ),
        speed: 1.8 + (i % 7) * 0.38,
        baseScale: s,
      });
    }
  }

  _bindResize() {
    this._ro = new ResizeObserver(() => this._resize());
    this._ro.observe(this.container);
  }

  _resize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    const halfFov = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const targetH = 7.6;
    const targetW = 7.6;
    this.cameraBaseZ = Math.max(
      targetH / (2 * halfFov * 0.92),
      targetW / (2 * halfFov * this.camera.aspect * 0.92)
    );
    this.camera.position.z = this.cameraBaseZ;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  /** 鼠标 / 触摸交互视差 */
  setPointerNormalized(nx, ny) {
    this.pointerTarget.x = THREE.MathUtils.clamp(nx, -1, 1);
    this.pointerTarget.y = THREE.MathUtils.clamp(ny, -1, 1);
  }

  /** 按住蓄力散梅 / 松开 */
  setCharging(active) {
    this.chargeTarget = active ? 1 : 0;
  }

  setPaused(paused) {
    this.paused = paused;
  }

  /**
   * 触发抽卦三阶段 3D 特效
   * @param {{ onPhase?: (phase: string) => void, onComplete?: () => void }} callbacks
   */
  triggerCastAnimation({ onPhase, onComplete } = {}) {
    if (this.reducedMotion) {
      onPhase?.('converge');
      setTimeout(() => onComplete?.(), 320);
      return;
    }

    const now = performance.now();
    this.chargeTarget = 0;
    this.castState = {
      start: now,
      duration: 3150,
      phase: 'vortex',
      fromRot: this.spiralGroup.rotation.y,
      toRot: this.spiralGroup.rotation.y + Math.PI * 2 * 4.5,
      onPhase,
      onComplete,
    };
    onPhase?.('vortex');
  }

  _animate(now) {
    if (this.disposed) return;
    this._raf = requestAnimationFrame((t) => this._animate(t));

    if (document.hidden || this.paused) {
      this._lastTime = now;
      return;
    }

    const dt = Math.min((now - this._lastTime) / 1000, 0.08);
    this._lastTime = now;
    const tSec = now * 0.001;

    // 视差平滑
    this.pointerSmooth.x += (this.pointerTarget.x - this.pointerSmooth.x) * Math.min(1, dt * 5);
    this.pointerSmooth.y += (this.pointerTarget.y - this.pointerSmooth.y) * Math.min(1, dt * 5);

    // 蓄力平滑
    this.chargeLevel += (this.chargeTarget - this.chargeLevel) * Math.min(1, dt * 6);

    let vortexEnergy = this.chargeLevel * 0.7;
    let convergePulse = 0;
    let burstProgress = -1;

    if (this.castState) {
      const elapsed = now - this.castState.start;
      const p = Math.min(1, elapsed / this.castState.duration);

      if (p < 0.56) {
        // 阶段一：高速流光轮转与外扩
        const localP = p / 0.56;
        const eased = 1 - Math.pow(1 - localP, 3);
        this.spiralGroup.rotation.y = this.castState.fromRot + (this.castState.toRot - this.castState.fromRot) * eased;
        vortexEnergy = Math.sin(localP * Math.PI) * 1.25 + 0.35;
        this.outerRingGroup.rotation.z -= dt * (1.2 + localP * 3.8);
        this.midRingGroup.rotation.x += dt * (1.6 + localP * 4.2);
        this.innerRingGroup.rotation.y -= dt * (2.0 + localP * 4.5);
      } else {
        // 阶段二：灵光向心聚敛 + 动爻朱砂星芒爆发
        if (this.castState.phase !== 'converge') {
          this.castState.phase = 'converge';
          this.castState.onPhase?.('converge');
        }
        const localP = (p - 0.56) / 0.44;
        convergePulse = Math.sin(localP * Math.PI);
        burstProgress = localP;
        this.spiralGroup.rotation.y += dt * (1.4 * (1 - localP) + 0.12);
        this.outerRingGroup.rotation.z -= dt * (0.6 * (1 - localP) + 0.08);
        this.midRingGroup.rotation.x += dt * (0.8 * (1 - localP) + 0.14);
        this.innerRingGroup.rotation.y -= dt * (1.0 * (1 - localP) + 0.18);
      }

      if (p >= 1) {
        const done = this.castState.onComplete;
        this.castState = null;
        done?.();
      }
    } else if (!this.reducedMotion) {
      const spinMul = 1 + this.chargeLevel * 4.2;
      this.spiralGroup.rotation.y += dt * 0.14 * spinMul;
      this.outerRingGroup.rotation.z -= dt * 0.075 * spinMul;
      this.midRingGroup.rotation.x += dt * 0.13 * spinMul;
      this.innerRingGroup.rotation.y -= dt * 0.18 * spinMul;
    }

    // 整体柔和浮动 + 鼠标视差
    this.root.position.y = Math.sin(tSec * 0.72) * 0.09;
    this.root.rotation.y = this.pointerSmooth.x * 0.24;
    this.root.rotation.x = -this.pointerSmooth.y * 0.16;

    // 摄像机动态呼吸
    const targetZ = this.cameraBaseZ - vortexEnergy * 0.75 - convergePulse * 0.9;
    this.camera.position.z += (targetZ - this.camera.position.z) * Math.min(1, dt * 4.5);

    // 梅枝花瓣轻颤
    for (let i = 0; i < this.blossoms.length; i++) {
      const b = this.blossoms[i];
      b.group.rotation.z = b.baseRotZ + Math.sin(tSec * 1.15 + b.phase) * 0.06;
    }

    // 六十四卦星轨随蓄力 / 聚敛缩放散聚
    const spreadAmount = this.chargeLevel * 0.85 + vortexEnergy * 0.45 - convergePulse * 0.65;
    for (let i = 0; i < this.hexSprites.length; i++) {
      const h = this.hexSprites[i];
      h.sp.position.copy(h.base).addScaledVector(h.scatterDir, spreadAmount);
      const pulse = 0.62 + 0.34 * Math.sin(tSec * 1.6 + h.phase);
      h.sp.material.opacity = THREE.MathUtils.clamp(pulse + vortexEnergy * 0.25, 0.25, 1);
    }

    // 八卦徽章微幅呼吸外扩
    for (let i = 0; i < this.trigramSprites.length; i++) {
      const item = this.trigramSprites[i];
      item.sp.position.copy(item.base).addScaledVector(item.radial, spreadAmount * 0.42);
    }

    // 飘落梅瓣动画
    const petalBoost = 1 + vortexEnergy * 3.8 + this.chargeLevel * 2.2;
    for (let i = 0; i < this.petalSprites.length; i++) {
      const p = this.petalSprites[i];
      p.angle += dt * p.orbitSpeed * petalBoost;
      p.y -= dt * p.fallSpeed * (0.8 + vortexEnergy * 0.7);
      if (p.y < -3.6) p.y = 3.6;
      const r = p.radius + spreadAmount * 0.7 + Math.sin(tSec + p.phase) * 0.2;
      p.sp.position.set(Math.cos(p.angle) * r, p.y, Math.sin(p.angle) * r);
    }

    // 动爻爆发粒子
    for (let i = 0; i < this.burstSprites.length; i++) {
      const b = this.burstSprites[i];
      if (burstProgress >= 0 && burstProgress <= 1) {
        // 先聚拢（0..0.42）再由中心迸发（0.42..1.0）
        if (burstProgress < 0.42) {
          const gp = burstProgress / 0.42;
          const dist = (1 - gp) * 3.8;
          b.sp.position.copy(b.dir).multiplyScalar(dist);
          b.sp.material.opacity = Math.sin(gp * Math.PI) * 0.85;
          b.sp.scale.setScalar(b.baseScale * (0.6 + gp * 0.8));
        } else {
          const ep = (burstProgress - 0.42) / 0.58;
          const eased = 1 - Math.pow(1 - ep, 3);
          const dist = eased * b.speed * 2.4;
          b.sp.position.copy(b.dir).multiplyScalar(dist);
          b.sp.material.opacity = (1 - ep) * 0.95;
          b.sp.scale.setScalar(b.baseScale * (1.2 + ep * 1.1));
        }
      } else {
        b.sp.material.opacity = 0;
      }
    }

    // 星辉 Shader 与核心灵光更新
    this.glimmerMat.uniforms.uTime.value = tSec;
    this.glimmerMat.uniforms.uBoost.value = THREE.MathUtils.clamp(vortexEnergy + convergePulse, 0, 1.5);
    this.glimmers.rotation.y = tSec * 0.035;
    this.glimmers.scale.setScalar(1 + spreadAmount * 0.14);

    const coreScale = 4.0 + Math.sin(tSec * 1.5) * 0.35 + convergePulse * 3.4 + this.chargeLevel * 1.3;
    this.coreGlow.scale.set(coreScale, coreScale, 1);
    this.coreGlow.material.opacity = 0.24 + Math.sin(tSec * 1.5) * 0.05 + convergePulse * 0.58 + this.chargeLevel * 0.18;
    this.coreLight.intensity = 24 + convergePulse * 95 + this.chargeLevel * 32;
    this.silkMat.opacity = 0.28 + vortexEnergy * 0.28 + convergePulse * 0.32;

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this._raf);
    this._ro?.disconnect();
    this.renderer?.dispose();
    this.renderer?.domElement?.remove();
  }
}
