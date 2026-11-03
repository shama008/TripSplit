import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// ─── High-Detail Continent Vectors [lat, lng] ─────────────────────────────────
interface LandPolygon {
  name: string;
  type: 'land' | 'island' | 'ice';
  points: [number, number][];
}

const CONTINENTS_DATA: LandPolygon[] = [
  // Europe & Ukraine (Dense & detailed)
  {
    name: 'Europe',
    type: 'land',
    points: [
      [36.0, -5.5], [36.7, -2.0], [43.4, -3.0], [43.5, -1.5], [46.0, -1.2],
      [49.0, -1.5], [51.0, 2.0], [53.5, 7.0], [55.0, 8.5], [57.5, 10.0],
      [54.5, 14.0], [54.5, 19.0], [59.0, 25.0], [60.0, 30.0], [65.0, 25.0],
      [70.0, 28.0], [68.0, 44.0], [65.0, 50.0], [60.0, 55.0], [55.0, 50.0],
      [50.0, 40.0], [46.0, 38.0], [45.0, 35.0], [46.5, 30.0], [45.0, 29.0],
      [42.0, 28.0], [40.0, 26.0], [38.0, 24.0], [36.5, 22.5], [39.0, 20.0],
      [42.0, 19.0], [45.5, 13.5], [44.0, 8.0], [43.0, 6.0], [42.0, 3.0],
      [38.0, 0.0], [36.5, -4.5]
    ]
  },
  // Scandinavia
  {
    name: 'Scandinavia',
    type: 'land',
    points: [
      [58.0, 6.0], [62.0, 5.0], [68.0, 14.0], [71.0, 25.0], [70.0, 29.0],
      [65.0, 22.0], [60.0, 18.0], [56.0, 12.0], [58.0, 9.0]
    ]
  },
  // Great Britain & Ireland
  {
    name: 'BritishIsles',
    type: 'island',
    points: [
      [50.0, -5.0], [52.0, 1.5], [56.0, -2.0], [58.5, -4.0], [56.0, -6.0],
      [52.0, -5.0], [50.5, -3.5]
    ]
  },
  // Africa
  {
    name: 'Africa',
    type: 'land',
    points: [
      [36.0, -5.0], [37.0, 10.0], [33.0, 11.0], [31.5, 32.0], [28.0, 34.0],
      [22.0, 37.0], [12.0, 44.0], [12.0, 51.0], [0.0, 42.0], [-10.0, 40.0],
      [-25.0, 32.0], [-34.5, 20.0], [-34.0, 18.0], [-20.0, 12.0], [-10.0, 13.0],
      [4.0, 9.0], [5.0, 2.0], [5.0, -2.0], [4.5, -7.5], [10.0, -14.0],
      [15.0, -17.0], [21.0, -17.0], [28.0, -12.0], [35.0, -6.0]
    ]
  },
  // Madagascar
  {
    name: 'Madagascar',
    type: 'island',
    points: [
      [-12.0, 49.0], [-16.0, 50.0], [-25.0, 47.0], [-25.0, 44.0], [-16.0, 44.0]
    ]
  },
  // Asia
  {
    name: 'Asia',
    type: 'land',
    points: [
      [72.0, 75.0], [77.0, 105.0], [70.0, 160.0], [65.0, 175.0], [60.0, 165.0],
      [55.0, 140.0], [40.0, 130.0], [35.0, 120.0], [22.0, 114.0], [20.0, 107.0],
      [10.0, 104.0], [1.5, 104.0], [15.0, 95.0], [22.0, 90.0], [10.0, 80.0],
      [8.0, 77.0], [20.0, 70.0], [25.0, 60.0], [25.0, 56.0], [13.0, 45.0],
      [15.0, 42.0], [30.0, 35.0], [37.0, 36.0], [41.0, 29.0], [42.0, 40.0],
      [50.0, 50.0], [55.0, 60.0], [65.0, 60.0], [70.0, 65.0]
    ]
  },
  // India Subcontinent
  {
    name: 'India',
    type: 'land',
    points: [
      [25.0, 68.0], [22.0, 70.0], [15.0, 74.0], [8.0, 77.5], [10.0, 80.0],
      [16.0, 82.0], [22.0, 89.0], [26.0, 80.0]
    ]
  },
  // Japan
  {
    name: 'Japan',
    type: 'island',
    points: [
      [45.0, 142.0], [43.0, 145.0], [35.0, 140.0], [31.0, 131.0], [34.0, 132.0],
      [38.0, 138.0], [42.0, 140.0]
    ]
  },
  // North America
  {
    name: 'NorthAmerica',
    type: 'land',
    points: [
      [70.0, -165.0], [72.0, -130.0], [68.0, -95.0], [60.0, -65.0], [50.0, -55.0],
      [44.0, -65.0], [30.0, -81.0], [25.0, -80.0], [28.0, -97.0], [20.0, -97.0],
      [15.0, -93.0], [8.5, -80.0], [15.0, -92.0], [23.0, -107.0], [32.0, -117.0],
      [48.0, -125.0], [58.0, -136.0], [60.0, -150.0], [65.0, -168.0]
    ]
  },
  // Greenland
  {
    name: 'Greenland',
    type: 'ice',
    points: [
      [82.0, -35.0], [75.0, -20.0], [65.0, -38.0], [60.0, -45.0], [70.0, -55.0],
      [78.0, -70.0]
    ]
  },
  // South America
  {
    name: 'SouthAmerica',
    type: 'land',
    points: [
      [12.0, -72.0], [10.0, -62.0], [5.0, -52.0], [-5.0, -35.0], [-15.0, -38.0],
      [-23.0, -43.0], [-35.0, -55.0], [-45.0, -65.0], [-54.0, -68.0], [-50.0, -75.0],
      [-40.0, -73.0], [-18.0, -70.0], [-5.0, -80.0], [5.0, -77.0], [9.0, -78.0]
    ]
  },
  // Australia
  {
    name: 'Australia',
    type: 'land',
    points: [
      [-12.0, 132.0], [-14.0, 142.0], [-25.0, 153.0], [-37.0, 150.0], [-38.0, 140.0],
      [-32.0, 125.0], [-35.0, 116.0], [-22.0, 114.0], [-15.0, 124.0]
    ]
  },
  // Antarctica
  {
    name: 'Antarctica',
    type: 'ice',
    points: [
      [-70.0, -180.0], [-75.0, -120.0], [-72.0, -60.0], [-65.0, -60.0], [-75.0, 0.0],
      [-70.0, 60.0], [-68.0, 120.0], [-72.0, 160.0], [-70.0, 180.0]
    ]
  }
];

