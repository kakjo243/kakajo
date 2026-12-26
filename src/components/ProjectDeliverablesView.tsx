import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Download,
  Layers,
  Server,
  Users,
  Wallet,
} from 'lucide-react';
import {
  ARCHITECTURE_STACK,
  BUDGET_BREAKDOWN,
  BUDGET_SCENARIOS,
  ROADMAP_PHASES,
} from '../data/seedData';
import type { BudgetScenarioId } from '../types/kakajo';
import { formatEuro } from '../utils/format';

interface ProjectDeliverablesViewProps {
  onBackToFeed: () => void;
  onExportSuccess?: () => void;
}

function roundTo500(val: number): number {
  return Math.round(val / 500) * 500;
}

export function ProjectDeliverablesView({
  onBackToFeed,
  onExportSuccess,
}: ProjectDeliverablesViewProps) {
  const [scope, setScope] = useState<'mvp' | 'v2'>('mvp');
  const [scenarioId, setScenarioId] = useState<BudgetScenarioId>('standard');
  const [mauThousands, setMauThousands] = useState<number>(50);

  const scenario = useMemo(
    () =>
      BUDGET_SCENARIOS.find((s) => s.id === scenarioId) ?? BUDGET_SCENARIOS[1],
    [scenarioId]
  );

  const scaledRows = useMemo(
    () =>
      BUDGET_BREAKDOWN.map((row) => ({
        ...row,
        mvpMin: roundTo500(row.mvpMin * scenario.costMultiplier),
        mvpMax: roundTo500(row.mvpMax * scenario.costMultiplier),
        v2Min: roundTo500(row.v2Min * scenario.costMultiplier),
        v2Max: roundTo500(row.v2Max * scenario.costMultiplier),
      })),
    [scenario.costMultiplier]
  );

  const totals = useMemo(() => {
    return scaledRows.reduce(
      (acc, row) => ({
        mvpMin: acc.mvpMin + row.mvpMin,
        mvpMax: acc.mvpMax + row.mvpMax,
        v2Min: acc.v2Min + row.v2Min,
        v2Max: acc.v2Max + row.v2Max,
      }),
      { mvpMin: 0, mvpMax: 0, v2Min: 0, v2Max: 0 }
    );
  }, [scaledRows]);

  const scaledPhases = useMemo(() => {
    let cursor = 1;
    return ROADMAP_PHASES.map((phase) => {
      const duree = Math.max(2, Math.round(phase.dureeSemaines * scenario.durationMultiplier));
      const debut = cursor;
      cursor += duree;
      return {
        ...phase,
        debutSemaine: debut,
        dureeSemaines: duree,
      };
    });
  }, [scenario.durationMultiplier]);

  const totalWeeks = useMemo(
    () => scaledPhases.reduce((sum, p) => sum + p.dureeSemaines, 0),
    [scaledPhases]
  );

  const betaWeeks = useMemo(
    () => scaledPhases.slice(0, 3).reduce((sum, p) => sum + p.dureeSemaines, 0),
    [scaledPhases]
  );

  const monthlyEstimate = useMemo(() => {
    const cdnAndStreaming = Math.round(mauThousands * 28 + 350);
    const cloudAndDb = Math.round(mauThousands * 12 + 450);
    const moderationAndPush = Math.round(mauThousands * 9 + 250);
    const tmaMaintenance = Math.round(
      (mauThousands >= 200 ? 4800 : mauThousands >= 80 ? 3200 : 2200) *
        (scenario.id === 'premium' ? 1.25 : scenario.id === 'lean' ? 0.8 : 1)
    );
    return {
      cdnAndStreaming,
      cloudAndDb,
      moderationAndPush,
      tmaMaintenance,
      total: cdnAndStreaming + cloudAndDb + moderationAndPush + tmaMaintenance,
    };
  }, [mauThousands, scenario.id]);

  const handleExportCsv = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines: string[] = [
      ['Kakajo — Estimation Budget & Planning', `Scénario : ${scenario.label}`].map(esc).join(';'),
      ['Équipe type', scenario.teamSummary].map(esc).join(';'),
      ['TJM indicatif', scenario.dailyRateRange].map(esc).join(';'),
      '',
      ['POSTE BUDGETAIRE', 'DESCRIPTION', 'MVP MIN (€ HT)', 'MVP MAX (€ HT)', 'V2 MIN (€ HT)', 'V2 MAX (€ HT)']
        .map(esc)
        .join(';'),
      ...scaledRows.map((row) =>
        [row.poste, row.details, row.mvpMin, row.mvpMax, row.v2Min, row.v2Max]
          .map(esc)
          .join(';')
      ),
      ['TOTAL', '', totals.mvpMin, totals.mvpMax, totals.v2Min, totals.v2Max].map(esc).join(';'),
      '',
      ['PHASE PLANNING', 'INTITULÉ', 'SEMAINE DÉBUT', 'DURÉE (SEM.)', 'LIVRABLES']
        .map(esc)
        .join(';'),
      ...scaledPhases.map((p) =>
        [p.phase, p.titre, p.debutSemaine, p.dureeSemaines, p.livrables.join(' / ')]
          .map(esc)
          .join(';')
      ),
      '',
      ['MAINTENANCE MENSUELLE', `Charge : ${mauThousands} 000 MAU`, 'MONTANT (€ HT / MOIS)']
        .map(esc)
        .join(';'),
      ['Streaming vidéo, stockage & CDN', '', monthlyEstimate.cdnAndStreaming].map(esc).join(';'),
      ['Serveurs API, base de données & cache', '', monthlyEstimate.cloudAndDb].map(esc).join(';'),
      ['Modération automatisée & push', '', monthlyEstimate.moderationAndPush].map(esc).join(';'),
      ['TMA, correctifs & évolutions mineures', '', monthlyEstimate.tmaMaintenance].map(esc).join(';'),
      ['TOTAL MENSUEL', '', monthlyEstimate.total].map(esc).join(';'),
    ];

    const csvContent = `\uFEFF${lines.join('\r\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kakajo-budget-${scenario.id}-${mauThousands}k.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onExportSuccess?.();
  };

  return (
    <div className="flex-1 min-h-screen bg-[#0A0B0E] pb-24 lg:pb-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 lg:pt-10 space-y-9">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 border-b border-[#1F232E] pb-6">
          <div className="space-y-2">
            <button
              type="button"
              onClick={onBackToFeed}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8E96A4] hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Retour au fil Kakajo</span>
            </button>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
              Dossier projet Kakajo : budget, planning &amp; architecture
            </h1>
            <p className="text-sm text-[#8E96A4] max-w-2xl leading-relaxed">
              Comparez trois scénarios de lancement pour passer du prototype interactif à une application iOS et Android en production, puis exportez la synthèse au format CSV.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="self-start lg:self-auto px-4 py-2.5 rounded-xl bg-[#FF5A36] hover:bg-[#FF704E] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Exporter en CSV</span>
          </button>
        </div>

        {/* Scenario Selector + Scope Switch */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#13151B] border border-[#252936] self-start">
            {BUDGET_SCENARIOS.map((item) => {
              const active = item.id === scenarioId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setScenarioId(item.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#1F2533] text-[#14C6C6]'
                      : 'text-[#8E96A4] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#13151B] border border-[#252936] self-start md:self-auto">
            <button
              type="button"
              onClick={() => setScope('mvp')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                scope === 'mvp' ? 'bg-[#FF5A36] text-white' : 'text-[#8E96A4] hover:text-white'
              }`}
            >
              Phase MVP
            </button>
            <button
              type="button"
              onClick={() => setScope('v2')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                scope === 'v2' ? 'bg-[#14C6C6] text-[#0A0B0E]' : 'text-[#8E96A4] hover:text-white'
              }`}
            >
              Évolutions V2
            </button>
          </div>
        </div>

        {/* Summary KPIs */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-[#13151B] border border-[#252936] p-5 space-y-1.5">
            <p className="text-xs text-[#8E96A4]">Budget MVP ({scenario.label})</p>
            <p className="text-xl font-bold font-mono text-white tabular-nums">
              {formatEuro(totals.mvpMin)} – {formatEuro(totals.mvpMax)}
            </p>
            <p className="text-xs text-[#8E96A4]">HT · iOS, Android &amp; backend</p>
          </div>
          <div className="rounded-2xl bg-[#13151B] border border-[#252936] p-5 space-y-1.5">
            <p className="text-xs text-[#8E96A4]">Enveloppe V2</p>
            <p className="text-xl font-bold font-mono text-[#14C6C6] tabular-nums">
              {formatEuro(totals.v2Min)} – {formatEuro(totals.v2Max)}
            </p>
            <p className="text-xs text-[#8E96A4]">Ranking, live, monétisation</p>
          </div>
          <div className="rounded-2xl bg-[#13151B] border border-[#252936] p-5 space-y-1.5">
            <p className="text-xs text-[#8E96A4]">Délai de mise en bêta</p>
            <p className="text-xl font-bold font-mono text-white tabular-nums">
              {betaWeeks} semaines
            </p>
            <p className="text-xs text-[#8E96A4] tabular-nums">
              Total avec V2 : {totalWeeks} sem.
            </p>
          </div>
          <div className="rounded-2xl bg-[#13151B] border border-[#252936] p-5 space-y-1.5">
            <p className="text-xs text-[#8E96A4]">Exploitation mensuelle</p>
            <p className="text-xl font-bold font-mono text-[#FF5A36] tabular-nums">
              {formatEuro(monthlyEstimate.total)} / mois
            </p>
            <p className="text-xs text-[#8E96A4] tabular-nums">
              Pour {mauThousands} k utilisateurs actifs
            </p>
          </div>
        </section>

        {/* Team & Assumptions Strip */}
        <section className="rounded-2xl bg-[#13151B] border border-[#252936] p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-3.5 max-w-2xl">
            <Users className="w-5 h-5 text-[#14C6C6] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-white">
                Scénario {scenario.label} · {scenario.dailyRateRange}
              </p>
              <p className="text-xs text-[#C6CCD6] leading-relaxed">
                {scenario.teamSummary}
              </p>
            </div>
          </div>
          <p className="text-xs text-[#8E96A4] max-w-sm leading-relaxed md:text-right">
            {scenario.riskNote}
          </p>
        </section>

        {/* Detailed Budget Table */}
        <section className="space-y-4">
          <div className="flex items-center gap-2.5">
            <Wallet className="w-5 h-5 text-[#FF5A36]" />
            <h2 className="text-lg font-semibold text-[#F5F7FA]">
              01. Ventilation budgétaire ({scope === 'mvp' ? 'MVP' : 'V2'})
            </h2>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#252936] bg-[#13151B]">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-[#252936] text-xs text-[#8E96A4]">
                  <th className="py-3.5 px-5 font-medium">Poste</th>
                  <th className="py-3.5 px-5 font-medium">Contenu clé</th>
                  <th className="py-3.5 px-5 font-medium text-right">Estimation HT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E222E] text-sm">
                {scaledRows.map((row) => {
                  const min = scope === 'mvp' ? row.mvpMin : row.v2Min;
                  const max = scope === 'mvp' ? row.mvpMax : row.v2Max;
                  return (
                    <tr key={row.poste} className="hover:bg-[#181B24] transition-colors">
                      <td className="py-4 px-5 font-medium text-[#F5F7FA] whitespace-nowrap">
                        {row.poste}
                      </td>
                      <td className="py-4 px-5 text-[#A5AEBD] leading-relaxed">
                        {row.details}
                      </td>
                      <td className="py-4 px-5 font-mono text-right text-white tabular-nums whitespace-nowrap">
                        {formatEuro(min)} – {formatEuro(max)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-[#2D3344] bg-[#0F1117]">
                  <td colSpan={2} className="py-4 px-5 text-sm font-semibold text-white">
                    Total {scope === 'mvp' ? 'MVP (iOS + Android + Backend)' : 'V2 (Extension)'}
                  </td>
                  <td className="py-4 px-5 font-mono text-base font-bold text-right text-[#14C6C6] tabular-nums whitespace-nowrap">
                    {formatEuro(scope === 'mvp' ? totals.mvpMin : totals.v2Min)} –{' '}
                    {formatEuro(scope === 'mvp' ? totals.mvpMax : totals.v2Max)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* Roadmap Timeline */}
        <section className="space-y-4">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-[#14C6C6]" />
            <h2 className="text-lg font-semibold text-[#F5F7FA] tabular-nums">
              02. Planning prévisionnel par phases ({totalWeeks} semaines)
            </h2>
          </div>

          <div className="rounded-2xl bg-[#13151B] border border-[#252936] p-5 sm:p-6 space-y-6">
            {scaledPhases.map((phase) => {
              const leftPct = ((phase.debutSemaine - 1) / Math.max(1, totalWeeks)) * 100;
              const widthPct = (phase.dureeSemaines / Math.max(1, totalWeeks)) * 100;
              const endWeek = phase.debutSemaine + phase.dureeSemaines - 1;
              return (
                <div key={phase.phase} className="space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-xs font-mono text-[#8E96A4]">
                        {phase.phase}
                      </span>
                      <span className="text-sm font-semibold text-[#F5F7FA]">
                        {phase.titre}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-[#8E96A4] tabular-nums">
                      Semaines {phase.debutSemaine} à {endWeek} · {phase.dureeSemaines} sem.
                    </span>
                  </div>

                  <div className="w-full h-3 rounded-full bg-[#1C202B] overflow-hidden relative">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        phase.accent === 'coral' ? 'bg-[#FF5A36]' : 'bg-[#14C6C6]'
                      }`}
                      style={{
                        marginLeft: `${leftPct}%`,
                        width: `${widthPct}%`,
                      }}
                    />
                  </div>

                  <p className="text-xs text-[#9AA3B2]">
                    {phase.livrables.join(' · ')}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Maintenance & Interactive Cost Simulator */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2.5">
              <Server className="w-5 h-5 text-[#FF5A36]" />
              <h2 className="text-lg font-semibold text-[#F5F7FA]">
                03. Simulateur de maintenance mensuelle
              </h2>
            </div>

            <div className="rounded-2xl bg-[#13151B] border border-[#252936] p-6 space-y-6">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="mau-slider" className="text-[#D6DCE5] font-medium">
                    Utilisateurs actifs mensuels (MAU)
                  </label>
                  <span className="font-mono font-semibold text-[#14C6C6] tabular-nums">
                    {mauThousands} 000
                  </span>
                </div>
                <input
                  id="mau-slider"
                  type="range"
                  min={10}
                  max={500}
                  step={10}
                  value={mauThousands}
                  onChange={(e) => setMauThousands(Number(e.target.value))}
                  className="w-full accent-[#FF5A36] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] font-mono text-[#7E8696] tabular-nums">
                  <span>10 k</span>
                  <span>100 k</span>
                  <span>250 k</span>
                  <span>500 k</span>
                </div>
              </div>

              <div className="divide-y divide-[#1F232E] text-sm">
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[#A5AEBD]">Streaming vidéo, stockage &amp; CDN</span>
                  <span className="font-mono text-white tabular-nums">
                    {formatEuro(monthlyEstimate.cdnAndStreaming)}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[#A5AEBD]">Serveurs API, base de données &amp; cache</span>
                  <span className="font-mono text-white tabular-nums">
                    {formatEuro(monthlyEstimate.cloudAndDb)}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[#A5AEBD]">Modération automatisée &amp; push</span>
                  <span className="font-mono text-white tabular-nums">
                    {formatEuro(monthlyEstimate.moderationAndPush)}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[#A5AEBD]">
                    TMA &amp; évolutions ({scenario.label})
                  </span>
                  <span className="font-mono text-white tabular-nums">
                    {formatEuro(monthlyEstimate.tmaMaintenance)}
                  </span>
                </div>
                <div className="pt-4 flex items-center justify-between gap-4 font-semibold">
                  <span className="text-white">Total mensuel estimé</span>
                  <span className="font-mono text-lg text-[#FF5A36] tabular-nums">
                    {formatEuro(monthlyEstimate.total)} / mois
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <Layers className="w-5 h-5 text-[#14C6C6]" />
              <h2 className="text-lg font-semibold text-[#F5F7FA]">
                04. Architecture recommandée
              </h2>
            </div>

            <div className="rounded-2xl bg-[#13151B] border border-[#252936] divide-y divide-[#1F232E]">
              {ARCHITECTURE_STACK.map((item) => (
                <div key={item.couche} className="p-4 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs text-[#8E96A4]">{item.couche}</span>
                    <span className="text-xs font-medium text-[#14C6C6]">
                      {item.choix}
                    </span>
                  </div>
                  <p className="text-xs text-[#C6CCD6] leading-relaxed">
                    {item.justification}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
