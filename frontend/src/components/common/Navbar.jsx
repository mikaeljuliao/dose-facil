import { HeartPulse, Home, Pill, CircleHelp, Phone } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'inicio', label: 'Início', icon: Home },
  { id: 'remedios', label: 'Remédios', icon: Pill },
  { id: 'saude', label: 'Saúde', icon: HeartPulse },
  { id: 'ajuda', label: 'Como usar', icon: CircleHelp },
];

function BrandButton({ setActiveTab, compact = false }) {
  return (
    <button
      type="button"
      onClick={() => setActiveTab('inicio')}
      className="flex min-h-14 items-center gap-3 rounded-xl text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
      aria-label="Dose Fácil — ir para Início"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-700 text-white shadow-sm">
        <Pill className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="leading-tight">
        <span className="block text-xl font-black tracking-tight text-slate-900">
          Dose<span className="text-blue-600">Fácil</span>
        </span>
        <span className={compact ? 'sr-only' : 'mt-1 block text-sm font-semibold text-slate-600'}>
          Cuidado sem complicação
        </span>
      </span>
    </button>
  );
}

function NavigationItems({ activeTab, setActiveTab, orientation = 'horizontal' }) {
  const activeNavigationTab = activeTab === 'emergencia' ? 'saude' : activeTab;
  const isVertical = orientation === 'vertical';

  return (
    <nav
      className={isVertical ? 'space-y-2' : 'hidden gap-2 pb-3 sm:flex'}
      aria-label="Navegação principal"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeNavigationTab === item.id;
        const activeClass = isVertical
          ? 'bg-blue-50 text-blue-900 ring-1 ring-inset ring-blue-200'
          : 'border-blue-700 bg-blue-700 text-white';
        const inactiveClass = isVertical
          ? 'text-slate-700 hover:bg-slate-50'
          : 'border-transparent bg-transparent text-slate-700 hover:border-slate-200 hover:bg-slate-50';

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`flex min-h-14 items-center gap-3 rounded-xl px-4 py-3 text-base font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
              isVertical ? 'w-full text-left' : 'border px-4'
            } ${isActive ? activeClass : inactiveClass}`}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

function EmergencyButton({ onEmergency, active = false, expanded = false }) {
  const activeClass = active
    ? 'border-red-800 bg-red-800 text-white hover:bg-red-800'
    : 'border-red-200 bg-red-50 text-red-900 hover:bg-red-100';

  return (
    <button
      type="button"
      onClick={onEmergency}
      aria-label="Abrir telefones de emergência"
      aria-current={active ? 'page' : undefined}
      className={`inline-flex min-h-14 items-center justify-center gap-3 rounded-xl border-2 px-4 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 ${activeClass} ${
        expanded ? 'w-full' : 'emergency-header-action shrink-0'
      }`}
    >
      <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className={expanded ? 'text-left' : 'hidden min-[380px]:inline'}>
        {expanded ? (
          <>
            <span className="block text-base font-black">Emergência</span>
            <span className={`mt-0.5 block text-xs font-semibold ${active ? 'text-red-100' : 'text-red-800'}`}>
              Telefones importantes
            </span>
          </>
        ) : (
          'Emergência'
        )}
      </span>
    </button>
  );
}

export default function Navbar({ activeTab, setActiveTab, onEmergency }) {
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="border-b border-slate-100 px-5 py-6">
          <BrandButton setActiveTab={setActiveTab} />
          <p className="mt-5 text-sm font-semibold leading-5 text-slate-500">
            Acompanhe seus remédios, um passo de cada vez.
          </p>
        </div>

        <div className="px-4 py-6">
          <p className="mb-3 px-3 text-xs font-black uppercase tracking-wider text-slate-500">
            Menu principal
          </p>
          <NavigationItems
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            orientation="vertical"
          />
        </div>

        <div className="mt-auto border-t border-slate-100 px-4 py-5">
          <EmergencyButton
            onEmergency={onEmergency}
            active={activeTab === 'emergencia'}
            expanded
          />
        </div>
      </aside>

      <header className="app-header sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xl lg:hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex min-h-16 items-center justify-between gap-3 sm:min-h-20">
            <BrandButton setActiveTab={setActiveTab} compact />
            <EmergencyButton
              onEmergency={onEmergency}
              active={activeTab === 'emergencia'}
            />
          </div>
          <NavigationItems activeTab={activeTab} setActiveTab={setActiveTab} />
        </div>
      </header>
    </>
  );
}
