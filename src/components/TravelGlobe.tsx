import React, { useEffect, useRef, useState } from 'react';
import { Compass, Sparkles, Plane, Luggage } from 'lucide-react';

interface CityPin {
  name: string;
  lat: number;
  lng: number;
  badge?: string;
  highlight?: boolean;
}

const MAJOR_CITIES: CityPin[] = [
  { name: 'Київ', lat: 50.45, lng: 30.52, badge: '1 450 ₴', highlight: true },
  { name: 'Львів', lat: 49.84, lng: 24.03, badge: '820 ₴', highlight: true },
  { name: 'Карпати', lat: 48.25, lng: 24.55, badge: '3 500 ₴', highlight: true },
  { name: 'Краків', lat: 50.06, lng: 19.94, badge: '64.5 PLN' },
  { name: 'Париж', lat: 48.85, lng: 2.35, badge: '45 €' },
  { name: 'Рим', lat: 41.9, lng: 12.5 },
  { name: 'Барселона', lat: 41.38, lng: 2.17 },
  { name: 'Нью-Йорк', lat: 40.71, lng: -74.0, badge: '120 $' },
  { name: 'Токіо', lat: 35.68, lng: 139.75 },
  { name: 'Сідней', lat: -33.86, lng: 151.2 },
  { name: 'Рейкʼявік', lat: 64.14, lng: -21.94 },
];

// Approximate continent dot coordinates for a futuristic dot-matrix globe
function generateContinentPoints(): [number, number][] {
  const points: [number, number][] = [];

  // Europe & Ukraine dense cluster
  for (let lat = 36; lat <= 68; lat += 3.5) {
    for (let lng = -10; lng <= 45; lng += 4.5) {
      if (Math.sin(lat * 0.1) * Math.cos(lng * 0.1) > -0.45) {
        points.push([lat + (Math.random() - 0.5) * 1.5, lng + (Math.random() - 0.5) * 2]);
      }
    }
  }

  // North America
  for (let lat = 15; lat <= 70; lat += 4.5) {
    for (let lng = -140; lng <= -60; lng += 6) {
      if ((lat > 25 && lng < -70) || (lat <= 25 && lng > -105 && lng < -75)) {
        points.push([lat + (Math.random() - 0.5) * 2, lng + (Math.random() - 0.5) * 2]);
      }
    }
  }

  // South America
  for (let lat = -50; lat <= 12; lat += 4.5) {
    for (let lng = -80; lng <= -35; lng += 5.5) {
      if (lng > -80 + (lat + 50) * 0.3 && lng < -35 - (lat < -20 ? (-lat - 20) * 0.8 : 0)) {
        points.push([lat + (Math.random() - 0.5) * 2, lng + (Math.random() - 0.5) * 2]);
      }
    }
  }

  // Africa
  for (let lat = -34; lat <= 36; lat += 4.5) {
    for (let lng = -17; lng <= 50; lng += 5.5) {
      if ((lat > 0 && lng < 40) || (lat <= 0 && lng > 10 && lng < 45)) {
        points.push([lat + (Math.random() - 0.5) * 2, lng + (Math.random() - 0.5) * 2]);
      }
    }
  }

  // Asia
  for (let lat = 10; lat <= 72; lat += 4.5) {
    for (let lng = 45; lng <= 145; lng += 6) {
      if (lat > 20 || (lat <= 20 && lng > 70 && lng < 125)) {
        points.push([lat + (Math.random() - 0.5) * 2, lng + (Math.random() - 0.5) * 2]);
      }
    }
  }

  // Australia
  for (let lat = -42; lat <= -12; lat += 4) {
    for (let lng = 114; lng <= 152; lng += 5) {
      points.push([lat + (Math.random() - 0.5) * 1.5, lng + (Math.random() - 0.5) * 2]);
    }
  }

  return points;
}

const CONTINENT_POINTS = generateContinentPoints();

