import React from 'react';
import { useCart } from '../context/CartContext';
import { Home, Grid, ShoppingBag, Heart, User } from 'lucide-react';
import { ScreenTab } from '../types';

export const BottomNavigation: React.FC = () => {
  const { currentTab, setCurrentTab, cart, favorites, selectedProduct, closeProductDetail } =
    useCart();

  const totalCartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const navItems: { tab: ScreenTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      tab: 'home',
      label: 'Home',
      icon: <Home size={20} strokeWidth={2} />,
    },
    {
      tab: 'categorias',
      label: 'Categorias',
      icon: <Grid size={20} strokeWidth={2} />,
    },
    {
      tab: 'carrinho',
      label: 'Carrinho',
      icon: <ShoppingBag size={20} strokeWidth={2} />,
      badge: totalCartCount,
    },
    {
      tab: 'favoritos',
      label: 'Favoritos',
      icon: <Heart size={20} strokeWidth={2} />,
      badge: favorites.length > 0 ? favorites.length : undefined,
    },
    {
      tab: 'perfil',
      label: 'Perfil',
      icon: <User size={20} strokeWidth={2} />,
    },
  ];

  const handleSelectTab = (tab: ScreenTab) => {
    if (selectedProduct) {
      closeProductDetail();
    }
    setCurrentTab(tab);
  };

  return (
    <nav className="fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-[#EDEAE4] shadow-[0_-4px_16px_rgba(45,49,66,0.06)] w-full pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center justify-around h-16 px-2 w-full mx-auto">
        {navItems.map((item) => {
          const isActive = currentTab === item.tab && !selectedProduct;
          return (
            <button
              key={item.tab}
              onClick={() => handleSelectTab(item.tab)}
              className={`flex flex-col items-center justify-center w-16 h-full transition-colors relative ${
                isActive ? 'text-[#FF6B5B]' : 'text-[#6B7280] hover:text-[#2D3142]'
              }`}
            >
              <div className="relative">
                {item.icon}
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2 bg-[#FF6B5B] text-white text-[9px] font-extrabold min-w-[16px] h-[16px] px-1 rounded-full flex items-center justify-center shadow-xs">
                    {item.badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] mt-1 ${isActive ? 'font-extrabold' : 'font-semibold'}`}
              >
                {item.label}
              </span>
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-[#FF6B5B]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
