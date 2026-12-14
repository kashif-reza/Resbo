import { DISTRICTS, DistrictId, Lang, TOWN_HALL_STAGES } from './data';

interface Props {
  lang: Lang;
  stages: Record<DistrictId, number>;
  details: Record<DistrictId, number>;
  townStage: number;
  decorations: string[];
  homeName: string;
  highlight?: DistrictId | null;
  onTap?: (id: DistrictId | 'town') => void;
}

const POS: Record<DistrictId, { x: number; y: number }> = {
  school: { x: 88, y: 78 },
  hospital: { x: 272, y: 78 },
  market: { x: 88, y: 238 },
  transport: { x: 272, y: 238 },
};

function Tree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <rect x="-1.5" y="0" width="3" height="7" fill="#92400e" />
      <circle cx="0" cy="-6" r="7" fill="#16a34a" />
      <circle cx="-5" cy="-2" r="5" fill="#22c55e" />
      <circle cx="5" cy="-2" r="5" fill="#15803d" />
    </g>
  );
}

function Citizen({ x, y, c }: { x: number; y: number; c: string }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <circle cx="0" cy="-7" r="3" fill="#fbbf24" />
      <rect x="-3" y="-4" width="6" height="8" rx="2" fill={c} />
    </g>
  );
}

function Building({ id, stage, color }: { id: DistrictId; stage: number; color: string }) {
  if (stage === 0) {
    return (
      <g>
        <ellipse cx="0" cy="26" rx="46" ry="12" fill="#d6c9a8" />
        <rect x="-3" y="-6" width="6" height="30" fill="#92400e" />
        <rect x="-24" y="-26" width="48" height="22" rx="4" fill="#fff8ec" stroke={color} strokeWidth="2.5" />
        <text x="0" y="-11" textAnchor="middle" fontSize="13" fontWeight="bold" fill={color}>?</text>
        <Tree x={-38} y={22} s={0.8} />
      </g>
    );
  }
  const floors = stage; // 1..5
  const w = 34 + stage * 8;
  const h = 24 + stage * 11;
  const top = 26 - h;
  const windows = [];
  for (let f = 0; f < floors; f++) {
    const cols = 2 + Math.floor(stage / 2);
    for (let c = 0; c < cols; c++) {
      windows.push(
        <rect key={`${f}-${c}`} x={-w / 2 + 7 + c * ((w - 14) / Math.max(cols - 1, 1)) - 3.5}
          y={top + 10 + f * Math.max(10, (h - 26) / floors)} width="7" height="8" rx="1.5" fill="#fde68a" stroke="#b45309" strokeWidth="0.6" />,
      );
    }
  }
  return (
    <g>
      <ellipse cx="0" cy="28" rx={w / 2 + 14} ry="10" fill="#bbf7d0" />
      <rect x={-w / 2} y={top} width={w} height={h} rx="3" fill="#fffdf5" stroke={color} strokeWidth="2.5" />
      <polygon points={`${-w / 2 - 5},${top + 2} 0,${top - 15 - stage * 2} ${w / 2 + 5},${top + 2}`} fill={color} />
      {windows}
      <rect x="-6" y={26 - 15} width="12" height="15" rx="5" fill={color} />
      {id === 'school' && (
        <g>
          <rect x={w / 2 - 2} y={top - 26} width="2.5" height="18" fill="#78350f" />
          <polygon className="flag" points={`${w / 2},${top - 26} ${w / 2 + 14},${top - 22} ${w / 2},${top - 18}`} fill="#f59e0b" />
          {stage >= 3 && <g><rect x={-w / 2 - 22} y="14" width="20" height="3" fill="#2563eb" /><rect x={-w / 2 - 20} y="17" width="3" height="10" fill="#64748b" /><rect x={-w / 2 - 7} y="17" width="3" height="10" fill="#64748b" /></g>}
        </g>
      )}
      {id === 'hospital' && (
        <g>
          <rect x="-4" y={top - 12} width="8" height="20" fill="#dc2626" />
          <rect x="-10" y={top - 6} width="20" height="8" fill="#dc2626" />
          {stage >= 4 && (
            <g transform={`translate(${w / 2 + 6},18)`}>
              <rect x="-14" y="-8" width="28" height="12" rx="3" fill="#fff" stroke="#dc2626" strokeWidth="2" />
              <rect x="-2" y="-6" width="4" height="8" fill="#dc2626" /><rect x="-5" y="-3" width="10" height="3" fill="#dc2626" />
              <circle cx="-8" cy="5" r="3.5" fill="#334155" /><circle cx="8" cy="5" r="3.5" fill="#334155" />
            </g>
          )}
        </g>
      )}
      {id === 'market' && (
        <g>
          {[-1, 0, 1].map((i) => (
            <polygon key={i} points={`${i * 22 - 12},${26 - 16} ${i * 22},${26 - 26} ${i * 22 + 12},${26 - 16}`}
              fill={i === 0 ? '#f59e0b' : '#ea580c'} opacity="0.95" />
          ))}
          {stage >= 3 && <g className="smoke"><circle cx={w / 2 - 6} cy={top - 18} r="4" fill="#cbd5e1" opacity="0.8" /><circle cx={w / 2 - 2} cy={top - 26} r="5" fill="#e2e8f0" opacity="0.7" /></g>}
        </g>
      )}
      {id === 'transport' && (
        <g className="bus">
          <rect x="-20" y="8" width="40" height="16" rx="4" fill="#0d9488" />
          <rect x="-16" y="11" width="8" height="7" fill="#ccfbf1" /><rect x="-5" y="11" width="8" height="7" fill="#ccfbf1" /><rect x="6" y="11" width="8" height="7" fill="#ccfbf1" />
          <circle cx="-11" cy="25" r="4" fill="#334155" /><circle cx="11" cy="25" r="4" fill="#334155" />
        </g>
      )}
    </g>
  );
}

