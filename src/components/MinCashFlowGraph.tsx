import { useState, useEffect, useRef } from 'react';
import { Zap, RotateCcw } from 'lucide-react';

// ─── Static demo data ──────────────────────────────────────────────────────────
interface GraphParticipant {
  id: string;
  name: string;
  color: string;
  emoji: string;
  paid: number;  // total paid
  owes: number;  // net balance (negative = owes money)
}

interface GraphTransfer {
  from: string;
  to: string;
  amount: number;
  label: string;
  isOptimized: boolean;
}

// Raw debt scenario: 6 participants, many cross-payments
const PARTICIPANTS_BEFORE: GraphParticipant[] = [
  { id: 'A', name: 'Саша',   color: '#6366f1', emoji: '👩', paid: 2800, owes:  0    },
  { id: 'B', name: 'Андрій', color: '#f43f5e', emoji: '👨', paid:  600, owes: -780  },
  { id: 'C', name: 'Юля',    color: '#10b981', emoji: '👩', paid: 1200, owes: -230  },
  { id: 'D', name: 'Максим', color: '#f59e0b', emoji: '👨', paid:    0, owes: -1050 },
  { id: 'E', name: 'Діна',   color: '#8b5cf6', emoji: '👩', paid:  450, owes: -640  },
  { id: 'F', name: 'Тарас',  color: '#0ea5e9', emoji: '👨', paid:  800, owes: -100  },
];

// Naive (unoptimized): everybody pays everyone individually
const TRANSFERS_BEFORE: GraphTransfer[] = [
  { from: 'B', to: 'A', amount: 350, label: '350 ₴', isOptimized: false },
  { from: 'B', to: 'C', amount: 180, label: '180 ₴', isOptimized: false },
  { from: 'B', to: 'F', amount: 250, label: '250 ₴', isOptimized: false },
  { from: 'C', to: 'A', amount: 130, label: '130 ₴', isOptimized: false },
  { from: 'C', to: 'D', amount: 100, label: '100 ₴', isOptimized: false },
  { from: 'D', to: 'A', amount: 680, label: '680 ₴', isOptimized: false },
  { from: 'D', to: 'C', amount: 220, label: '220 ₴', isOptimized: false },
  { from: 'D', to: 'E', amount: 150, label: '150 ₴', isOptimized: false },
  { from: 'E', to: 'A', amount: 420, label: '420 ₴', isOptimized: false },
  { from: 'E', to: 'B', amount: 120, label: '120 ₴', isOptimized: false },
  { from: 'E', to: 'C', amount: 100, label: '100 ₴', isOptimized: false },
  { from: 'F', to: 'A', amount: 100, label: '100 ₴', isOptimized: false },
];

// After Min-Cash-Flow: 3 optimal transfers
const TRANSFERS_AFTER: GraphTransfer[] = [
  { from: 'D', to: 'A', amount: 1050, label: '1050 ₴', isOptimized: true },
  { from: 'E', to: 'A', amount:  640, label: '640 ₴',  isOptimized: true },
  { from: 'B', to: 'A', amount:  780, label: '780 ₴',  isOptimized: true },
];

// ─── Layout calculation ─────────────────────────────────────────────────────────
function getNodePositions(count: number, cx: number, cy: number, r: number) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count - Math.PI / 2;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  });
}

// ─── Arrow marker defs ──────────────────────────────────────────────────────────
function ArrowMarker({ id, color }: { id: string; color: string }) {
  return (
    <marker id={id} markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
      <path d="M0,0 L0,6 L8,3 z" fill={color} />
    </marker>
  );
}

// ─── Main component ─────────────────────────────────────────────────────────────
interface MinCashFlowGraphProps {
  className?: string;
}

