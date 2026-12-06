import { describe, expect, it } from 'vitest';
import {
  buildDailySummarySpeech,
  buildReminderSpeech,
  getReminderState,
  isDoseForActiveMedication,
  resolveNextScheduledAt,
  sortReminderStates,
} from './reminderEngine';

describe('reminderEngine', () => {
  it('calculates relative reminders from the exact current timestamp', () => {
    const now = new Date(2026, 8, 26, 12, 0, 30);
    const target = resolveNextScheduledAt('15', now);

    expect(target.getTime() - now.getTime()).toBe(15 * 60 * 1000);
    expect(target.getHours()).toBe(12);
    expect(target.getMinutes()).toBe(15);
    expect(target.getSeconds()).toBe(30);
  });

  it('calculates a two-hour reminder from the current timestamp', () => {
    const now = new Date(2026, 8, 26, 12, 0, 0);
    const target = resolveNextScheduledAt('120', now);

    expect(target.getHours()).toBe(14);
    expect(target.getMinutes()).toBe(0);
  });

  it('uses the same day for a future fixed time', () => {
    const now = new Date(2026, 8, 26, 12, 0, 0);
    const target = resolveNextScheduledAt('14:00', now);

    expect(target.getDate()).toBe(26);
    expect(target.getHours()).toBe(14);
  });


  it('keeps a fixed time in the current day when it is still the selected minute', () => {
    const now = new Date(2026, 8, 26, 14, 0, 30);
    const target = resolveNextScheduledAt('14:00', now);

    expect(target.getDate()).toBe(26);
    expect(target.getHours()).toBe(14);
    expect(target.getMinutes()).toBe(0);
  });

  it('moves a relative reminder across midnight using the real timestamp', () => {
    const now = new Date(2026, 8, 26, 23, 50, 0);
    const target = resolveNextScheduledAt('15', now);

    expect(target.getDate()).toBe(27);
    expect(target.getHours()).toBe(0);
    expect(target.getMinutes()).toBe(5);
  });

  it('recognizes doses belonging to active medications by id or name', () => {
    const medications = [
      { id: 'med-1', nome: 'Losartana' },
      { id: 'med-2', nome: 'Anlodipino' },
    ];

    expect(
      isDoseForActiveMedication(
        { medicationId: 'med-1', medicationNome: 'Losartana' },
        medications
      )
    ).toBe(true);

    expect(
      isDoseForActiveMedication(
        { medicationId: 'removed', medicationNome: 'Losartana' },
        medications
      )
    ).toBe(false);

    expect(
      isDoseForActiveMedication(
        { medicationNome: 'Losartana' },
        medications
      )
    ).toBe(true);

    expect(
      isDoseForActiveMedication(
        { medicationId: 'removed', medicationNome: 'Ibuprofeno' },
        medications
      )
    ).toBe(false);
  });


  it('does not count doses from another day in the daily summary', async () => {
    const { getDailyDoseSummary } = await import('./reminderEngine');

    const referenceDate = new Date(2026, 8, 26, 12, 0, 0);
    const medications = [{ id: 'm1', nome: 'Paracetamol' }];
    const doses = [
      {
        id: 'today-1',
        medicationId: 'm1',
        status: 'taken',
        scheduledAt: new Date(2026, 8, 26, 8, 0, 0).toISOString(),
      },
      {
        id: 'today-2',
        medicationId: 'm1',
        status: 'pending',
        scheduledAt: new Date(2026, 8, 26, 18, 0, 0).toISOString(),
      },
      {
        id: 'tomorrow-1',
        medicationId: 'm1',
        status: 'pending',
        scheduledAt: new Date(2026, 8, 27, 8, 0, 0).toISOString(),
      },
    ];

    expect(getDailyDoseSummary(doses, medications, referenceDate)).toEqual({
      total: 2,
      taken: 1,
      pending: 1,
      skipped: 0,
    });
  });

  it('speaks every active dose scheduled today with its current status', () => {
    const referenceDate = new Date(2026, 8, 26, 9, 0, 0);
    const medications = [
      { id: 'm1', nome: 'Losartana' },
      { id: 'm2', nome: 'Metformina' },
    ];
    const doses = [
      {
        id: 'taken',
        medicationId: 'm1',
        medicationNome: 'Losartana',
        status: 'taken',
        scheduledAt: new Date(2026, 8, 26, 8, 0, 0).toISOString(),
      },
      {
        id: 'pending',
        medicationId: 'm2',
        medicationNome: 'Metformina',
        status: 'pending',
        scheduledAt: new Date(2026, 8, 26, 18, 0, 0).toISOString(),
      },
      {
        id: 'tomorrow',
        medicationId: 'm1',
        medicationNome: 'Losartana',
        status: 'pending',
        scheduledAt: new Date(2026, 8, 27, 8, 0, 0).toISOString(),
      },
      {
        id: 'removed',
        medicationId: 'removed-medication',
        medicationNome: 'Remédio removido',
        status: 'pending',
        scheduledAt: new Date(2026, 8, 26, 12, 0, 0).toISOString(),
      },
    ];

    const speech = buildDailySummarySpeech(doses, medications, [], referenceDate);

    expect(speech).toContain('2 doses programadas');
    expect(speech).toContain('1 dose tomada, 1 dose pendente');
    expect(speech).toContain('Losartana, 08:00, já tomada');
    expect(speech).toContain('Metformina, 18:00, programada para mais tarde');
    expect(speech).not.toContain('Remédio removido');
    expect(speech).not.toContain('Amanhã');
  });

  it('announces the next dose and whether its alarm is active or muted', () => {
    const referenceDate = new Date(2026, 8, 26, 9, 0, 0);
    const medications = [{ id: 'm1', nome: 'Losartana' }];
    const dueDose = {
      id: 'due',
      medicationId: 'm1',
      medicationNome: 'Losartana',
      dosagem: '1 comprimido',
      status: 'pending',
      alarmMuted: false,
      scheduledAt: new Date(2026, 8, 26, 8, 0, 0).toISOString(),
    };

    const activeAlarmSpeech = buildDailySummarySpeech(
      [dueDose],
      medications,
      [],
      referenceDate
    );
    const mutedAlarmSpeech = buildDailySummarySpeech(
      [{ ...dueDose, alarmMuted: true }],
      medications,
      [],
      referenceDate
    );

    expect(activeAlarmSpeech).toContain(
      'A próxima dose pendente é Losartana, 1 comprimido, às 08:00. O horário chegou. O lembrete está ativo.'
    );
    expect(mutedAlarmSpeech).toContain(
      'O horário chegou. O som está silenciado, mas a dose continua pendente.'
    );
  });

  it('speaks the next upcoming reminder when there are no doses today', () => {
    const referenceDate = new Date(2026, 8, 26, 12, 0, 0);
    const medications = [{ id: 'm1', nome: 'Losartana' }];
    const futureDoses = [
      {
        id: 'tomorrow',
        medicationId: 'm1',
        medicationNome: 'Losartana',
        status: 'pending',
        scheduledAt: new Date(2026, 8, 27, 8, 0, 0).toISOString(),
      },
    ];

    expect(
      buildDailySummarySpeech([], medications, futureDoses, referenceDate)
    ).toContain('O próximo lembrete é Losartana, Amanhã, às 08:00');
    expect(buildDailySummarySpeech([], [], [], referenceDate)).toContain(
      'Ainda não há remédios cadastrados'
    );
  });

  it('keeps total, taken and pending counts from the same active dose set', async () => {
    const { getDailyDoseSummary } = await import('./reminderEngine');

    const medications = [{ id: 'm1', nome: 'Paracetamol' }];
    const doses = [
      { id: 'd1', medicationId: 'm1', status: 'taken' },
      { id: 'd2', medicationId: 'm1', status: 'taken' },
      { id: 'd3', medicationId: 'm1', status: 'pending' },
      { id: 'orphan', medicationId: 'removed', status: 'pending' },
    ];

    expect(getDailyDoseSummary(doses, medications)).toEqual({
      total: 3,
      taken: 2,
      pending: 1,
      skipped: 0,
    });
  });

  it('keeps a selected evening time on the same day', () => {
    const now = new Date(2026, 8, 26, 14, 35, 20);
    const target = resolveNextScheduledAt('18:45', now);

    expect(target.getDate()).toBe(26);
    expect(target.getHours()).toBe(18);
    expect(target.getMinutes()).toBe(45);
  });

  it('moves a fixed time that already passed to the next day', () => {
    const now = new Date(2026, 8, 26, 14, 0, 30);
    const target = resolveNextScheduledAt('08:00', now);

    expect(target.getDate()).toBe(27);
    expect(target.getHours()).toBe(8);
    expect(target.getMinutes()).toBe(0);
  });

  it('does not mark a future reminder as due', () => {
    const now = new Date(2026, 8, 26, 13, 59, 59);
    const dose = {
      medicationNome: 'Ibuprofeno',
      dosagem: '1 comprimido',
      scheduledAt: new Date(2026, 8, 26, 14, 0, 0).toISOString(),
    };

    expect(getReminderState(dose, now).isDue).toBe(false);
  });

  it('marks the reminder due exactly at its target', () => {
    const now = new Date(2026, 8, 26, 14, 0, 0);
    const dose = {
      medicationNome: 'Ibuprofeno',
      dosagem: '1 comprimido',
      scheduledAt: now.toISOString(),
    };

    expect(getReminderState(dose, now).isDue).toBe(true);
  });

  it('moves the same dose when snoozed instead of creating another dose', () => {
    const now = new Date(2026, 8, 26, 15, 0, 0);
    const dose = {
      id: 'dose-1',
      medicationId: 'med-1',
      medicationNome: 'Paracetamol',
      scheduledAt: new Date(2026, 8, 26, 15, 0, 0).toISOString(),
      snoozedUntil: new Date(2026, 8, 26, 15, 10, 0).toISOString(),
      status: 'pending',
    };

    const state = getReminderState(dose, now);

    expect(state.id).toBe('dose-1');
    expect(state.target.toISOString()).toBe(dose.snoozedUntil);
    expect(state.isDue).toBe(false);
  });

  it('keeps the nearest reminder first', () => {
    const now = new Date(2026, 8, 26, 12, 0, 0);
    const doses = [
      {
        id: 'late',
        medicationNome: 'Paracetamol',
        scheduledAt: new Date(2026, 8, 26, 13, 0, 0).toISOString(),
        status: 'pending',
      },
      {
        id: 'near',
        medicationNome: 'Ibuprofeno',
        scheduledAt: new Date(2026, 8, 26, 12, 15, 0).toISOString(),
        status: 'pending',
      },
    ].map((dose) => getReminderState(dose, now));

    expect(sortReminderStates(doses)[0].id).toBe('near');
  });

  it('speaks future reminders as future reminders', () => {
    const now = new Date(2026, 8, 26, 12, 0, 0);
    const dose = {
      medicationNome: 'Ibuprofeno',
      dosagem: '1 comprimido',
      scheduledAt: new Date(2026, 8, 26, 14, 0, 0).toISOString(),
    };

    const speech = buildReminderSpeech(dose, now);

    expect(speech).toContain('marcado para hoje');
    expect(speech).toContain('Faltam 2 horas');
    expect(speech).not.toContain('Está na hora');
  });

  it('speaks due reminders as immediate actions', () => {
    const now = new Date(2026, 8, 26, 14, 0, 0);
    const dose = {
      medicationNome: 'Ibuprofeno',
      dosagem: '1 comprimido',
      scheduledAt: now.toISOString(),
    };

    const speech = buildReminderSpeech(dose, now);

    expect(speech).toContain('Está na hora');
    expect(speech).toContain('Ibuprofeno');
  });
});
