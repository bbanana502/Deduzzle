"use client";

import { useState } from "react";

/**
 * 가벼운 SVG 그래프 (라이브러리 없이).
 * - 한 가지 초록(--chart-1)이 데이터, 회색(--chart-muted)은 비교용 배경 막대
 * - 마우스를 올리면 값 표시, 표 대신 aria-label 로 값 전체를 읽을 수 있다
 */

export type Point = { label: string; value: number; /** 회색 배경 막대 (예: 시작한 판 중 푼 판) */ total?: number; hint?: string };

const fmt = (n: number) => (Number.isInteger(n) ? n.toLocaleString("ko-KR") : n.toFixed(2));

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

/** 그래프 좌표(viewBox 기준)를 화면 비율로 바꿔 툴팁을 띄운다 */
function Tooltip({ x, y, w, h, children }: { x: number; y: number; w: number; h: number; children: React.ReactNode }) {
  return (
    <div
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-ink-900 px-2.5 py-1.5 text-xs text-white shadow-lg dark:bg-ink-100 dark:text-ink-900"
      style={{ left: `${(x / w) * 100}%`, top: `calc(${(y / h) * 100}% - 8px)` }}
    >
      {children}
    </div>
  );
}

/** 세로 막대. total이 있으면 회색 막대(전체) 위에 초록 막대(그중 일부)를 겹친다 */
export function ColumnChart({
  data,
  height = 160,
  unit = "",
  valueLabel = "값",
  totalLabel = "전체",
  width = 600,
}: {
  data: Point[];
  /** 그림 좌표 폭: 좁은 칸에서는 작게 줘야 글씨가 너무 작아지지 않는다 */
  width?: number;
  height?: number;
  unit?: string;
  valueLabel?: string;
  totalLabel?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = width;
  const pad = { top: 12, right: 8, bottom: 22, left: 32 };
  const counts = data.every((d) => Number.isInteger(d.value) && Number.isInteger(d.total ?? 0));
  // 횟수 그래프는 정수 눈금만 (0.5판 같은 눈금이 나오지 않게)
  const max = Math.max(counts ? 2 : 0, niceMax(Math.max(1, ...data.map((d) => Math.max(d.value, d.total ?? 0)))));
  const iw = W - pad.left - pad.right;
  const ih = height - pad.top - pad.bottom;
  const slot = iw / Math.max(1, data.length);
  const bw = Math.min(24, slot * 0.6);
  const y = (v: number) => pad.top + ih - (v / max) * ih;
  const ticks = counts && !Number.isInteger(max / 2) ? [0, max] : [0, max / 2, max];
  // 축 이름은 마지막(오늘)부터 일정 간격으로만: 겹치지 않게
  const every = Math.ceil(data.length / (W < 400 ? 5 : 8));
  const bar = (x: number, v: number, fill: string) => {
    const h = (v / max) * ih;
    if (h <= 0) return null;
    const r = Math.min(4, h, bw / 2);
    const top = pad.top + ih - h;
    // 위쪽만 둥글게 (바닥은 직각)
    return <path d={`M${x},${pad.top + ih}V${top + r}Q${x},${top} ${x + r},${top}H${x + bw - r}Q${x + bw},${top} ${x + bw},${top + r}V${pad.top + ih}Z`} fill={fill} />;
  };

  return (
    <div className="relative" onMouseLeave={() => setHover(null)}>
      <svg
        viewBox={`0 0 ${W} ${height}`}
        className="w-full"
        role="img"
        aria-label={data.map((d) => `${d.label}: ${valueLabel} ${fmt(d.value)}${unit}${d.total !== undefined ? `, ${totalLabel} ${fmt(d.total)}${unit}` : ""}`).join(" · ")}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} stroke="var(--chart-grid)" strokeWidth={1} />
            <text x={pad.left - 6} y={y(t) + 4} textAnchor="end" className="fill-ink-400 text-[10px]">
              {fmt(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = pad.left + slot * i + (slot - bw) / 2;
          return (
            <g key={i}>
              {d.total !== undefined && bar(x, d.total, "var(--chart-muted)")}
              {bar(x, d.value, "var(--chart-1)")}
              {(data.length - 1 - i) % every === 0 && (
                <text x={x + bw / 2} y={height - 6} textAnchor="middle" className="fill-ink-400 text-[10px]">
                  {d.label}
                </text>
              )}
              {/* 마우스 영역은 막대보다 넓게 */}
              <rect x={pad.left + slot * i} y={pad.top} width={slot} height={ih} fill="transparent" onMouseEnter={() => setHover(i)} />
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <Tooltip x={pad.left + slot * hover + slot / 2} y={y(Math.max(data[hover].value, data[hover].total ?? 0))} w={W} h={height}>
          <b>{data[hover].hint ?? data[hover].label}</b>
          <br />
          {valueLabel} {fmt(data[hover].value)}
          {unit}
          {data[hover].total !== undefined && (
            <>
              {" "}/ {totalLabel} {fmt(data[hover].total!)}
              {unit}
            </>
          )}
        </Tooltip>
      )}
    </div>
  );
}

/** 선 그래프 (한 계열). 마지막 점에 값 표시, 마우스를 올리면 그 점의 값 */
export function LineChart({ data, height = 160, unit = "" }: { data: Point[]; height?: number; unit?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 600;
  const pad = { top: 16, right: 40, bottom: 22, left: 40 };
  if (data.length === 0) return null;
  const values = data.map((d) => d.value);
  const max = niceMax(Math.max(...values));
  const min = 0;
  const iw = W - pad.left - pad.right;
  const ih = height - pad.top - pad.bottom;
  const x = (i: number) => pad.left + (data.length === 1 ? iw / 2 : (iw * i) / (data.length - 1));
  const y = (v: number) => pad.top + ih - ((v - min) / (max - min)) * ih;
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.value)}`).join("");
  const area = `${line}L${x(data.length - 1)},${pad.top + ih}L${x(0)},${pad.top + ih}Z`;
  const last = data.length - 1;
  // 축 이름은 마지막(오늘)부터 일정 간격으로만: 겹치지 않게
  const every = Math.ceil(data.length / (W < 400 ? 5 : 8));

  return (
    <div className="relative" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${height}`} className="w-full" role="img" aria-label={data.map((d) => `${d.label}: ${fmt(d.value)}${unit}`).join(" · ")}>
        {[0, max / 2, max].map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} stroke="var(--chart-grid)" strokeWidth={1} />
            <text x={pad.left - 6} y={y(t) + 4} textAnchor="end" className="fill-ink-400 text-[10px]">
              {fmt(t)}
            </text>
          </g>
        ))}
        <path d={area} fill="var(--chart-1)" opacity={0.1} />
        <path d={line} fill="none" stroke="var(--chart-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + ih} stroke="var(--chart-grid)" strokeWidth={1} />}
        {data.map((d, i) => (
          <g key={i}>
            {(i === last || i === hover) && <circle cx={x(i)} cy={y(d.value)} r={4.5} fill="var(--chart-1)" stroke="var(--paper)" strokeWidth={2} />}
            {(last - i) % every === 0 && (
              <text x={x(i)} y={height - 6} textAnchor="middle" className="fill-ink-400 text-[10px]">
                {d.label}
              </text>
            )}
            <rect x={x(i) - iw / data.length / 2} y={pad.top} width={Math.max(8, iw / data.length)} height={ih} fill="transparent" onMouseEnter={() => setHover(i)} />
          </g>
        ))}
        <text x={x(last) + 8} y={y(data[last].value) + 4} className="fill-ink-700 text-[11px] font-bold dark:fill-ink-200">
          {fmt(data[last].value)}
        </text>
      </svg>
      {hover !== null && (
        <Tooltip x={x(hover)} y={y(data[hover].value)} w={W} h={height}>
          <b>{data[hover].hint ?? data[hover].label}</b>
          <br />
          {fmt(data[hover].value)}
          {unit}
        </Tooltip>
      )}
    </div>
  );
}

/** 전체 중 비율 고리 (예: 푼 비율) */
export function Ring({ value, label, size = 92 }: { value: number; label: string; size?: number }) {
  const r = size / 2 - 7;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={`${label} ${Math.round(v * 100)}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--chart-muted)" strokeWidth={8} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--chart-1)" strokeWidth={8} strokeLinecap="round" strokeDasharray={`${c * v} ${c}`} />
      </svg>
      <span className="absolute text-center">
        <span className="block text-lg font-bold tabular-nums text-ink-800 dark:text-ink-100">{Math.round(v * 100)}%</span>
        <span className="block text-[10px] text-ink-400">{label}</span>
      </span>
    </div>
  );
}
