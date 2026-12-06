import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  Clock3,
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

function formatToday() {
  const value = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return value.charAt(0).toUpperCase() + value.slice(1);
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

function DoseRow({ dose, status, now }) {
  const target = getReminderState(dose, now).target;
  const isTaken = status === 'taken';
  const isSkipped = status === 'skipped';
  const isDue = target.getTime() <= now.getTime();
  const statusClass = isTaken
    ? 'bg-emerald-100 text-emerald-700'
    : isSkipped
      ? 'bg-slate-100 text-slate-500'
      : isDue
        ? 'bg-amber-100 text-amber-700'
        : 'bg-blue-100 text-blue-700';

  return (
    <div className="flex items-center gap-3 px-5 py-4 sm:px-6">
      <div className={'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ' + statusClass}>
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

      <span className={'shrink-0 rounded-full px-3 py-1.5 text-xs font-black ' + statusClass}>
        {isTaken ? 'Tomada' : isSkipped ? 'Não tomada' : isDue ? 'Horário chegou' : 'Programada'}
      </span>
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

function DailySummaryCard({
  doses,
  medications,
  futureDoses,
  now,
}) {
  const [isDetailsOpen, setIsDetailsOpen] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => () => stopSpeaking(), []);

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
  const dueDoses = pendingDoses.filter((dose) => dose.remainingMs <= 0);
  const laterDoses = pendingDoses.filter((dose) => dose.remainingMs > 0);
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

  const dailySummary = getDailyDoseSummary(doses, medications, now);
  const takenProgress = dailySummary.total > 0
    ? Math.round((dailySummary.taken / dailySummary.total) * 100)
    : 0;
  const speechSummary = buildDailySummarySpeech(doses, medications, futureDoses, now);

  function handleSpeak() {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }

    setIsSpeaking(
      speakText(speechSummary, { onEnd: () => setIsSpeaking(false) })
    );
  }

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="space-y-4 px-5 py-5 sm:px-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-slate-500">
              Controle de hoje
            </p>
            <h2 className="mt-1 text-xl font-black text-slate-900">
              {dailySummary.total === 0
                ? 'Nenhuma dose programada hoje'
                : `${dailySummary.taken} de ${dailySummary.total} doses tomadas`}
            </h2>
          </div>
          <span className="shrink-0 rounded-xl bg-blue-50 px-3 py-2 text-sm font-black text-blue-800">
            {dailySummary.total === 0
              ? 'Sem doses hoje'
              : `${dailySummary.pending} restantes`}
          </span>
        </div>

        {dailySummary.total > 0 ? (
          <>
            <div
              className="h-3 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-label="Progresso das doses de hoje"
              aria-valuemin={0}
              aria-valuemax={dailySummary.total}
              aria-valuenow={dailySummary.taken}
              aria-valuetext={`${dailySummary.taken} de ${dailySummary.total} doses tomadas`}
            >
              <div
                className="h-full rounded-full bg-emerald-600 transition-[width]"
                style={{ width: `${takenProgress}%` }}
              />
            </div>

            <div className="flex flex-wrap gap-2 text-sm font-bold">
              <span className="rounded-xl bg-emerald-50 px-3 py-2 text-emerald-800">
                {dailySummary.taken} tomadas
              </span>
              {dueDoses.length > 0 && (
                <span className="rounded-xl bg-amber-50 px-3 py-2 text-amber-900">
                  {dueDoses.length} no horário
                </span>
              )}
              {laterDoses.length > 0 && (
                <span className="rounded-xl bg-blue-50 px-3 py-2 text-blue-800">
                  {laterDoses.length} mais tarde
                </span>
              )}
              {dailySummary.skipped > 0 && (
                <span className="rounded-xl bg-slate-100 px-3 py-2 text-slate-700">
                  {dailySummary.skipped} não tomada{dailySummary.skipped === 1 ? '' : 's'}
                </span>
              )}
            </div>
          </>
        ) : (
          <p className="text-sm font-semibold text-slate-600">
            Não há doses programadas para hoje. Confira a próxima data na agenda.
          </p>
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={handleSpeak}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-blue-100 bg-blue-50 px-4 py-3 text-base font-black text-blue-800 hover:bg-blue-100 focus:outline-none focus:ring-4 focus:ring-blue-200 sm:w-auto"
          >
            {isSpeaking ? (
              <>
                <VolumeX className="h-5 w-5" aria-hidden="true" />
                Parar leitura
              </>
            ) : (
              <>
                <Volume2 className="h-5 w-5" aria-hidden="true" />
                Ouvir resumo do dia
              </>
            )}
          </button>
        </div>

        {dailySummary.total > 0 && (
          <button
            type="button"
            onClick={() => setIsDetailsOpen((isOpen) => !isOpen)}
            aria-expanded={isDetailsOpen}
            aria-controls={isDetailsOpen ? 'daily-dose-details' : undefined}
            className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-left text-base font-black text-slate-800 hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-blue-100"
          >
            <span>
              {isDetailsOpen
                ? 'Ocultar horários'
                : `Ver programação do dia (${dailySummary.total})`}
            </span>
            {isDetailsOpen
              ? <ChevronUp className="h-5 w-5 shrink-0" aria-hidden="true" />
              : <ChevronDown className="h-5 w-5 shrink-0" aria-hidden="true" />}
          </button>
        )}
      </div>

      {isDetailsOpen && dailySummary.total > 0 && (
        <div id="daily-dose-details" className="border-t border-slate-100">
          {dueDoses.length > 0 && (
            <div className="border-b border-slate-100">
              <div className="bg-amber-50 px-5 py-3 sm:px-6">
                <p className="text-sm font-black text-amber-900">
                  Horário do lembrete chegou
                </p>
                <p className="mt-0.5 text-xs font-semibold text-amber-800">
                  Se você já tomou, registre no cartão logo abaixo.
                </p>
              </div>
              <div className="divide-y divide-slate-100">
                {dueDoses.map((dose) => (
                  <DoseRow key={dose.id} dose={dose} status="pending" now={now} />
                ))}
              </div>
            </div>
          )}

          {laterDoses.length > 0 && (
            <div className="border-b border-slate-100">
              <div className="bg-blue-50 px-5 py-3 sm:px-6">
                <p className="text-sm font-black text-blue-900">
                  Programadas para mais tarde
                </p>
                <p className="mt-0.5 text-xs font-semibold text-blue-800">
                  O horário ainda não chegou. Não é preciso registrar agora.
                </p>
              </div>
              <div className="divide-y divide-slate-100">
                {laterDoses.map((dose) => (
                  <DoseRow key={dose.id} dose={dose} status="pending" now={now} />
                ))}
              </div>
            </div>
          )}

          {takenDoses.length > 0 && (
            <div className="border-b border-slate-100">
              <div className="bg-emerald-50 px-5 py-3 sm:px-6">
                <p className="text-sm font-black text-emerald-900">Já tomadas</p>
                <p className="mt-0.5 text-xs font-semibold text-emerald-800">
                  Estas doses já foram registradas como tomadas hoje.
                </p>
              </div>
              <div className="divide-y divide-slate-100">
                {takenDoses.map((dose) => (
                  <DoseRow key={dose.id} dose={dose} status="taken" now={now} />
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
                  <DoseRow key={dose.id} dose={dose} status="skipped" now={now} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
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

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(intervalId);
  }, []);

  const hasMedications = medications.length > 0;
  const addMedication = onOpenAddMedication || (() => onNavigate('remedios'));

  return (
    <div className="space-y-5 pb-24">
      <header className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-bold text-slate-500">{formatToday()}</p>
          <h1 className="mt-1 text-2xl font-black leading-tight text-slate-900 sm:text-3xl">
            O que você precisa fazer agora?
          </h1>
        </div>

        {hasMedications && (
          <button
            type="button"
            onClick={addMedication}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-blue-100 bg-white px-4 py-2.5 text-sm font-black text-blue-700 shadow-sm transition hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <Plus className="h-5 w-5" />
            Adicionar remédio
          </button>
        )}
      </header>

      <ProximaMedicacaoCard
        doses={doses}
        futureDoses={futureDoses}
        medications={medications}
        onToggleDoseStatus={onToggleDoseStatus}
        onUpdateDose={onUpdateDose}
        onSnoozeDose={onSnoozeDose}
      />

      {hasMedications ? (
        <>
          <DailySummaryCard
            doses={doses}
            futureDoses={futureDoses}
            medications={medications}
            now={now}
          />
          <FutureDaySummary
            futureDoses={futureDoses}
            medications={medications}
            now={now}
          />
        </>
      ) : (
        <button
          type="button"
          onClick={addMedication}
          className="flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl bg-blue-600 px-5 py-4 text-lg font-black text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-200"
        >
          <Plus className="h-6 w-6" />
          Adicionar meu primeiro remédio
        </button>
      )}
    </div>
  );
}
