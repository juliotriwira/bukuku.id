'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  TrendingDown,
  BarChart3,
  Loader2,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

type PeriodType = 'harian' | 'mingguan' | 'bulanan';

interface ChartBucket {
  key: string;
  label: string;
  pendapatan: number;
  hpp: number;
  beban: number;
  total_biaya: number;
  laba_bersih: number;
}

interface ChartResponse {
  period: PeriodType;
  year: number;
  series: ChartBucket[];
  summary: {
    total_pendapatan: number;
    total_hpp: number;
    total_beban: number;
    total_biaya: number;
    laba_bersih: number;
  };
}

interface ProfitLossChartProps {
  showReportLink?: boolean;
  defaultPeriod?: PeriodType;
}

function formatRupiahCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1)}M`;
  if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1)}jt`;
  if (abs >= 1_000) return `${sign}Rp ${(abs / 1_000).toFixed(0)}rb`;
  return `${sign}Rp ${abs.toLocaleString('id-ID')}`;
}

export default function ProfitLossChart({
  showReportLink = true,
  defaultPeriod = 'bulanan',
}: ProfitLossChartProps) {
  const currentYear = new Date().getFullYear();
  const [period, setPeriod] = useState<PeriodType>(defaultPeriod);
  const [year, setYear] = useState<number>(currentYear);
  const [data, setData] = useState<ChartResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [showTable, setShowTable] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetch(`/api/laporan/laba-rugi-chart?period=${period}&year=${year}`, {
      headers: { 'Cache-Control': 'no-cache' },
    })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Gagal memuat grafik laba rugi.');
        return json as ChartResponse;
      })
      .then((json) => {
        if (!active) return;
        setData(json);
        setActiveIndex(null);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Gagal memuat data.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [period, year]);

  const series = useMemo(() => data?.series ?? [], [data]);

  const maxAbsValue = useMemo(() => {
    if (series.length === 0) return 1;
    let max = 0;
    for (const item of series) {
      max = Math.max(
        max,
        Math.abs(item.pendapatan),
        Math.abs(item.total_biaya),
        Math.abs(item.laba_bersih)
      );
    }
    return max > 0 ? max : 1;
  }, [series]);

  const activeBucket = activeIndex !== null ? series[activeIndex] : null;

  const periodSubtitle =
    period === 'harian'
      ? '14 Hari Terakhir'
      : period === 'mingguan'
      ? '8 Minggu Terakhir'
      : `Tahun ${year} (Jan – Des)`;

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-5">
      {/* Header & Period Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Grafik Laba Rugi Periodik
            </h3>
            <p className="text-xs text-slate-500">
              Ringkasan Pendapatan, Biaya (HPP &amp; Beban), dan Laba Bersih &bull;{' '}
              <span className="font-semibold text-emerald-700">{periodSubtitle}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Period Toggle */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {(
              [
                { id: 'harian', label: 'Harian' },
                { id: 'mingguan', label: 'Mingguan' },
                { id: 'bulanan', label: 'Bulanan' },
              ] as const
            ).map((tab) => {
              const isSelected = period === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPeriod(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    isSelected
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {period === 'bulanan' && (
            <select
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value, 10))}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {[currentYear - 2, currentYear - 1, currentYear, currentYear + 1].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Summary KPIs */}
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-emerald-50/60 border border-emerald-100 px-4 py-3">
            <div className="text-[11px] font-semibold text-emerald-800">
              Total Pendapatan
            </div>
            <div className="text-base sm:text-lg font-extrabold text-emerald-900 font-mono mt-0.5">
              Rp {data.summary.total_pendapatan.toLocaleString('id-ID')}
            </div>
          </div>

          <div className="rounded-2xl bg-amber-50/60 border border-amber-100 px-4 py-3">
            <div className="text-[11px] font-semibold text-amber-800">
              Total HPP &amp; Beban
            </div>
            <div className="text-base sm:text-lg font-extrabold text-amber-900 font-mono mt-0.5">
              Rp {data.summary.total_biaya.toLocaleString('id-ID')}
            </div>
          </div>

          <div
            className={`rounded-2xl border px-4 py-3 ${
              data.summary.laba_bersih >= 0
                ? 'bg-slate-900 border-slate-800 text-white'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div
              className={`text-[11px] font-semibold flex items-center gap-1 ${
                data.summary.laba_bersih >= 0 ? 'text-emerald-300' : 'text-rose-700'
              }`}
            >
              {data.summary.laba_bersih >= 0 ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              {data.summary.laba_bersih >= 0 ? 'Laba Bersih' : 'Rugi Bersih'}
            </div>
            <div className="text-base sm:text-lg font-extrabold font-mono mt-0.5">
              Rp {data.summary.laba_bersih.toLocaleString('id-ID')}
            </div>
          </div>
        </div>
      )}

      {/* Chart Area */}
      {loading ? (
        <div className="h-56 flex items-center justify-center text-slate-400 text-xs gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
          Memuat grafik laba rugi...
        </div>
      ) : error ? (
        <div className="h-40 flex items-center justify-center text-rose-600 text-xs font-semibold bg-rose-50 rounded-2xl border border-rose-100">
          {error}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Active Point Inspector */}
          <div className="min-h-[36px] flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
            {activeBucket ? (
              <>
                <span className="font-extrabold text-slate-800">{activeBucket.label}</span>
                <div className="flex flex-wrap items-center gap-4 font-mono">
                  <span className="text-emerald-700 font-bold">
                    Pendapatan: Rp {activeBucket.pendapatan.toLocaleString('id-ID')}
                  </span>
                  <span className="text-amber-700 font-bold">
                    Biaya: Rp {activeBucket.total_biaya.toLocaleString('id-ID')}
                  </span>
                  <span
                    className={`font-extrabold ${
                      activeBucket.laba_bersih >= 0 ? 'text-slate-900' : 'text-rose-600'
                    }`}
                  >
                    Laba/Rugi: Rp {activeBucket.laba_bersih.toLocaleString('id-ID')}
                  </span>
                </div>
              </>
            ) : (
              <span className="text-slate-500">
                Arahkan kursor atau ketuk batang grafik untuk melihat rincian nominal per periode.
              </span>
            )}
          </div>

          {/* Bar Chart */}
          <div className="overflow-x-auto pb-2">
            <div className="min-w-[520px] pt-4">
              <div className="h-52 flex items-end gap-2 sm:gap-3 border-b border-slate-200 px-2">
                {series.map((item, idx) => {
                  const revPct = Math.round((Math.max(0, item.pendapatan) / maxAbsValue) * 100);
                  const costPct = Math.round((Math.max(0, item.total_biaya) / maxAbsValue) * 100);
                  const netPct = Math.round((Math.abs(item.laba_bersih) / maxAbsValue) * 100);
                  const isActive = activeIndex === idx;

                  return (
                    <button
                      key={item.key}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onFocus={() => setActiveIndex(idx)}
                      onClick={() => setActiveIndex(isActive ? null : idx)}
                      className={`flex-1 h-full flex flex-col justify-end items-center group rounded-t-xl px-1 transition ${
                        isActive ? 'bg-emerald-50/60' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-full h-44 flex items-end justify-center gap-1">
                        {/* Pendapatan Bar */}
                        <div
                          className="w-2.5 sm:w-3 rounded-t-md bg-emerald-500 transition-all duration-300"
                          style={{ height: `${item.pendapatan > 0 ? Math.max(revPct, 4) : 2}%` }}
                          title={`Pendapatan: Rp ${item.pendapatan.toLocaleString('id-ID')}`}
                        />
                        {/* Total Biaya Bar */}
                        <div
                          className="w-2.5 sm:w-3 rounded-t-md bg-amber-400 transition-all duration-300"
                          style={{ height: `${item.total_biaya > 0 ? Math.max(costPct, 4) : 2}%` }}
                          title={`HPP & Beban: Rp ${item.total_biaya.toLocaleString('id-ID')}`}
                        />
                        {/* Laba / Rugi Bersih Bar */}
                        <div
                          className={`w-2.5 sm:w-3 rounded-t-md transition-all duration-300 ${
                            item.laba_bersih >= 0 ? 'bg-slate-800' : 'bg-rose-500'
                          }`}
                          style={{
                            height: `${item.laba_bersih !== 0 ? Math.max(netPct, 4) : 2}%`,
                          }}
                          title={`Laba/Rugi Bersih: Rp ${item.laba_bersih.toLocaleString('id-ID')}`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* X-Axis Labels */}
              <div className="flex items-center gap-2 sm:gap-3 px-2 pt-2">
                {series.map((item, idx) => (
                  <div
                    key={item.key}
                    className={`flex-1 text-center text-[10px] font-semibold truncate ${
                      activeIndex === idx ? 'text-emerald-700 font-bold' : 'text-slate-500'
                    }`}
                  >
                    {item.label}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Legend & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
            <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
                Pendapatan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-400" />
                HPP &amp; Beban
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-800" />
                Laba Bersih
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-rose-500" />
                Rugi Bersih
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowTable((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-emerald-700 transition"
              >
                {showTable ? (
                  <>
                    Sembunyikan Tabel <ChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    Lihat Rincian Tabel <ChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </button>

              {showReportLink && (
                <Link
                  href="/dashboard/laporan"
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                >
                  Laporan Lengkap <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>

          {/* Collapsible Breakdown Table */}
          {showTable && (
            <div className="overflow-x-auto border border-slate-200/80 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-2.5 px-4">Periode</th>
                    <th className="py-2.5 px-4 text-right">Pendapatan</th>
                    <th className="py-2.5 px-4 text-right">HPP &amp; Beban</th>
                    <th className="py-2.5 px-4 text-right">Laba / (Rugi) Bersih</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {series.map((row) => (
                    <tr key={row.key} className="hover:bg-slate-50/70">
                      <td className="py-2 px-4 font-semibold text-slate-800">{row.label}</td>
                      <td className="py-2 px-4 text-right font-mono text-emerald-700">
                        {formatRupiahCompact(row.pendapatan)}
                      </td>
                      <td className="py-2 px-4 text-right font-mono text-amber-700">
                        {formatRupiahCompact(row.total_biaya)}
                      </td>
                      <td
                        className={`py-2 px-4 text-right font-mono font-bold ${
                          row.laba_bersih >= 0 ? 'text-slate-900' : 'text-rose-600'
                        }`}
                      >
                        Rp {row.laba_bersih.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
