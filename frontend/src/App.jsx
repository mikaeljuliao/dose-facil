'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import Navbar from './components/common/Navbar';
import BottomNav from './components/common/BottomNav';
import Toast from './components/common/Toast';
import Modal from './components/common/Modal';

import InicioView from './components/dashboard/InicioView';
import RemediosView from './components/remedios/RemediosView';
import SaudeView from './components/saude/SaudeView';
import AjudaView from './components/ajuda/AjudaView';

import MedicationDetailModal from './components/medicamentos/MedicationDetailModal';
import QuickReminderModal from './components/medicamentos/QuickReminderModal';
import EmergencyContactsView from './components/saude/EmergencyContactsView';
import AccountModal from './components/auth/AccountModal';

import {
  getStoredMedications,
  saveStoredMedications,
  getStoredTreatments,
  saveStoredTreatments,
  getStoredDoses,
  saveStoredDosesForDate,
  getStoredHistory,
  saveMedicationEvent,
  removeMedicationEvent,
} from './utils/storage';
import { getLocalDateString } from './utils/reminderEngine';
import {
  getNotificationPermission,
  registerServiceWorker,
  requestNotificationPermission,
} from './utils/notifications';
import { generateDosesForDate, isSameMedication } from './utils/businessLogic';
import {
  fetchAccountSession,
  fetchApiState,
  getLocalApiState,
  logoutAccount,
  saveApiState,
  setApiAuthenticated,
} from './utils/apiSync';