// ─── Procedural High-Res Earth Texture Builder (2048x1024) ────────────────────
function createEarthTexture(): THREE.CanvasTexture {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // 1. Deep Ocean Base with realistic marine bathymetry
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, '#0c223c'); // Arctic cold navy
  oceanGrad.addColorStop(0.3, '#103960');
  oceanGrad.addColorStop(0.5, '#134676'); // Tropical deep azure
  oceanGrad.addColorStop(0.7, '#103960');
  oceanGrad.addColorStop(1, '#0c223c');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // Function to project [lat, lng] to equirectangular pixel coordinates
  const toXY = (lat: number, lng: number) => {
    const x = ((lng + 180) / 360) * width;
    const y = ((90 - lat) / 180) * height;
    return { x, y };
  };

  // 2. Continental Shelves (Shallow turquoise coastal glow)
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#22d3ee44';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  CONTINENTS_DATA.forEach((poly) => {
    ctx.beginPath();
    poly.points.forEach(([lat, lng], i) => {
      const { x, y } = toXY(lat, lng);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.stroke();
  });

  // 3. Continents Filling & Biome Coloration
  CONTINENTS_DATA.forEach((poly) => {
    ctx.beginPath();
    poly.points.forEach(([lat, lng], i) => {
      const { x, y } = toXY(lat, lng);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();

    if (poly.type === 'ice') {
      ctx.fillStyle = '#f1f5f9'; // Polar ice
      ctx.strokeStyle = '#e2e8f0';
    } else if (poly.name === 'Europe') {
      // European lush forests and Ukraine steppes
      const grad = ctx.createLinearGradient(0, height * 0.3, 0, height * 0.55);
      grad.addColorStop(0, '#15803d');
      grad.addColorStop(0.5, '#22c55e');
      grad.addColorStop(1, '#16a34a');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#166534';
    } else if (poly.name === 'Africa') {
      // Golden Sahara into tropical rainforest
      const grad = ctx.createLinearGradient(0, height * 0.45, 0, height * 0.7);
      grad.addColorStop(0, '#ca8a04'); // Sahara
      grad.addColorStop(0.45, '#eab308');
      grad.addColorStop(0.7, '#15803d'); // Congo
      grad.addColorStop(1, '#65a30d');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#a16207';
    } else {
      ctx.fillStyle = '#16a34a';
      ctx.strokeStyle = '#15803d';
    }

    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // 4. Subtle City Glow clusters for Europe, North America, East Asia
  ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
  const CITIES = [
    [50.45, 30.52], [49.84, 24.03], [50.06, 19.94], [48.85, 2.35], [51.5, -0.1],
    [40.71, -74.0], [34.05, -118.2], [35.68, 139.7], [31.23, 121.4], [1.35, 103.8]
  ];
  CITIES.forEach(([lat, lng]) => {
    const { x, y } = toXY(lat, lng);
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

// ─── Procedural Realistic Clouds Texture (1024x512) ──────────────────────────
function createCloudsTexture(): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = 'transparent';
  ctx.clearRect(0, 0, width, height);

  // Swirling cloud belts across temperate & tropical zones
  ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
  for (let i = 0; i < 400; i++) {
    const x = Math.random() * width;
    const yZone = (Math.random() < 0.5 ? 0.25 : 0.65) * height + (Math.random() - 0.5) * 120;
    const radX = 30 + Math.random() * 80;
    const radY = 10 + Math.random() * 25;
    ctx.beginPath();
    ctx.ellipse(x, yZone, radX, radY, (Math.random() - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

// ─── Procedural Boarding Pass Card Texture ────────────────────────────────────
function createBoardingPassTexture(route: string, price: string, seat: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Background
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 256);

  // Border & Accent Header
  ctx.fillStyle = '#4f46e5';
  ctx.fillRect(0, 0, 512, 40);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('✈️ BOARDING PASS • TRIPSPLIT', 24, 28);

  // Route
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px monospace';
  ctx.fillText(route, 24, 105);

  // Price & Split Tag
  ctx.fillStyle = '#10b981';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(price, 24, 155);

  // Seat
  ctx.fillStyle = '#94a3b8';
  ctx.font = '20px sans-serif';
  ctx.fillText(`SEAT: ${seat}  •  GATE B4`, 24, 200);

  // Stub Perforation & Barcode
  ctx.strokeStyle = '#475569';
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(370, 0);
  ctx.lineTo(370, 256);
  ctx.stroke();

  // Barcode lines
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 18; i++) {
    const w = i % 3 === 0 ? 4 : 2;
    ctx.fillRect(395 + i * 5, 80, w, 110);
  }

  return new THREE.CanvasTexture(canvas);
}

// ─── 3D Airplane Mesh Builder ────────────────────────────────────────────────
function createAirplaneMesh(color: string): THREE.Group {
  const group = new THREE.Group();

  // Fuselage body
  const bodyGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.9, 16);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.3,
    roughness: 0.2,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.rotation.z = Math.PI / 2;
  group.add(body);

  // Cockpit nose
  const noseGeo = new THREE.ConeGeometry(0.08, 0.25, 16);
  const nose = new THREE.Mesh(noseGeo, bodyMat);
  nose.position.x = 0.57;
  nose.rotation.z = -Math.PI / 2;
  group.add(nose);

  // Main Wings
  const wingGeo = new THREE.BoxGeometry(0.3, 0.02, 1.2);
  const wingMat = new THREE.MeshStandardMaterial({
    color,
    metalness: 0.4,
    roughness: 0.3,
  });
  const wings = new THREE.Mesh(wingGeo, wingMat);
  wings.position.x = 0.1;
  group.add(wings);

  // Tail Vertical Stabilizer
  const tailGeo = new THREE.BoxGeometry(0.18, 0.25, 0.02);
  const tail = new THREE.Mesh(tailGeo, wingMat);
  tail.position.set(-0.38, 0.14, 0);
  group.add(tail);

  // Jet Turbines
  const engineGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.22, 12);
  const engineMat = new THREE.MeshStandardMaterial({ color: 0x334155 });
  const engineL = new THREE.Mesh(engineGeo, engineMat);
  engineL.rotation.z = Math.PI / 2;
  engineL.position.set(0.1, -0.06, 0.32);
  const engineR = engineL.clone();
  engineR.position.set(0.1, -0.06, -0.32);
  group.add(engineL, engineR);

  return group;
}

// ─── 3D Suitcase Mesh Builder ────────────────────────────────────────────────
function createSuitcaseMesh(color: number): THREE.Group {
  const group = new THREE.Group();

  // Suitcase shell
  const shellGeo = new THREE.BoxGeometry(0.55, 0.42, 0.22);
  const shellMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.35,
    metalness: 0.2,
  });
  const shell = new THREE.Mesh(shellGeo, shellMat);
  group.add(shell);

  // Telescopic handle
  const handleGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.25, 8);
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 });
  const rod1 = new THREE.Mesh(handleGeo, handleMat);
  rod1.position.set(-0.12, 0.3, 0);
  const rod2 = rod1.clone();
  rod2.position.set(0.12, 0.3, 0);
  const gripGeo = new THREE.BoxGeometry(0.28, 0.03, 0.04);
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
  const grip = new THREE.Mesh(gripGeo, gripMat);
  grip.position.set(0, 0.42, 0);
  group.add(rod1, rod2, grip);

  // Caster wheels
  const wheelGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
  const w1 = new THREE.Mesh(wheelGeo, wheelMat);
  w1.rotation.x = Math.PI / 2;
  w1.position.set(-0.2, -0.23, 0.07);
  const w2 = w1.clone();
  w2.position.set(0.2, -0.23, 0.07);
  const w3 = w1.clone();
  w3.position.set(-0.2, -0.23, -0.07);
  const w4 = w1.clone();
  w4.position.set(0.2, -0.23, -0.07);
  group.add(w1, w2, w3, w4);

  return group;
}

