import { HeartPulse, Home, Pill, CircleHelp } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'inicio', label: 'Início', icon: Home },
  { id: 'remedios', label: 'Remédios', icon: Pill },
  { id: 'saude', label: 'Cuidados', icon: HeartPulse },
  { id: 'ajuda', label: 'Como usar', icon: CircleHelp },
];

export default function Navbar({ activeTab, setActiveTab }) {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <button
          type="button"
          onClick={() => setActiveTab('inicio')}
          className="site-brand text-left"
          aria-label="Dose Fácil — ir para o início"
        >
          <span className="site-brand-mark" aria-hidden="true">
            <Pill className="h-6 w-6" />
          </span>
          <span>
            <span className="site-brand-name">Dose Fácil</span>
            <span className="site-brand-caption">Seus remédios, mais organizados</span>
          </span>
        </button>

        <nav className="site-desktop-nav" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className="site-nav-link"
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
