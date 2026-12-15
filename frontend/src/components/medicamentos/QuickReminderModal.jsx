import React, { useMemo, useState } from 'react';
import { Check, Clock3, Minus, Pill, Plus, Search, ChevronDown, ChevronUp } from 'lucide-react';
import Modal from '../common/Modal';
import { buildMedicationTreatment, isSameMedication } from '../../utils/businessLogic';
import { formatClockTime, getCalendarLabel, resolveNextScheduledAt } from '../../utils/reminderEngine';

const PRESENTATIONS = [
  ['Comprimido', 'comprimido'],
  ['Cápsula', 'cápsula'],
  ['Gotas', 'gota'],
  ['Líquido', 'mL'],
  ['Spray', 'jato'],
  ['Inalador', 'inalação'],
  ['Creme ou pomada', 'aplicação'],
  ['Outro', 'unidade'],
];

const UNITS_BY_PRESENTATION = {
  Comprimido: ['comprimido'],
  Cápsula: ['cápsula'],
  Gotas: ['gota'],
  Líquido: ['mL'],
  Spray: ['jato'],
  Inalador: ['inalação'],
  'Creme ou pomada': ['aplicação'],
  Outro: ['unidade'],
};

const MEAL_OPTIONS = [
  ['sem_orientacao', 'Sem orientação'],
  ['jejum', 'Em jejum'],
  ['antes', 'Antes da refeição'],
  ['durante', 'Durante a refeição'],
  ['depois', 'Depois da refeição'],
];

const ROUTES = ['Oral', 'Tópica', 'Nasal', 'Inalatória', 'Ocular', 'Auricular', 'Outra'];
const STEP_TITLES = [
  'Nome do remédio',
  'Forma e dose',
  'Horários do lembrete',
  'Confira o cadastro',
];

function formatDose(quantity, unit) {
  return String(quantity) + ' ' + unit;
}

