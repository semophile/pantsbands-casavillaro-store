import { Heart, MessageCircle, ShoppingBag } from 'lucide-react';
import type { TabId } from '../types/catalog';
import { Fleur, GorillaHead } from '../brand/Marks';

interface Props {
  tab: TabId;
  favorites: number;
  cart: number;
  onTab: (tab: TabId, from: DOMRect) => void;
}

export function Nav({ tab, favorites, cart, onTab }: Props) {
  const items: { id: TabId; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'pantsbands', label: 'Pants Bands', icon: <GorillaHead className="nav-mark" /> },
    { id: 'casavillaro', label: 'Casa Villaró', icon: <Fleur className="nav-mark" /> },
    { id: 'favorites', label: 'Избранное', icon: <Heart size={22} strokeWidth={1.7} />, badge: favorites },
    { id: 'cart', label: 'Корзина', icon: <ShoppingBag size={22} strokeWidth={1.7} />, badge: cart },
    { id: 'about', label: 'О нас', icon: <MessageCircle size={22} strokeWidth={1.7} /> },
  ];
  return (
    <nav className="nav" aria-label="Разделы">
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          aria-current={tab === it.id ? 'page' : undefined}
          onClick={(e) => onTab(it.id, (e.currentTarget.firstElementChild ?? e.currentTarget).getBoundingClientRect())}
        >
          <span className="nav-icon">
            {it.icon}
            {Boolean(it.badge) && <span className="nav-badge">{it.badge}</span>}
          </span>
          <span className="nav-label">{it.label}</span>
        </button>
      ))}
    </nav>
  );
}
