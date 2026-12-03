import React, { useState } from 'react';
import { useCart } from '../context/CartContext';
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  ArrowLeft,
  ChevronRight,
  MapPin,
  PackageCheck,
  Flame,
  Layers,
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    cart,
    favorites,
    currentTab,
    setCurrentTab,
    subScreen,
    closeSubScreen,
    openSubScreen,
    selectedProduct,
    closeProductDetail,
    currentUser,
    firebaseAuthUser,
    searchQuery,
    setSearchQuery,
    total,
  } = useCart();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

  const totalCartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const isLoggedIn = Boolean(currentUser || firebaseAuthUser);

  const handleLogoClick = () => {
    if (selectedProduct) closeProductDetail();
    if (subScreen !== 'none') closeSubScreen();
    setSearchQuery('');
    setCurrentTab('home');
    setIsMobileMenuOpen(false);
  };

  const handleCategoryClick = (category: string) => {
    if (selectedProduct) closeProductDetail();
    if (subScreen !== 'none') closeSubScreen();
    setCurrentTab('categorias');
    setSearchQuery(category === 'todos' ? '' : category);
    setIsMobileMenuOpen(false);
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (selectedProduct) closeProductDetail();
    if (subScreen !== 'none') closeSubScreen();
    if (currentTab !== 'home' && currentTab !== 'categorias') {
      setCurrentTab('categorias');
    }
  };

  const goToAccount = () => {
    if (selectedProduct) closeProductDetail();
    if (subScreen !== 'none') closeSubScreen();
    if (isLoggedIn) {
      setCurrentTab('perfil');
    } else {
      openSubScreen('login');
    }
  };

  const navLinkClass =
    'text-xs font-bold text-[#2D3142] hover:text-[#FF6B5B] transition-colors py-1 whitespace-nowrap';

  return (
    <>
      {/* TOPBAR — faixa escura --neutral */}
      <div className="w-full bg-[#2D3142] text-white">
        <div className="w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium">
          <span className="text-white/95">
            Frete Grátis acima de R$149 • Combo 3 por R$100
          </span>
          <div className="flex items-center gap-2 text-white/90">
            <span>Parcele em até 6x s/ juros</span>
            <span className="opacity-40">•</span>
            <button
              type="button"
              onClick={goToAccount}
              className="font-bold text-[#F4A26B] hover:text-white transition-colors"
            >
              {isLoggedIn ? currentUser?.displayName?.split(' ')[0] || 'Minha Conta' : 'Entrar'}
            </button>
          </div>
        </div>
      </div>

      {/* HEADER — fundo branco, logo SAGAS coral + pill verde BRASIL */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#EDEAE4] shadow-xs">
        <div className="w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden w-10 h-10 -ml-1.5 flex items-center justify-center rounded-full hover:bg-[#FAF9F6] text-[#2D3142] transition-colors"
              aria-label="Menu"
            >
              {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>

            {(selectedProduct || subScreen !== 'none') && (
              <button
                onClick={() => {
                  if (selectedProduct) closeProductDetail();
                  else closeSubScreen();
                }}
                className="hidden sm:flex items-center gap-1 text-xs font-bold text-[#6B7280] hover:text-[#2D3142] px-2.5 py-1.5 rounded-full hover:bg-[#FAF9F6] transition mr-1"
                title="Voltar"
              >
                <ArrowLeft size={16} />
                <span>Voltar</span>
              </button>
            )}

            <button
              onClick={handleLogoClick}
              className="flex items-center gap-1.5 focus:outline-none group text-left shrink-0"
            >
              <span className="text-2xl font-extrabold tracking-tight text-[#FF6B5B] group-hover:text-[#E4602C] transition-colors">
                SAGAS
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-[#EAF4E4] text-[#254F3A] border border-[#A8C686]/40 uppercase tracking-wider">
                BRASIL
              </span>
            </button>

            <nav className="hidden lg:flex items-center gap-4 xl:gap-5 ml-5">
              <button
                onClick={() => {
                  if (selectedProduct) closeProductDetail();
                  if (subScreen !== 'none') closeSubScreen();
                  setSearchQuery('');
                  setCurrentTab('home');
                }}
                className={`${navLinkClass} ${
                  currentTab === 'home' && !selectedProduct && subScreen === 'none'
                    ? 'text-[#FF6B5B] border-b-2 border-[#FF6B5B]'
                    : ''
                }`}
              >
                Início
              </button>
              <button onClick={() => handleCategoryClick('Feminino')} className={navLinkClass}>
                Feminino
              </button>
              <button onClick={() => handleCategoryClick('Infantil')} className={navLinkClass}>
                Infantil
              </button>
              <button onClick={() => handleCategoryClick('Vestido')} className={navLinkClass}>
                Vestidos
              </button>
              <button onClick={() => handleCategoryClick('Conjunto')} className={navLinkClass}>
                Conjuntos
              </button>
              <button
                onClick={() => handleCategoryClick('Combo')}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EAF4E4] hover:bg-[#A8C686]/30 text-[#254F3A] text-xs font-extrabold transition-colors whitespace-nowrap"
              >
                <Layers size={13} />
                <span>Combos 3x100</span>
              </button>
              <button
                onClick={() => handleCategoryClick('Promoção')}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-[#FF6B5B] hover:text-[#E4602C] transition-colors whitespace-nowrap"
              >
                <Flame size={13} />
                <span>Ofertas</span>
              </button>
            </nav>
          </div>

          {/* Busca rounded-full */}
          <div className="hidden sm:flex relative flex-1 max-w-md mx-2 lg:mx-4">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-[#6B7280]">
              <Search size={16} />
            </div>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Buscar vestidos, conjuntos, infantil..."
              className="w-full h-10 pl-10 pr-9 rounded-full bg-[#FAF9F6] hover:bg-[#F4F1EC] focus:bg-white text-[#2D3142] placeholder:text-[#6B7280] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#FF6B5B]/30 border border-[#EDEAE4] transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-[#EDEAE4] hover:bg-[#FF6B5B] hover:text-white text-[#6B7280] flex items-center justify-center transition"
                title="Limpar busca"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Ícones: busca mobile, favoritos, sacola, conta */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
              className="sm:hidden w-9 h-9 rounded-full flex items-center justify-center text-[#2D3142] hover:bg-[#FAF9F6] transition"
              aria-label="Abrir busca"
            >
              <Search size={19} />
            </button>

            <button
              onClick={() => {
                if (selectedProduct) closeProductDetail();
                if (subScreen !== 'none') closeSubScreen();
                setCurrentTab('favoritos');
              }}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#2D3142] hover:text-[#FF6B5B] hover:bg-[#FFF1EE] relative transition-all"
              aria-label="Favoritos"
              title="Favoritos"
            >
              <Heart
                size={20}
                className={favorites.length > 0 ? 'text-[#FF6B5B] fill-[#FF6B5B]' : ''}
              />
              {favorites.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 bg-[#FF6B5B] text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-xs">
                  {favorites.length}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                if (selectedProduct) closeProductDetail();
                if (subScreen !== 'none') closeSubScreen();
                setCurrentTab('carrinho');
              }}
              className="flex items-center gap-1.5 h-9 sm:h-10 px-2.5 rounded-full hover:bg-[#FFF1EE] text-[#2D3142] transition relative"
              aria-label="Sacola de Compras"
              title="Sacola de Compras"
            >
              <div className="relative">
                <ShoppingBag size={20} />
                {totalCartCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 bg-[#FF6B5B] text-white text-[10px] font-extrabold rounded-full flex items-center justify-center shadow-xs">
                    {totalCartCount}
                  </span>
                )}
              </div>
              <div className="hidden lg:flex flex-col text-left text-xs ml-1 leading-tight">
                <span className="text-[10px] text-[#6B7280] font-semibold">Sacola</span>
                <span className="font-extrabold text-[#FF6B5B]">
                  R$ {total.toFixed(2).replace('.', ',')}
                </span>
              </div>
            </button>

            <button
              onClick={goToAccount}
              className="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1.5 rounded-full hover:bg-[#FAF9F6] transition text-[#2D3142]"
              aria-label="Conta do Usuário"
              title={currentUser?.displayName || 'Minha Conta'}
            >
              {currentUser?.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt="Avatar"
                  className="w-8 h-8 rounded-full object-cover border-2 border-[#FF6B5B]/40"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[#FFF1EE] text-[#FF6B5B] flex items-center justify-center border border-[#FF6B5B]/20">
                  <User size={16} />
                </div>
              )}
              <div className="hidden md:flex flex-col text-left leading-tight">
                <span className="text-[10px] text-[#6B7280] font-semibold">
                  {isLoggedIn ? 'Olá,' : 'Entrar'}
                </span>
                <span className="text-xs font-bold text-[#2D3142] truncate max-w-[100px]">
                  {currentUser?.displayName?.split(' ')[0] || 'Minha Conta'}
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        {isMobileSearchOpen && (
          <div className="sm:hidden px-4 pb-3 pt-1 border-t border-[#F4F1EC] animate-fade-in">
            <div className="relative flex items-center w-full">
              <Search size={16} className="absolute left-3.5 text-[#6B7280] pointer-events-none" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Buscar vestidos, conjuntos, infantil..."
                className="w-full h-10 pl-10 pr-9 rounded-full bg-[#FAF9F6] text-xs text-[#2D3142] placeholder:text-[#6B7280] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#FF6B5B]/30 border border-[#EDEAE4]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 w-5 h-5 rounded-full bg-[#EDEAE4] text-[#6B7280] flex items-center justify-center"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#2D3142]/50 transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          <aside className="relative w-4/5 max-w-sm bg-white h-full shadow-2xl flex flex-col justify-between overflow-y-auto z-10 animate-fade-in">
            <div>
              <div className="p-4 border-b border-[#EDEAE4] flex items-center justify-between bg-[#FAF9F6]">
                <div className="flex items-center gap-1.5">
                  <span className="text-2xl font-extrabold tracking-tight text-[#FF6B5B]">
                    SAGAS
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-[#EAF4E4] text-[#254F3A] uppercase">
                    BRASIL
                  </span>
                </div>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-9 h-9 rounded-full bg-white border border-[#EDEAE4] flex items-center justify-center text-[#6B7280] hover:text-[#2D3142]"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-4 border-b border-[#EDEAE4] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {currentUser?.photoURL ? (
                    <img
                      src={currentUser.photoURL}
                      alt="Foto"
                      className="w-10 h-10 rounded-full object-cover border border-[#EDEAE4]"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#FFF1EE] text-[#FF6B5B] flex items-center justify-center">
                      <User size={18} />
                    </div>
                  )}
                  <div>
                    <h3 className="text-sm font-bold text-[#2D3142]">
                      {currentUser?.displayName || 'Visitante'}
                    </h3>
                    <p className="text-[11px] text-[#6B7280]">
                      {isLoggedIn ? currentUser?.email : 'Faça login para salvar pedidos'}
                    </p>
                  </div>
                </div>

                {!isLoggedIn && (
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      openSubScreen('login');
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-[#FF6B5B] hover:bg-[#E4602C] text-white text-xs font-bold"
                  >
                    Entrar
                  </button>
                )}
              </div>

              <div className="p-4 flex flex-col space-y-1">
                <span className="text-[10px] uppercase font-bold text-[#6B7280] tracking-wider mb-1.5 block">
                  Departamentos
                </span>

                {[
                  { q: 'todos', label: 'Ver Todos os Produtos' },
                  { q: 'Feminino', label: 'Moda Feminina' },
                  { q: 'Infantil', label: 'Moda Infantil' },
                  { q: 'Vestido', label: 'Vestidos' },
                  { q: 'Conjunto', label: 'Conjuntos' },
                  { q: 'Combo', label: 'Combos 3x100' },
                  { q: 'Promoção', label: 'Ofertas' },
                ].map((item) => (
                  <button
                    key={item.q}
                    onClick={() => handleCategoryClick(item.q)}
                    className="w-full flex items-center justify-between py-2.5 px-3.5 rounded-full hover:bg-[#FAF9F6] text-sm font-semibold text-[#2D3142]"
                  >
                    <span>{item.label}</span>
                    <ChevronRight size={15} className="text-[#6B7280]" />
                  </button>
                ))}

                <hr className="my-3 border-[#EDEAE4]" />

                <span className="text-[10px] uppercase font-bold text-[#6B7280] tracking-wider mb-1.5 block">
                  Minha Área
                </span>

                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    openSubScreen('orders');
                  }}
                  className="w-full flex items-center gap-2.5 py-2.5 px-3.5 rounded-full hover:bg-[#FAF9F6] text-sm font-semibold text-[#2D3142]"
                >
                  <PackageCheck size={16} className="text-[#FF6B5B]" />
                  <span>Meus Pedidos</span>
                </button>

                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    openSubScreen('addresses');
                  }}
                  className="w-full flex items-center gap-2.5 py-2.5 px-3.5 rounded-full hover:bg-[#FAF9F6] text-sm font-semibold text-[#2D3142]"
                >
                  <MapPin size={16} className="text-[#254F3A]" />
                  <span>Endereços de Entrega</span>
                </button>

                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setCurrentTab('favoritos');
                  }}
                  className="w-full flex items-center gap-2.5 py-2.5 px-3.5 rounded-full hover:bg-[#FAF9F6] text-sm font-semibold text-[#2D3142]"
                >
                  <Heart size={16} className="text-[#FF6B5B]" />
                  <span>Meus Favoritos</span>
                </button>
              </div>
            </div>

            <div className="p-4 border-t border-[#EDEAE4] bg-[#FAF9F6] text-[11px] text-[#6B7280] flex flex-col gap-1">
              <span className="font-extrabold text-[#FF6B5B]">SAGAS BRASIL</span>
              <span>Moda feminina & infantil com conforto e estilo</span>
              <span>WhatsApp: (67) 9118-8356</span>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
