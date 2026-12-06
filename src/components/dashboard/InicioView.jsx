import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  Clock3,
  Pill,
  Plus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import ProximaMedicacaoCard from './ProximaMedicacaoCard';
import {
  buildDailySummarySpeech,
  getDailyDoseSummary,
} from '../../utils/reminderEngine';
import { speakText, stopSpeaking } from '../../utils/speech';

function formatToday(date) {
  const label = date.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return label.charAt(0).toUpperCase() + label.slice(1);
}

export default function InicioView({
  doses = [],
  futureDoses = [],
  medications = [],
  onToggleDoseStatus,
  onUpdateDose,
  onSnoozeDose,
  onNavigate,
  onOpenAddMedication,
}) {
  const [now, setNow] = useState(() => new Date());
  const [isSummarySpeaking, setIsSummarySpeaking] = useState(false);

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => () => stopSpeaking(), []);

  const hasMedications = medications.length > 0;
  const addMedication = onOpenAddMedication || (() => onNavigate('remedios'));
  const dailySummary = useMemo(
    () => getDailyDoseSummary(doses, medications, now),
    [doses, medications, now]
  );
  const dailySpeech = useMemo(
    () => buildDailySummarySpeech(doses, medications, futureDoses, now),
    [doses, medications, futureDoses, now]
  );
  const takenProgress = dailySummary.total > 0
    ? Math.round((dailySummary.taken / dailySummary.total) * 100)
    : 0;

  function handleSpeakSummary() {
    if (isSummarySpeaking) {
      stopSpeaking();
      setIsSummarySpeaking(false);
      return;
    }

    setIsSummarySpeaking(
      speakText(dailySpeech, { onEnd: () => setIsSummarySpeaking(false) })
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7 pb-24">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full bg-primary-light px-4 py-2 text-base font-extrabold text-primary-dark">
            <CalendarDays className="h-5 w-5" aria-hidden="true" />
            {formatToday(now)}
          </p>
          <h1 className="mt-4 text-3xl font-black leading-tight text-main sm:text-4xl">
            {hasMedications ? 'O que você precisa fazer agora?' : 'Vamos organizar seus remédios'}
          </h1>
          <p className="mt-2 max-w-2xl text-base font-semibold leading-6 text-secondary-custom sm:text-lg">
            {hasMedications
              ? 'Veja o próximo horário e registre cada dose quando tomar.'
              : 'Cadastre um remédio para começar a acompanhar seus horários.'}
          </p>
        </div>

        {hasMedications && (
          <div className="flex flex-col gap-2 sm:w-64">
            <button
              type="button"
              onClick={handleSpeakSummary}
              aria-pressed={isSummarySpeaking}
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border-2 border-custom bg-white px-4 py-3 text-base font-black text-primary-dark transition hover:bg-primary-light focus:outline-none focus:ring-4 focus:ring-blue-200"
            >
              {isSummarySpeaking ? (
                <>
                  <VolumeX className="h-5 w-5" aria-hidden="true" />
                  Parar leitura
                </>
              ) : (
                <>
                  <Volume2 className="h-5 w-5" aria-hidden="true" />
                  Ouvir resumo de hoje
                </>
              )}
            </button>
            <button
              type="button"
              onClick={addMedication}
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-base font-black text-white shadow-sm transition hover:bg-primary-dark focus:outline-none focus:ring-4 focus:ring-blue-200"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
              Cadastrar remédio
            </button>
          </div>
        )}
      </header>

      {hasMedications ? (
        <div className="space-y-5">
          <ProximaMedicacaoCard
            doses={doses}
            futureDoses={futureDoses}
            medications={medications}
            onToggleDoseStatus={onToggleDoseStatus}
            onUpdateDose={onUpdateDose}
            onSnoozeDose={onSnoozeDose}
          />

          <section
            aria-labelledby="daily-progress-heading"
            className="rounded-3xl border border-custom bg-white p-5 shadow-sm sm:p-7"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-light text-primary-dark">
                {dailySummary.total > 0 && dailySummary.pending === 0 ? (
                  <Check className="h-6 w-6" strokeWidth={3} aria-hidden="true" />
                ) : (
                  <Clock3 className="h-6 w-6" aria-hidden="true" />
                )}
              </div>
              <div>
                <p className="text-sm font-extrabold uppercase tracking-wide text-secondary-custom">
                  Resumo de hoje
                </p>
                <h2
                  id="daily-progress-heading"
                  className="mt-1 text-xl font-black leading-tight text-main"
                >
                  {dailySummary.total === 0
                    ? 'Nenhuma dose marcada para hoje'
                    : `${dailySummary.taken} de ${dailySummary.total} doses tomadas`}
                </h2>
              </div>
            </div>

            {dailySummary.total > 0 ? (
              <>
                <div
                  className="mt-5 h-4 overflow-hidden rounded-full bg-slate-100"
                  role="progressbar"
                  aria-label="Progresso das doses de hoje"
                  aria-valuemin={0}
                  aria-valuemax={dailySummary.total}
                  aria-valuenow={dailySummary.taken}
                  aria-valuetext={`${dailySummary.taken} de ${dailySummary.total} doses tomadas`}
                >
                  <div
                    className="h-full rounded-full bg-primary transition-[width]"
                    style={{ width: `${takenProgress}%` }}
                  />
                </div>

                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-base font-extrabold text-emerald-900">
                    <span>Tomadas</span>
                    <span>{dailySummary.taken}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3 text-base font-extrabold text-amber-950">
                    <span>Ainda faltam</span>
                    <span>{dailySummary.pending}</span>
                  </div>
                  {dailySummary.skipped > 0 && (
                    <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-100 px-4 py-3 text-base font-extrabold text-slate-800">
                      <span>Não tomadas</span>
                      <span>{dailySummary.skipped}</span>
                    </div>
                  )}
                </div>
                <p className="mt-4 text-sm font-semibold leading-5 text-secondary-custom">
                  O cartão acima mostra a próxima dose pendente.
                </p>
              </>
            ) : (
              <p className="mt-4 text-base font-semibold leading-6 text-secondary-custom">
                Se houver um próximo horário, ele aparecerá no cartão acima.
              </p>
            )}
          </section>
        </div>
      ) : (
        <section className="grid overflow-hidden rounded-3xl border border-custom bg-white shadow-sm lg:grid-cols-[0.85fr_1.15fr]">
          <div className="flex min-h-56 items-center justify-center bg-primary-light p-8 sm:min-h-72">
            <div className="relative flex h-36 w-36 items-center justify-center rounded-full bg-white text-primary-dark shadow-sm">
              <Pill className="h-16 w-16" strokeWidth={1.8} aria-hidden="true" />
              <div className="absolute -bottom-2 -right-3 flex h-12 w-12 items-center justify-center rounded-xl border-4 border-primary-light bg-primary text-white">
                <Clock3 className="h-6 w-6" aria-hidden="true" />
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-center p-6 sm:p-8">
            <p className="inline-flex w-fit items-center rounded-full bg-amber-50 px-3 py-1.5 text-base font-black text-amber-900">
              Primeiro passo
            </p>
            <h2 className="mt-3 text-2xl font-black leading-tight text-main sm:text-3xl">
              Adicione seu primeiro remédio
            </h2>
            <p className="mt-3 text-base font-semibold leading-6 text-secondary-custom sm:text-lg">
              Deixe a caixa ou a receita por perto. Você vai informar:
            </p>

            <ul className="mt-4 flex flex-wrap gap-2 text-sm font-extrabold text-primary-dark">
              {['Nome do remédio', 'Dose', 'Horários'].map((item) => (
                <li key={item} className="rounded-lg border border-custom bg-surface-alt px-3 py-2">
                  {item}
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={addMedication}
              className="mt-6 inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-primary px-5 py-3 text-lg font-black text-white shadow-sm transition hover:bg-primary-dark focus:outline-none focus:ring-4 focus:ring-blue-200 sm:w-fit"
            >
              <Plus className="h-6 w-6" aria-hidden="true" />
              Cadastrar remédio
            </button>

            <p className="mt-4 text-sm font-semibold leading-5 text-secondary-custom">
              Depois de salvar, seus horários aparecerão aqui.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
