import { HeartPulse, Home, Pill, CircleHelp } from 'lucide-react';

const MOBILE_NAV_ITEMS = [
  { id: 'inicio', label: 'Início', icon: Home },
  { id: 'remedios', label: 'Remédios', icon: Pill },
  { id: 'saude', label: 'Saúde', icon: HeartPulse },
  { id: 'ajuda', label: 'Como usar', icon: CircleHelp },
];

export default function BottomNav({ activeTab, setActiveTab }) {
  return (
    <nav
      className="bottom-nav fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white shadow-[0_-8px_25px_rgba(15,23,42,0.08)] safe-area-bottom sm:hidden"
      aria-label="Navegação principal"
    >
      <div className="flex items-center justify-around px-2 py-2">
        {MOBILE_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex min-h-14 min-w-[4.25rem] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-700'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon
                className={`h-5 w-5 ${isActive ? 'text-blue-800' : 'text-slate-700'}`}
                strokeWidth={isActive ? 2.5 : 1.75}
                aria-hidden="true"
              />
              <span className={`text-xs font-bold ${isActive ? 'text-blue-800' : 'text-slate-700'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