function TownHall({ stage }: { stage: number }) {
  const w = 40 + stage * 10;
  const h = 30 + stage * 12;
  const top = 30 - h;
  return (
    <g>
      <ellipse cx="0" cy="32" rx={w / 2 + 16} ry="11" fill="#86efac" />
      <rect x={-w / 2} y={top} width={w} height={h} rx="4" fill="#fef3c7" stroke="#14532d" strokeWidth="3" />
      <polygon points={`${-w / 2 - 6},${top + 2} 0,${top - 18 - stage * 3} ${w / 2 + 6},${top + 2}`} fill="#14532d" />
      {stage >= 1 && (
        <g>
          <rect x={w / 2 + 8} y="-2" width="3" height="30" fill="#475569" />
          <circle cx={w / 2 + 9.5} cy="-6" r="5" fill="#f59e0b" className="lampGlow" />
        </g>
      )}
      {stage >= 3 && <rect x="-2" y={top - 34} width="4" height="20" fill="#78350f" />}
      {stage >= 3 && <polygon className="flag" points={`2,${top - 34} 18,${top - 30} 2,${top - 26}`} fill="#16a34a" />}
      <rect x="-7" y={30 - 17} width="14" height="17" rx="6" fill="#14532d" />
      {[-1, 1].map((s) => (
        <rect key={s} x={s * (w / 4) - 4} y={top + 12} width="8" height="9" rx="2" fill="#fde68a" stroke="#b45309" strokeWidth="0.6" />
      ))}
      {stage >= 2 && [-1, 1].map((s) => (
        <rect key={`b${s}`} x={s * (w / 4) - 4} y={top + 26} width="8" height="9" rx="2" fill="#fde68a" stroke="#b45309" strokeWidth="0.6" />
      ))}
    </g>
  );
}

export default function CityMap({ lang, stages, details, townStage, decorations, homeName, highlight, onTap }: Props) {
  return (
    <svg viewBox="0 0 360 330" className="cityMap" role="img" aria-label="Resbo Nagar city map">
      <rect x="0" y="0" width="360" height="330" rx="18" fill="#dcfce7" />
      <circle cx="330" cy="28" r="17" fill="#fde047" />
      {/* roads */}
      <path d="M88 104 L180 140 L272 104 M88 212 L180 186 L272 212 M180 140 L180 186" stroke="#a8a29e" strokeWidth="13" fill="none" strokeLinecap="round" />
      <path d="M88 104 L180 140 L272 104 M88 212 L180 186 L272 212 M180 140 L180 186" stroke="#fff8ec" strokeWidth="2" fill="none" strokeDasharray="7 7" />
      {DISTRICTS.map((d) => {
        const p = POS[d.id];
        const stage = stages[d.id];
        const n = Math.min(details[d.id], 6);
        return (
          <g key={d.id} transform={`translate(${p.x},${p.y})`}
            className={highlight === d.id ? 'growBounce' : ''}
            onClick={() => onTap?.(d.id)} style={{ cursor: onTap ? 'pointer' : 'default' }}>
            <circle cx="0" cy="0" r="58" fill="transparent" />
            <Building id={d.id} stage={stage} color={d.color} />
            {Array.from({ length: n }).map((_, i) =>
              i % 2 === 0
                ? <Tree key={i} x={-52 + i * 9} y={34} s={0.75} />
                : <Citizen key={i} x={38 + (i - 1) * 8} y={36} c={d.color} />)}
            <rect x="-52" y="42" width="104" height="19" rx="9" fill="#14532d" />
            <text x="0" y="55" textAnchor="middle" fontSize="11.5" fontWeight="bold" fill="#fff8ec">
              {d.name[lang].replace(' এলাকা', '').replace(' District', '')} · {stage}/5
            </text>
          </g>
        );
      })}
      <g transform="translate(180,158)" onClick={() => onTap?.('town')} style={{ cursor: onTap ? 'pointer' : 'default' }}>
        <circle cx="0" cy="0" r="52" fill="transparent" />
        <TownHall stage={townStage} />
        <rect x="-58" y="42" width="116" height="19" rx="9" fill="#f59e0b" />
        <text x="0" y="55" textAnchor="middle" fontSize="11.5" fontWeight="bold" fill="#451a03">
          {(homeName || TOWN_HALL_STAGES[townStage][lang]).slice(0, 22)}
        </text>
      </g>
      {decorations.includes('lamp') && <g transform="translate(140,120)"><rect x="-1.5" y="0" width="3" height="22" fill="#475569" /><circle cx="0" cy="-4" r="6" fill="#f59e0b" className="lampGlow" /></g>}
      {decorations.includes('tree') && <Tree x={222} y={196} s={1.7} />}
      {decorations.includes('fountain') && (
        <g transform="translate(180,286)">
          <ellipse cx="0" cy="8" rx="26" ry="8" fill="#38bdf8" />
          <rect x="-3" y="-14" width="6" height="20" fill="#94a3b8" />
          <path d="M0 -16 Q-14 -4 -18 6 M0 -16 Q14 -4 18 6 M0 -18 L0 4" stroke="#0284c7" strokeWidth="2.5" fill="none" />
        </g>
      )}
      {decorations.includes('lights') && (
        <g>
          <path d="M20 18 Q180 52 340 18" stroke="#b45309" strokeWidth="2" fill="none" />
          {[40, 90, 140, 190, 240, 290].map((x, i) => (
            <circle key={x} cx={x} cy={24 + Math.sin(i) * 6} r="5" fill={['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#ec4899', '#f59e0b'][i]} className="lampGlow" />
          ))}
        </g>
      )}
    </svg>
  );
}
