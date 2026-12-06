import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CircleAlert,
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
  formatClockTime,
  getCalendarLabel,
  getDailyDoseSummary,
  getReminderState,
  isDoseForActiveMedication,
  sortReminderStates,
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

function getDoseTime(dose) {
  if (dose?.scheduledAt) {
    const scheduledAt = new Date(dose.scheduledAt);

    if (!Number.isNaN(scheduledAt.getTime())) {
      return scheduledAt.getTime();
    }
  }

  const [hours = 0, minutes = 0] = String(dose?.horario || '00:00')
    .split(':')
    .map(Number);

  return (Number(hours) || 0) * 60 * 60000 + (Number(minutes) || 0) * 60000;
}

function DoseRow({ dose, status, now, onToggleDoseStatus, onRequestSkip }) {
  const target = getReminderState(dose, now).target;
  const isTaken = status === 'taken';
  const isSkipped = status === 'skipped';

  return (
    <div className="flex items-center gap-3 px-5 py-4 sm:px-6">
      <div
        className={
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ' +
          (isTaken
            ? 'bg-emerald-100 text-emerald-700'
            : isSkipped
              ? 'bg-slate-100 text-slate-500'
              : 'bg-amber-100 text-amber-700')
        }
      >
        {isTaken ? (
          <Check className="h-5 w-5" strokeWidth={3} />
        ) : isSkipped ? (
          <CircleAlert className="h-5 w-5" />
        ) : (
          <Clock3 className="h-5 w-5" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-black text-slate-900">
          {dose.medicationNome}
        </p>
        <p className="mt-0.5 text-sm font-semibold text-slate-500">
          {dose.dosagem} · {formatClockTime(target)}
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
        <span
          className={
            'rounded-full px-3 py-1.5 text-center text-xs font-black ' +
            (isTaken
              ? 'bg-emerald-100 text-emerald-700'
              : isSkipped
                ? 'bg-slate-100 text-slate-600'
                : 'bg-amber-100 text-amber-800')
          }
        >
          {isTaken ? 'Tomado' : isSkipped ? 'Não tomada' : 'Pendente'}
        </span>

        {status === 'pending' && onToggleDoseStatus && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onToggleDoseStatus(dose.id, 'taken')}
              className="min-h-10 rounded-xl bg-emerald-600 px-3 text-xs font-black text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              aria-label={'Registrar como tomada: ' + dose.medicationNome}
            >
              JÁ TOMEI
            </button>
            <button
              type="button"
              onClick={() => onRequestSkip?.(dose)}
              className="min-h-10 rounded-xl border-2 border-slate-300 bg-white px-3 text-xs font-black text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-500"
              aria-label={'Registrar como não tomada: ' + dose.medicationNome}
            >
              NÃO TOMEI
            </button>
          </div>
        )}

        {(isTaken || isSkipped) && onToggleDoseStatus && (
          <button
            type="button"
            onClick={() => onToggleDoseStatus(dose.id, 'pending')}
            className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-black text-slate-600 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label={'Corrigir registro de ' + dose.medicationNome}
          >
            Corrigir
          </button>
        )}
      </div>
    </div>
  );
}

function FutureDaySummary({ futureDoses, medications, now }) {
  const nextDay = useMemo(() => {
    const states = sortReminderStates(
      futureDoses
        .filter((dose) => isDoseForActiveMedication(dose, medications))
        .filter((dose) => dose.status === 'pending')
        .map((dose) => getReminderState(dose, now))
    );

    if (states.length === 0) return null;

    const first = states[0];
    const firstDate = first.target.toDateString();
    const sameDay = states.filter(
      (dose) => dose.target.toDateString() === firstDate
    );

    return {
      label: getCalendarLabel(first.target, now),
      count: sameDay.length,
      nextDose: first,
    };
  }, [futureDoses, medications, now]);

  if (!nextDay) return null;

  return (
    <section className="overflow-hidden rounded-3xl border border-blue-200 bg-white shadow-sm">
      <div className="border-b border-blue-100 bg-gradient-to-br from-blue-50 via-white to-white px-5 py-5 sm:px-6">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
            <CalendarDays className="h-7 w-7" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-black uppercase tracking-wider text-blue-700">
                Depois de hoje
              </p>
              <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-black text-blue-700">
                {nextDay.count} dose{nextDay.count === 1 ? '' : 's'}
              </span>
            </div>

            <h2 className="mt-1 text-2xl font-black text-slate-900">
              {nextDay.label}
            </h2>

            <p className="mt-1 text-sm font-semibold leading-5 text-slate-600">
              Seu próximo dia com lembretes já está programado.
            </p>
          </div>
        </div>
      </div>

      <div className="px-5 py-5 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-slate-400">
                Primeiro lembrete
              </p>
              <p className="mt-1 text-2xl font-black tabular-nums text-slate-900">
                {formatClockTime(nextDay.nextDose.target)}
              </p>
            </div>

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-blue-700 shadow-sm">
              <Clock3 className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 border-t border-slate-200 pt-4">
            <p className="text-base font-black text-slate-900">
              {nextDay.nextDose.medicationNome}
            </p>
            <p className="mt-0.5 text-sm font-semibold text-slate-500">
              {nextDay.nextDose.dosagem}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-2xl bg-blue-50 px-4 py-3">
          <CalendarDays className="h-5 w-5 shrink-0 text-blue-700" />
          <p className="text-sm font-bold leading-5 text-blue-900">
            As demais doses desse dia ficam programadas automaticamente.
          </p>
        </div>
      </div>
    </section>
  );
}

