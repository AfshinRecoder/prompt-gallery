import React, {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

interface TesseractCanvasProps {
  className?: string;
}

const _targetEuler = new THREE.Euler();

function detectSoftwareGl(): {supported: boolean; isSoftwareGl: boolean} {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      (probeCanvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      return {supported: false, isSoftwareGl: true};
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return {supported: true, isSoftwareGl};
  } catch {
    return {supported: false, isSoftwareGl: true};
  }
}

function createRadialGlowTexture(
  size: number,
  stops: Array<[number, string]>,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    for (const [offset, color] of stops) {
      grad.addColorStop(offset, color);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const TesseractCanvas: React.FC<TesseractCanvasProps> = ({className = ''}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallbackActive, setFallbackActive] = useState(false);

  const pointerRef = useRef({
    hovered: false,
    nx: 0,
    ny: 0,
  });

  useEffect(() => {
    const container = containerRef.current;
    const mount = mountRef.current;
    if (!container || !mount) return;

    const {supported, isSoftwareGl} = detectSoftwareGl();
    if (!supported) {
      setFallbackActive(true);
      return;
    }

    const reducedMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = Boolean(reducedMotionQuery?.matches);
    const onMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedMotion = e.matches;
    };
    reducedMotionQuery?.addEventListener?.('change', onMotionChange);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    mount.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
    camera.position.set(0, 0.12, 6.2);

    // Studio environment reflections for optical glass refraction/speculars
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Lighting rig (cool sapphire + warm specular key + internal core energy)
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x020617, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 2.1);
    keyLight.position.set(4.5, 5.5, 5.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 2.8);
    rimLight.position.set(-4.8, 2.2, -3.5);
    scene.add(rimLight);

    const underFillLight = new THREE.DirectionalLight(0x1d4ed8, 1.3);
    underFillLight.position.set(1.5, -4.5, 2.5);
    scene.add(underFillLight);

    const coreLight = new THREE.PointLight(0x38bdf8, 6.5, 9, 1.8);
    coreLight.position.set(0, 0, 0);
    scene.add(coreLight);

    // Resource tracking for full disposal
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    // -----------------------------------------------------------------------
    // 1. Ambient Volumetric Halo Behind Tesseract
    // -----------------------------------------------------------------------
    const haloTexture = createRadialGlowTexture(256, [
      [0.0, 'rgba(186, 230, 253, 0.72)'],
      [0.24, 'rgba(56, 189, 248, 0.42)'],
      [0.55, 'rgba(29, 78, 216, 0.16)'],
      [1.0, 'rgba(2, 6, 23, 0.0)'],
    ]);
    textures.push(haloTexture);

    const haloMaterial = new THREE.SpriteMaterial({
      map: haloTexture,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    materials.push(haloMaterial);

    const haloSprite = new THREE.Sprite(haloMaterial);
    haloSprite.scale.set(5.4, 5.4, 1);
    haloSprite.position.set(0, 0.05, -1.2);
    scene.add(haloSprite);

    // -----------------------------------------------------------------------
    // 2. Ground Levitation Caustic Shadow & Glow Pool
    // -----------------------------------------------------------------------
    const causticTexture = createRadialGlowTexture(256, [
      [0.0, 'rgba(56, 189, 248, 0.45)'],
      [0.35, 'rgba(14, 165, 233, 0.2)'],
      [0.7, 'rgba(15, 23, 42, 0.08)'],
      [1.0, 'rgba(0, 0, 0, 0.0)'],
    ]);
    textures.push(causticTexture);

    const causticGeo = new THREE.PlaneGeometry(3.4, 3.4);
    geometries.push(causticGeo);
    const causticMat = new THREE.MeshBasicMaterial({
      map: causticTexture,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    materials.push(causticMat);
    const causticPlane = new THREE.Mesh(causticGeo, causticMat);
    causticPlane.rotation.x = -Math.PI / 2;
    causticPlane.position.set(0, -1.88, 0);
    scene.add(causticPlane);

    // -----------------------------------------------------------------------
    // 3. Composite Multi-Part Marvel Tesseract Group
    // -----------------------------------------------------------------------
    const tesseractRoot = new THREE.Group();
    scene.add(tesseractRoot);

    // Inner parallax sub-group so energy core shifts slightly inside glass
    const innerEnergyGroup = new THREE.Group();
    tesseractRoot.add(innerEnergyGroup);

    // 3a. White-Hot Singularity Kernel
    const kernelGeo = new THREE.IcosahedronGeometry(0.24, 3);
    geometries.push(kernelGeo);
    const kernelMat = new THREE.MeshStandardMaterial({
      color: 0xf0f9ff,
      emissive: 0x7dd3fc,
      emissiveIntensity: 3.6,
      roughness: 0.08,
      metalness: 0.0,
    });
    materials.push(kernelMat);
    const kernelMesh = new THREE.Mesh(kernelGeo, kernelMat);
    kernelMesh.renderOrder = 1;
    innerEnergyGroup.add(kernelMesh);

    // 3b. Animated Space Stone Plasma Core (Custom GLSL ShaderMaterial)
    const plasmaGeo = new THREE.IcosahedronGeometry(0.56, 5);
    geometries.push(plasmaGeo);
    const plasmaMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: {value: 0},
        uHoverBoost: {value: 0},
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vObjPos;
        varying vec3 vViewPos;
        uniform float uTime;

        void main() {
          vObjPos = position;
          float ripple = sin(position.x * 7.0 + uTime * 2.1) *
                         cos(position.y * 7.0 - uTime * 1.7) *
                         sin(position.z * 7.0 + uTime * 1.9);
          vec3 displaced = position + normal * (ripple * 0.032);
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
          vViewPos = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vObjPos;
        varying vec3 vViewPos;
        uniform float uTime;
        uniform float uHoverBoost;

        void main() {
          vec3 viewDir = normalize(vViewPos);
          float ndv = clamp(dot(normalize(vNormal), viewDir), 0.0, 1.0);
          float fresnel = pow(1.0 - ndv, 2.2);

          // Multi-layered cosmic plasma veins
          float waveA = sin(vObjPos.x * 8.5 + uTime * 2.2) * cos(vObjPos.y * 8.5 - uTime * 1.6);
          float waveB = sin(vObjPos.z * 9.5 + uTime * 2.6 + waveA * 2.0);
          float filaments = smoothstep(0.15, 0.92, abs(waveA + waveB) * 0.58);

          vec3 deepBlue = vec3(0.03, 0.28, 0.88);
          vec3 electricCyan = vec3(0.18, 0.78, 1.0);
          vec3 iceWhite = vec3(0.86, 0.97, 1.0);

          vec3 col = mix(deepBlue, electricCyan, filaments * 0.85 + ndv * 0.35);
          col = mix(col, iceWhite, pow(ndv, 2.4) * 0.72 + fresnel * 0.55);
          col *= (1.15 + uHoverBoost * 0.38);

          float alpha = clamp(0.45 + fresnel * 0.45 + filaments * 0.25, 0.0, 0.95);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    materials.push(plasmaMaterial);
    const plasmaMesh = new THREE.Mesh(plasmaGeo, plasmaMaterial);
    plasmaMesh.renderOrder = 2;
    innerEnergyGroup.add(plasmaMesh);

    // 3c. Counter-Rotating Crystalline Lattice Inside Core
    const latticeGeo = new THREE.OctahedronGeometry(0.82, 0);
    geometries.push(latticeGeo);
    const latticeEdgesGeo = new THREE.EdgesGeometry(latticeGeo);
    geometries.push(latticeEdgesGeo);
    const latticeLineMat = new THREE.LineBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
    });
    materials.push(latticeLineMat);
    const latticeLines = new THREE.LineSegments(latticeEdgesGeo, latticeLineMat);
    latticeLines.renderOrder = 3;
    innerEnergyGroup.add(latticeLines);

    // 3d. Inner Hypercube Wireframe Echo
    const hyperCubeBoxGeo = new THREE.BoxGeometry(1.04, 1.04, 1.04);
    const hyperCubeEdgesGeo = new THREE.EdgesGeometry(hyperCubeBoxGeo);
    hyperCubeBoxGeo.dispose();
    geometries.push(hyperCubeEdgesGeo);
    const hyperCubeMat = new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
    });
    materials.push(hyperCubeMat);
    const hyperCubeLines = new THREE.LineSegments(hyperCubeEdgesGeo, hyperCubeMat);
    hyperCubeLines.rotation.set(Math.PI / 5, Math.PI / 4, 0);
    hyperCubeLines.renderOrder = 3;
    innerEnergyGroup.add(hyperCubeLines);

    // 3e. Subtle Volumetric Light-Ray Planes Emerging from Core
    const rayGeo = new THREE.PlaneGeometry(2.5, 2.5);
    geometries.push(rayGeo);
    const rayMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: {value: 0},
        uHoverBoost: {value: 0},
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uHoverBoost;

        void main() {
          vec2 p = vUv - 0.5;
          float dist = length(p);
          float angle = atan(p.y, p.x);

          // Soft volumetric rays radiating cleanly inside cube boundary
          float rays = pow(max(0.0, sin(angle * 6.0 + uTime * 0.85)), 3.0) * 0.55
                     + pow(max(0.0, cos(angle * 4.0 - uTime * 0.6)), 4.0) * 0.45;
          float radialFade = smoothstep(0.49, 0.04, dist);
          float coreGlow = exp(-dist * 7.2);

          vec3 col = mix(vec3(0.08, 0.58, 1.0), vec3(0.8, 0.96, 1.0), coreGlow);
          float alpha = (rays * 0.24 + coreGlow * 0.36) * radialFade * (1.0 + uHoverBoost * 0.35);

          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    materials.push(rayMaterial);

    const rayPlanesGroup = new THREE.Group();
    const rayRotations: Array<[number, number, number]> = [
      [0, 0, 0],
      [Math.PI / 2, 0, Math.PI / 4],
      [Math.PI / 3, Math.PI / 2, 0],
    ];
    for (const [rx, ry, rz] of rayRotations) {
      const plane = new THREE.Mesh(rayGeo, rayMaterial);
      plane.rotation.set(rx, ry, rz);
      plane.renderOrder = 4;
      rayPlanesGroup.add(plane);
    }
    innerEnergyGroup.add(rayPlanesGroup);

    // 3f. Inner Refracting Crystal Chamber
    const innerBoxGeo = new RoundedBoxGeometry(1.56, 1.56, 1.56, 4, 0.065);
    geometries.push(innerBoxGeo);
    const innerBoxMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.14,
      metalness: 0.08,
      ior: 1.66,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      envMapIntensity: 1.4,
    });
    materials.push(innerBoxMat);
    const innerChamberMesh = new THREE.Mesh(innerBoxGeo, innerBoxMat);
    innerChamberMesh.renderOrder = 5;
    tesseractRoot.add(innerChamberMesh);

    const innerChamberRefBox = new THREE.BoxGeometry(1.565, 1.565, 1.565);
    const innerEdgesGeo = new THREE.EdgesGeometry(innerChamberRefBox);
    innerChamberRefBox.dispose();
    geometries.push(innerEdgesGeo);
    const innerEdgesMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
    });
    materials.push(innerEdgesMat);
    const innerChamberEdges = new THREE.LineSegments(innerEdgesGeo, innerEdgesMat);
    innerChamberEdges.renderOrder = 5;
    tesseractRoot.add(innerChamberEdges);

    // 3g. Outer Optical Glass Shell (Marvel Tesseract Containment Cube)
    const outerGlassGeo = new RoundedBoxGeometry(2.12, 2.12, 2.12, 5, 0.09);
    geometries.push(outerGlassGeo);
    const outerGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xcceeff,
      roughness: 0.05,
      metalness: 0.04,
      ior: 1.56,
      reflectivity: 1.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transmission: isSoftwareGl ? 0 : 0.9,
      thickness: 1.65,
      attenuationColor: new THREE.Color(0x0284c7),
      attenuationDistance: 2.2,
      transparent: true,
      opacity: isSoftwareGl ? 0.35 : 1.0,
      depthWrite: false,
      envMapIntensity: 1.75,
    });
    materials.push(outerGlassMat);
    const outerGlassMesh = new THREE.Mesh(outerGlassGeo, outerGlassMat);
    outerGlassMesh.renderOrder = 6;
    tesseractRoot.add(outerGlassMesh);

    // Crisp outer beveled edge specular highlights
    const outerRefBox = new THREE.BoxGeometry(2.125, 2.125, 2.125);
    const outerEdgesGeo = new THREE.EdgesGeometry(outerRefBox);
    outerRefBox.dispose();
    geometries.push(outerEdgesGeo);
    const outerEdgesMat = new THREE.LineBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
    });
    materials.push(outerEdgesMat);
    const outerGlassEdges = new THREE.LineSegments(outerEdgesGeo, outerEdgesMat);
    outerGlassEdges.renderOrder = 7;
    tesseractRoot.add(outerGlassEdges);

    // -----------------------------------------------------------------------
    // 4. Floating Cosmic Blue Particles Orbiting the Tesseract
    // -----------------------------------------------------------------------
    const particleCount = 135;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleColors = new Float32Array(particleCount * 3);
    const particleRadii = new Float32Array(particleCount);
    const particleAngles = new Float32Array(particleCount);
    const particleHeights = new Float32Array(particleCount);
    const particleSpeeds = new Float32Array(particleCount);

    const palette = [
      new THREE.Color(0xe0f2fe),
      new THREE.Color(0x38bdf8),
      new THREE.Color(0x60a5fa),
      new THREE.Color(0x2563eb),
    ];

    for (let i = 0; i < particleCount; i++) {
      const r = 1.55 + Math.random() * 1.85;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 3.1;
      particleRadii[i] = r;
      particleAngles[i] = theta;
      particleHeights[i] = y;
      particleSpeeds[i] = (0.14 + Math.random() * 0.28) * (Math.random() > 0.5 ? 1 : -1);

      particlePositions[i * 3] = Math.cos(theta) * r;
      particlePositions[i * 3 + 1] = y;
      particlePositions[i * 3 + 2] = Math.sin(theta) * r;

      const c = palette[i % palette.length];
      particleColors[i * 3] = c.r;
      particleColors[i * 3 + 1] = c.g;
      particleColors[i * 3 + 2] = c.b;
    }

    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    particlesGeo.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));
    geometries.push(particlesGeo);

    const particleDotTexture = createRadialGlowTexture(64, [
      [0.0, 'rgba(255, 255, 255, 1.0)'],
      [0.35, 'rgba(125, 211, 252, 0.85)'],
      [0.75, 'rgba(37, 99, 235, 0.25)'],
      [1.0, 'rgba(0, 0, 0, 0.0)'],
    ]);
    textures.push(particleDotTexture);

    const particlesMat = new THREE.PointsMaterial({
      size: 0.095,
      map: particleDotTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    materials.push(particlesMat);

    const particles = new THREE.Points(particlesGeo, particlesMat);
    scene.add(particles);

    // -----------------------------------------------------------------------
    // 5. Initial Resting Pose & Shader Pre-Warm
    // -----------------------------------------------------------------------
    const REST_ROT_X = 0.26;
    const REST_ROT_Y = -0.58;
    const REST_ROT_Z = 0.08;

    tesseractRoot.scale.setScalar(0.86);
    tesseractRoot.rotation.set(REST_ROT_X, REST_ROT_Y, REST_ROT_Z);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // -----------------------------------------------------------------------
    // 6. Responsive ResizeObserver
    // -----------------------------------------------------------------------
    const updateSize = () => {
      const width = container.clientWidth || 240;
      const height = container.clientHeight || 200;
      camera.aspect = width / height;
      camera.position.z = width < 220 ? 6.8 : 6.35;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    };
    updateSize();

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    // -----------------------------------------------------------------------
    // 7. Pointer & Touch Tracking (Zero-allocation update)
    // -----------------------------------------------------------------------
    const updatePointerFromClient = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = THREE.MathUtils.clamp(((clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      const ny = THREE.MathUtils.clamp(-(((clientY - rect.top) / rect.height) * 2 - 1), -1, 1);
      pointerRef.current.hovered = true;
      pointerRef.current.nx = nx;
      pointerRef.current.ny = ny;
    };

    const handlePointerEnter = (e: PointerEvent) => {
      updatePointerFromClient(e.clientX, e.clientY);
    };
    const handlePointerMove = (e: PointerEvent) => {
      updatePointerFromClient(e.clientX, e.clientY);
    };
    const handlePointerLeave = () => {
      pointerRef.current.hovered = false;
      pointerRef.current.nx = 0;
      pointerRef.current.ny = 0;
    };
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        updatePointerFromClient(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        updatePointerFromClient(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const handleTouchEnd = () => {
      pointerRef.current.hovered = false;
      pointerRef.current.nx = 0;
      pointerRef.current.ny = 0;
    };

    container.addEventListener('pointerenter', handlePointerEnter);
    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerleave', handlePointerLeave);
    container.addEventListener('touchstart', handleTouchStart, {passive: true});
    container.addEventListener('touchmove', handleTouchMove, {passive: true});
    container.addEventListener('touchend', handleTouchEnd, {passive: true});
    container.addEventListener('touchcancel', handleTouchEnd, {passive: true});

    // -----------------------------------------------------------------------
    // 8. WebGL Context Loss Handling
    // -----------------------------------------------------------------------
    let disposed = false;
    let contextLost = false;
    let frameId = 0;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
    };

    const handleContextRestored = () => {
      contextLost = false;
      if (!disposed) {
        tick();
      }
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    // -----------------------------------------------------------------------
    // 9. Animation Loop with Smooth Exponential Damping & Software-WebGL Pacing
    // -----------------------------------------------------------------------
    const clock = new THREE.Clock();
    let hoverStrength = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed || contextLost) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function tick() {
      if (disposed || contextLost) return;

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const motionScale = prefersReducedMotion ? 0 : 1;

      const {hovered, nx, ny} = pointerRef.current;
      hoverStrength = THREE.MathUtils.damp(hoverStrength, hovered ? 1 : 0, 5.5, delta);

      // Gentle idle cosmic hover & float when resting
      const idleYaw = Math.sin(elapsed * 0.42) * 0.16 * motionScale * (1 - hoverStrength * 0.65);
      const idlePitch = Math.cos(elapsed * 0.36) * 0.07 * motionScale * (1 - hoverStrength * 0.65);
      const idleRoll = Math.sin(elapsed * 0.28) * 0.04 * motionScale;

      _targetEuler.set(
        REST_ROT_X + idlePitch - ny * 0.56,
        REST_ROT_Y + idleYaw + nx * 0.78,
        REST_ROT_Z + idleRoll - nx * 0.14,
      );

      const rotLambda = hovered ? 6.8 : 3.4;
      tesseractRoot.rotation.x = THREE.MathUtils.damp(
        tesseractRoot.rotation.x,
        _targetEuler.x,
        rotLambda,
        delta,
      );
      tesseractRoot.rotation.y = THREE.MathUtils.damp(
        tesseractRoot.rotation.y,
        _targetEuler.y,
        rotLambda,
        delta,
      );
      tesseractRoot.rotation.z = THREE.MathUtils.damp(
        tesseractRoot.rotation.z,
        _targetEuler.z,
        rotLambda,
        delta,
      );

      // Floating levitation + subtle pointer parallax depth
      const floatY = Math.sin(elapsed * 1.35) * 0.11 * motionScale;
      const targetPosX = nx * 0.18;
      const targetPosY = floatY + ny * 0.14;
      tesseractRoot.position.x = THREE.MathUtils.damp(tesseractRoot.position.x, targetPosX, 4.8, delta);
      tesseractRoot.position.y = THREE.MathUtils.damp(tesseractRoot.position.y, targetPosY, 4.8, delta);

      // Counter-parallax inside the glass chamber for refractive depth illusion
      innerEnergyGroup.position.x = THREE.MathUtils.damp(
        innerEnergyGroup.position.x,
        -nx * 0.09,
        6.0,
        delta,
      );
      innerEnergyGroup.position.y = THREE.MathUtils.damp(
        innerEnergyGroup.position.y,
        -ny * 0.09,
        6.0,
        delta,
      );

      // Subtle camera parallax
      camera.position.x = THREE.MathUtils.damp(camera.position.x, nx * 0.22, 4.0, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.12 + ny * 0.16, 4.0, delta);
      camera.lookAt(0, 0, 0);

      // Animate internal energy core, lattice, and volumetric rays
      const shaderTime = elapsed * motionScale;
      plasmaMaterial.uniforms.uTime.value = shaderTime;
      plasmaMaterial.uniforms.uHoverBoost.value = hoverStrength;
      rayMaterial.uniforms.uTime.value = shaderTime;
      rayMaterial.uniforms.uHoverBoost.value = hoverStrength;

      latticeLines.rotation.y = elapsed * 0.35 * motionScale;
      latticeLines.rotation.x = elapsed * 0.22 * motionScale;
      hyperCubeLines.rotation.y = Math.PI / 4 - elapsed * 0.26 * motionScale;
      hyperCubeLines.rotation.z = elapsed * 0.18 * motionScale;
      rayPlanesGroup.rotation.y = elapsed * 0.2 * motionScale;

      // Energy pulse on core light and halo
      const pulse = 1 + Math.sin(elapsed * 2.4) * 0.12 * motionScale + hoverStrength * 0.25;
      coreLight.intensity = 6.2 * pulse;
      kernelMat.emissiveIntensity = 3.4 * pulse;
      haloMaterial.opacity = 0.72 + Math.sin(elapsed * 2.1) * 0.08 * motionScale + hoverStrength * 0.12;

      // Caustic pool breathes smoothly opposite the floating cube height
      const causticScale = 1 - floatY * 0.45;
      causticPlane.scale.set(causticScale, causticScale, 1);
      causticMat.opacity = 0.56 - floatY * 0.35 + hoverStrength * 0.12;

      // Drift floating cosmic particles
      if (!prefersReducedMotion) {
        const posAttr = particlesGeo.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < particleCount; i++) {
          const angle = particleAngles[i] + elapsed * particleSpeeds[i] * 0.55;
          const radius = particleRadii[i] + Math.sin(elapsed * 0.8 + i) * 0.08;
          arr[i * 3] = Math.cos(angle) * radius;
          arr[i * 3 + 1] = particleHeights[i] + Math.sin(elapsed * 0.9 + i * 0.7) * 0.16;
          arr[i * 3 + 2] = Math.sin(angle) * radius;
        }
        posAttr.needsUpdate = true;
        particles.rotation.y = THREE.MathUtils.damp(particles.rotation.y, nx * 0.22, 3.5, delta);
        particles.rotation.x = THREE.MathUtils.damp(particles.rotation.x, -ny * 0.15, 3.5, delta);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);

      reducedMotionQuery?.removeEventListener?.('change', onMotionChange);
      resizeObserver.disconnect();

      container.removeEventListener('pointerenter', handlePointerEnter);
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('touchcancel', handleTouchEnd);

      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();

      if (canvas.parentNode === mount) {
        mount.removeChild(canvas);
      }
    };
  }, []);

  if (fallbackActive) {
    return (
      <div
        className={`relative flex items-center justify-center ${className}`}
        aria-label="3D Blue Tesseract"
      >
        <div className="relative flex h-52 w-52 items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-sky-500/30 blur-3xl" />
          <div className="relative h-36 w-36 rotate-12 rounded-2xl border border-sky-300/60 bg-gradient-to-br from-sky-300/30 via-sky-500/20 to-blue-700/40 shadow-[0_0_60px_rgba(56,189,248,0.55),inset_0_0_32px_rgba(186,230,253,0.5)]">
            <div className="absolute inset-5 rounded-xl bg-gradient-to-br from-white/80 via-sky-400/70 to-blue-600/80 blur-md" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative select-none touch-pan-y cursor-grab active:cursor-grabbing ${className}`}
      aria-label="Interactive 3D Blue Tesseract"
    >
      {/* Dedicated isolated mount node with zero backdrop-filter overlays over WebGL */}
      <div ref={mountRef} className="h-full w-full" />
    </div>
  );
};
