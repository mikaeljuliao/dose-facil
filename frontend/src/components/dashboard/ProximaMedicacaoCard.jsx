import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  Check,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  buildReminderSpeech,
  formatClockTime,
  formatCountdown,
  formatRemainingForUser,
  getCalendarLabel,
  getReminderDateDescription,
  getReminderState,
  isDoseForActiveMedication,
  sortReminderStates,
} from '../../utils/reminderEngine';
import { speakText, stopSpeaking } from '../../utils/speech';
import { sendDoseNotification } from '../../utils/notifications';


function createAlarmTone(audioContext) {
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(880, audioContext.currentTime);
  gainNode.gain.setValueAtTime(0.08, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(
    0.001,
    audioContext.currentTime + 0.45
  );

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + 0.45);
}

export default function ProximaMedicacaoCard({
  doses = [],
  futureDoses = [],
  medications = [],
  onToggleDoseStatus,
  onRequestSkip,
  onUpdateDose,
  onSnoozeDose,
}) {
  const [now, setNow] = useState(() => new Date());
  const [selectedDoseId, setSelectedDoseId] = useState(null);
  const audioContextRef = useRef(null);
  const alarmIntervalRef = useRef(null);
  const announcedAlarmRef = useRef(null);

  const activeTodayDoses = useMemo(
    () => doses.filter((dose) => isDoseForActiveMedication(dose, medications)),
    [doses, medications]
  );

  const todayPendingDoses = useMemo(
    () =>
      sortReminderStates(
        activeTodayDoses
          .filter((dose) => dose.status === 'pending')
          .map((dose) => getReminderState(dose, now))
      ),
    [activeTodayDoses, now]
  );

  const nearestFutureDose = useMemo(
    () =>
      sortReminderStates(
        futureDoses
          .filter((dose) => isDoseForActiveMedication(dose, medications))
          .filter((dose) => dose.status === 'pending')
          .map((dose) => getReminderState(dose, now))
      )[0] || null,
    [futureDoses, medications, now]
  );

  const selectedTodayDose = useMemo(
    () =>
      todayPendingDoses.find((dose) => dose.id === selectedDoseId) ||
      todayPendingDoses[0] ||
      null,
    [todayPendingDoses, selectedDoseId]
  );

  const selectedDose = selectedTodayDose;
  const nextFutureReminder =
    todayPendingDoses.length === 0 ? nearestFutureDose : null;
  const asNeededMedications = useMemo(
    () => medications.filter((medication) => medication.tipoUso === 'as_needed'),
    [medications]
  );


  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (todayPendingDoses.length === 0) {
      setSelectedDoseId(null);
      return;
    }

    const selectedStillPending = todayPendingDoses.some(
      (dose) => dose.id === selectedDoseId
    );

    if (!selectedStillPending) {
      setSelectedDoseId(todayPendingDoses[0].id);
    }
  }, [todayPendingDoses, selectedDoseId]);

  const dueDose = useMemo(
    () => todayPendingDoses.find((dose) => dose.isDue) || null,
    [todayPendingDoses]
  );
  const dueDoseRef = useRef(dueDose);

  useEffect(() => {
    dueDoseRef.current = dueDose;
  }, [dueDose]);

  useEffect(() => {
    const activeDose = dueDoseRef.current;
    if (!activeDose || activeDose.alarmMuted) {
      if (alarmIntervalRef.current) {
        window.clearInterval(alarmIntervalRef.current);
        alarmIntervalRef.current = null;
      }

      if (!activeDose) {
        stopSpeaking();
      }

      return;
    }

    const AudioCtor = window.AudioContext || window.webkitAudioContext;

    if (AudioCtor) {
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioCtor();
      }

      const audioContext = audioContextRef.current;

      if (audioContext.state === 'suspended') {
        audioContext.resume().catch(() => {});
      }

      if (audioContext.state === 'running') {
        createAlarmTone(audioContext);
      }

      alarmIntervalRef.current = window.setInterval(() => {
        if (audioContext.state === 'suspended') {
          audioContext.resume().catch(() => {});
        }

        if (audioContext.state === 'running') {
          createAlarmTone(audioContext);
        }
      }, 2500);
    }

    if (announcedAlarmRef.current !== activeDose.id) {
      speakText(buildReminderSpeech(activeDose, new Date()));
      sendDoseNotification(activeDose);
      announcedAlarmRef.current = activeDose.id;
    }

    return () => {
      if (alarmIntervalRef.current) {
        window.clearInterval(alarmIntervalRef.current);
        alarmIntervalRef.current = null;
      }
    };
  }, [dueDose?.id, dueDose?.isDue, dueDose?.alarmMuted]);

  useEffect(() => {
    return () => {
      if (alarmIntervalRef.current) {
        window.clearInterval(alarmIntervalRef.current);
      }

      stopSpeaking();

      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, []);

  const stopAlarmSound = () => {
    if (alarmIntervalRef.current) {
      window.clearInterval(alarmIntervalRef.current);
      alarmIntervalRef.current = null;
    }

    stopSpeaking();
  };

  const handleTake = () => {
    if (!selectedDose) return;

    stopAlarmSound();
    announcedAlarmRef.current = null;
    const currentIndex = todayPendingDoses.findIndex(
      (dose) => dose.id === selectedDose.id
    );
    const nextDose = todayPendingDoses[currentIndex + 1];

    onToggleDoseStatus(selectedDose.id, 'taken');
    setSelectedDoseId(nextDose?.id || null);
  };

  const handleSkip = () => {
    if (!selectedDose || !onRequestSkip) return;

    stopAlarmSound();
    announcedAlarmRef.current = null;
    onRequestSkip(selectedDose);
  };

  const handleMute = () => {
    if (!selectedDose || !onUpdateDose) return;

    stopAlarmSound();
    onUpdateDose(selectedDose.id, { alarmMuted: true });
  };

  const handleEnableAlarm = () => {
    if (!selectedDose || !onUpdateDose) return;

    onUpdateDose(selectedDose.id, { alarmMuted: false });
  };

  const handleSnooze = () => {
    if (!selectedDose || !onSnoozeDose) return;

    stopAlarmSound();
    announcedAlarmRef.current = null;
    onSnoozeDose(selectedDose.id, 10);
  };

  const handleListen = async () => {
    const doseToRead = selectedDose || nextFutureReminder;
    if (!doseToRead) return;

    const AudioCtor = window.AudioContext || window.webkitAudioContext;

    if (AudioCtor) {
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioCtor();
      }

      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume().catch(() => {});
      }
    }

    speakText(buildReminderSpeech(doseToRead, new Date()));
  };

  if (medications.length === 0) {
    return null;
  }

  if (!selectedDose) {
    const takenCount = activeTodayDoses.filter((dose) => dose.status === 'taken').length;
    const skippedCount = activeTodayDoses.filter((dose) => dose.status === 'skipped').length;
    const hasNoDosesToday = activeTodayDoses.length === 0;
    const allTaken =
      activeTodayDoses.length > 0 &&
      takenCount === activeTodayDoses.length;

    return (
      <section className="overflow-hidden rounded-3xl border border-custom bg-white shadow-sm">
        <div className="flex items-start gap-4 p-5 sm:p-7">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary-light text-primary-dark">
            {allTaken
              ? <Check className="h-7 w-7" strokeWidth={3} aria-hidden="true" />
              : <CalendarDays className="h-7 w-7" aria-hidden="true" />}
          </div>
          <div>
            <p className="text-sm font-extrabold uppercase tracking-wide text-primary">
              {allTaken ? 'Muito bem' : 'Agenda de hoje'}
            </p>
            <h2 className="mt-1 text-2xl font-black leading-tight text-main">
              {allTaken
                ? 'Você terminou as doses de hoje'
                : hasNoDosesToday
                  ? 'Hoje não há doses com horário marcado'
                  : 'Não há doses pendentes agora'}
            </h2>
            <p className="mt-2 text-base font-semibold leading-6 text-secondary-custom">
              {allTaken
                ? `${takenCount} de ${activeTodayDoses.length} doses registradas.`
                : skippedCount > 0
                  ? `${skippedCount} ${skippedCount === 1 ? 'dose foi marcada' : 'doses foram marcadas'} como não tomada${skippedCount === 1 ? '' : 's'}.`
                  : hasNoDosesToday
                    ? nextFutureReminder
                      ? 'O próximo horário está marcado para ' +
                        getCalendarLabel(nextFutureReminder.target, now).toLowerCase() +
                        ', às ' + formatClockTime(nextFutureReminder.target) + '.'
                      : asNeededMedications.length > 0
                        ? 'Seus remédios para usar quando precisar estão listados abaixo.'
                        : 'Seus próximos horários aparecerão aqui quando estiverem programados.'
                    : 'Não há outra dose pendente neste momento.'}
            </p>
          </div>
        </div>

        {nextFutureReminder && (
          <div className="flex flex-col gap-4 border-t border-custom bg-primary-light p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div className="min-w-0">
              <p className="text-sm font-extrabold uppercase tracking-wide text-primary-dark">
                Próximo horário
              </p>
              <p className="mt-1 text-xl font-black text-main">
                {getCalendarLabel(nextFutureReminder.target, now)}, às {formatClockTime(nextFutureReminder.target)}
              </p>
              <p className="mt-1 text-lg font-black text-main">
                  {nextFutureReminder.medicationNome}
              </p>
              <p className="text-base font-semibold text-secondary-custom">
                  {nextFutureReminder.dosagem}
              </p>
            </div>
            <button
              type="button"
              onClick={handleListen}
              className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl border-2 border-primary bg-white px-4 py-3 text-base font-black text-primary-dark transition hover:bg-white/80 focus:outline-none focus:ring-4 focus:ring-blue-200"
              aria-label={'Ouvir informações do próximo lembrete de ' + nextFutureReminder.medicationNome}
            >
              <Volume2 className="h-5 w-5" aria-hidden="true" />
              Ouvir horário
            </button>
          </div>
        )}

        {asNeededMedications.length > 0 && (
          <div className="border-t border-custom p-5 sm:p-7">
            <h3 className="text-lg font-black text-main">
              Remédios para usar quando precisar
            </h3>
            <p className="mt-1 text-base font-semibold text-secondary-custom">
              Siga a orientação recebida do profissional de saúde.
            </p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {asNeededMedications.map((medication) => (
                <li key={medication.id} className="rounded-2xl bg-surface-alt p-4">
                  <p className="text-base font-black text-main">{medication.nome}</p>
                  <p className="mt-1 text-sm font-semibold text-secondary-custom">
                    {medication.dosagem || 'Dose cadastrada'} · Quando precisar
                  </p>
                  {medication.condicaoUso && (
                    <p className="mt-1 text-sm font-semibold text-secondary-custom">
                      Orientação: {medication.condicaoUso}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    );
  }

  const selectedDoseIndex = todayPendingDoses.findIndex(
    (dose) => dose.id === selectedDose.id
  );
  const isShowingNearestDose = selectedDoseIndex === 0;
  const hasPreviousDose = selectedDoseIndex > 0;
  const hasNextDose = selectedDoseIndex >= 0 && selectedDoseIndex < todayPendingDoses.length - 1;

  const handlePreviousDose = () => {
    if (!hasPreviousDose) return;
    setSelectedDoseId(todayPendingDoses[selectedDoseIndex - 1].id);
  };

  const handleNextDose = () => {
    if (!hasNextDose) return;
    setSelectedDoseId(todayPendingDoses[selectedDoseIndex + 1].id);
  };

  const handleReturnToNearestDose = () => {
    if (!todayPendingDoses[0]) return;
    setSelectedDoseId(todayPendingDoses[0].id);
  };

  const alarmActive = selectedDose.isDue && !selectedDose.alarmMuted;
  const calendarLabel = getCalendarLabel(selectedDose.target, now);
  const targetDescription = getReminderDateDescription(selectedDose.target, now);
  const reminderColor = selectedDose.isDue
    ? 'bg-[#ed0011]'
    : 'bg-[#185df5]';

  const buttonAccentColor = selectedDose.isDue
    ? 'text-[#c4000e]'
    : 'text-[#185df5]';

  return (
    <section className="space-y-4">
      <div className={`overflow-hidden rounded-2xl sm:rounded-3xl text-white shadow-lg ${reminderColor}`}>
        <div className="p-4 sm:p-6">
          {/* Cabeçalho do card */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-lg bg-white/15 px-2.5 py-1 text-xs font-black uppercase tracking-wider text-white">
                  {selectedDose.isDue ? 'Está na hora' : 'Próximo remédio'}
                </span>
                <span className="text-xs sm:text-sm font-bold text-white/85">
                  {calendarLabel}
                </span>
              </div>
              <p className="mt-1.5 text-lg sm:text-xl font-black text-white">
                Alarme às {formatClockTime(selectedDose.target)}
              </p>
            </div>

            <button
              type="button"
              onClick={handleListen}
              className="flex min-h-10 sm:min-h-11 shrink-0 items-center gap-2 rounded-xl bg-white/15 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-white transition hover:bg-white/25 focus:outline-none focus:ring-2 focus:ring-white"
              aria-label={`Ouvir informações do lembrete de ${selectedDose.medicationNome}`}
            >
              <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
              <span>Ouvir</span>
            </button>
          </div>

          {/* Corpo principal: detalhes à esquerda, cronômetro à direita */}
          <div className="mt-4 grid gap-4 lg:mt-5 lg:grid-cols-12 lg:items-stretch lg:gap-5">
            <div className="flex min-w-0 flex-col justify-between gap-3 lg:col-span-7">
              <div>
                <h2
                  id="featured-dose-heading"
                  className="break-words text-2xl font-black leading-tight sm:text-3xl"
                >
                  {selectedDose.medicationNome}
                </h2>
                <p className="mt-1 text-base font-bold text-white/90 sm:text-lg">
                  {selectedDose.dosagem}
                  {selectedDose.concentracao ? ' · ' + selectedDose.concentracao : ''}
                </p>
                {selectedDose.orientacaoAlimentacao &&
                  selectedDose.orientacaoAlimentacao !== 'sem_orientacao' && (
                    <p className="mt-1.5 text-xs sm:text-sm font-bold text-white/85">
                      Orientação cadastrada: {
                        {
                          jejum: 'em jejum',
                          antes: 'antes da refeição',
                          durante: 'durante a refeição',
                          depois: 'depois da refeição',
                        }[selectedDose.orientacaoAlimentacao] || selectedDose.orientacaoAlimentacao
                      }
                    </p>
                  )}
              </div>

              <div className="space-y-2">
                {selectedDose.snoozedUntil && !selectedDose.isDue && (
                  <div className="rounded-xl bg-white/10 px-3.5 py-2">
                    <p className="text-xs sm:text-sm font-bold text-white/95">
                      Lembrete adiado para {formatClockTime(new Date(selectedDose.snoozedUntil))}.
                    </p>
                  </div>
                )}

                <div className="rounded-xl bg-white/10 px-3.5 py-2">
                  <p className="text-xs sm:text-sm font-bold text-white">
                    {selectedDose.isDue
                      ? alarmActive
                        ? 'O lembrete está ativo.'
                        : 'O som está silenciado. O lembrete continua pendente.'
                      : `O próximo alarme será às ${formatClockTime(selectedDose.target)}.`}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-center rounded-2xl bg-black/15 px-4 py-4 sm:px-5 lg:col-span-5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-white/80">
                {selectedDose.isDue ? 'Agora' : 'Tempo restante'}
              </p>
              <p className="mt-1 text-3xl font-black tabular-nums sm:text-4xl">
                {selectedDose.isDue
                  ? '00:00:00'
                  : formatCountdown(selectedDose.remainingMs)}
              </p>
              <p className="mt-2 text-xs sm:text-sm font-bold text-white/90">
                {selectedDose.isDue
                  ? `Horário do alarme: ${formatClockTime(selectedDose.target)}.`
                  : `${formatRemainingForUser(selectedDose.remainingMs)} · ${targetDescription}`}
              </p>
            </div>
          </div>

          {/* Navegação entre doses pendentes hoje */}
          {todayPendingDoses.length > 1 && (
            <div className="mt-4 flex flex-col gap-2.5 rounded-2xl bg-black/15 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center justify-between gap-3 sm:justify-start">
                <button
                  type="button"
                  onClick={handlePreviousDose}
                  disabled={!hasPreviousDose}
                  className="flex min-h-10 min-w-10 items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-white"
                  aria-label="Ver dose pendente anterior"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>

                <div className="min-w-0 text-center sm:text-left">
                  <p className="text-[11px] font-black uppercase tracking-wider text-white/80">
                    Doses pendentes hoje
                  </p>
                  <p className="text-xs sm:text-sm font-black text-white">
                    {selectedDoseIndex + 1} de {todayPendingDoses.length}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleNextDose}
                  disabled={!hasNextDose}
                  className={`flex min-h-10 min-w-10 items-center justify-center rounded-xl bg-white shadow-sm transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-white ${buttonAccentColor}`}
                  aria-label="Ver próxima dose pendente"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
                <div className="flex items-center gap-1.5">
                  {todayPendingDoses.map((dose, index) => (
                    <span
                      key={dose.id}
                      className={
                        'h-1.5 rounded-full transition-all ' +
                        (index === selectedDoseIndex ? 'w-6 bg-white' : 'w-1.5 bg-white/35')
                      }
                      aria-hidden="true"
                    />
                  ))}
                </div>

                {!isShowingNearestDose && (
                  <button
                    type="button"
                    onClick={handleReturnToNearestDose}
                    className="min-h-9 rounded-xl border border-white/30 bg-white/15 px-3 py-1.5 text-xs font-black text-white transition hover:bg-white/25 focus:outline-none focus:ring-2 focus:ring-white"
                  >
                    Voltar para a próxima dose
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Ações principais */}
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 sm:gap-3">
            <button
              type="button"
              onClick={handleTake}
              className={`flex min-h-13 sm:min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-base sm:text-lg font-black shadow-md transition active:scale-[0.99] focus:outline-none focus:ring-4 focus:ring-white/50 ${buttonAccentColor}`}
            >
              <Check className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={3} aria-hidden="true" />
              JÁ TOMEI
            </button>

            <button
              type="button"
              onClick={handleSkip}
              className="flex min-h-12 sm:min-h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-white/35 bg-white/10 px-4 py-3 text-sm sm:text-base font-black text-white transition hover:bg-white/15 focus:outline-none focus:ring-4 focus:ring-white"
            >
              <XCircle className="h-5 w-5" aria-hidden="true" />
              NÃO TOMEI
            </button>

            {selectedDose.isDue && (
              <div className="grid grid-cols-2 gap-2.5 sm:col-span-2 sm:gap-3">
                <button
                  type="button"
                  onClick={handleSnooze}
                  className="min-h-11 sm:min-h-12 rounded-2xl border-2 border-white/40 bg-white/10 px-3 py-2.5 text-xs sm:text-sm font-black text-white transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white"
                >
                  Adiar 10 min
                </button>

                {selectedDose.alarmMuted ? (
                  <button
                    type="button"
                    onClick={handleEnableAlarm}
                    className="flex min-h-11 sm:min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-white/40 bg-white/10 px-3 py-2.5 text-xs sm:text-sm font-black text-white transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    Ativar som
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleMute}
                    className="flex min-h-11 sm:min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-white/40 bg-white/10 px-3 py-2.5 text-xs sm:text-sm font-black text-white transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white"
                  >
                    <VolumeX className="h-4 w-4" aria-hidden="true" />
                    Silenciar
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}