export default function App() {
  const [medications, setMedications] = useState([]);
  const [treatments, setTreatments] = useState([]);
  const [history, setHistory] = useState([]);
  const [doses, setDoses] = useState([]);
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateString());
  const [activeTab, setActiveTab] = useState('inicio');
  const [isLargeText, setIsLargeText] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [accountUser, setAccountUser] = useState(null);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [accountModalMode, setAccountModalMode] = useState('login');
  const [showAccountBanner, setShowAccountBanner] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState('unsupported');

  useEffect(() => {
    registerServiceWorker();
    setNotificationPermission(getNotificationPermission());
  }, []);

  const handleEnableNotifications = async () => {
    const result = await requestNotificationPermission();
    setNotificationPermission(result);
    if (result === 'granted') {
      showToast('Alertas ativados! Você será notificado nos horários das doses.', 'success');
    } else if (result === 'denied') {
      showToast('As notificações estão bloqueadas nas configurações do navegador.', 'info');
    }
  };

  const dismissAccountPrompt = () => {
    localStorage.setItem('dosefacil_account_prompt_seen', 'true');
    setShowAccountBanner(false);
  };

  const openAccountModal = (mode = 'login') => {
    dismissAccountPrompt();
    setAccountModalMode(mode);
    setIsAccountModalOpen(true);
  };

  const hasAnyStateData = (state) => [
    state?.medications,
    state?.treatments,
    state?.history,
    state?.healthMeasurements,
    state?.emergencyContacts,
    Object.values(state?.doses || {}).flat(),
  ].some((items) => Array.isArray(items) && items.length > 0);

  const applyRemoteState = useCallback((remote) => {
    localStorage.setItem('dosefacil_medications', JSON.stringify(remote.medications || []));
    localStorage.setItem('dosefacil_treatments', JSON.stringify(remote.treatments || []));
    localStorage.setItem('dosefacil_history', JSON.stringify(remote.history || []));
    localStorage.setItem('dosefacil_health_diary', JSON.stringify(remote.healthMeasurements || []));
    localStorage.setItem('dosefacil_emergency_contacts', JSON.stringify(remote.emergencyContacts || []));
    localStorage.setItem('dosefacil_doses', JSON.stringify(remote.doses || {}));
    setMedications(remote.medications || []);
    setTreatments(remote.treatments || []);
    setHistory(remote.history || []);
    setDoses(getStoredDoses(selectedDate));
  }, [selectedDate]);

  const handleAccountSuccess = async (user, mode) => {
    setApiAuthenticated(true);
    setAccountUser(user);
    const remote = await fetchApiState();
    const localState = getLocalApiState();

    if (hasAnyStateData(remote)) {
      applyRemoteState(remote);
    } else if (hasAnyStateData(localState)) {
      await saveApiState(localState);
      const updatedRemote = await fetchApiState();
      applyRemoteState(updatedRemote);
    } else {
      applyRemoteState(remote);
    }

    showToast(
      mode === 'register'
        ? `Conta criada com sucesso! Bem-vindo(a), ${user.name}.`
        : `Bem-vindo(a) de volta, ${user.name}!`,
      'success'
    );
  };

  const handleLogout = async () => {
    try {
      await logoutAccount();
      setApiAuthenticated(false);
      [
        'dosefacil_medications',
        'dosefacil_treatments',
        'dosefacil_history',
        'dosefacil_health_diary',
        'dosefacil_emergency_contacts',
        'dosefacil_doses',
      ].forEach((key) => localStorage.removeItem(key));
      setAccountUser(null);
      window.location.reload();
    } catch (error) {
      showToast(error.message, 'error');
    }
  };

  useEffect(() => {
    let cancelled = false;

    const initializeData = async () => {
      setMedications(getStoredMedications());
      setTreatments(getStoredTreatments());
      setHistory(getStoredHistory());

      try {
        const session = await fetchAccountSession();
        if (cancelled) return;

        if (!session.authenticated) {
          setApiAuthenticated(false);
          setAccountUser(null);
          if (!localStorage.getItem('dosefacil_account_prompt_seen')) {
            setShowAccountBanner(true);
          }
          return;
        }

        setApiAuthenticated(true);
        setAccountUser(session.user);

        const remote = await fetchApiState();
        if (cancelled) return;

        if (hasAnyStateData(remote)) {
          applyRemoteState(remote);
        } else {
          const localState = getLocalApiState();
          if (hasAnyStateData(localState)) {
            await saveApiState(localState);
          }
        }
      } catch (error) {
        console.error('Não foi possível sincronizar com a API:', error);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    initializeData();
    return () => {
      cancelled = true;
    };
  }, [applyRemoteState]);

  const futureDoses = useMemo(() => {
    const result = [];
    const baseDate = new Date(selectedDate + 'T12:00:00');

    for (let offset = 1; offset <= 6; offset += 1) {
      const date = new Date(baseDate);
      date.setDate(baseDate.getDate() + offset);
      result.push(...generateDosesForDate(treatments, getLocalDateString(date)));
    }

    return result;
  }, [treatments, selectedDate]);

  const [toast, setToast] = useState(null);
  const [isQuickReminderModalOpen, setIsQuickReminderModalOpen] = useState(false);
  const [isDetailMedOpen, setIsDetailMedOpen] = useState(false);
  const [selectedDetailMed, setSelectedDetailMed] = useState(null);
  const [deleteRequest, setDeleteRequest] = useState(null);
  const [skipRequest, setSkipRequest] = useState(null);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const today = getLocalDateString();
      setSelectedDate((currentDate) => currentDate === today ? currentDate : today);
    }, 30000);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    setDoses(getStoredDoses(selectedDate));
  }, [selectedDate, treatments]);

  useEffect(() => {
    if (isLoading || !accountUser) return;

    const timeoutId = window.setTimeout(() => {
      saveApiState(getLocalApiState()).catch((error) => {
        console.error('Não foi possível salvar no banco:', error);
      });
    }, 250);

    return () => window.clearTimeout(timeoutId);
  }, [medications, treatments, history, doses, isLoading, accountUser]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleOpenAddMedication = () => {
    setSelectedDetailMed(null);
    setIsQuickReminderModalOpen(true);
  };

  const handleQuickReminderSave = (treatmentData) => {
    const medConfig = treatmentData?.medicamentos?.[0];
    const medName = String(medConfig?.nome || 'Medicamento').trim();

    if (medConfig?.medicamentoId) {
      const existingMedication = medications.find(
        (medication) => String(medication.id) === String(medConfig.medicamentoId)
      );
      const existingTreatment = treatments.find((treatment) =>
        (treatment.medicamentos || []).some(
          (medication) => String(medication.medicamentoId) === String(medConfig.medicamentoId)
        )
      );

      if (existingMedication && existingTreatment) {
        const updatedMedication = {
          ...existingMedication,
          ...medConfig,
          id: existingMedication.id,
          medicamentoId: undefined,
        };
        delete updatedMedication.medicamentoId;

        const updatedTreatment = {
          ...existingTreatment,
          tipoUso: medConfig.tipoUso || existingTreatment.tipoUso || 'scheduled',
          dataFim: treatmentData.dataFim || '',
          finalidade: medConfig.finalidade || '',
          orientacaoAlimentacao: medConfig.orientacaoAlimentacao || 'sem_orientacao',
          observacoes: medConfig.observacoes || '',
          intervaloMinimoHoras: medConfig.intervaloMinimoHoras || null,
          limiteDosesDia: medConfig.limiteDosesDia || null,
          condicaoUso: medConfig.condicaoUso || '',
          intervaloHoras: medConfig.intervaloHoras || null,
          horarioInicial: medConfig.horarioInicial || '',
          dataInicio: existingTreatment.dataInicio || treatmentData.dataInicio,
          medicamentos: existingTreatment.medicamentos.map((medication) =>
            String(medication.medicamentoId) === String(medConfig.medicamentoId)
              ? { ...medConfig, medicamentoId: existingMedication.id }
              : medication
          ),
        };

        const updatedMedications = medications.map((medication) =>
          medication.id === existingMedication.id ? updatedMedication : medication
        );
        const updatedTreatments = treatments.map((treatment) =>
          treatment.id === existingTreatment.id ? updatedTreatment : treatment
        );

        setMedications(updatedMedications);
        saveStoredMedications(updatedMedications);
        setTreatments(updatedTreatments);
        saveStoredTreatments(updatedTreatments);

        const today = getLocalDateString();
        const refreshedDoses = getStoredDoses(today);
        setSelectedDate(today);
        setDoses(refreshedDoses);
        setIsQuickReminderModalOpen(false);
        setIsDetailMedOpen(false);
        setSelectedDetailMed(updatedMedication);
        setActiveTab('remedios');
        showToast(medName + ' atualizado. Os lembretes foram recalculados.', 'success');
        return;
      }
    }
    const existingMedication = medications.find(
      (medication) => isSameMedication(medication, medConfig)
    );
    const existingTreatment = treatments.find((treatment) =>
      (treatment.medicamentos || []).some(
        (medication) =>
          String(medication.medicamentoId || '') === String(existingMedication?.id || '') ||
          (!existingMedication?.id && isSameMedication(medication, medConfig))
      )
    );

    const incomingHorarios = Array.isArray(medConfig?.horarios) ? medConfig.horarios : [];
    const existingMedicationConfig = existingTreatment?.medicamentos?.find(
      (medication) =>
        String(medication.medicamentoId || '') === String(existingMedication?.id || '') ||
        (!existingMedication?.id && isSameMedication(medication, medConfig))
    );
    const existingHorarios = existingMedicationConfig?.horarios || [];
    const nextHorarios = [...new Set([...existingHorarios, ...incomingHorarios])].sort();
    const nextPrimeirosLembretesAt = {
      ...(existingMedicationConfig?.primeirosLembretesAt || {}),
    };

    Object.entries(medConfig?.primeirosLembretesAt || {}).forEach(([horario, value]) => {
      const currentValue = nextPrimeirosLembretesAt[horario];
      if (!currentValue || new Date(value).getTime() < new Date(currentValue).getTime()) {
        nextPrimeirosLembretesAt[horario] = value;
      }
    });

    const medicationId = existingMedication?.id || medConfig?.medicamentoId || 'med-' + Date.now();
    const treatmentId = existingTreatment?.id || treatmentData.id;
    const medRecord = {
      ...(existingMedication || {}),
      id: medicationId,
      nome: existingMedication?.nome || medName,
      principioAtivo: medConfig?.principioAtivo || existingMedication?.principioAtivo || '',
      apresentacao: medConfig?.apresentacao || existingMedication?.apresentacao || 'Medicamento',
      concentracao: medConfig?.concentracao || existingMedication?.concentracao || '',
      viaAdministracao: medConfig?.viaAdministracao || existingMedication?.viaAdministracao || '',
      unidadeDose: medConfig?.unidadeDose || existingMedication?.unidadeDose || 'unidade',
      quantidadePorDose: medConfig?.quantidadePorDose || existingMedication?.quantidadePorDose || 1,
      validade: medConfig?.validade || existingMedication?.validade || '',
      dataInicio: treatmentData?.dataInicio || existingMedication?.dataInicio || '',
      dataFim: treatmentData?.dataFim ?? existingMedication?.dataFim ?? '',
      finalidade: medConfig?.finalidade || existingMedication?.finalidade || treatmentData?.finalidade || '',
      orientacaoAlimentacao: medConfig?.orientacaoAlimentacao || existingMedication?.orientacaoAlimentacao || treatmentData?.orientacaoAlimentacao || 'sem_orientacao',
      observacoes: medConfig?.observacoes || existingMedication?.observacoes || treatmentData?.observacoes || '',
      intervaloMinimoHoras: medConfig?.intervaloMinimoHoras || existingMedication?.intervaloMinimoHoras || treatmentData?.intervaloMinimoHoras || null,
      limiteDosesDia: medConfig?.limiteDosesDia || existingMedication?.limiteDosesDia || treatmentData?.limiteDosesDia || null,
      condicaoUso: medConfig?.condicaoUso || existingMedication?.condicaoUso || treatmentData?.condicaoUso || '',
      intervaloHoras: medConfig?.intervaloHoras || existingMedication?.intervaloHoras || treatmentData?.intervaloHoras || null,
      horarioInicial: medConfig?.horarioInicial || existingMedication?.horarioInicial || treatmentData?.horarioInicial || '',
      horarios: nextHorarios,
      primeirosLembretesAt: nextPrimeirosLembretesAt,
      tipoUso: existingMedicationConfig?.tipoUso || medConfig?.tipoUso || existingMedication?.tipoUso || treatmentData?.tipoUso || 'scheduled',
      lembreteId: treatmentId,
    };

    const updatedTreatment = existingTreatment
      ? {
          ...existingTreatment,
          tipoUso: existingMedicationConfig?.tipoUso || medConfig?.tipoUso || existingTreatment.tipoUso || 'scheduled',
          dataFim: treatmentData?.dataFim ?? existingTreatment.dataFim ?? '',
          finalidade: medConfig?.finalidade || existingTreatment.finalidade || treatmentData?.finalidade || '',
          orientacaoAlimentacao: medConfig?.orientacaoAlimentacao || existingTreatment.orientacaoAlimentacao || treatmentData?.orientacaoAlimentacao || 'sem_orientacao',
          observacoes: medConfig?.observacoes || existingTreatment.observacoes || treatmentData?.observacoes || '',
          intervaloMinimoHoras: medConfig?.intervaloMinimoHoras || existingTreatment.intervaloMinimoHoras || treatmentData?.intervaloMinimoHoras || null,
          limiteDosesDia: medConfig?.limiteDosesDia || existingTreatment.limiteDosesDia || treatmentData?.limiteDosesDia || null,
          condicaoUso: medConfig?.condicaoUso || existingTreatment.condicaoUso || treatmentData?.condicaoUso || '',
          medicamentos: existingTreatment.medicamentos.map((medication) =>
            (String(medication.medicamentoId || '') === String(existingMedication?.id || '') || (!existingMedication?.id && isSameMedication(medication, medConfig)))
              ? {
                  ...medication,
                  medicamentoId: medicationId,
                  nome: existingMedication?.nome || medName,
                  principioAtivo: medConfig?.principioAtivo || medication.principioAtivo || '',
                  apresentacao: medConfig?.apresentacao || medication.apresentacao || 'Medicamento',
                  concentracao: medConfig?.concentracao || medication.concentracao || '',
                  viaAdministracao: medConfig?.viaAdministracao || medication.viaAdministracao || '',
                  unidadeDose: medConfig?.unidadeDose || medication.unidadeDose || 'unidade',
                  quantidadePorDose: medConfig?.quantidadePorDose || medication.quantidadePorDose || 1,
                  dosagem: String(medConfig?.quantidadePorDose || medication.quantidadePorDose || 1) + ' ' + (medConfig?.unidadeDose || medication.unidadeDose || 'unidade'),
                  horarios: nextHorarios,
                  primeirosLembretesAt: nextPrimeirosLembretesAt,
                  tipoUso: medConfig?.tipoUso || medication.tipoUso || 'scheduled',
                  orientacaoAlimentacao: medConfig?.orientacaoAlimentacao || medication.orientacaoAlimentacao || 'sem_orientacao',
                  finalidade: medConfig?.finalidade || medication.finalidade || '',
                  observacoes: medConfig?.observacoes || medication.observacoes || '',
                  intervaloMinimoHoras: medConfig?.intervaloMinimoHoras || medication.intervaloMinimoHoras || treatmentData?.intervaloMinimoHoras || null,
                  limiteDosesDia: medConfig?.limiteDosesDia || medication.limiteDosesDia || treatmentData?.limiteDosesDia || null,
                  condicaoUso: medConfig?.condicaoUso || medication.condicaoUso || treatmentData?.condicaoUso || '',
                  intervaloHoras: medConfig?.intervaloHoras || medication.intervaloHoras || treatmentData?.intervaloHoras || null,
                  horarioInicial: medConfig?.horarioInicial || medication.horarioInicial || treatmentData?.horarioInicial || '',
                  dataInicio: treatmentData?.dataInicio || medication.dataInicio || '',
                  dataFim: treatmentData?.dataFim ?? medication.dataFim ?? '',
                }
              : medication
          ),
        }
      : {
          ...treatmentData,
          id: treatmentId,
          medicamentos: treatmentData.medicamentos.map((medication, index) =>
            index === 0 ? { ...medication, medicamentoId: medicationId } : medication
          ),
        };

    const updatedMedications = [
      medRecord,
      ...medications.filter((medication) => medication.id !== medicationId),
    ];
    const updatedTreatments = [
      updatedTreatment,
      ...treatments.filter((treatment) => treatment.id !== treatmentId),
    ];

    setMedications(updatedMedications);
    saveStoredMedications(updatedMedications);
    setTreatments(updatedTreatments);
    saveStoredTreatments(updatedTreatments);

    const today = getLocalDateString();
    setSelectedDate(today);
    const nextDoses = getStoredDoses(today);
    setDoses(nextDoses);
    setIsQuickReminderModalOpen(false);
    setActiveTab('remedios');
    showToast(
      existingMedication
        ? medName + ' já estava cadastrado. Dados e horários atualizados.'
        : medName + ' cadastrado e lembrete configurado.',
      'success'
    );
  };
  const handleEndMedicationTreatment = (medication) => {
    if (!medication) return;

    setDeleteRequest({
      type: 'endTreatment',
      title: 'Encerrar lembretes',
      message: 'Deseja encerrar os lembretes de "' + medication.nome + '"? Os registros anteriores continuarão no histórico.',
      item: medication,
      onConfirm: () => {
        const today = getLocalDateString();
        const updatedTreatments = treatments.map((treatment) => {
          const belongsToMedication = (treatment.medicamentos || []).some(
            (item) => String(item.medicamentoId || '') === String(medication.id)
          );

          if (!belongsToMedication) return treatment;

          const remainingMedications = (treatment.medicamentos || []).filter(
            (item) => String(item.medicamentoId || '') !== String(medication.id)
          );

          if (remainingMedications.length === 0) {
            return {
              ...treatment,
              status: 'inactive',
              dataFim: today,
            };
          }

          return {
            ...treatment,
            medicamentos: remainingMedications,
          };
        });

        const updatedMedications = medications.map((item) =>
          String(item.id) === String(medication.id)
            ? { ...item, dataFim: today }
            : item
        );

        setMedications(updatedMedications);
        saveStoredMedications(updatedMedications);
        setTreatments(updatedTreatments);
        saveStoredTreatments(updatedTreatments);

        const refreshedDoses = getStoredDoses(today);
        setSelectedDate(today);
        setDoses(refreshedDoses);
        setIsDetailMedOpen(false);
        setDeleteRequest(null);

        showToast('Lembretes de ' + medication.nome + ' encerrados. O histórico foi preservado.', 'info');
      },
    });
  };

  const handleDeleteMedication = (medId) => {
    const med = medications.find((medication) => medication.id === medId);
    if (!med) return;

    setDeleteRequest({
      type: 'medication',
      title: 'Remover medicamento',
      message: 'Deseja remover "' + med.nome + '"?',
      item: med,
      onConfirm: () => {
        const updatedMedications = medications.filter((medication) => medication.id !== medId);
        const normalizedName = String(med.nome || '').trim().toLowerCase();
        const updatedTreatments = treatments
          .map((treatment) => {
            const remainingMedications = (treatment.medicamentos || []).filter((medication) => {
              const hasMedicationId = medication?.medicamentoId !== undefined && medication?.medicamentoId !== null;
              const matchesId = String(medication?.medicamentoId) === String(medId);
              const matchesName = String(medication?.nome || '').trim().toLowerCase() === normalizedName;

              return hasMedicationId ? !matchesId : !matchesName;
            });

            return remainingMedications.length > 0
              ? { ...treatment, medicamentos: remainingMedications }
              : null;
          })
          .filter(Boolean);

        setMedications(updatedMedications);
        saveStoredMedications(updatedMedications);
        setTreatments(updatedTreatments);
        saveStoredTreatments(updatedTreatments);

        const today = getLocalDateString();
        const refreshedDoses = getStoredDoses(today);
        setSelectedDate(today);
        setDoses(refreshedDoses);

        showToast('"' + med.nome + '" removido.', 'info');
        setDeleteRequest(null);
      },
    });
  };

  const handleRegisterAsNeededUse = (medication) => {
    if (!medication || medication.tipoUso !== 'as_needed') return;

    const now = new Date();
    const today = getLocalDateString(now);
    const todayUses = history.filter((entry) =>
      entry.medicationId &&
      String(entry.medicationId) === String(medication.id) &&
      entry.status === 'taken' &&
      getLocalDateString(new Date(entry.timestamp)) === today
    );

    const maxPerDay = Number(medication.limiteDosesDia) || 0;
    if (maxPerDay > 0 && todayUses.length >= maxPerDay) {
      showToast('O limite diário cadastrado para este remédio já foi atingido.', 'info');
      return;
    }

    const lastUse = history.find((entry) =>
      entry.medicationId &&
      String(entry.medicationId) === String(medication.id) &&
      entry.status === 'taken'
    );

    const minimumHours = Number(medication.intervaloMinimoHoras) || 0;
    if (minimumHours > 0 && lastUse?.timestamp) {
      const elapsedHours = (now.getTime() - new Date(lastUse.timestamp).getTime()) / 3600000;
      if (elapsedHours < minimumHours) {
        const remaining = Math.ceil(minimumHours - elapsedHours);
        showToast('Ainda faltam ' + remaining + ' hora' + (remaining === 1 ? '' : 's') + ' para o próximo uso permitido.', 'info');
        return;
      }
    }

    const newHistory = saveMedicationEvent({
      medicationId: medication.id,
      data: today,
      horario: now.toTimeString().slice(0, 5),
      scheduledAt: null,
      medicationNome: medication.nome,
      dosagem: medication.dosagem || String(medication.quantidadePorDose || 1) + ' ' + (medication.unidadeDose || 'unidade'),
      treatmentNome: 'Uso conforme necessidade',
      status: 'taken',
      observacao: 'Uso registrado manualmente pelo usuário.',
    });

    setHistory(newHistory);
    setIsDetailMedOpen(false);
    showToast('Uso de ' + medication.nome + ' registrado.', 'success');
  };

  const handleToggleDoseStatus = (doseId, newStatus, skipReason = '') => {
    const dose = doses.find((item) => item.id === doseId);
    if (!dose) return;

    const doseDate = dose.data || selectedDate;
    const dateDoses = doseDate === selectedDate ? doses : getStoredDoses(doseDate);
    const currentDose = dateDoses.find((item) => item.id === doseId);
    if (!currentDose) return;

    const isTaken = newStatus === 'taken';
    const previousStatus = currentDose.status;
    const recordedAt = new Date().toISOString();
    const updatedDoses = dateDoses.map((item) => {
      if (item.id !== doseId) return item;
      return {
        ...item,
        status: newStatus,
        takenAt: isTaken ? recordedAt : null,
        skipReason: newStatus === 'skipped' ? skipReason || null : null,
        snoozedUntil: null,
        alarmMuted: false,
      };
    });

    if (previousStatus !== newStatus) {
      if (isTaken || newStatus === 'skipped') {
        const newHist = saveMedicationEvent({
          doseId: currentDose.id,
          medicationId: currentDose.medicationId,
          data: currentDose.data,
          horario: currentDose.horario,
          scheduledAt: currentDose.scheduledAt,
          timestamp: recordedAt,
          takenAt: isTaken ? recordedAt : null,
          medicationNome: currentDose.medicationNome,
          dosagem: currentDose.dosagem,
          treatmentNome: currentDose.treatmentNome,
          status: newStatus,
          skipReason: newStatus === 'skipped' ? skipReason || null : null,
          observacao: isTaken
            ? 'Dose registrada pelo usuário.'
            : skipReason
              ? 'Dose não realizada pelo usuário. Motivo: ' + skipReason
              : 'Dose não realizada pelo usuário.',
        });
        setHistory(newHist);
      } else if (newStatus === 'pending') {
        setHistory(removeMedicationEvent(currentDose.id));
      }
    }

    saveStoredDosesForDate(doseDate, updatedDoses);
    if (doseDate === selectedDate) setDoses(updatedDoses);

    if (newStatus === 'taken') showToast('Dose registrada! ✓');
    if (newStatus === 'skipped') showToast('Dose não registrada.', 'info');
    if (newStatus === 'pending') showToast('Dose restaurada para pendente.', 'info');
  };

  const handleRequestSkip = (dose) => {
    if (!dose) return;
    setSkipRequest({ dose });
  };

  const handleConfirmSkip = (reason) => {
    if (!skipRequest?.dose) return;
    const doseId = skipRequest.dose.id;
    setSkipRequest(null);
    handleToggleDoseStatus(doseId, 'skipped', reason);
  };

  const handleUpdateDose = (doseId, changes) => {
    const dose = doses.find((item) => item.id === doseId);
    if (!dose) return;

    const updatedDoses = doses.map((item) =>
      item.id === doseId ? { ...item, ...changes } : item
    );
    setDoses(updatedDoses);
    saveStoredDosesForDate(selectedDate, updatedDoses);
  };

  const handleSnoozeDose = (doseId, minutes = 10) => {
    const snoozedUntil = new Date(Date.now() + minutes * 60000).toISOString();
    handleUpdateDose(doseId, { snoozedUntil, alarmMuted: false });
    showToast('Lembrete adiado por ' + minutes + ' minutos.', 'info');
  };

  const activeNavigationTab = activeTab === 'emergencia' ? 'saude' : activeTab;

  return (
    <div className={`app-shell min-h-dvh bg-app-bg text-slate-900 flex flex-col font-sans${isLargeText ? ' large-text-mode' : ''}`}>
      <a className="skip-link" href="#conteudo-principal">
        Pular para o conteúdo principal
      </a>
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onEmergency={() => setActiveTab('emergencia')}
        accountUser={accountUser}
        onAccount={openAccountModal}
        onLogout={handleLogout}
      />
      <main
        id="conteudo-principal"
        tabIndex={-1}
        className={`flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 pb-8 sm:pt-7 ${
          activeTab === 'saude' || activeTab === 'emergencia' ? 'health-theme' : ''
        }`}
      >
        <div className="mx-auto mb-5 flex max-w-6xl flex-wrap items-center justify-between gap-3">
          {accountUser ? (
            <div
              className="inline-flex min-h-12 items-center gap-2.5 rounded-[0.85rem] border border-emerald-200 bg-white px-3.5 py-2"
              aria-label="Conta conectada"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-black text-white">
                {String(accountUser.name || 'U').trim().charAt(0).toUpperCase()}
              </span>
              <span className="text-sm font-black text-slate-900">
                Olá, {accountUser.name}!
              </span>
              <span className="hidden text-xs font-semibold text-emerald-700 sm:inline">
                · Sincronizado
              </span>
            </div>
          ) : (
            <div />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {notificationPermission !== 'unsupported' && notificationPermission !== 'granted' && (
              <button
                type="button"
                onClick={handleEnableNotifications}
                className="inline-flex min-h-12 items-center gap-2 rounded-[0.85rem] border-2 border-custom bg-white px-3.5 py-2 text-sm font-extrabold text-primary-dark transition hover:bg-primary-light"
              >
                {notificationPermission === 'denied' ? (
                  <BellOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Bell className="h-4 w-4" aria-hidden="true" />
                )}
                {notificationPermission === 'denied' ? 'Alertas bloqueados' : 'Ativar alertas'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsLargeText((current) => !current)}
              aria-pressed={isLargeText}
              className="readability-toggle"
            >
              <span aria-hidden="true">A+</span>
              {isLargeText ? 'Texto normal' : 'Aumentar texto'}
            </button>
          </div>
        </div>
        {showAccountBanner && !accountUser && (
          <section className="mx-auto mb-5 flex max-w-6xl flex-col gap-4 rounded-2xl border border-blue-200 bg-blue-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5" aria-label="Salvar dados em uma conta">
            <div>
              <p className="text-base font-black text-blue-950">Quer guardar seus dados em uma conta?</p>
              <p className="mt-1 text-sm font-semibold leading-5 text-blue-800">
                Entre ou crie sua conta para sincronizar seus remédios em outros dispositivos, ou continue sem login e faça isso depois.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={() => openAccountModal('login')}
                className="min-h-12 rounded-xl bg-blue-700 px-4 text-sm font-black text-white transition-colors hover:bg-blue-800"
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => openAccountModal('register')}
                className="min-h-12 rounded-xl border-2 border-blue-300 bg-white px-4 text-sm font-black text-blue-900 transition-colors hover:bg-blue-100"
              >
                Criar conta
              </button>
              <button
                type="button"
                onClick={dismissAccountPrompt}
                className="min-h-12 rounded-xl px-4 text-sm font-black text-blue-800 transition-colors hover:bg-blue-100"
              >
                Continuar sem conta
              </button>
            </div>
          </section>
        )}
        {isLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center" role="status" aria-live="polite">
            <p className="text-lg font-bold text-slate-800">Carregando seus lembretes...</p>
          </div>
        ) : activeTab === 'inicio' ? (
          <InicioView
            doses={doses}
            futureDoses={futureDoses}
            medications={medications}
            history={history}
            onToggleDoseStatus={handleToggleDoseStatus}
            onRequestSkip={handleRequestSkip}
            onUpdateDose={handleUpdateDose}
            onSnoozeDose={handleSnoozeDose}
            onNavigate={setActiveTab}
            onOpenAddMedication={handleOpenAddMedication}
          />
        ) : activeTab === 'remedios' ? (
          <RemediosView
            medications={medications}
            history={history}
            onOpenAdd={handleOpenAddMedication}
            onDelete={handleDeleteMedication}
            onViewDetails={(medication) => {
              setSelectedDetailMed(medication);
              setIsDetailMedOpen(true);
            }}
          />
        ) : activeTab === 'saude' ? (
          <SaudeView />
        ) : activeTab === 'emergencia' ? (
          <EmergencyContactsView />
        ) : (
          <AjudaView />
        )}
      </main>
      <BottomNav activeTab={activeNavigationTab} setActiveTab={setActiveTab} />
      <Toast toast={toast} onClose={() => setToast(null)} />
      <MedicationDetailModal
        isOpen={isDetailMedOpen}
        onClose={() => setIsDetailMedOpen(false)}
        medication={selectedDetailMed}
        history={history}
        onEdit={(medication) => {
          setIsDetailMedOpen(false);
          setSelectedDetailMed(medication);
          setIsQuickReminderModalOpen(true);
        }}
        onOpenOfficialInfo={() => setActiveTab('saude')}
        onRegisterUse={handleRegisterAsNeededUse}
        onEndTreatment={handleEndMedicationTreatment}
      />
      <QuickReminderModal
        isOpen={isQuickReminderModalOpen}
        onClose={() => setIsQuickReminderModalOpen(false)}
        onSave={handleQuickReminderSave}
        existingMedications={medications}
        initialMedication={selectedDetailMed}
        isEditing={Boolean(selectedDetailMed && isQuickReminderModalOpen)}
      />
      {skipRequest && (
        <Modal
          isOpen={!!skipRequest}
          onClose={() => setSkipRequest(null)}
          title="Registrar dose não tomada"
        >
          <div className="space-y-5">
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-500">Dose</p>
              <p className="mt-1 text-lg font-black text-slate-900">
                {skipRequest.dose.medicationNome}
              </p>
              <p className="mt-1 text-sm font-bold text-slate-500">
                {skipRequest.dose.dosagem} · {skipRequest.dose.horario}
              </p>
            </div>

            <div>
              <p className="text-sm font-black text-slate-900">
                Quer registrar o motivo?
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-500">
                É opcional. O registro da dose continuará salvo mesmo sem motivo.
              </p>
              <div className="mt-3 grid gap-2">
                {['Esqueci', 'Decidi não tomar', 'Não estava disponível', 'Outro motivo'].map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => handleConfirmSkip(reason)}
                    className="min-h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-left text-sm font-black text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {reason}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => handleConfirmSkip('')}
                className="min-h-12 rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-sm font-black text-slate-700"
              >
                Registrar sem motivo
              </button>
              <button
                type="button"
                onClick={() => setSkipRequest(null)}
                className="min-h-12 rounded-xl bg-slate-900 px-4 py-3 text-sm font-black text-white"
              >
                Cancelar
              </button>
            </div>
          </div>
        </Modal>
      )}

      {deleteRequest && (
        <Modal
          isOpen={!!deleteRequest}
          onClose={() => setDeleteRequest(null)}
          title={deleteRequest.title}
        >
          <div className="space-y-5">
            <p className="text-sm text-slate-600">{deleteRequest.message}</p>
            <div className="flex gap-3 justify-end">
              <button type="button" onClick={() => setDeleteRequest(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700">Cancelar</button>
              <button type="button" onClick={deleteRequest.onConfirm} className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white">Remover</button>
            </div>
          </div>
        </Modal>
      )}
      <AccountModal
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        onSuccess={handleAccountSuccess}
        initialMode={accountModalMode}
      />
    </div>
  );
}