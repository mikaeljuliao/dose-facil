import { useState } from 'react';
import { Clock3, Pill, Plus, Search, Trash2, ChevronRight } from 'lucide-react';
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

  const filtered = medications.filter((medication) => {
    const term = searchTerm.trim().toLocaleLowerCase('pt-BR');
    return (
      (medication.nome || '').toLocaleLowerCase('pt-BR').includes(term) ||
      (medication.principioAtivo || '').toLocaleLowerCase('pt-BR').includes(term)
    );
  });

  return (
    <section className="space-y-5">
      <header className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800">
            <Pill className="h-7 w-7" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-emerald-800">Sua lista de medicamentos</p>
            <h1 className="mt-1 text-2xl font-black leading-tight text-slate-900 sm:text-3xl">
              Meus remédios
            </h1>
            <p className="mt-2 text-base leading-relaxed text-slate-600">
              Consulte seus remédios e confira os horários cadastrados.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAdd}
          className="mt-5 flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-blue-600 px-5 py-4 text-lg font-black text-white shadow-sm transition hover:bg-blue-700 focus:outline-none"
        >
          <Plus className="h-6 w-6" aria-hidden="true" />
          Adicionar remédio
        </button>
      </header>

      {isLoading ? (
        <SkeletonLoader rows={3} className="p-4" />
      ) : medications.length > 0 ? (
        <div>
          <label className="mb-2 block text-base font-bold text-slate-800" htmlFor="medication-search">
            Procurar um remédio
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input
              id="medication-search"
              type="search"
              placeholder="Digite o nome do remédio"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="min-h-14 w-full rounded-2xl border-2 border-slate-300 bg-white pl-12 pr-4 text-lg font-semibold text-slate-900 outline-none transition focus:border-blue-700 focus:ring-4 focus:ring-blue-100"
            />
          </div>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          title={searchTerm ? 'Nenhum remédio encontrado' : 'Você ainda não cadastrou remédios'}
          description={
            searchTerm
              ? 'Confira se o nome foi digitado corretamente ou tente outra palavra.'
              : 'Quando cadastrar um remédio, ele aparecerá nesta lista.'
          }
          actionLabel="Adicionar remédio"
          onAction={onOpenAdd}
        />
      ) : (
        <div className="space-y-3">
          <div className="px-1">
            <h2 className="text-xl font-black text-slate-900">
              {filtered.length} {filtered.length === 1 ? 'remédio encontrado' : 'remédios encontrados'}
            </h2>
            <p className="mt-1 text-base text-slate-600">
              Abra um item para ver ou alterar os horários.
            </p>
          </div>

          {filtered.map((medication) => {
            const horarios = Array.isArray(medication.horarios)
              ? medication.horarios.map((horario) => String(horario).slice(0, 5))
              : [];
            const isAsNeeded = medication.tipoUso === 'as_needed';
            const schedule = isAsNeeded
              ? 'Quando necessário'
              : medication.tipoUso === 'interval'
                ? 'A cada ' + medication.intervaloHoras + ' horas'
                : horarios.length > 0
                  ? horarios.join(' · ')
                  : 'Horários não informados';

            return (
              <article
                key={medication.id}
                className="overflow-hidden rounded-2xl border-2 border-slate-200 bg-white shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => onViewDetails(medication)}
                  className="flex min-h-28 w-full items-center gap-4 px-4 py-5 text-left transition hover:bg-emerald-50/40 focus:outline-none sm:px-5"
                  aria-label={'Ver detalhes de ' + medication.nome}
                >
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800">
                    <Pill className="h-7 w-7" aria-hidden="true" />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-xl font-black leading-tight text-slate-900">
                      {medication.nome}
                    </span>
                    {medication.concentracao && (
                      <span className="mt-1 block text-base font-semibold text-slate-600">
                        {medication.concentracao}
                      </span>
                    )}
                    <span className="mt-3 flex items-center gap-2 text-base font-bold text-emerald-800">
                      <Clock3 className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span>{schedule}</span>
                    </span>
                    <span className="mt-2 block text-sm font-semibold text-slate-600">
                      Toque para ver os detalhes
                    </span>
                  </span>
                  <ChevronRight className="h-6 w-6 shrink-0 text-slate-500" aria-hidden="true" />
                </button>

                <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-4 py-2 sm:px-5">
                  <span className="text-sm font-semibold text-slate-600">
                    Lembretes {medication.dataFim ? 'encerrados' : 'ativos'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDelete(medication.id)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-red-700 transition hover:bg-red-50 focus:outline-none"
                    aria-label={'Remover ' + medication.nome}
                  >
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                    Remover
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
