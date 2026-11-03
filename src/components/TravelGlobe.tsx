import React, { useEffect, useRef, useState } from 'react';
import { Compass, Plane, Luggage, Ticket } from 'lucide-react';

// ─── High-Fidelity World Continents Representation ───────────────────────────
// Detailed multi-polygon vertices [lat, lng] for major landmasses
interface LandPolygon {
  name: string;
  type: 'land' | 'island' | 'ice';
  points: [number, number][];
}

const CONTINENT_POLYGONS: LandPolygon[] = [
  // Europe & Ukraine (High Detail)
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

// Major travel hubs across the world
interface TravelHub {
  name: string;
  country: string;
  lat: number;
  lng: number;
  price: string;
  currency: string;
  color?: string;
  isMain?: boolean;
}

const TRAVEL_HUBS: TravelHub[] = [
  { name: 'Київ', country: 'UA', lat: 50.45, lng: 30.52, price: '1 450 ₴', currency: 'UAH', isMain: true },
  { name: 'Львів', country: 'UA', lat: 49.84, lng: 24.03, price: '820 ₴', currency: 'UAH', isMain: true },
  { name: 'Карпати', country: 'UA', lat: 48.25, lng: 24.55, price: '3 500 ₴', currency: 'UAH', isMain: true },
  { name: 'Краків', country: 'PL', lat: 50.06, lng: 19.94, price: '64.5 PLN', currency: 'PLN' },
  { name: 'Париж', country: 'FR', lat: 48.85, lng: 2.35, price: '45 €', currency: 'EUR' },
  { name: 'Рим', country: 'IT', lat: 41.9, lng: 12.5, price: '75 €', currency: 'EUR' },
  { name: 'Нью-Йорк', country: 'US', lat: 40.71, lng: -74.0, price: '120 $', currency: 'USD' },
  { name: 'Токіо', country: 'JP', lat: 35.68, lng: 139.75, price: '14 000 ¥', currency: 'JPY' },
];

export function TravelGlobe() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isInteracting, setIsInteracting] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Rotation angles & momentum
  const rotYRef = useRef<number>(-0.55); // Centered on Europe/Ukraine
  const rotXRef = useRef<number>(0.24); // Realistic axial tilt
  const targetRotXRef = useRef<number>(0.24);
  const scrollVelRef = useRef<number>(0);
  const cloudOffsetRef = useRef<number>(0);

  const dragRef = useRef<{ isDragging: boolean; lastX: number; lastY: number }>({
    isDragging: false,
    lastX: 0,
    lastY: 0,
  });

  // Track window scroll for zoom, slide, and rotation acceleration
  useEffect(() => {
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const delta = currentScrollY - lastScrollY;
      lastScrollY = currentScrollY;

      // Accelerated rotation velocity from scrolling
      scrollVelRef.current += delta * 0.003;

      // Scroll progress for smooth zoom & vertical slide: 0 at top, 1 at 450px
      const prog = Math.min(1, Math.max(0, currentScrollY / 450));
      setScrollProgress(prog);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // 60 FPS Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let plane1Angle = 0;
    let plane2Angle = Math.PI * 0.7;
    let suitcaseAngle = Math.PI * 0.35;
    let ticket1Angle = Math.PI * 1.15;
    let ticket2Angle = Math.PI * 1.75;

    const render = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) {
        animId = requestAnimationFrame(render);
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const centerX = width / 2;
      const centerY = height / 2;

      // Base radius with scroll zoom (smoothly scales up from 0.34 to 0.46 of container)
      const baseRadius = Math.min(width, height) * (0.34 + scrollProgress * 0.12);

      // Physics deceleration
      scrollVelRef.current *= 0.94;
      rotYRef.current += 0.0028 + scrollVelRef.current;
      rotXRef.current += (targetRotXRef.current - rotXRef.current) * 0.08;
      cloudOffsetRef.current += 0.0038; // Clouds drift slightly faster

      const rotY = rotYRef.current;
      const rotX = rotXRef.current;

      const isDark = document.documentElement.classList.contains('dark');
      const accent = getComputedStyle(canvas).getPropertyValue('--accent').trim() || '#4f46e5';

      // ─── 1. Deep Space Atmospheric Halo ────────────────────────────────────
      const atmoGrad = ctx.createRadialGradient(
        centerX - baseRadius * 0.3,
        centerY - baseRadius * 0.3,
        baseRadius * 0.75,
        centerX,
        centerY,
        baseRadius * 1.45
      );
      atmoGrad.addColorStop(0, `${accent}33`);
      atmoGrad.addColorStop(0.4, isDark ? 'rgba(56, 189, 248, 0.18)' : 'rgba(56, 189, 248, 0.25)');
      atmoGrad.addColorStop(0.7, `${accent}0a`);
      atmoGrad.addColorStop(1, 'transparent');

      ctx.fillStyle = atmoGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // ─── 2. Realistic Earth Oceanic Sphere ─────────────────────────────────
      // Sun Direction: Top-Left (x: -0.45, y: -0.45, z: 0.75)
      const oceanGrad = ctx.createRadialGradient(
        centerX - baseRadius * 0.35,
        centerY - baseRadius * 0.35,
        baseRadius * 0.08,
        centerX,
        centerY,
        baseRadius
      );

      if (isDark) {
        oceanGrad.addColorStop(0, '#19538c'); // Sunlit tropical ocean
        oceanGrad.addColorStop(0.35, '#0d325a'); // Mid-ocean azure
        oceanGrad.addColorStop(0.7, '#071d36'); // Deep abyssal navy
        oceanGrad.addColorStop(1, '#020b17'); // Dark limb
      } else {
        oceanGrad.addColorStop(0, '#38bdf8'); // Bright sky-blue ocean
        oceanGrad.addColorStop(0.4, '#0284c7');
        oceanGrad.addColorStop(0.8, '#0369a1');
        oceanGrad.addColorStop(1, '#075985');
      }

      ctx.fillStyle = oceanGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius, 0, Math.PI * 2);
      ctx.fill();

      // Atmospheric Rim scattering
      const rimGrad = ctx.createRadialGradient(
        centerX,
        centerY,
        baseRadius * 0.88,
        centerX,
        centerY,
        baseRadius
      );
      rimGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      rimGrad.addColorStop(0.8, 'rgba(56, 189, 248, 0.3)');
      rimGrad.addColorStop(1, 'rgba(125, 211, 252, 0.7)');
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius, 0, Math.PI * 2);
      ctx.fill();

      // ─── 3. Spherical 3D Projection Engine ─────────────────────────────────
      const project = (latDeg: number, lngDeg: number, altRadius = baseRadius, rotYOffset = 0) => {
        const phi = (latDeg * Math.PI) / 180;
        const lambda = (lngDeg * Math.PI) / 180;
        const totalY = rotY + rotYOffset;

        let x = altRadius * Math.cos(phi) * Math.sin(lambda + totalY);
        let y = -altRadius * Math.sin(phi);
        let z = altRadius * Math.cos(phi) * Math.cos(lambda + totalY);

        // Pitch tilt
        const yTilt = y * Math.cos(rotX) - z * Math.sin(rotX);
        const zTilt = y * Math.sin(rotX) + z * Math.cos(rotX);
        y = yTilt;
        z = zTilt;

        const fov = 900;
        const scale = fov / (fov + z);
        const px = centerX + x * scale;
        const py = centerY + y * scale;

        return { px, py, z, scale, visible: z > -baseRadius * 0.05 };
      };

      // ─── 4. Detailed Continent Polygons & Coastlines ───────────────────────
      // Clip rendering to the Earth sphere
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius, 0, Math.PI * 2);
      ctx.clip();

      CONTINENT_POLYGONS.forEach((continent) => {
        const projected = continent.points.map(([lat, lng]) => project(lat, lng));
        // Check if any vertex is on front hemisphere
        const isVisible = projected.some((p) => p.z > -baseRadius * 0.1);
        if (!isVisible) return;

        ctx.beginPath();
        let first = true;
        projected.forEach((p) => {
          if (first) {
            ctx.moveTo(p.px, p.py);
            first = false;
          } else {
            ctx.lineTo(p.px, p.py);
          }
        });
        ctx.closePath();

        // Continent filling based on biome
        if (continent.type === 'ice') {
          ctx.fillStyle = isDark ? '#e2e8f0' : '#f8fafc';
          ctx.strokeStyle = '#cbd5e1';
        } else if (continent.name === 'Europe') {
          // Lush emerald/green terrain for Europe & Ukraine
          ctx.fillStyle = isDark ? '#15803d' : '#22c55e';
          ctx.strokeStyle = isDark ? '#166534' : '#15803d';
        } else if (continent.name === 'Africa') {
          // Sahara amber into tropical green
          ctx.fillStyle = isDark ? '#a16207' : '#ca8a04';
          ctx.strokeStyle = isDark ? '#854d0e' : '#a16207';
        } else {
          ctx.fillStyle = isDark ? '#166534' : '#16a34a';
          ctx.strokeStyle = isDark ? '#14532d' : '#15803d';
        }

        ctx.lineWidth = 1;
        ctx.fill();
        ctx.stroke();

        // Coastal shelf turquoise glow
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      // ─── 5. Realistic Swirling Clouds Layer ────────────────────────────────
      // Clouds drift across the globe with realistic patchy density
      ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.22)' : 'rgba(255, 255, 255, 0.35)';
      const CLOUD_BANDS = [
        { lat: 55, lngs: [-60, -20, 30, 80, 140, 200] },
        { lat: 10, lngs: [-90, -30, 20, 90, 150, 210] },
        { lat: -15, lngs: [-120, -50, 10, 70, 130, 220] },
        { lat: -50, lngs: [-80, 0, 70, 140, 210] },
      ];

      CLOUD_BANDS.forEach((band) => {
        band.lngs.forEach((lngBase) => {
          const p = project(band.lat, lngBase, baseRadius * 1.015, cloudOffsetRef.current);
          if (p.z > 0) {
            ctx.beginPath();
            ctx.ellipse(p.px, p.py, baseRadius * 0.16, baseRadius * 0.05, 0.2, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      });

      // Specular ocean sun glare
      const sunGlare = ctx.createRadialGradient(
        centerX - baseRadius * 0.35,
        centerY - baseRadius * 0.35,
        2,
        centerX - baseRadius * 0.35,
        centerY - baseRadius * 0.35,
        baseRadius * 0.4
      );
      sunGlare.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
      sunGlare.addColorStop(0.3, 'rgba(255, 255, 255, 0.15)');
      sunGlare.addColorStop(1, 'transparent');
      ctx.fillStyle = sunGlare;
      ctx.beginPath();
      ctx.arc(centerX - baseRadius * 0.35, centerY - baseRadius * 0.35, baseRadius * 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Earth Nightside Terminator Shadow (cast across bottom-right)
      const nightShadow = ctx.createRadialGradient(
        centerX + baseRadius * 0.6,
        centerY + baseRadius * 0.6,
        baseRadius * 0.3,
        centerX,
        centerY,
        baseRadius * 1.05
      );
      nightShadow.addColorStop(0, 'rgba(3, 7, 18, 0.85)');
      nightShadow.addColorStop(0.6, 'rgba(3, 7, 18, 0.45)');
      nightShadow.addColorStop(1, 'transparent');
      ctx.fillStyle = nightShadow;
      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore(); // End Earth Sphere Clip

      // ─── 6. Travel Hubs (Clean Pins, No Distracting Stripes) ───────────────
      TRAVEL_HUBS.forEach((hub) => {
        const p = project(hub.lat, hub.lng);
        if (p.z > 0) {
          const depth = Math.max(0.35, p.z / baseRadius);

          // Glowing city pin
          ctx.fillStyle = hub.isMain ? accent : isDark ? '#ffffff' : '#0f172a';
          ctx.beginPath();
          ctx.arc(p.px, p.py, (hub.isMain ? 4.5 : 3) * depth, 0, Math.PI * 2);
          ctx.fill();

          if (hub.isMain) {
            ctx.strokeStyle = `${accent}88`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(p.px, p.py, 7 + Math.sin(Date.now() * 0.006) * 2, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Badge Pill when facing front
          if (p.z > baseRadius * 0.3) {
            ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            const label = `${hub.name} • ${hub.price}`;
            const tw = ctx.measureText(label).width;

            const bx = p.px - tw / 2 - 6;
            const by = p.py - 20;

            ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.95)';
            ctx.strokeStyle = hub.isMain ? accent : isDark ? '#334155' : '#cbd5e1';
            ctx.lineWidth = 1;

            ctx.beginPath();
            ctx.roundRect(bx, by, tw + 12, 18, 6);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
            ctx.fillText(label, p.px, by + 13);
          }
        }
      });

      // ─── 7. Orbiting 3D Airplanes ✈️ ───────────────────────────────────────
      plane1Angle = (plane1Angle + 0.012) % (Math.PI * 2);
      plane2Angle = (plane2Angle + 0.009) % (Math.PI * 2);

      const drawAirplane = (angle: number, orbitR: number, tilt: number, color: string) => {
        const ox = centerX + Math.cos(angle) * orbitR;
        const oy = centerY + Math.sin(angle) * orbitR * 0.38 + Math.cos(angle) * tilt;
        const oz = Math.sin(angle); // Z-depth in orbit

        const isFront = oz > -0.2;
        if (!isFront) return;

        const scale = 0.9 + (oz + 0.2) * 0.35;
        const flightHeading = angle + Math.PI / 2;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(flightHeading * 0.5);
        ctx.scale(scale, scale);

        // Contrail vapor smoke behind plane
        ctx.strokeStyle = `${color}66`;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(0, 18);
        ctx.lineTo(0, 4);
        ctx.stroke();
        ctx.setLineDash([]);

        // Jetliner Body
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;

        // Fuselage
        ctx.beginPath();
        ctx.moveTo(0, -14); // Nose
        ctx.quadraticCurveTo(3.5, -4, 3.5, 8);
        ctx.lineTo(1.5, 12);
        ctx.lineTo(-1.5, 12);
        ctx.quadraticCurveTo(-3.5, -4, 0, -14);
        ctx.fill();

        // Wings
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.lineTo(18, 6);
        ctx.lineTo(16, 9);
        ctx.lineTo(0, 4);
        ctx.lineTo(-16, 9);
        ctx.lineTo(-18, 6);
        ctx.closePath();
        ctx.fill();

        // Tail Fins
        ctx.beginPath();
        ctx.moveTo(0, 7);
        ctx.lineTo(8, 12);
        ctx.lineTo(6, 13);
        ctx.lineTo(0, 11);
        ctx.lineTo(-6, 13);
        ctx.lineTo(-8, 12);
        ctx.closePath();
        ctx.fill();

        // Navigation light
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(0, -13, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      };

      drawAirplane(plane1Angle, baseRadius * 1.32, -15, accent);
      drawAirplane(plane2Angle, baseRadius * 1.48, 25, '#0ea5e9');

      // ─── 8. Orbiting 3D Travel Suitcases 🧳 ────────────────────────────────
      suitcaseAngle = (suitcaseAngle + 0.007) % (Math.PI * 2);

      const drawSuitcase = (angle: number, orbitR: number, sticker: string) => {
        const ox = centerX + Math.cos(angle) * orbitR;
        const oy = centerY + Math.sin(angle) * orbitR * 0.35 - 20;
        const oz = Math.sin(angle);

        if (oz <= -0.2) return;

        const scale = 0.85 + (oz + 0.2) * 0.35;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(scale, scale);
        ctx.rotate(Math.sin(angle * 2) * 0.15); // Gentle wobble

        // Suitcase Body
        ctx.shadowColor = 'rgba(0,0,0,0.3)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = isDark ? '#334155' : '#475569';
        ctx.beginPath();
        ctx.roundRect(-14, -10, 28, 20, 4);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Front Shell Ribs
        ctx.fillStyle = isDark ? '#1e293b' : '#334155';
        ctx.fillRect(-12, -7, 24, 3);
        ctx.fillRect(-12, -1, 24, 3);
        ctx.fillRect(-12, 5, 24, 3);

        // Telescopic Handle
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-5, -10);
        ctx.lineTo(-5, -16);
        ctx.lineTo(5, -16);
        ctx.lineTo(5, -10);
        ctx.stroke();

        // Handle grip
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-6, -18, 12, 3);

        // Caster Wheels
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(-9, 11, 2, 0, Math.PI * 2);
        ctx.arc(9, 11, 2, 0, Math.PI * 2);
        ctx.fill();

        // Travel Sticker
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(5, -2, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(sticker, 5, 0);

        ctx.restore();
      };

      drawSuitcase(suitcaseAngle, baseRadius * 1.38, 'TS');

      // ─── 9. Orbiting Airline Flight Tickets 🎫 ──────────────────────────────
      ticket1Angle = (ticket1Angle + 0.008) % (Math.PI * 2);
      ticket2Angle = (ticket2Angle + 0.0065) % (Math.PI * 2);

      const drawBoardingPass = (
        angle: number,
        orbitR: number,
        route: string,
        price: string,
        seat: string
      ) => {
        const ox = centerX + Math.cos(angle) * orbitR;
        const oy = centerY + Math.sin(angle) * orbitR * 0.36 + 25;
        const oz = Math.sin(angle);

        if (oz <= -0.2) return;

        const scale = 0.8 + (oz + 0.2) * 0.35;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(scale, scale);
        ctx.rotate(Math.sin(angle * 1.5) * 0.1);

        const cardW = 90;
        const cardH = 34;

        // Card Drop Shadow
        ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
        ctx.shadowBlur = 12;

        // Boarding pass surface
        ctx.fillStyle = isDark ? 'rgba(30, 41, 59, 0.96)' : 'rgba(255, 255, 255, 0.98)';
        ctx.strokeStyle = `${accent}99`;
        ctx.lineWidth = 1.2;

        ctx.beginPath();
        ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 6);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.stroke();

        // Perforated Stub Line
        ctx.setLineDash([2, 2]);
        ctx.strokeStyle = isDark ? '#475569' : '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(cardW / 2 - 24, -cardH / 2);
        ctx.lineTo(cardW / 2 - 24, cardH / 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Header: BOARDING PASS
        ctx.fillStyle = accent;
        ctx.font = 'bold 7px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('BOARDING PASS', -cardW / 2 + 6, -cardH / 2 + 10);

        // Flight route (e.g. KBP ➔ CDG)
        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.fillText(route, -cardW / 2 + 6, -cardH / 2 + 22);

        // Price badge
        ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
        ctx.font = 'bold 7.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(price, -cardW / 2 + 6, -cardH / 2 + 30);

        // Stub info (Seat & barcode lines)
        ctx.textAlign = 'center';
        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.font = 'bold 8px monospace';
        ctx.fillText(seat, cardW / 2 - 12, -cardH / 2 + 12);

        // Barcode lines
        ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
        for (let b = 0; b < 6; b++) {
          ctx.fillRect(cardW / 2 - 20 + b * 2.8, -cardH / 2 + 17, 1.4, 11);
        }

        ctx.restore();
      };

      drawBoardingPass(ticket1Angle, baseRadius * 1.42, 'KBP ✈️ CDG', '45 € • Спліт', '12A');
      drawBoardingPass(ticket2Angle, baseRadius * 1.54, 'LWO ✈️ KRK', '64 PLN', '07F');

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [scrollProgress]);

  // Pointer Drag Handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    dragRef.current.isDragging = true;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    setIsInteracting(true);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.isDragging) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;

    rotYRef.current += dx * 0.007;
    targetRotXRef.current = Math.max(-0.6, Math.min(0.6, targetRotXRef.current - dy * 0.005));
  };

  const handlePointerUp = () => {
    dragRef.current.isDragging = false;
    setIsInteracting(false);
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-5xl mx-auto flex flex-col items-center select-none transition-transform duration-75"
      style={{
        // Parallax slide down as user scrolls down:
        transform: `translateY(${scrollProgress * 65}px)`,
      }}
    >
      {/* 3D Earth Canvas */}
      <div
        className="relative w-full h-[380px] sm:h-[480px] cursor-grab active:cursor-grabbing flex items-center justify-center overflow-hidden touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <canvas
          ref={canvasRef}
          className="w-full h-full block"
          style={{ width: '100%', height: '100%' }}
        />

        {/* Ambient Navigation Pill */}
        <div className="absolute bottom-3 px-4 py-1.5 rounded-full bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border border-neutral-200/80 dark:border-neutral-800 text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 flex items-center gap-2 pointer-events-none shadow-xs transition-opacity duration-300">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>
            {isInteracting
              ? 'Обертання Землі...'
              : 'Гортайте вниз для наближення або покрутіть планету мишкою'}
          </span>
          <Compass className="w-3.5 h-3.5 text-accent" />
        </div>
      </div>

      {/* Feature highlights below globe */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 w-full px-4 sm:px-6 mt-3">
        <div className="p-3.5 rounded-xl card-theme border border-neutral-200/70 dark:border-neutral-800/80 flex items-center gap-3 shadow-xs">
          <div className="w-9 h-9 rounded-lg bg-indigo-500/10 dark:bg-indigo-400/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Plane className="w-4 h-4" />
          </div>
          <div className="text-left">
            <div className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
              Польоти та авіаквитки
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              UAH, EUR, USD, PLN з авто-курсом
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl card-theme border border-neutral-200/70 dark:border-neutral-800/80 flex items-center gap-3 shadow-xs">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 dark:bg-emerald-400/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Luggage className="w-4 h-4" />
          </div>
          <div className="text-left">
            <div className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
              Валізи та спорядження
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Спільні збори без зайвої ваги
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl card-theme border border-neutral-200/70 dark:border-neutral-800/80 flex items-center gap-3 shadow-xs">
          <div className="w-9 h-9 rounded-lg bg-purple-500/10 dark:bg-purple-400/20 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <Ticket className="w-4 h-4" />
          </div>
          <div className="text-left">
            <div className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
              Розумний спліт чеків
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Спільні витрати від 4 до 15 друзів
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