export function MinCashFlowGraph({ className = '' }: MinCashFlowGraphProps) {
  const [mode, setMode] = useState<'before' | 'after'>('before');
  const [animated, setAnimated] = useState(false);
  const [highlightEdge, setHighlightEdge] = useState<number | null>(null);
  const containerRef = useRef<SVGSVGElement>(null);

  const transfers = mode === 'before' ? TRANSFERS_BEFORE : TRANSFERS_AFTER;
  const participants = PARTICIPANTS_BEFORE;

  // Compute layout
  const W = 500;
  const H = 380;
  const cx = W / 2;
  const cy = H / 2 - 10;
  const r = 130;
  const NODE_R = 26;

  const positions = getNodePositions(participants.length, cx, cy, r);
  const posMap: Record<string, { x: number; y: number }> = {};
  participants.forEach((p, i) => { posMap[p.id] = positions[i]; });

  // Trigger animation on mode switch
  useEffect(() => {
    setAnimated(false);
    setHighlightEdge(null);
    const t = setTimeout(() => setAnimated(true), 50);
    return () => clearTimeout(t);
  }, [mode]);

  const getEdgePath = (from: string, to: string) => {
    const a = posMap[from];
    const b = posMap[to];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    // Shorten to node edges
    const sx = a.x + (dx / dist) * (NODE_R + 2);
    const sy = a.y + (dy / dist) * (NODE_R + 2);
    const ex = b.x - (dx / dist) * (NODE_R + 10);
    const ey = b.y - (dy / dist) * (NODE_R + 10);
    // Slight curve
    const mx = (sx + ex) / 2 - (dy / dist) * 18;
    const my = (sy + ey) / 2 + (dx / dist) * 18;
    return { path: `M${sx},${sy} Q${mx},${my} ${ex},${ey}`, mx, my };
  };

  const isBefore = mode === 'before';

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Toggle */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h4 className="font-black text-sm text-zinc-900 dark:text-zinc-100">
            Візуалізація Min-Cash-Flow алгоритму
          </h4>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
            {isBefore
              ? `${TRANSFERS_BEFORE.length} хаотичних переказів → кожен платить кожному`
              : `${TRANSFERS_AFTER.length} оптимальних переказів → алгоритм мінімізував граф`}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setMode('before')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition border ${
              isBefore
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50'
            }`}
          >
            ❌ Без алгоритму
          </button>
          <button
            onClick={() => setMode('after')}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition border ${
              !isBefore
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50'
            }`}
          >
            <Zap className="w-3 h-3" />
            Min-Cash-Flow
          </button>
          <button
            onClick={() => { setMode('before'); setTimeout(() => setMode('after'), 800); }}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition border border-zinc-200 dark:border-zinc-700"
            title="Показати анімацію"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* SVG Graph */}
      <div className={`rounded-2xl border overflow-hidden relative ${
        isBefore
          ? 'bg-rose-50/30 dark:bg-rose-950/10 border-rose-200 dark:border-rose-900/40'
          : 'bg-emerald-50/30 dark:bg-emerald-950/10 border-emerald-200 dark:border-emerald-900/40'
      }`}>
        <svg
          ref={containerRef}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          style={{ maxHeight: 380 }}
        >
          <defs>
            {/* Arrow markers per participant color */}
            {participants.map((p) => (
              <ArrowMarker key={p.id} id={`arrow-${p.id}`} color={p.color} />
            ))}
            <ArrowMarker id="arrow-optimized" color="#10b981" />
            <ArrowMarker id="arrow-naive" color="#f43f5e" />
          </defs>

          {/* Edges */}
          {transfers.map((t, i) => {
            const { path, mx, my } = getEdgePath(t.from, t.to);
            const isHl = highlightEdge === i;
            const strokeColor = t.isOptimized ? '#10b981' : '#f43f5e';
            const markerId = t.isOptimized ? 'arrow-optimized' : 'arrow-naive';
            return (
              <g
                key={i}
                onMouseEnter={() => setHighlightEdge(i)}
                onMouseLeave={() => setHighlightEdge(null)}
                style={{ cursor: 'pointer' }}
              >
                <path
                  d={path}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={isHl ? 3 : 1.8}
                  strokeOpacity={animated ? (isHl ? 1 : 0.55) : 0}
                  markerEnd={`url(#${markerId})`}
                  strokeDasharray={t.isOptimized ? 'none' : '5 3'}
                  style={{ transition: 'stroke-opacity 0.4s ease, stroke-width 0.2s' }}
                />
                {/* Amount label */}
                <text
                  x={mx}
                  y={my}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="9"
                  fontWeight="700"
                  fill={strokeColor}
                  opacity={animated ? (isHl ? 1 : 0.8) : 0}
                  style={{ transition: 'opacity 0.4s ease' }}
                >
                  {t.label}
                </text>
              </g>
            );
          })}

          {/* Nodes */}
          {participants.map((p) => {
            const pos = posMap[p.id];
            const netBal = TRANSFERS_AFTER.reduce((acc, t) => {
              if (t.to === p.id) return acc + t.amount;
              if (t.from === p.id) return acc - t.amount;
              return acc;
            }, 0);
            const isCreditor = netBal > 0;
            const isDebtor = netBal < 0;
            return (
              <g key={p.id} style={{ cursor: 'default' }}>
                {/* Glow ring for creditors/debtors */}
                {!isBefore && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={NODE_R + 5}
                    fill={isCreditor ? '#10b981' : isDebtor ? '#f43f5e' : 'transparent'}
                    fillOpacity={0.12}
                  />
                )}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={NODE_R}
                  fill={p.color}
                  stroke="white"
                  strokeWidth="2"
                  opacity={0.95}
                />
                <text
                  x={pos.x}
                  y={pos.y - 6}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="13"
                >
                  {p.emoji}
                </text>
                <text
                  x={pos.x}
                  y={pos.y + 9}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="8"
                  fontWeight="800"
                  fill="white"
                >
                  {p.name}
                </text>
                {/* Paid badge */}
                <text
                  x={pos.x}
                  y={pos.y + NODE_R + 12}
                  textAnchor="middle"
                  fontSize="8"
                  fontWeight="700"
                  fill={p.color}
                  opacity={0.9}
                >
                  {p.paid > 0 ? `сплатив ${(p.paid / 1000).toFixed(1)}к` : 'не платив'}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Mode badge */}
        <div className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
          isBefore
            ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
            : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
        }`}>
          {isBefore ? `${TRANSFERS_BEFORE.length} переказів` : `${TRANSFERS_AFTER.length} перекази`}
        </div>
      </div>

      {/* Transfer List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {transfers.map((t, i) => {
          const from = participants.find((p) => p.id === t.from);
          const to = participants.find((p) => p.id === t.to);
          return (
            <div
              key={i}
              onMouseEnter={() => setHighlightEdge(i)}
              onMouseLeave={() => setHighlightEdge(null)}
              className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold cursor-default transition ${
                highlightEdge === i
                  ? t.isOptimized
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700'
                  : 'bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-5 h-5 rounded-full text-white text-[9px] font-bold flex items-center justify-center shrink-0"
                  style={{ backgroundColor: from?.color }}
                >
                  {from?.name[0]}
                </span>
                <span className="text-zinc-600 dark:text-zinc-400">
                  <strong className="text-zinc-900 dark:text-zinc-100">{from?.name}</strong>
                  {' '}→{' '}
                  <strong className="text-zinc-900 dark:text-zinc-100">{to?.name}</strong>
                </span>
              </div>
              <span className={`font-black text-sm ${t.isOptimized ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                {t.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Savings banner */}
      {!isBefore && (
        <div className="flex items-center justify-center gap-3 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
          <Zap className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div className="text-center">
            <p className="text-sm font-black text-emerald-800 dark:text-emerald-200">
              Зекономлено {TRANSFERS_BEFORE.length - TRANSFERS_AFTER.length} банківських транзакцій
            </p>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
              Зменшення з {TRANSFERS_BEFORE.length} до {TRANSFERS_AFTER.length} переказів = ~
              {((TRANSFERS_BEFORE.length - TRANSFERS_AFTER.length) * 30).toLocaleString('uk-UA')} ₴ комісій банку збережено
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