export default function InicioView({
  doses = [],
  futureDoses = [],
  medications = [],
  onToggleDoseStatus,
  onRequestSkip,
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
  const activeDoses = useMemo(
    () => doses.filter((dose) => isDoseForActiveMedication(dose, medications)),
    [doses, medications]
  );
  const pendingDoses = useMemo(
    () =>
      sortReminderStates(
        activeDoses
          .filter((dose) => dose.status === 'pending')
          .map((dose) => getReminderState(dose, now))
      ),
    [activeDoses, now]
  );
  const takenDoses = useMemo(
    () =>
      activeDoses
        .filter((dose) => dose.status === 'taken')
        .sort((a, b) => getDoseTime(b) - getDoseTime(a)),
    [activeDoses]
  );
  const skippedDoses = useMemo(
    () =>
      activeDoses
        .filter((dose) => dose.status === 'skipped')
        .sort((a, b) => getDoseTime(b) - getDoseTime(a)),
    [activeDoses]
  );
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
            onRequestSkip={onRequestSkip}
            onUpdateDose={onUpdateDose}
            onSnoozeDose={onSnoozeDose}
          />

          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-slate-400">
                    Controle de hoje
                  </p>
                  <h2 className="mt-1 text-xl font-black text-slate-900">
                    {dailySummary.taken} de {dailySummary.total} doses registradas
                  </h2>
                </div>

                <div className="flex flex-wrap gap-2 text-xs font-black">
                  <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-emerald-700">
                    {dailySummary.taken} tomadas
                  </span>
                  <span className="rounded-full bg-amber-100 px-3 py-1.5 text-amber-800">
                    {dailySummary.pending} pendentes
                  </span>
                  {dailySummary.skipped > 0 && (
                    <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600">
                      {dailySummary.skipped} não tomada{dailySummary.skipped === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
              </div>

              <p className="mt-2 text-sm font-semibold leading-5 text-slate-500">
                Aqui você confere tudo o que aconteceu hoje. O cartão acima mostra a próxima ação.
              </p>
              {dailySummary.total > 0 && (
                <div
                  className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100"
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
              )}
            </div>

            {pendingDoses.length > 0 && (
              <div className="border-b border-slate-100">
                <div className="bg-amber-50 px-5 py-3 sm:px-6">
                  <p className="text-sm font-black text-amber-900">
                    Ainda pendentes
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-amber-800">
                    Essas doses ainda precisam ser registradas hoje.
                  </p>
                </div>

                <div className="divide-y divide-slate-100">
                  {pendingDoses.map((dose) => (
                    <DoseRow key={dose.id} dose={dose} status="pending" now={now} onToggleDoseStatus={onToggleDoseStatus} onRequestSkip={onRequestSkip} />
                  ))}
                </div>
              </div>
            )}

            {takenDoses.length > 0 && (
              <div className="border-b border-slate-100">
                <div className="bg-emerald-50 px-5 py-3 sm:px-6">
                  <p className="text-sm font-black text-emerald-900">
                    Já tomadas
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-emerald-800">
                    Estas doses já foram registradas como tomadas hoje.
                  </p>
                </div>

                <div className="divide-y divide-slate-100">
                  {takenDoses.map((dose) => (
                    <DoseRow key={dose.id} dose={dose} status="taken" now={now} onToggleDoseStatus={onToggleDoseStatus} />
                  ))}
                </div>
              </div>
            )}

            {skippedDoses.length > 0 && (
              <div>
                <div className="bg-slate-50 px-5 py-3 sm:px-6">
                  <p className="text-sm font-black text-slate-700">
                    Marcadas como não tomadas
                  </p>
                </div>

                <div className="divide-y divide-slate-100">
                  {skippedDoses.map((dose) => (
                    <DoseRow key={dose.id} dose={dose} status="skipped" now={now} onToggleDoseStatus={onToggleDoseStatus} />
                  ))}
                </div>
              </div>
            )}

            {pendingDoses.length === 0 && takenDoses.length === 0 && skippedDoses.length === 0 && (
              <div className="px-5 py-6 text-sm font-semibold text-slate-500 sm:px-6">
                Nenhuma dose foi registrada para hoje.
              </div>
            )}
          </section>

          <FutureDaySummary
            futureDoses={futureDoses}
            medications={medications}
            now={now}
          />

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
