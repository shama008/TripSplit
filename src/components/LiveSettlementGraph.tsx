import { useState, useMemo } from 'react';
import { Trip, SimplifiedDebt } from '../domain/types';
import { computePairwiseRawDebts } from '../domain/calculator/ledgerInspector';
import { getCurrencySymbol } from '../domain/currencyRates';
import { Zap, Network } from 'lucide-react';

interface LiveSettlementGraphProps {
  trip: Trip;
  simplifiedDebts: SimplifiedDebt[];
}

export function LiveSettlementGraph({ trip, simplifiedDebts }: LiveSettlementGraphProps) {
  const [mode, setMode] = useState<'optimized' | 'raw'>('optimized');
  const [focusedParticipantId, setFocusedParticipantId] = useState<string | null>(null);

  const rawDebts = useMemo(() => computePairwiseRawDebts(trip), [trip]);
  const symbol = getCurrencySymbol(trip.baseCurrency);

  const activeEdges = mode === 'optimized' ? simplifiedDebts : rawDebts;
  const savedCount = Math.max(0, rawDebts.length - simplifiedDebts.length);

  if (trip.participants.length < 2) return null;

  const width = 520;
  const height = 270;
  const cx = width / 2;
  const cy = height / 2;
  const rx = 185;
  const ry = 92;

  const nodePositions = trip.participants.map((p, i) => {
    const angle = (i / trip.participants.length) * Math.PI * 2 - Math.PI / 2;
    return {
      participant: p,
      x: cx + rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle),
    };
  });

  const posMap = new Map(nodePositions.map((n) => [n.participant.id, n]));

  return (
    <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-bold text-neutral-900 dark:text-neutral-100 text-base flex items-center gap-2">
            <Network className="w-4 h-4 text-accent" />
            <span>Жива схема взаєморозрахунків</span>
            {savedCount > 0 && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                -{savedCount} зайвих переказів
              </span>
            )}
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Порівняйте прямі борги між усіма друзями та оптимізовані транзакції Min-Cash-Flow
          </p>
        </div>

        <div className="inline-flex rounded-xl p-1 bg-neutral-100 dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 self-start">
          <button
            type="button"
            onClick={() => setMode('raw')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              mode === 'raw'
                ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-sm'
                : 'text-neutral-500 dark:text-neutral-400'
            }`}
          >
            Без алгоритму ({rawDebts.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('optimized')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 ${
              mode === 'optimized'
                ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 shadow-sm'
                : 'text-neutral-500 dark:text-neutral-400'
            }`}
          >
            <Zap className="w-3 h-3" />
            <span>Min-Cash-Flow ({simplifiedDebts.length})</span>
          </button>
        </div>
      </div>

      {activeEdges.length === 0 ? (
        <div className="py-8 text-center text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/20 rounded-xl border border-emerald-200/60 dark:border-emerald-900/50">
          Усі учасники в повному балансі — переказів не потрібно.
        </div>
      ) : (
        <div className="w-full overflow-hidden rounded-xl bg-neutral-950 border border-neutral-800 p-3">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full max-h-[260px] mx-auto select-none"
            role="img"
            aria-label="Схема грошових переказів між учасниками"
          >
            <defs>
              <marker
                id="live-arrow-opt"
                markerWidth="8"
                markerHeight="6"
                refX="7"
                refY="3"
                orient="auto"
              >
                <polygon points="0 0, 8 3, 0 6" fill="#10b981" />
              </marker>
              <marker
                id="live-arrow-raw"
                markerWidth="8"
                markerHeight="6"
                refX="7"
                refY="3"
                orient="auto"
              >
                <polygon points="0 0, 8 3, 0 6" fill="#f59e0b" />
              </marker>
            </defs>

            {activeEdges.map((edge, idx) => {
              const fromPos = posMap.get(edge.fromParticipantId);
              const toPos = posMap.get(edge.toParticipantId);
              if (!fromPos || !toPos) return null;

              const dx = toPos.x - fromPos.x;
              const dy = toPos.y - fromPos.y;
              const len = Math.hypot(dx, dy) || 1;
              const trimStart = 24;
              const trimEnd = 28;
              const sx = fromPos.x + (dx / len) * trimStart;
              const sy = fromPos.y + (dy / len) * trimStart;
              const ex = toPos.x - (dx / len) * trimEnd;
              const ey = toPos.y - (dy / len) * trimEnd;

              const midX = (sx + ex) / 2;
              const midY = (sy + ey) / 2;
              const isHighlighted =
                !focusedParticipantId ||
                edge.fromParticipantId === focusedParticipantId ||
                edge.toParticipantId === focusedParticipantId;

              const stroke = mode === 'optimized' ? '#10b981' : '#f59e0b';

              return (
                <g key={`${edge.fromParticipantId}-${edge.toParticipantId}-${idx}`} opacity={isHighlighted ? 1 : 0.2}>
                  <line
                    x1={sx}
                    y1={sy}
                    x2={ex}
                    y2={ey}
                    stroke={stroke}
                    strokeWidth={mode === 'optimized' ? 2.2 : 1.5}
                    markerEnd={mode === 'optimized' ? 'url(#live-arrow-opt)' : 'url(#live-arrow-raw)'}
                  />
                  <rect
                    x={midX - 28}
                    y={midY - 9}
                    width="56"
                    height="18"
                    rx="5"
                    fill="#0a0a0a"
                    stroke={stroke}
                    strokeWidth="0.7"
                  />
                  <text
                    x={midX}
                    y={midY + 3.5}
                    textAnchor="middle"
                    fill="#f5f5f5"
                    fontSize="9.5"
                    fontWeight="700"
                    className="font-mono-num"
                  >
                    {Math.round(edge.amount)} {symbol}
                  </text>
                </g>
              );
            })}

            {nodePositions.map(({ participant, x, y }) => {
              const active = focusedParticipantId === participant.id;
              return (
                <g
                  key={participant.id}
                  onClick={() => setFocusedParticipantId(active ? null : participant.id)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={active ? 22 : 19}
                    fill={participant.avatarColor}
                    stroke={active ? '#ffffff' : '#171717'}
                    strokeWidth={active ? 2.5 : 2}
                  />
                  <text
                    x={x}
                    y={y + 4}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="12"
                    fontWeight="800"
                  >
                    {participant.name[0]?.toUpperCase()}
                  </text>
                  <text
                    x={x}
                    y={y + 32}
                    textAnchor="middle"
                    fill="#d4d4d4"
                    fontSize="10.5"
                    fontWeight="600"
                  >
                    {participant.name.slice(0, 12)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