export function TravelGlobe() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ─── 1. Three.js Scene Setup ──────────────────────────────────────────────
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.set(0, 0, 9.2);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    // ─── 2. Lights ────────────────────────────────────────────────────────────
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    // Directional Sunlight (Sun from top-left)
    const sunLight = new THREE.DirectionalLight(0xffffff, 2.2);
    sunLight.position.set(-6, 4, 8);
    scene.add(sunLight);

    // Subtle blue rim fill light
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.8);
    rimLight.position.set(7, -3, -5);
    scene.add(rimLight);

    // ─── 3. Earth Group & Realistic Meshes ────────────────────────────────────
    const earthGroup = new THREE.Group();
    // Default position: slightly offset for hero composition
    earthGroup.position.set(0.8, -0.3, 0);
    earthGroup.rotation.x = 0.22; // Axial tilt
    scene.add(earthGroup);

    // Realistic Earth Sphere
    const earthRadius = 3.65;
    const earthGeo = new THREE.SphereGeometry(earthRadius, 64, 64);
    const earthTexture = createEarthTexture();

    const earthMat = new THREE.MeshStandardMaterial({
      map: earthTexture,
      roughness: 0.65,
      metalness: 0.15,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthGroup.add(earthMesh);

    // Realistic Clouds Layer
    const cloudsGeo = new THREE.SphereGeometry(earthRadius * 1.018, 64, 64);
    const cloudsTexture = createCloudsTexture();
    const cloudsMat = new THREE.MeshStandardMaterial({
      map: cloudsTexture,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const cloudsMesh = new THREE.Mesh(cloudsGeo, cloudsMat);
    earthGroup.add(cloudsMesh);

    // Realistic Atmosphere Halo (Fresnel Shader)
    const atmoGeo = new THREE.SphereGeometry(earthRadius * 1.06, 64, 64);
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.68 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.8);
          gl_FragColor = vec4(0.2, 0.75, 1.0, 1.0) * intensity * 1.1;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    earthGroup.add(atmoMesh);

    // ─── 4. Orbiting 3D Airplanes ✈️ ──────────────────────────────────────────
    const plane1 = createAirplaneMesh('#4f46e5');
    const plane2 = createAirplaneMesh('#0ea5e9');
    scene.add(plane1, plane2);

    // ─── 5. Orbiting 3D Suitcases 🧳 ─────────────────────────────────────────
    const suitcase1 = createSuitcaseMesh(0x10b981);
    const suitcase2 = createSuitcaseMesh(0x7c3aed);
    scene.add(suitcase1, suitcase2);

    // ─── 6. Orbiting Flight Tickets (Boarding Passes) 🎫 ─────────────────────
    const ticketGeo = new THREE.PlaneGeometry(1.6, 0.8);

    const ticketTex1 = createBoardingPassTexture('KBP ✈️ CDG', '45 € • Спліт', '12A');
    const ticketMat1 = new THREE.MeshStandardMaterial({
      map: ticketTex1,
      side: THREE.DoubleSide,
      roughness: 0.4,
    });
    const ticket1 = new THREE.Mesh(ticketGeo, ticketMat1);

    const ticketTex2 = createBoardingPassTexture('LWO ✈️ KRK', '64 PLN', '07F');
    const ticketMat2 = new THREE.MeshStandardMaterial({
      map: ticketTex2,
      side: THREE.DoubleSide,
      roughness: 0.4,
    });
    const ticket2 = new THREE.Mesh(ticketGeo, ticketMat2);

    scene.add(ticket1, ticket2);

    // ─── 7. Scroll Physics & Smooth Orbit Animation ──────────────────────────
    let scrollY = window.scrollY;
    let scrollVelocity = 0;
    let lastScrollY = scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const delta = currentScrollY - lastScrollY;
      lastScrollY = currentScrollY;
      scrollVelocity += delta * 0.0018;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    let animId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const time = clock.getElapsedTime();

      // Damped scroll velocity
      scrollVelocity *= 0.94;
      scrollY = window.scrollY;
      const maxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
      const scrollRatio = Math.min(1, Math.max(0, scrollY / maxScroll));

      // Earth rotation: constant ambient + dynamic scroll momentum
      earthMesh.rotation.y += 0.0022 + scrollVelocity;
      cloudsMesh.rotation.y += 0.0032 + scrollVelocity * 1.1;

      // Scroll-driven Camera & Earth motion:
      // Earth stays on screen throughout the entire landing page, zooms in and slides down:
      earthGroup.position.y = -0.3 - scrollRatio * 1.6;
      earthGroup.position.x = 0.8 - scrollRatio * 0.9; // Centering smoothly on deeper sections
      camera.position.z = 9.2 - scrollRatio * 2.1; // Gets closer in perspective!

      // Orbiting Airplanes
      const p1Angle = time * 0.45;
      const r1 = earthRadius * 1.35;
      plane1.position.set(
        earthGroup.position.x + Math.cos(p1Angle) * r1,
        earthGroup.position.y + Math.sin(p1Angle) * (r1 * 0.38) + 0.6,
        earthGroup.position.z + Math.sin(p1Angle) * (r1 * 0.85)
      );
      plane1.rotation.y = -p1Angle + Math.PI / 2;
      plane1.rotation.z = Math.sin(time) * 0.15;

      const p2Angle = time * 0.38 + Math.PI;
      const r2 = earthRadius * 1.48;
      plane2.position.set(
        earthGroup.position.x + Math.cos(p2Angle) * r2,
        earthGroup.position.y - Math.sin(p2Angle) * (r2 * 0.42) - 0.5,
        earthGroup.position.z + Math.sin(p2Angle) * (r2 * 0.85)
      );
      plane2.rotation.y = -p2Angle + Math.PI / 2;

      // Orbiting Suitcases (tumbling in 3D orbit)
      const s1Angle = time * 0.32 + Math.PI * 0.5;
      const rS1 = earthRadius * 1.38;
      suitcase1.position.set(
        earthGroup.position.x + Math.cos(s1Angle) * rS1,
        earthGroup.position.y + Math.sin(s1Angle) * (rS1 * 0.45),
        earthGroup.position.z + Math.sin(s1Angle) * (rS1 * 0.75)
      );
      suitcase1.rotation.x = time * 0.8;
      suitcase1.rotation.y = time * 0.5;

      const s2Angle = time * 0.28 + Math.PI * 1.5;
      const rS2 = earthRadius * 1.52;
      suitcase2.position.set(
        earthGroup.position.x + Math.cos(s2Angle) * rS2,
        earthGroup.position.y + Math.sin(s2Angle) * (rS2 * 0.35) - 0.4,
        earthGroup.position.z + Math.sin(s2Angle) * (rS2 * 0.85)
      );
      suitcase2.rotation.x = time * 0.6;
      suitcase2.rotation.z = time * 0.4;

      // Orbiting Boarding Pass Tickets
      const t1Angle = time * 0.25 + Math.PI * 0.2;
      const rT1 = earthRadius * 1.44;
      ticket1.position.set(
        earthGroup.position.x + Math.cos(t1Angle) * rT1,
        earthGroup.position.y + Math.sin(t1Angle) * (rT1 * 0.4) + 0.8,
        earthGroup.position.z + Math.sin(t1Angle) * (rT1 * 0.8)
      );
      ticket1.rotation.y = -t1Angle + Math.PI / 2;
      ticket1.rotation.x = Math.sin(time * 0.8) * 0.2;

      const t2Angle = time * 0.22 + Math.PI * 1.2;
      const rT2 = earthRadius * 1.58;
      ticket2.position.set(
        earthGroup.position.x + Math.cos(t2Angle) * rT2,
        earthGroup.position.y + Math.sin(t2Angle) * (rT2 * 0.35) - 0.7,
        earthGroup.position.z + Math.sin(t2Angle) * (rT2 * 0.8)
      );
      ticket2.rotation.y = -t2Angle + Math.PI / 2;
      ticket2.rotation.z = Math.cos(time * 0.6) * 0.2;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
      style={{
        opacity: 0.94,
      }}
    />
  );
}
