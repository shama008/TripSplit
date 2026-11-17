import { useEffect, useRef, useState, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Trip } from '../domain/types';
import { resolveItemCoordinates, calculateRouteDistanceKm, GeoPoint } from '../domain/itineraryGeo';
import { getCurrencySymbol } from '../domain/currencyRates';
import { Maximize2, Calendar } from 'lucide-react';

interface ItineraryMapProps {
  trip: Trip;
  selectedItemId?: string | null;
  onSelectItem?: (itemId: string | null) => void;
  onToggleStatus: (itemId: string) => void;
}

export function ItineraryMap({
  trip,
  selectedItemId,
  onSelectItem,
  onToggleStatus,
}: ItineraryMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);
  const callbacksRef = useRef({ onSelectItem, onToggleStatus });
  callbacksRef.current = { onSelectItem, onToggleStatus };

  const currencySymbol = getCurrencySymbol(trip.baseCurrency);

  // Filter by day: null means "All Days"
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const availableDays = useMemo(() => {
    return Array.from(new Set(trip.itinerary.map((i) => i.dayNumber))).sort((a, b) => a - b);
  }, [trip.itinerary]);

  const filteredItems = useMemo(() => {
    if (selectedDay === null) return trip.itinerary;
    return trip.itinerary.filter((i) => i.dayNumber === selectedDay);
  }, [trip.itinerary, selectedDay]);

  const itemsWithCoords = useMemo(() => {
    return filteredItems.map((item) => {
      const coords = resolveItemCoordinates(item, trip.destination);
      return { item, coords };
    });
  }, [filteredItems, trip.destination]);

  const totalKm = useMemo(() => {
    const points: GeoPoint[] = itemsWithCoords.map((p) => p.coords);
    return calculateRouteDistanceKm(points);
  }, [itemsWithCoords]);

  // Initialize Leaflet map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const initialPoint: GeoPoint = itemsWithCoords[0]?.coords || { lat: 48.446, lng: 24.552 };

    const map = L.map(mapContainerRef.current, {
      center: [initialPoint.lat, initialPoint.lng],
      zoom: 12,
      zoomControl: true,
      attributionControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    const markersGroup = L.layerGroup().addTo(map);
    markersLayerRef.current = markersGroup;
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Render markers and route using safe DOM API (prevents Stored XSS)
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersGroup = markersLayerRef.current;
    if (!map || !markersGroup) return;

    markersGroup.clearLayers();
    if (routeLayerRef.current) {
      map.removeLayer(routeLayerRef.current);
      routeLayerRef.current = null;
    }

    if (itemsWithCoords.length === 0) return;

    const latLngs: L.LatLngExpression[] = [];

    itemsWithCoords.forEach(({ item, coords }, index) => {
      const isVisited = item.status === 'visited';
      const isSelected = selectedItemId === item.id;
      latLngs.push([coords.lat, coords.lng]);

      const bgClass = isVisited
        ? 'bg-emerald-600 text-white border-emerald-400'
        : 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-700 dark:border-neutral-200';
      const ringClass = isSelected ? 'ring-4 ring-indigo-500/50 scale-110 z-50' : 'scale-100';

      // Pin element via DOM API (no arbitrary user strings in html)
      const pinWrapper = document.createElement('div');
      pinWrapper.className = `relative flex items-center justify-center transition-transform ${ringClass}`;

      const badge = document.createElement('div');
      badge.className = `w-7 h-7 rounded-full ${bgClass} border-2 shadow-md flex items-center justify-center font-mono-num font-bold text-xs select-none`;
      badge.textContent = isVisited ? '✓' : String(index + 1);

      const arrow = document.createElement('div');
      arrow.className = 'absolute -bottom-1 w-1.5 h-1.5 bg-current transform rotate-45';

      pinWrapper.appendChild(badge);
      pinWrapper.appendChild(arrow);

      const customIcon = L.divIcon({
        html: pinWrapper,
        className: 'custom-itinerary-pin',
        iconSize: [28, 28],
        iconAnchor: [14, 28],
        popupAnchor: [0, -28],
      });

      const marker = L.marker([coords.lat, coords.lng], { icon: customIcon });

      // Safe popup DOM construction (textContent only — zero XSS vector)
      const popupContent = document.createElement('div');
      popupContent.className = 'p-1 text-neutral-900 font-sans min-w-[190px]';

      const metaRow = document.createElement('div');
      metaRow.className = 'flex items-center gap-1.5 text-[11px] font-semibold text-neutral-500 mb-1';
      const daySpan = document.createElement('span');
      daySpan.textContent = `День ${item.dayNumber}`;
      metaRow.appendChild(daySpan);
      if (item.time) {
        const timeSpan = document.createElement('span');
        timeSpan.textContent = `• ${item.time}`;
        metaRow.appendChild(timeSpan);
      }
      popupContent.appendChild(metaRow);

      const titleEl = document.createElement('h4');
      titleEl.className = 'font-bold text-sm text-neutral-900 leading-snug mb-1';
      titleEl.textContent = item.title;
      popupContent.appendChild(titleEl);

      if (item.location) {
        const locEl = document.createElement('p');
        locEl.className = 'text-xs text-neutral-600 mb-2';
        locEl.textContent = `📍 ${item.location}`;
        popupContent.appendChild(locEl);
      }

      if (typeof item.costEstimate === 'number' && item.costEstimate > 0) {
        const costEl = document.createElement('p');
        costEl.className = 'text-xs font-mono-num font-semibold text-accent mb-2';
        costEl.textContent = `Бюджет: ~${item.costEstimate.toLocaleString('uk-UA')} ${currencySymbol}`;
        popupContent.appendChild(costEl);
      }

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = `w-full mt-1.5 py-1 px-2.5 rounded-md text-xs font-bold transition flex items-center justify-center gap-1.5 ${
        isVisited
          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          : 'bg-neutral-900 text-white'
      }`;
      toggleBtn.textContent = isVisited ? '✓ Відвідано' : '○ Позначити відвіданим';
      toggleBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        callbacksRef.current.onToggleStatus(item.id);
      });
      popupContent.appendChild(toggleBtn);

      marker.bindPopup(popupContent);

      marker.on('popupopen', () => {
        callbacksRef.current.onSelectItem?.(item.id);
      });

      marker.on('click', () => {
        callbacksRef.current.onSelectItem?.(item.id);
      });

      markersGroup.addLayer(marker);
    });

    if (latLngs.length > 1) {
      const polyline = L.polyline(latLngs, {
        color: '#6366f1',
        weight: 3.5,
        opacity: 0.8,
        dashArray: '6, 8',
      }).addTo(map);
      routeLayerRef.current = polyline;
    }

    if (latLngs.length > 0 && !selectedItemId) {
      const bounds = L.latLngBounds(latLngs);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    }
  }, [itemsWithCoords, selectedItemId, currencySymbol]);

  // Center on selected item when clicked from external list
  useEffect(() => {
    if (!selectedItemId || !mapInstanceRef.current) return;
    const target = itemsWithCoords.find((p) => p.item.id === selectedItemId);
    if (target) {
      mapInstanceRef.current.setView([target.coords.lat, target.coords.lng], 14, {
        animate: true,
      });
    }
  }, [selectedItemId, itemsWithCoords]);

  const handleFitBounds = () => {
    const map = mapInstanceRef.current;
    if (!map || itemsWithCoords.length === 0) return;
    const latLngs: L.LatLngExpression[] = itemsWithCoords.map((p) => [
      p.coords.lat,
      p.coords.lng,
    ]);
    map.fitBounds(L.latLngBounds(latLngs), { padding: [40, 40] });
  };

  return (
    <div className="space-y-3">
      {/* Map Controls & Day Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none py-0.5">
          <button
            type="button"
            onClick={() => setSelectedDay(null)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
              selectedDay === null
                ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-sm'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
            }`}
          >
            Усі дні ({trip.itinerary.length})
          </button>

          {availableDays.map((dayNum) => {
            const count = trip.itinerary.filter((i) => i.dayNumber === dayNum).length;
            const isDaySelected = selectedDay === dayNum;
            return (
              <button
                key={dayNum}
                type="button"
                onClick={() => setSelectedDay(dayNum)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition flex items-center gap-1.5 ${
                  isDaySelected
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 font-semibold shadow-sm'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                <Calendar className="w-3 h-3 text-neutral-400" />
                <span>День {dayNum}</span>
                <span className="text-[10px] opacity-70">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Route Stats */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          {totalKm > 0 && (
            <div className="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-[11px] font-mono-num font-semibold text-neutral-700 dark:text-neutral-300 border border-neutral-200/80 dark:border-neutral-700">
              ≈ {totalKm} км маршруту
            </div>
          )}

          <button
            type="button"
            onClick={handleFitBounds}
            aria-label="Центрувати всі точки маршруту"
            className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition shadow-sm"
            title="Центрувати всі точки маршруту"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Map Canvas Container */}
      <div className="relative rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 shadow-sm">
        <div
          ref={mapContainerRef}
          className="w-full h-[380px] sm:h-[460px] z-10"
        />

        {/* Legend Overlay Pill */}
        <div className="absolute bottom-3 left-3 z-20 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-neutral-200/80 dark:border-neutral-800 text-[11px] font-medium flex items-center gap-3 text-neutral-600 dark:text-neutral-400 shadow-sm pointer-events-none">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-neutral-900 dark:bg-white inline-block"></span>
            <span>Заплановано</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block"></span>
            <span>Відвідано</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-t-2 border-indigo-500 border-dashed inline-block"></span>
            <span>Нитка маршруту</span>
          </span>
        </div>
      </div>
    </div>
  );
}