export default function QuickReminderModal({
  isOpen,
  onClose,
  onSave,
  existingMedications = [],
  initialMedication = null,
  isEditing = false,
}) {
  const [nome, setNome] = useState('');
  const [apresentacao, setApresentacao] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [unidadeDose, setUnidadeDose] = useState('');
  const [tipoUso, setTipoUso] = useState('');
  const [horarios, setHorarios] = useState(['']);
  const [intervaloHoras, setIntervaloHoras] = useState('');
  const [horarioInicial, setHorarioInicial] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [orientacaoAlimentacao, setOrientacaoAlimentacao] = useState('sem_orientacao');
  const [principioAtivo, setPrincipioAtivo] = useState('');
  const [concentracao, setConcentracao] = useState('');
  const [viaAdministracao, setViaAdministracao] = useState('');
  const [finalidade, setFinalidade] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [intervaloMinimoHoras, setIntervaloMinimoHoras] = useState('');
  const [limiteDosesDia, setLimiteDosesDia] = useState('');
  const [condicaoUso, setCondicaoUso] = useState('');
  const [validade, setValidade] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [step, setStep] = useState(1);

  const suggestions = useMemo(() => {
    return (existingMedications || [])
      .map((medication) => ({
        nome: String(medication?.nome || '').trim(),
        categoria: 'Meus remédios',
        isExisting: true,
        medication,
      }))
      .filter((item) => item.nome);
  }, [existingMedications]);

  const filteredSuggestions = useMemo(() => {
    const term = nome.trim().toLowerCase();
    if (!term) return [];

    return suggestions
      .filter((item) => item.nome.toLowerCase().includes(term))
      .sort((first, second) => {
        const firstName = first.nome.toLowerCase();
        const secondName = second.nome.toLowerCase();
        const firstStartsWithTerm = firstName.startsWith(term);
        const secondStartsWithTerm = secondName.startsWith(term);

        if (firstStartsWithTerm !== secondStartsWithTerm) {
          return firstStartsWithTerm ? -1 : 1;
        }

        return firstName.localeCompare(secondName, 'pt-BR');
      })
      .slice(0, 8);
  }, [nome, suggestions]);

  const reset = () => {
    setStep(1);
    setNome('');
    setApresentacao('');
    setQuantidade('');
    setUnidadeDose('');
    setTipoUso('');
    setHorarios(['']);
    setIntervaloHoras('');
    setHorarioInicial('');
    setDataFim('');
    setOrientacaoAlimentacao('sem_orientacao');
    setPrincipioAtivo('');
    setConcentracao('');
    setViaAdministracao('');
    setFinalidade('');
    setObservacoes('');
    setIntervaloMinimoHoras('');
    setLimiteDosesDia('');
    setCondicaoUso('');
    setValidade('');
    setShowDetails(false);
  };

  React.useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    if (initialMedication) handleSuggestionSelect({ nome: initialMedication.nome, medication: initialMedication });
    if (!initialMedication) reset();
  }, [isOpen, initialMedication]);

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSuggestionSelect = (item) => {
    setNome(item.nome);
    if (!item.medication) return;

    const medication = item.medication;
    setApresentacao(medication.apresentacao || '');
    setQuantidade(medication.quantidadePorDose || '');
    setUnidadeDose(medication.unidadeDose || '');
    setTipoUso(medication.tipoUso || '');
    setOrientacaoAlimentacao(medication.orientacaoAlimentacao || 'sem_orientacao');
    setPrincipioAtivo(medication.principioAtivo || '');
    setConcentracao(medication.concentracao || '');
    setViaAdministracao(medication.viaAdministracao || '');
    setFinalidade(medication.finalidade || '');
    setObservacoes(medication.observacoes || '');
    setValidade(medication.validade || '');
    setDataFim(medication.dataFim || '');
    setIntervaloMinimoHoras(medication.intervaloMinimoHoras || '');
    setLimiteDosesDia(medication.limiteDosesDia || '');
    setCondicaoUso(medication.condicaoUso || '');
    setIntervaloHoras(medication.intervaloHoras || '');
    setHorarioInicial(medication.horarioInicial || medication.horarios?.[0] || '');
    setHorarios(Array.isArray(medication.horarios) && medication.horarios.length ? medication.horarios : ['']);
  };

  const handlePresentationChange = (value) => {
    setApresentacao(value);
    setUnidadeDose(UNITS_BY_PRESENTATION[value]?.[0] || 'unidade');
    const defaultRoutes = {
      Comprimido: 'Oral',
      Cápsula: 'Oral',
      Gotas: 'Oral',
      Líquido: 'Oral',
      Spray: 'Nasal',
      Inalador: 'Inalatória',
      'Creme ou pomada': 'Tópica',
      Outro: 'Outra',
    };
    setViaAdministracao(defaultRoutes[value] || 'Oral');
  };

  const updateHorario = (index, value) => {
    setHorarios((current) => current.map((horario, horarioIndex) => horarioIndex === index ? value : horario));
  };

  const addHorario = () => {
    if (horarios.length >= 4 || !horarios[horarios.length - 1]) return;
    setHorarios((current) => [...current, '']);
  };

  const removeHorario = (index) => {
    if (horarios.length <= 1) return;
    setHorarios((current) => current.filter((_, horarioIndex) => horarioIndex !== index));
  };

  const selectedSchedule = horarios[0];
  const previewTarget = tipoUso === 'scheduled' && selectedSchedule
    ? resolveNextScheduledAt(selectedSchedule, new Date())
    : null;

  const isExistingMedication = !isEditing && existingMedications.some((medication) =>
    isSameMedication(medication, {
      nome,
      apresentacao,
      concentracao,
      viaAdministracao,
      principioAtivo,
    })
  );

  const isIntervalValid =
    Number.isInteger(Number(intervaloHoras)) &&
    Number(intervaloHoras) >= 1 &&
    Number(intervaloHoras) <= 24;
  const areAsNeededLimitsValid =
    Number.isInteger(Number(intervaloMinimoHoras)) &&
    Number(intervaloMinimoHoras) > 0 &&
    Number.isInteger(Number(limiteDosesDia)) &&
    Number(limiteDosesDia) > 0;
  const areScheduledTimesValid = horarios.length > 0 && horarios.every(Boolean);
  const isReady = Boolean(
    nome.trim() &&
      apresentacao &&
      unidadeDose &&
      viaAdministracao &&
      Number.isFinite(Number(quantidade)) &&
      Number(quantidade) > 0 &&
      ((tipoUso === 'scheduled' && areScheduledTimesValid) ||
        (tipoUso === 'interval' && isIntervalValid && horarioInicial) ||
        (tipoUso === 'as_needed' && areAsNeededLimitsValid && condicaoUso.trim()))
  );
  const isStepReady = step === 1
    ? Boolean(nome.trim())
    : step === 2
      ? Boolean(
          apresentacao &&
          unidadeDose &&
          viaAdministracao &&
          Number.isFinite(Number(quantidade)) &&
          Number(quantidade) > 0
        )
      : step === 3
        ? Boolean(
            (tipoUso === 'scheduled' && areScheduledTimesValid) ||
            (tipoUso === 'interval' && isIntervalValid && horarioInicial) ||
            (tipoUso === 'as_needed' && areAsNeededLimitsValid && condicaoUso.trim())
          )
        : isReady;

  const handleSave = () => {
    if (!isReady) return;
    const treatment = buildMedicationTreatment({
      nome,
      apresentacao,
      quantidadePorDose: quantidade,
      unidadeDose,
      tipoUso,
      horarios,
      dataFim: tipoUso === 'as_needed' ? '' : dataFim,
      orientacaoAlimentacao,
      principioAtivo,
      concentracao,
      viaAdministracao,
      finalidade,
      observacoes,
      intervaloMinimoHoras,
      limiteDosesDia,
      condicaoUso,
      validade,
      intervaloHoras,
      horarioInicial,
      medicamentoId: initialMedication?.id,
      preservePrimeiroLembreteAt: isEditing && tipoUso === 'interval' ? initialMedication?.primeiroLembreteAt : null,
    });
    onSave(treatment);
    reset();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={isEditing ? "Editar remédio" : "Adicionar remédio"}>
      <div className="space-y-5">
        <div>
          <p className="text-sm font-black text-blue-800" aria-live="polite">
            Etapa {step} de 4: {STEP_TITLES[step - 1]}
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <div
              className="h-full rounded-full bg-blue-700 transition-[width]"
              style={{ width: `${(step / STEP_TITLES.length) * 100}%` }}
            />
          </div>
        </div>
        {step === 1 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="mb-4">
            <p className="text-xs font-black uppercase tracking-wider text-blue-600">Nome do remédio</p>
            <label htmlFor="nome-remedio" className="mt-1 block text-lg font-black text-slate-900">
            Qual remédio você quer cadastrar?
            </label>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input id="nome-remedio" type="text" value={nome} onChange={(event) => setNome(event.target.value)} placeholder="Digite o nome do remédio" autoFocus className="min-h-14 w-full rounded-2xl border-2 border-slate-200 bg-slate-50 pl-12 pr-4 text-lg font-bold text-slate-900 outline-none focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-100" />
          </div>
          <p className="mt-2 text-sm font-semibold leading-5 text-slate-600">
            Copie o nome da embalagem ou receita. O DoseFácil não escolhe nem recomenda remédios.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {filteredSuggestions.map((item, index) => {
              const selected = nome.trim().toLowerCase() === item.nome.toLowerCase();
              return (
                <button key={`${item.nome}-${item.medication?.id ?? index}`} type="button" onClick={() => handleSuggestionSelect(item)} className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 px-3 py-2 text-left ${selected ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'}`} aria-pressed={selected}>
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${selected ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}`}>
                    {selected ? <Check className="h-5 w-5" strokeWidth={3} /> : <Pill className="h-5 w-5" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-black">{item.nome}</span>
                    <span className="block truncate text-xs font-semibold text-slate-400">{item.categoria}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
        )}

        {step === 2 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-black uppercase tracking-wider text-blue-600">Forma e dose</p>
          <p className="mt-1 mb-4 text-lg font-black text-slate-900">Como você usa este remédio?</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PRESENTATIONS.map(([label]) => (
              <button key={label} type="button" onClick={() => handlePresentationChange(label)} className={`min-h-14 rounded-2xl border-2 px-3 text-sm font-black ${apresentacao === label ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`} aria-pressed={apresentacao === label}>{label}</button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="quantidade-dose" className="mb-2 block text-sm font-black text-slate-700">Quantidade por vez</label>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setQuantidade((value) => value === '' ? '' : Math.max(0.5, Number((Number(value) - 0.5).toFixed(1))))} disabled={!quantidade} aria-label="Diminuir quantidade" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-slate-200 bg-white text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"><Minus className="h-5 w-5" aria-hidden="true" /></button>
                <input id="quantidade-dose" type="number" min="0.5" step="0.5" value={quantidade} onChange={(event) => setQuantidade(event.target.value)} placeholder="Ex.: 1" className="min-h-12 w-full rounded-xl border-2 border-slate-200 bg-slate-50 px-3 text-center text-xl font-black text-slate-900 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
                <button type="button" onClick={() => setQuantidade((value) => Number((Number(value) + 0.5).toFixed(1)))} aria-label="Aumentar quantidade" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white"><Plus className="h-5 w-5" aria-hidden="true" /></button>
              </div>
            </div>
            <div>
              <label htmlFor="unidade-dose" className="mb-2 block text-sm font-black text-slate-700">Unidade</label>
              <select id="unidade-dose" value={unidadeDose} onChange={(event) => setUnidadeDose(event.target.value)} disabled={!apresentacao} className="min-h-12 w-full rounded-xl border-2 border-slate-200 bg-slate-50 px-3 text-base font-black text-slate-900 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:text-slate-400">
                <option value="" disabled>Escolha a forma primeiro</option>
                {(UNITS_BY_PRESENTATION[apresentacao] || []).map((unit) => <option key={unit} value={unit}>{unit}</option>)}
              </select>
            </div>
          </div>
          <p className="mt-2 text-sm font-semibold text-slate-500">Confira a quantidade e a unidade na sua receita ou embalagem.</p>
        </section>
        )}

        {step === 3 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-black uppercase tracking-wider text-blue-600">Horários do lembrete</p>
          <p className="mt-1 mb-4 text-lg font-black text-slate-900">Quando deve tocar o lembrete?</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button type="button" onClick={() => setTipoUso('scheduled')} className={tipoUso === 'scheduled' ? 'min-h-16 rounded-2xl border-2 border-blue-600 bg-blue-50 px-4 text-left' : 'min-h-16 rounded-2xl border-2 border-slate-200 bg-white px-4 text-left'} aria-pressed={tipoUso === 'scheduled'}>
              <span className="block text-base font-black text-slate-900">Horários fixos</span>
              <span className="mt-1 block text-xs font-semibold text-slate-500">Ex.: 08:00 e 20:00</span>
            </button>
            <button type="button" onClick={() => setTipoUso('interval')} className={tipoUso === 'interval' ? 'min-h-16 rounded-2xl border-2 border-blue-600 bg-blue-50 px-4 text-left' : 'min-h-16 rounded-2xl border-2 border-slate-200 bg-white px-4 text-left'} aria-pressed={tipoUso === 'interval'}>
              <span className="block text-base font-black text-slate-900">A cada intervalo</span>
              <span className="mt-1 block text-xs font-semibold text-slate-500">Ex.: a cada 8 horas</span>
            </button>
            <button type="button" onClick={() => setTipoUso('as_needed')} className={tipoUso === 'as_needed' ? 'min-h-16 rounded-2xl border-2 border-blue-600 bg-blue-50 px-4 text-left' : 'min-h-16 rounded-2xl border-2 border-slate-200 bg-white px-4 text-left'} aria-pressed={tipoUso === 'as_needed'}>
              <span className="block text-base font-black text-slate-900">Quando precisar</span>
              <span className="mt-1 block text-xs font-semibold text-slate-500">Sem alarme fixo</span>
            </button>
          </div>
          <p className="mt-3 text-sm font-semibold leading-5 text-slate-600">
            Escolha a opção que corresponde à orientação recebida. O aplicativo não define dose nem horário.
          </p>
  
        {tipoUso === 'interval' && (
          <div className="mt-4 space-y-4 rounded-2xl border-2 border-blue-100 bg-blue-50/60 p-4 sm:p-5">
            <div>
              <p className="text-base font-black text-slate-900">Intervalo do lembrete</p>
              <p className="mt-1 text-sm font-semibold text-slate-500">Use quando a orientação indicar um intervalo, como a cada 6 ou 8 horas.</p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="intervalo-horas" className="mb-2 block text-sm font-black text-slate-700">A cada quantas horas?</label>
                <input id="intervalo-horas" type="number" min="1" max="24" step="1" value={intervaloHoras} onChange={(event) => setIntervaloHoras(event.target.value)} placeholder="Ex.: 8" className="min-h-13 w-full rounded-xl border-2 border-slate-200 bg-white px-3 text-center text-xl font-black outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
              </div>
              <div>
                <label htmlFor="horario-inicial" className="mb-2 block text-sm font-black text-slate-700">Primeiro horário</label>
                <input id="horario-inicial" type="time" value={horarioInicial} onChange={(event) => setHorarioInicial(event.target.value)} className="min-h-13 w-full rounded-xl border-2 border-slate-200 bg-white px-3 text-xl font-black outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
              </div>
            </div>
            <p className="text-xs font-semibold text-slate-500">Exemplo: 06:00 a cada 8 horas → 06:00, 14:00 e 22:00.</p>
          </div>
        )}

        {tipoUso === 'scheduled' && (
          <div className="mt-4 rounded-2xl border-2 border-blue-100 bg-blue-50/60 p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-base font-black text-slate-900">Horários dos lembretes</p>
                <p className="mt-1 text-sm font-semibold text-slate-500">Escolha os horários conforme a orientação que você recebeu.</p>
              </div>
              {horarios.length < 4 && <button type="button" onClick={addHorario} disabled={!horarios[horarios.length - 1]} className="min-h-11 w-full shrink-0 rounded-xl bg-white px-3 text-sm font-black text-blue-700 shadow-sm disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto">Adicionar horário</button>}
            </div>
            <div className="mt-4 space-y-3">
              {horarios.map((horario, index) => (
                <div key={index} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-center gap-2">
                  <Clock3 className="h-5 w-5 shrink-0 text-blue-600" />
                  <input type="time" value={horario} onChange={(event) => updateHorario(index, event.target.value)} className="min-h-13 flex-1 rounded-xl border-2 border-blue-100 bg-white px-4 text-xl font-black text-slate-900 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" aria-label={'Horário ' + (index + 1)} />
                  </div>
                  {horarios.length > 1 && <button type="button" onClick={() => removeHorario(index)} className="min-h-11 rounded-xl px-3 text-sm font-black text-red-600 sm:shrink-0">Remover</button>}
                </div>
              ))}
            </div>
            {previewTarget && <div className="mt-4 rounded-xl bg-white px-4 py-3">
              <p className="text-xs font-black uppercase tracking-wider text-blue-500">Primeiro lembrete</p>
              <p className="mt-1 text-lg font-black text-blue-800">{getCalendarLabel(previewTarget, new Date())}, às {formatClockTime(previewTarget)}</p>
            </div>}
          </div>
        )}

        {tipoUso === 'as_needed' && (
          <div className="mt-4 space-y-4 rounded-2xl border-2 border-amber-100 bg-amber-50 p-4 sm:p-5">
            <div>
              <p className="text-base font-black text-amber-900">Uso conforme necessidade</p>
              <p className="mt-1 text-sm font-semibold leading-5 text-amber-800">
                Não haverá alarme fixo. Para registrar este tipo de uso com segurança, informe os limites que constam na sua orientação profissional.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="intervalo-minimo" className="mb-2 block text-sm font-black text-slate-700">Intervalo mínimo (horas)</label>
                <input id="intervalo-minimo" type="number" min="1" step="1" value={intervaloMinimoHoras} onChange={(event) => setIntervaloMinimoHoras(event.target.value)} placeholder="Ex.: 6" className="min-h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-3 text-center text-lg font-black outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
              </div>
              <div>
                <label htmlFor="limite-doses" className="mb-2 block text-sm font-black text-slate-700">Máximo por dia</label>
                <input id="limite-doses" type="number" min="1" step="1" value={limiteDosesDia} onChange={(event) => setLimiteDosesDia(event.target.value)} placeholder="Ex.: 4" className="min-h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-3 text-center text-lg font-black outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
              </div>
            </div>
            <div>
              <label htmlFor="condicao-uso" className="mb-2 block text-sm font-black text-slate-700">Quando usar?</label>
              <input id="condicao-uso" value={condicaoUso} onChange={(event) => setCondicaoUso(event.target.value)} placeholder="Ex.: se estiver com dor" className="min-h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-3 font-semibold outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
            </div>
          </div>
        )}

        {(tipoUso === 'scheduled' || tipoUso === 'interval') && (
          <div className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <label htmlFor="data-fim" className="block text-base font-black text-slate-900">
              Data para encerrar os lembretes <span className="font-semibold text-slate-500">(opcional)</span>
            </label>
            <input
              id="data-fim"
              type="date"
              value={dataFim}
              onChange={(event) => setDataFim(event.target.value)}
              className="min-h-12 w-full rounded-xl border-2 border-slate-300 bg-white px-3 text-sm font-bold text-slate-900 outline-none focus:border-blue-700 focus:ring-4 focus:ring-blue-100"
            />
            <p className="text-sm font-semibold leading-5 text-slate-600">
              Se a orientação não indicar uma data final, deixe este campo vazio.
            </p>
          </div>
        )}

        </section>
        )}

        {step === 4 && (
        <div className="space-y-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <button type="button" onClick={() => setShowDetails((value) => !value)} aria-expanded={showDetails} aria-controls={showDetails ? 'optional-medication-details' : undefined} className="flex min-h-12 w-full items-center justify-between text-left">
            <span>
              <span className="block text-xs font-black uppercase tracking-wider text-slate-500">Opcional</span>
              <span className="mt-1 block text-lg font-black text-slate-900">Mais informações</span>
            </span>
            {showDetails ? <ChevronUp className="h-5 w-5" aria-hidden="true" /> : <ChevronDown className="h-5 w-5" aria-hidden="true" />}
          </button>
          {showDetails && <div id="optional-medication-details" className="mt-4 space-y-4 border-t border-slate-100 pt-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="principio-ativo" className="mb-2 block text-sm font-black text-slate-700">Princípio ativo</label>
                <input id="principio-ativo" value={principioAtivo} onChange={(event) => setPrincipioAtivo(event.target.value)} placeholder="Se souber" className="min-h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-3 font-semibold outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
              </div>
              <div>
                <label htmlFor="concentracao" className="mb-2 block text-sm font-black text-slate-700">Concentração</label>
                <input id="concentracao" value={concentracao} onChange={(event) => setConcentracao(event.target.value)} placeholder="Ex.: 50 mg" className="min-h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-3 font-semibold outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
              </div>
            </div>
            <div>
              <label htmlFor="via-administracao" className="mb-2 block text-sm font-black text-slate-700">Via de administração</label>
              <select id="via-administracao" value={viaAdministracao} onChange={(event) => setViaAdministracao(event.target.value)} className="min-h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-3 font-black outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100">
                {ROUTES.map((route) => <option key={route} value={route}>{route}</option>)}
              </select>
            </div>
            <div>
              <p className="mb-2 text-sm font-black text-slate-700">Orientação sobre refeição</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {MEAL_OPTIONS.map(([value, label]) => <button key={value} type="button" onClick={() => setOrientacaoAlimentacao(value)} className={`min-h-11 rounded-xl border-2 px-3 text-sm font-bold ${orientacaoAlimentacao === value ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-700'}`} aria-pressed={orientacaoAlimentacao === value}>{label}</button>)}
              </div>
              <p className="mt-2 text-xs font-semibold text-slate-500">Use esta opção apenas para registrar uma orientação que você já recebeu.</p>
            </div>
            <div>
              <label htmlFor="finalidade" className="mb-2 block text-sm font-black text-slate-700">Para que você usa este remédio?</label>
              <input id="finalidade" value={finalidade} onChange={(event) => setFinalidade(event.target.value)} placeholder="Ex.: pressão alta" className="min-h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-3 font-semibold outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
            </div>
            <div>
              <label htmlFor="observacoes" className="mb-2 block text-sm font-black text-slate-700">Observações importantes <span className="font-semibold text-slate-400">(opcional)</span></label>
              <p className="mb-2 text-xs font-semibold leading-5 text-slate-500">Anote uma orientação prática que você não quer esquecer. Ex.: “agitar antes de usar” ou “guardar na geladeira”.</p>
              <textarea id="observacoes" value={observacoes} onChange={(event) => setObservacoes(event.target.value)} placeholder="Ex.: agitar antes de usar" rows="3" className="w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-3 font-semibold outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
            </div>
            <div>
              <label htmlFor="validade-remedio" className="mb-2 block text-sm font-black text-slate-700">Validade da embalagem</label>
              <input id="validade-remedio" type="date" value={validade} onChange={(event) => setValidade(event.target.value)} className="min-h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-3 font-black outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
            </div>
          </div>}
        </section>

        {isExistingMedication && <div className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3">
          <p className="text-sm font-bold leading-5 text-amber-800">Este remédio já está cadastrado. O novo horário será adicionado aos lembretes dele.</p>
        </div>}

        <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 sm:px-5">
          <p className="text-sm font-bold text-slate-700">Confira os dados</p>
          <p className="mt-1 text-base font-black text-slate-900">{nome}</p>
          <p className="mt-1 text-base font-black text-slate-900">
            {quantidade && unidadeDose ? formatDose(quantidade, unidadeDose) : 'Dose não informada'}
            {tipoUso === 'scheduled'
              ? ' · ' + (horarios.filter(Boolean).join(' · ') || 'horário não escolhido')
              : tipoUso === 'interval'
                ? ' · a cada ' + (intervaloHoras || '?') + ' horas'
                : tipoUso === 'as_needed'
                  ? ' · quando precisar'
                  : ' · forma de uso não escolhida'}
          </p>
          {orientacaoAlimentacao !== 'sem_orientacao' && <p className="mt-1 text-sm font-semibold text-slate-500">Orientação: {MEAL_OPTIONS.find(([value]) => value === orientacaoAlimentacao)?.[1]}</p>}
          {tipoUso === 'as_needed' && <p className="mt-1 text-sm font-semibold text-slate-500">Máximo: {limiteDosesDia} por dia · intervalo mínimo: {intervaloMinimoHoras}h</p>}
          {tipoUso !== 'as_needed' && <p className="mt-1 text-sm font-semibold text-slate-500">{dataFim ? 'Até ' + new Date(dataFim + 'T00:00:00').toLocaleDateString('pt-BR') : 'Sem data para terminar'}</p>}
        </div>
        </div>
        )}

        <div className="sticky bottom-0 z-10 mt-2 bg-white/95 pb-1 pt-3 backdrop-blur-sm">
          <div className="grid grid-cols-2 gap-3">
            {step === 1 ? (
              <button
                type="button"
                onClick={handleClose}
                className="min-h-14 rounded-2xl border-2 border-slate-300 bg-white px-4 py-3 text-base font-black text-slate-800 hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-slate-200"
              >
                Cancelar
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep((currentStep) => currentStep - 1)}
                className="min-h-14 rounded-2xl border-2 border-slate-300 bg-white px-4 py-3 text-base font-black text-slate-800 hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-slate-200"
              >
                Voltar
              </button>
            )}
            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((currentStep) => currentStep + 1)}
                disabled={!isStepReady}
                className="min-h-14 rounded-2xl bg-blue-700 px-4 py-3 text-base font-black text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-200"
              >
                Continuar
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSave}
                disabled={!isReady}
                className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-blue-700 px-4 py-3 text-base font-black text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 focus:outline-none focus:ring-4 focus:ring-blue-200"
              >
                <Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
                {isEditing ? 'Salvar alterações' : isExistingMedication ? 'Adicionar horário' : 'Cadastrar remédio'}
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
