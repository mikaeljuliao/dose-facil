import { HeartPulse, Home, Pill, CircleHelp } from 'lucide-react';

const MOBILE_NAV_ITEMS = [
  { id: 'inicio', label: 'Início', icon: Home },
  { id: 'remedios', label: 'Remédios', icon: Pill },
  { id: 'saude', label: 'Cuidados', icon: HeartPulse },
  { id: 'ajuda', label: 'Ajuda', icon: CircleHelp },
];

export default function BottomNav({ activeTab, setActiveTab }) {
  return (
    <nav className="site-bottom-nav" aria-label="Navegação principal">
      {MOBILE_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className="site-bottom-link"
            aria-current={isActive ? 'page' : undefined}
          >
            <Icon aria-hidden="true" strokeWidth={isActive ? 2.5 : 2} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
