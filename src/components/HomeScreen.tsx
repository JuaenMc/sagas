import React, { useEffect, useMemo, useState } from 'react';
import { useCart } from '../context/CartContext';
import {
  AlertCircle,
  RefreshCw,
  PackageOpen,
  ArrowRight,
  Zap,
  Flame,
} from 'lucide-react';
import { Product } from '../types';
import { ProductCard } from './ProductCard';

type CategoryChip =
  | 'todos'
  | 'novidades'
  | 'feminino'
  | 'infantil'
  | 'ofertas'
  | 'combos';

const matchesChip = (product: Product, chip: CategoryChip): boolean => {
  const category = (product.category || '').toLowerCase();
  const sub = (product.subCategory || '').toLowerCase();
  const name = (product.title || product.name || '').toLowerCase();
  const badge = (product.badge || '').toLowerCase();

  switch (chip) {
    case 'todos':
      return true;
    case 'feminino':
      return (
        category.includes('femin') ||
        sub.includes('femin') ||
        name.includes('vestido') ||
        category === 'mulher'
      );
    case 'infantil':
      return (
        category.includes('infan') ||
        category.includes('beb') ||
        sub.includes('infan') ||
        sub.includes('beb') ||
        Boolean(product.ageGroup)
      );
    case 'novidades':
      return category.includes('novidad') || badge.includes('novo') || Boolean(product.isFlashSale);
    case 'combos':
      return (
        product.isComboEligible ||
        category.includes('combo') ||
        badge.includes('combo') ||
        name.includes('combo')
      );
    case 'ofertas':
      return (
        Boolean(product.isFlashSale) ||
        Boolean(product.discountPercent && product.discountPercent > 0) ||
        Boolean(product.originalPrice && product.originalPrice > product.price) ||
        badge.includes('off') ||
        badge.includes('promo') ||
        badge.includes('oferta')
      );
    default:
      return true;
  }
};

