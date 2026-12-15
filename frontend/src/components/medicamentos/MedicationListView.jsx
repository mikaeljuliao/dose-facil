import { useState } from 'react';
import {
  ChevronRight,
  Clock3,
  Pill,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import SkeletonLoader from '../common/SkeletonLoader';
import EmptyState from '../common/EmptyState';

export default function MedicationListView({
  medications = [],
  onOpenAdd,
  onDelete,
  onViewDetails,
  isLoading = false,
}) {
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = medications.filter(
    (medication) =>
      (medication.nome || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (medication.principioAtivo || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex min-w-0 items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
            <Pill className="h-7 w-7" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-wider text-blue-700">Organização</p>
            <h1 className="mt-1 text-2xl font-black leading-tight text-slate-900">Meus remédios</h1>
            <p className="mt-1 max-w-2xl text-sm font-semibold leading-5 text-slate-600">
              Confira os horários cadastrados e ajuste as informações quando precisar.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenAdd}
          className="flex min-h-14 w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-blue-700 px-5 py-4 text-base font-black text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-200 sm:w-auto"
        >
          <Plus className="h-6 w-6" aria-hidden="true" />
          Adicionar remédio
        </button>
      </div>

      {isLoading ? (
        <SkeletonLoader rows={3} className="p-4" />
      ) : medications.length > 0 ? (
        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar remédio..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="min-h-14 w-full rounded-2xl border-2 border-slate-200 bg-white pl-12 pr-4 text-base font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            aria-label="Buscar remédio"
          />
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          title={searchTerm ? 'Nenhum remédio encontrado' : 'Nenhum remédio cadastrado'}
          description={searchTerm ? 'Tente buscar pelo nome do remédio ou pelo princípio ativo.' : 'Quando você adicionar um remédio, ele aparecerá aqui com os horários dos lembretes.'}
        />
      ) : (
        <div className="space-y-3">
          <div className="flex items-end justify-between gap-3 px-1">
            <div>
              <h2 className="text-xl font-black text-slate-900">
                {medications.length} remédio{medications.length === 1 ? '' : 's'} cadastrado{medications.length === 1 ? '' : 's'}
              </h2>
              <p className="mt-1 text-sm font-semibold text-slate-500">
                Toque em um remédio para conferir seus detalhes e horários.
              </p>
            </div>
          </div>

          {filtered.map((medication) => {
            const horarios = Array.isArray(medication.horarios)
              ? medication.horarios.map((horario) => String(horario).slice(0, 5))
              : [];
            const isAsNeeded = medication.tipoUso === 'as_needed';

            return (
              <div
                key={medication.id}
                className="overflow-hidden rounded-3xl border-2 border-slate-200 bg-white shadow-sm transition hover:border-blue-200 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => onViewDetails(medication)}
                  className="flex min-h-28 w-full items-center gap-4 px-5 py-5 text-left focus:outline-none focus:ring-4 focus:ring-inset focus:ring-blue-100 sm:px-6"
                  aria-label={'Ver detalhes de ' + medication.nome}
                >
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-blue-100 bg-blue-50 text-blue-600">
                    <Pill className="h-8 w-8" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-xl font-black text-slate-900 sm:text-2xl">
                        {medication.nome}
                      </h3>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-black text-emerald-700">
                        Lembrete ativo
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm font-bold text-slate-500">
                      {medication.concentracao && <span>{medication.concentracao}</span>}
                      {medication.viaAdministracao && <span>· {medication.viaAdministracao}</span>}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-bold text-blue-700">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 className="h-4 w-4" />
                        {isAsNeeded
                          ? 'Quando precisar'
                          : medication.tipoUso === 'interval'
                            ? 'A cada ' + medication.intervaloHoras + 'h · inicia ' + (medication.horarioInicial || horarios[0] || '--:--')
                            : horarios.length > 0
                              ? horarios.join(' · ')
                              : 'Horário não informado'}
                      </span>
                      {!isAsNeeded && medication.tipoUso !== 'interval' && (
                        <span className="text-slate-500">
                          {horarios.length} {horarios.length === 1 ? 'horário por dia' : 'horários por dia'}
                        </span>
                      )}
                    </div>

                    <p className="mt-2 text-sm font-semibold text-slate-500">
                      Toque para ver detalhes
                    </p>
                  </div>

                  <ChevronRight className="h-6 w-6 shrink-0 text-slate-400" />
                </button>

                <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-5 py-3 sm:px-6">
                  <p className="text-sm font-semibold text-slate-500">
                    Os lembretes deste remédio aparecem na página inicial.
                  </p>
                  <button
                    type="button"
                    onClick={() => onDelete(medication.id)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-red-200 bg-white text-red-600 transition hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500"
                    aria-label={'Excluir ' + medication.nome}
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