export function TravelGlobe() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isInteracting, setIsInteracting] = useState(false);

  // Rotation angles (radians)
  const rotYRef = useRef<number>(-0.6); // Start facing Europe / Ukraine
  const rotXRef = useRef<number>(0.28); // Gentle 16deg downward tilt
  const targetRotXRef = useRef<number>(0.28);
  const scrollVelRef = useRef<number>(0);
  const dragRef = useRef<{ isDragging: boolean; lastX: number; lastY: number }>({
    isDragging: false,
    lastX: 0,
    lastY: 0,
  });

  // Track window scroll to inject dynamic rotation momentum
  useEffect(() => {
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const delta = currentScrollY - lastScrollY;
      lastScrollY = currentScrollY;

      // Add rotation velocity based on scroll direction & speed
      scrollVelRef.current += delta * 0.0025;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Main 60FPS animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let planeProgress1 = 0;
    let planeProgress2 = 0.5;
    let planeProgress3 = 0.25;

    const render = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) {
        animId = requestAnimationFrame(render);
        return;
      }

      // Handle High-DPI screens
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
      const radius = Math.min(width, height) * 0.36;

      // Update rotation
      // Smooth deceleration of scroll velocity
      scrollVelRef.current *= 0.92;
      // Ambient rotation + scroll inertia
      rotYRef.current += 0.0035 + scrollVelRef.current;
      rotXRef.current += (targetRotXRef.current - rotXRef.current) * 0.08;

      const rotY = rotYRef.current;
      const rotX = rotXRef.current;

      // Detect theme accent color
      const accent = getComputedStyle(canvas).getPropertyValue('--accent').trim() || '#4f46e5';
      const isDark = document.documentElement.classList.contains('dark');

      // ─── 1. Atmospheric Back Glow ──────────────────────────────────────────
      const glowGrad = ctx.createRadialGradient(
        centerX,
        centerY,
        radius * 0.65,
        centerX,
        centerY,
        radius * 1.4
      );
      glowGrad.addColorStop(0, `${accent}22`);
      glowGrad.addColorStop(0.5, `${accent}0d`);
      glowGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * 1.4, 0, Math.PI * 2);
      ctx.fill();

      // ─── 2. Sphere Base Gradient & Shadow ──────────────────────────────────
      const sphereGrad = ctx.createRadialGradient(
        centerX - radius * 0.35,
        centerY - radius * 0.35,
        radius * 0.2,
        centerX,
        centerY,
        radius
      );
      if (isDark) {
        sphereGrad.addColorStop(0, '#1a1b26');
        sphereGrad.addColorStop(0.7, '#0f1118');
        sphereGrad.addColorStop(1, '#07080b');
      } else {
        sphereGrad.addColorStop(0, '#ffffff');
        sphereGrad.addColorStop(0.7, '#f1f5f9');
        sphereGrad.addColorStop(1, '#e2e8f0');
      }

      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fill();

      // Sphere Outer Rim Ring
      ctx.strokeStyle = isDark ? `${accent}40` : `${accent}30`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.stroke();

      // ─── 3. Coordinate Projection Math ─────────────────────────────────────
      const project = (latDeg: number, lngDeg: number, altRadius = radius) => {
        const phi = (latDeg * Math.PI) / 180;
        const lambda = (lngDeg * Math.PI) / 180;

        // 3D coordinates on sphere
        let x = altRadius * Math.cos(phi) * Math.sin(lambda + rotY);
        let y = -altRadius * Math.sin(phi);
        let z = altRadius * Math.cos(phi) * Math.cos(lambda + rotY);

        // Apply pitch tilt (rotX)
        const yTilt = y * Math.cos(rotX) - z * Math.sin(rotX);
        const zTilt = y * Math.sin(rotX) + z * Math.cos(rotX);
        y = yTilt;
        z = zTilt;

        // Perspective
        const fov = 850;
        const scale = fov / (fov + z);
        const px = centerX + x * scale;
        const py = centerY + y * scale;

        return { px, py, z, visible: z > -radius * 0.15, scale };
      };

      // ─── 4. Latitude & Longitude Meridians ─────────────────────────────────
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
      ctx.lineWidth = 1;

      // Draw parallel latitude rings
      [-40, -20, 0, 20, 40, 60].forEach((lat) => {
        ctx.beginPath();
        let started = false;
        for (let lng = -180; lng <= 180; lng += 10) {
          const p = project(lat, lng);
          if (p.z > 0) {
            if (!started) {
              ctx.moveTo(p.px, p.py);
              started = true;
            } else {
              ctx.lineTo(p.px, p.py);
            }
          } else {
            started = false;
          }
        }
        ctx.stroke();
      });

      // ─── 5. Continent Dot-Matrix Cloud ─────────────────────────────────────
      CONTINENT_POINTS.forEach(([lat, lng]) => {
        const p = project(lat, lng);
        if (p.z > 0) {
          const depthRatio = Math.max(0, p.z / radius);
          const alpha = 0.2 + depthRatio * 0.65;
          const dotSize = 1.2 + depthRatio * 1.6;

          ctx.fillStyle = isDark
            ? `rgba(148, 163, 184, ${alpha * 0.75})`
            : `rgba(71, 85, 105, ${alpha * 0.85})`;

          ctx.beginPath();
          ctx.arc(p.px, p.py, dotSize, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // ─── 6. Flight Trails & Flying Airplanes ✈️ ─────────────────────────────
      const FLIGHT_ROUTES = [
        { from: [50.45, 30.52], to: [50.06, 19.94], progress: planeProgress1 }, // Kyiv -> Krakow
        { from: [50.06, 19.94], to: [48.85, 2.35], progress: planeProgress2 }, // Krakow -> Paris
        { from: [49.84, 24.03], to: [41.9, 12.5], progress: planeProgress3 }, // Lviv -> Rome
      ];

      planeProgress1 = (planeProgress1 + 0.005) % 1;
      planeProgress2 = (planeProgress2 + 0.0042) % 1;
      planeProgress3 = (planeProgress3 + 0.0048) % 1;

      FLIGHT_ROUTES.forEach(({ from, to, progress }) => {
        const [lat1, lng1] = from;
        const [lat2, lng2] = to;

        // Draw great-circle arc
        ctx.beginPath();
        const steps = 30;
        let arcStarted = false;
        let planeCoord = { px: 0, py: 0, z: 0, angle: 0 };

        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const curLat = lat1 + (lat2 - lat1) * t;
          const curLng = lng1 + (lng2 - lng1) * t;
          // Arc altitude bump
          const arcAltitude = radius * (1 + Math.sin(t * Math.PI) * 0.16);
          const p = project(curLat, curLng, arcAltitude);

          if (p.z > -radius * 0.1) {
            if (!arcStarted) {
              ctx.moveTo(p.px, p.py);
              arcStarted = true;
            } else {
              ctx.lineTo(p.px, p.py);
            }
          } else {
            arcStarted = false;
          }

          if (Math.abs(t - progress) < 0.02) {
            planeCoord = { px: p.px, py: p.py, z: p.z, angle: 0 };
          }
        }

        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = `${accent}99`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.setLineDash([]);

        // Draw Airplane at planeCoord if facing front
        if (planeCoord.z > 0) {
          ctx.save();
          ctx.translate(planeCoord.px, planeCoord.py);

          // Glowing plane beacon
          ctx.fillStyle = '#ffffff';
          ctx.shadowColor = accent;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(0, 0, 3, 0, Math.PI * 2);
          ctx.fill();

          // Tiny sleek airplane wings
          ctx.fillStyle = isDark ? '#ffffff' : '#0f172a';
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.lineTo(5, 5);
          ctx.lineTo(0, 3);
          ctx.lineTo(-5, 5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      });

      // ─── 7. Major Cities & Financial Split Pins 📍 ─────────────────────────
      MAJOR_CITIES.forEach((city) => {
        const p = project(city.lat, city.lng);
        if (p.z > 0) {
          const depth = Math.max(0.3, p.z / radius);

          // Pin marker dot (scaled with depth)
          ctx.fillStyle = city.highlight ? accent : isDark ? '#cbd5e1' : '#475569';
          ctx.beginPath();
          ctx.arc(p.px, p.py, (city.highlight ? 4.5 : 3) * depth, 0, Math.PI * 2);
          ctx.fill();

          // Outer pulse ring for highlighted cities
          if (city.highlight) {
            ctx.strokeStyle = `${accent}66`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(p.px, p.py, 8 + Math.sin(Date.now() * 0.005) * 2, 0, Math.PI * 2);
            ctx.stroke();
          }

          // City Label & Price Badge (if in focus)
          if (p.z > radius * 0.35 && (city.highlight || city.badge)) {
            ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';

            const label = city.badge ? `${city.name} • ${city.badge}` : city.name;
            const textWidth = ctx.measureText(label).width;

            // Badge Background Pill
            const bx = p.px - textWidth / 2 - 6;
            const by = p.py - 22;
            const bw = textWidth + 12;
            const bh = 17;

            ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.9)';
            ctx.strokeStyle = city.highlight ? accent : isDark ? '#334155' : '#cbd5e1';
            ctx.lineWidth = 1;

            ctx.beginPath();
            ctx.roundRect(bx, by, bw, bh, 6);
            ctx.fill();
            ctx.stroke();

            // Text
            ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
            ctx.fillText(label, p.px, by + 12);
          }
        }
      });

      // ─── 8. 3D Outer Orbiting Suitcases & Badges 🧳 ────────────────────────
      const orbitRadius = radius * 1.34;
      const orbitItems = [
        { text: '🧳 Валізи зібрано', offset: 0 },
        { text: '💳 Чек 1 200 ₴ / 4', offset: (Math.PI * 2) / 3 },
        { text: '✈️ Квитки 64 PLN', offset: (Math.PI * 4) / 3 },
      ];

      orbitItems.forEach((item) => {
        const angle = rotY * 1.4 + item.offset;
        const ox = centerX + Math.cos(angle) * orbitRadius;
        const oy = centerY + Math.sin(angle) * orbitRadius * 0.32;
        const zOrbit = Math.sin(angle);

        // Only draw when orbiting across the front
        if (zOrbit > -0.2) {
          const scale = 0.85 + (zOrbit + 0.2) * 0.3;
          const alpha = 0.4 + (zOrbit + 0.2) * 0.6;

          ctx.save();
          ctx.translate(ox, oy);
          ctx.scale(scale, scale);
          ctx.globalAlpha = Math.min(1, alpha);

          ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
          const tw = ctx.measureText(item.text).width;

          // Pill
          ctx.fillStyle = isDark ? 'rgba(30, 41, 59, 0.92)' : 'rgba(255, 255, 255, 0.95)';
          ctx.strokeStyle = `${accent}88`;
          ctx.lineWidth = 1.2;
          ctx.shadowColor = `${accent}40`;
          ctx.shadowBlur = 10;

          ctx.beginPath();
          ctx.roundRect(-tw / 2 - 8, -12, tw + 16, 24, 12);
          ctx.fill();
          ctx.stroke();

          ctx.shadowBlur = 0;
          ctx.fillStyle = isDark ? '#ffffff' : '#0f172a';
          ctx.textAlign = 'center';
          ctx.fillText(item.text, 0, 4);

          ctx.restore();
        }
      });

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Mouse & Touch Drag Controls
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
      className="relative w-full max-w-4xl mx-auto flex flex-col items-center select-none"
    >
      {/* Interactive 3D Canvas */}
      <div
        className="relative w-full h-[340px] sm:h-[440px] cursor-grab active:cursor-grabbing flex items-center justify-center overflow-hidden touch-none"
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

        {/* Ambient Top Subtle Hint Pill */}
        <div className="absolute bottom-2 sm:bottom-4 px-3.5 py-1.5 rounded-full bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md border border-neutral-200/80 dark:border-neutral-800 text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 flex items-center gap-2 pointer-events-none shadow-xs transition-opacity duration-300">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>
            {isInteracting
              ? 'Обертання планети...'
              : 'Прокрутіть сторінку або потягніть планету мишкою'}
          </span>
          <Compass className="w-3.5 h-3.5 text-accent" />
        </div>
      </div>

      {/* Feature Highlights beneath Globe */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full px-4 sm:px-6 -mt-2">
        <div className="p-3.5 rounded-xl card-theme border border-neutral-200/70 dark:border-neutral-800/80 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-500/10 dark:bg-indigo-400/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Plane className="w-4 h-4" />
          </div>
          <div className="text-left">
            <div className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
              Подорожі світом
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              UAH, EUR, USD, PLN з авто-курсом
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl card-theme border border-neutral-200/70 dark:border-neutral-800/80 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 dark:bg-emerald-400/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Luggage className="w-4 h-4" />
          </div>
          <div className="text-left">
            <div className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
              Спільне спорядження
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Валізи без хаосу та забутих речей
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl card-theme border border-neutral-200/70 dark:border-neutral-800/80 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-purple-500/10 dark:bg-purple-400/20 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="text-left">
            <div className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
              Розумний спліт боргів
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Мінімізація з 15 переказів до 2–3
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