export const HomeScreen: React.FC = () => {
  const {
    setCurrentTab,
    setSearchQuery,
    products,
    isLoadingProducts,
    productsError,
    fetchProductsFromERP,
    searchQuery,
  } = useCart();

  const [activeChip, setActiveChip] = useState<CategoryChip>('todos');
  const [countdown, setCountdown] = useState({ hh: '04', mm: '28', ss: '12' });

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const secsInBlock = 6 * 3600;
      const elapsed = (now.getHours() % 6) * 3600 + now.getMinutes() * 60 + now.getSeconds();
      const remaining = Math.max(0, secsInBlock - elapsed);
      const hh = String(Math.floor(remaining / 3600)).padStart(2, '0');
      const mm = String(Math.floor((remaining % 3600) / 60)).padStart(2, '0');
      const ss = String(remaining % 60).padStart(2, '0');
      setCountdown({ hh, mm, ss });
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  const allProducts = products || [];

  const searchFilteredProducts = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    return allProducts.filter((p) => {
      const pName = (p.title || p.name || '').toLowerCase();
      const matchesName = pName.includes(q);
      const matchesCategory = (p.category || '').toLowerCase().includes(q);
      const matchesSubCategory = p.subCategory
        ? p.subCategory.toLowerCase().includes(q)
        : false;
      return matchesName || matchesCategory || matchesSubCategory;
    });
  }, [allProducts, searchQuery]);

  const filteredCatalog = useMemo(
    () => allProducts.filter((p) => matchesChip(p, activeChip)),
    [allProducts, activeChip]
  );

  // Só exibe seção Ofertas Relâmpago quando houver produtos reais em oferta/desconto
  const flashSaleItems = useMemo(
    () =>
      allProducts
        .filter(
          (p) =>
            p.isFlashSale ||
            (p.discountPercent && p.discountPercent > 0) ||
            (p.originalPrice && p.originalPrice > p.price) ||
            p.badge?.toLowerCase().includes('off')
        )
        .slice(0, 6),
    [allProducts]
  );

  const chips: {
    id: CategoryChip;
    label: string;
    badge?: string;
    isPromo?: boolean;
  }[] = [
    { id: 'todos', label: 'Todos' },
    { id: 'novidades', label: 'Novidades', badge: 'Novo' },
    { id: 'feminino', label: 'Feminino' },
    { id: 'infantil', label: 'Infantil' },
    { id: 'ofertas', label: 'Promoções', isPromo: true },
    { id: 'combos', label: 'Combos' },
  ];

  return (
    <div className="flex flex-col w-full pb-12 text-[#2D3142] animate-fade-in">
      {productsError && (
        <div className="mb-5 p-4 bg-[#FFF1EE] border border-[#FF6B5B]/30 rounded-2xl flex items-center justify-between gap-3 text-xs text-[#2D3142] shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle size={18} className="text-[#FF6B5B] shrink-0" />
            <div className="min-w-0">
              <span className="font-bold block">Não foi possível carregar o catálogo</span>
              <span className="text-[11px] text-[#6B7280] truncate block">{productsError}</span>
            </div>
          </div>
          <button
            onClick={() => fetchProductsFromERP()}
            className="px-4 py-2 bg-[#FF6B5B] hover:bg-[#E4602C] text-white rounded-full font-bold text-xs flex items-center gap-1.5 transition shrink-0"
          >
            <RefreshCw size={12} />
            <span>Tentar Novamente</span>
          </button>
        </div>
      )}

      {searchQuery.trim().length > 0 ? (
        <section className="flex flex-col gap-5">
          <div className="flex items-end justify-between gap-3 pb-3 border-b border-[#EDEAE4]">
            <div>
              <span className="text-[11px] text-[#6B7280] uppercase tracking-wider font-bold block">
                Filtro em tempo real
              </span>
              <h2 className="text-2xl font-extrabold text-[#2D3142]">
                Resultados para “{searchQuery}”
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 rounded-full bg-[#EAF4E4] text-[#254F3A] text-xs font-bold">
                {searchFilteredProducts.length}{' '}
                {searchFilteredProducts.length === 1 ? 'item' : 'itens'}
              </span>
              <button
                onClick={() => setSearchQuery('')}
                className="text-xs text-[#FF6B5B] font-bold hover:underline"
              >
                Limpar
              </button>
            </div>
          </div>

          {searchFilteredProducts.length === 0 ? (
            <div className="py-16 px-6 text-center bg-white rounded-2xl border border-[#EDEAE4] flex flex-col items-center gap-3 shadow-soft">
              <PackageOpen size={32} className="text-[#6B7280]/50" />
              <h3 className="text-lg font-extrabold text-[#2D3142]">Nenhum produto encontrado</h3>
              <p className="text-sm text-[#6B7280] max-w-sm">
                Não encontramos peças correspondentes a “{searchQuery}”.
              </p>
              <button
                onClick={() => setSearchQuery('')}
                className="mt-1 px-5 py-2.5 rounded-full bg-[#FF6B5B] hover:bg-[#E4602C] text-white text-xs font-extrabold transition"
              >
                Limpar busca
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {searchFilteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Chips de categoria — Warm Solar rounded-full */}
          <section className="w-full pb-2 overflow-x-auto no-scrollbar mb-6">
            <div className="flex items-center gap-2.5 w-max">
              {chips.map((chip) => {
                const active = activeChip === chip.id;
                const promoClass = chip.isPromo
                  ? active
                    ? 'bg-[#2D3142] text-white border-[#2D3142]'
                    : 'bg-[#EAF4E4] text-[#254F3A] border-[#A8C686]/50 hover:bg-[#A8C686]/30'
                  : active
                  ? 'bg-[#2D3142] text-white border-[#2D3142] shadow-xs'
                  : 'bg-white text-[#2D3142] border-[#EDEAE4] hover:border-[#FF6B5B]/50 hover:text-[#FF6B5B]';

                return (
                  <button
                    key={chip.id}
                    onClick={() => setActiveChip(chip.id)}
                    className={`inline-flex items-center gap-1.5 py-2 px-4 rounded-full text-xs font-bold transition-all border ${promoClass}`}
                  >
                    {chip.isPromo && (
                      <Flame
                        size={13}
                        className={active ? 'text-[#F4A26B]' : 'text-[#254F3A]'}
                      />
                    )}
                    <span>{chip.label}</span>
                    {chip.badge && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#FF6B5B] text-white text-[9px] font-extrabold leading-none">
                        {chip.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {isLoadingProducts && allProducts.length === 0 ? (
            <section className="flex flex-col gap-5 w-full mb-10">
              <div className="h-7 w-56 rounded-full bg-[#EDEAE4] animate-pulse" />
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 w-full">
                {[...Array(6)].map((_, i) => (
                  <div
                    key={i}
                    className="flex flex-col bg-white rounded-2xl border border-[#EDEAE4] overflow-hidden animate-pulse"
                  >
                    <div className="w-full aspect-[3/4] bg-[#F5F3EF]" />
                    <div className="p-3 flex flex-col gap-2">
                      <div className="h-3.5 w-3/4 rounded-full bg-[#EDEAE4]" />
                      <div className="h-5 w-20 rounded-full bg-[#FFF1EE] mt-1" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : allProducts.length === 0 ? (
            <section className="py-16 px-6 rounded-2xl border border-[#EDEAE4] bg-white shadow-soft flex flex-col items-center justify-center text-center w-full mb-10">
              <div className="w-14 h-14 rounded-full bg-[#FAF9F6] border border-[#EDEAE4] flex items-center justify-center mb-4">
                <PackageOpen size={26} className="text-[#6B7280]" />
              </div>
              <h2 className="text-xl font-extrabold text-[#2D3142]">Nenhum produto cadastrado ainda</h2>
              <p className="text-sm text-[#6B7280] max-w-md mt-1.5 leading-relaxed">
                Assim que os produtos forem cadastrados no ERP, eles aparecerão automaticamente aqui.
              </p>
              <button
                onClick={() => fetchProductsFromERP()}
                className="mt-5 px-5 py-2.5 rounded-full bg-[#FF6B5B] hover:bg-[#E4602C] text-white text-xs font-extrabold flex items-center gap-2 shadow-xs transition"
              >
                <RefreshCw size={14} />
                <span>Atualizar catálogo</span>
              </button>
            </section>
          ) : (
            <>
              {flashSaleItems.length > 0 && activeChip === 'todos' && (
                <section className="mb-10 flex flex-col gap-4 w-full">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-xl sm:text-2xl font-extrabold text-[#2D3142] flex items-center gap-1.5">
                        <span>Ofertas Relâmpago</span>
                        <Zap size={20} className="text-[#F4A26B] fill-[#F4A26B]" />
                      </h2>

                      <div className="flex items-center gap-1 text-xs font-mono font-extrabold">
                        <span className="px-2 py-1 rounded-lg bg-[#2D3142] text-white shadow-xs">
                          {countdown.hh}
                        </span>
                        <span className="text-[#2D3142]">:</span>
                        <span className="px-2 py-1 rounded-lg bg-[#2D3142] text-white shadow-xs">
                          {countdown.mm}
                        </span>
                        <span className="text-[#2D3142]">:</span>
                        <span className="px-2 py-1 rounded-lg bg-[#FF6B5B] text-white shadow-xs">
                          {countdown.ss}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setSearchQuery('Promoção');
                        setCurrentTab('categorias');
                      }}
                      className="text-xs sm:text-sm font-extrabold text-[#FF6B5B] hover:text-[#E4602C] inline-flex items-center gap-1 transition"
                    >
                      <span>Ver todas</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 w-full">
                    {flashSaleItems.map((item) => (
                      <ProductCard key={item.id} product={item} />
                    ))}
                  </div>
                </section>
              )}

              <section className="flex flex-col gap-5 w-full mb-10">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#2D3142]">
                      {activeChip === 'todos'
                        ? 'Catálogo'
                        : chips.find((c) => c.id === activeChip)?.label || 'Catálogo'}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5 font-medium">
                      {filteredCatalog.length}{' '}
                      {filteredCatalog.length === 1 ? 'peça disponível' : 'peças disponíveis'}
                    </p>
                  </div>
                  <button
                    onClick={() => fetchProductsFromERP()}
                    className="text-xs font-bold text-[#6B7280] hover:text-[#FF6B5B] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#EDEAE4] transition"
                  >
                    <RefreshCw size={13} className={isLoadingProducts ? 'animate-spin' : ''} />
                    <span>Atualizar</span>
                  </button>
                </div>

                {filteredCatalog.length === 0 ? (
                  <div className="py-12 text-center rounded-3xl border border-[#EDEAE4] bg-white shadow-xs">
                    <p className="text-lg font-extrabold text-[#2D3142]">
                      Nenhuma peça nesta categoria
                    </p>
                    <button
                      onClick={() => setActiveChip('todos')}
                      className="mt-3 px-5 py-2 rounded-full bg-[#FF6B5B] hover:bg-[#E4602C] text-white text-xs font-bold transition"
                    >
                      Ver todo o catálogo
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 w-full">
                    {filteredCatalog.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
};
