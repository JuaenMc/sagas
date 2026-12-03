import React, { useEffect, useMemo, useState } from 'react';
import { useCart } from '../context/CartContext';
import {
  AlertCircle,
  RefreshCw,
  PackageOpen,
  ArrowRight,
  Truck,
  RotateCcw,
  CreditCard,
  ShieldCheck,
  Zap,
  Flame,
  Sparkles,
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

const HERO_SLIDES = [
  {
    pill: 'Combo: 3 Peças por R$ 100',
    title: 'Coleção Primavera / Verão 2025',
    subtitle: 'Leveza, frescor e looks combinando para a família.',
    ctaLabel: 'Comprar Agora',
    targetQuery: 'Combo',
    image:
      'https://images.unsplash.com/photo-1609234656388-0ff363383899?auto=format&fit=crop&w=1600&q=85',
  },
  {
    pill: 'Novidades da Semana',
    title: 'Moda Feminina com Conforto & Cor',
    subtitle: 'Vestidos fluidos, conjuntos versáteis e modelagem brasileira.',
    ctaLabel: 'Ver Looks Femininos',
    targetQuery: 'Feminino',
    image:
      'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1600&q=85',
  },
  {
    pill: 'Algodão 100% Orgânico',
    title: 'Moda Infantil Feita para Brincar',
    subtitle: 'Tecidos macios, respiráveis e resistentes para todas as fases.',
    ctaLabel: 'Explorar Infantil',
    targetQuery: 'Infantil',
    image:
      'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=1600&q=85',
  },
];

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
  const [heroIndex, setHeroIndex] = useState(0);
  const [countdown, setCountdown] = useState({ hh: '04', mm: '28', ss: '12' });

  // Countdown visual de Ofertas Relâmpago (até a próxima janela de 6h)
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

  const flashSaleItems = useMemo(() => {
    const flagged = allProducts.filter(
      (p) =>
        p.isFlashSale ||
        (p.discountPercent && p.discountPercent > 0) ||
        (p.originalPrice && p.originalPrice > p.price) ||
        p.badge?.toLowerCase().includes('off')
    );
    return flagged.length > 0 ? flagged.slice(0, 6) : allProducts.slice(0, 6);
  }, [allProducts]);

  const activeSlide = HERO_SLIDES[heroIndex] || HERO_SLIDES[0];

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
            <span>Reconectar</span>
          </button>
        </div>
      )}

      {searchQuery.trim().length > 0 ? (
        <section className="flex flex-col gap-5">
          <div className="flex items-end justify-between gap-3 pb-3 border-b border-[#EDEAE4]">
            <div>
              <span className="text-[11px] text-[#6B7280] uppercase tracking-wider font-bold block">
                Busca no catálogo
              </span>
              <h2 className="text-2xl font-extrabold text-[#2D3142]">
                Resultados para “{searchQuery}”
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-[#6B7280]">
                {searchFilteredProducts.length}{' '}
                {searchFilteredProducts.length === 1 ? 'peça' : 'peças'}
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
            <div className="py-16 text-center bg-white rounded-3xl border border-[#EDEAE4] flex flex-col items-center gap-3 shadow-xs">
              <PackageOpen size={32} className="text-[#FF6B5B]/60" />
              <h3 className="text-xl font-extrabold text-[#2D3142]">Nenhuma peça encontrada</h3>
              <p className="text-sm text-[#6B7280] max-w-sm">
                Não encontramos resultados para “{searchQuery}”. Tente outro termo ou explore o
                catálogo completo.
              </p>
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
          {/* CHIPS DE CATEGORIA — rounded-full, ativo --neutral, Novidades + coral Novo, Promoções verde + 🔥 */}
          <section className="w-full pb-2 overflow-x-auto no-scrollbar mb-4">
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
                    {chip.isPromo && <Flame size={13} className={active ? 'text-[#F4A26B]' : 'text-[#254F3A]'} />}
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

          {/* HERO — largura total, rounded-3xl, FOTO real + gradiente escuro só embaixo + CTA coral */}
          <section className="relative w-full rounded-3xl overflow-hidden shadow-md mb-8 aspect-[16/10] sm:aspect-[21/9] lg:aspect-[24/8] min-h-[280px] max-h-[460px] bg-[#2D3142]">
            <img
              src={activeSlide.image}
              alt={activeSlide.title}
              className="w-full h-full object-cover object-center transition-all duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#2D3142]/90 via-[#2D3142]/35 to-transparent" />

            <div className="absolute inset-0 p-5 sm:p-8 lg:p-12 flex flex-col justify-end text-white">
              <div className="max-w-2xl space-y-2.5 sm:space-y-3">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FF6B5B] text-white text-[11px] sm:text-xs font-extrabold shadow-sm w-fit">
                  <Sparkles size={13} />
                  {activeSlide.pill}
                </span>

                <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.08] drop-shadow-xs">
                  {activeSlide.title}
                </h1>

                <p className="text-xs sm:text-base text-white/90 max-w-lg font-medium leading-relaxed">
                  {activeSlide.subtitle}
                </p>

                <div className="pt-1 flex items-center justify-between gap-4">
                  <button
                    onClick={() => {
                      setSearchQuery(activeSlide.targetQuery);
                      setCurrentTab('categorias');
                    }}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF6B5B] hover:bg-[#E4602C] text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-[#FF6B5B]/30 transition-all active:scale-95"
                  >
                    <span>{activeSlide.ctaLabel}</span>
                    <ArrowRight size={16} />
                  </button>

                  {/* Dots de carrossel */}
                  <div className="flex items-center gap-1.5">
                    {HERO_SLIDES.map((s, idx) => (
                      <button
                        key={s.title}
                        type="button"
                        aria-label={`Slide ${idx + 1}`}
                        onClick={() => setHeroIndex(idx)}
                        className={`h-2 rounded-full transition-all ${
                          heroIndex === idx
                            ? 'w-6 bg-[#FF6B5B]'
                            : 'w-2 bg-white/70 hover:bg-white'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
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
            <section className="py-16 px-6 rounded-3xl border border-[#EDEAE4] bg-white shadow-xs flex flex-col items-center justify-center text-center w-full mb-10">
              <div className="w-14 h-14 rounded-full bg-[#FFF1EE] flex items-center justify-center mb-4">
                <PackageOpen size={28} className="text-[#FF6B5B]" />
              </div>
              <h2 className="text-2xl font-extrabold text-[#2D3142]">Catálogo em preparação</h2>
              <p className="text-sm text-[#6B7280] max-w-md mt-2 leading-relaxed">
                As novas peças da coleção SAGAS serão publicadas em breve. Atualize para verificar
                o estoque mais recente.
              </p>
              <button
                onClick={() => fetchProductsFromERP()}
                className="mt-6 px-6 py-2.5 rounded-full bg-[#FF6B5B] hover:bg-[#E4602C] text-white text-xs font-extrabold flex items-center gap-2 shadow-sm transition"
              >
                <RefreshCw size={14} />
                <span>Atualizar catálogo</span>
              </button>
            </section>
          ) : (
            <>
              {/* OFERTAS RELÂMPAGO — ⚡ + countdown escuro (hh:mm) e laranja/coral (ss) + grid 2/3/4/5/6 */}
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
                      <ProductCard
                        key={item.id}
                        product={item}
                        flashProgressPct={75}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* TILES DE CATEGORIA — 2 cards grandes com foto + overlay escuro */}
              {activeChip === 'todos' && (
                <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mb-10 w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('Feminino');
                      setCurrentTab('categorias');
                    }}
                    className="relative rounded-3xl overflow-hidden aspect-[16/9] sm:aspect-[16/8] text-left group shadow-sm hover:shadow-md transition-all"
                  >
                    <img
                      src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=80"
                      alt="Moda Feminina"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#2D3142]/85 via-[#2D3142]/25 to-transparent" />
                    <div className="absolute inset-0 p-6 flex flex-col justify-end text-white">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#F4A26B]">
                        Novos Looks
                      </span>
                      <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">
                        Moda Feminina
                      </h3>
                      <span className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#2D3142] group-hover:bg-[#FF6B5B] group-hover:text-white text-xs font-extrabold w-fit transition-colors shadow-xs">
                        <span>Ver Looks</span>
                        <ArrowRight size={13} />
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('Infantil');
                      setCurrentTab('categorias');
                    }}
                    className="relative rounded-3xl overflow-hidden aspect-[16/9] sm:aspect-[16/8] text-left group shadow-sm hover:shadow-md transition-all"
                  >
                    <img
                      src="https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=1200&q=80"
                      alt="Moda Infantil"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#2D3142]/85 via-[#2D3142]/25 to-transparent" />
                    <div className="absolute inset-0 p-6 flex flex-col justify-end text-white">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#A8C686]">
                        Tamanhos 2 ao 16
                      </span>
                      <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">
                        Moda Infantil
                      </h3>
                      <span className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#2D3142] group-hover:bg-[#FF6B5B] group-hover:text-white text-xs font-extrabold w-fit transition-colors shadow-xs">
                        <span>Explorar</span>
                        <ArrowRight size={13} />
                      </span>
                    </div>
                  </button>
                </section>
              )}

              {/* MAIS VENDIDOS / CATÁLOGO — grid 2/3/4/5/6 */}
              <section className="flex flex-col gap-5 w-full mb-10">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#2D3142]">
                      {activeChip === 'todos'
                        ? 'Mais Vendidos'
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
                      <ProductCard
                        key={product.id}
                        product={product}
                        highlightBadge={activeChip === 'todos' ? 'Mais Vendido' : undefined}
                      />
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {/* BARRA DE CONFIANÇA — 4 itens com ícones coral/verde */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 w-full">
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-[#EDEAE4] shadow-xs">
              <div className="w-10 h-10 rounded-full bg-[#EAF4E4] text-[#254F3A] flex items-center justify-center shrink-0">
                <Truck size={19} />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#2D3142]">Frete grátis</p>
                <p className="text-[11px] text-[#6B7280]">Acima de R$ 149</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-[#EDEAE4] shadow-xs">
              <div className="w-10 h-10 rounded-full bg-[#FFF1EE] text-[#FF6B5B] flex items-center justify-center shrink-0">
                <RotateCcw size={19} />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#2D3142]">Troca em 30 dias</p>
                <p className="text-[11px] text-[#6B7280]">Primeira troca grátis</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-[#EDEAE4] shadow-xs">
              <div className="w-10 h-10 rounded-full bg-[#FFF1EE] text-[#E4602C] flex items-center justify-center shrink-0">
                <CreditCard size={19} />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#2D3142]">6x sem juros</p>
                <p className="text-[11px] text-[#6B7280]">Ou 5% OFF no PIX</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-[#EDEAE4] shadow-xs">
              <div className="w-10 h-10 rounded-full bg-[#EAF4E4] text-[#254F3A] flex items-center justify-center shrink-0">
                <ShieldCheck size={19} />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#2D3142]">Compra segura</p>
                <p className="text-[11px] text-[#6B7280]">Proteção SSL 100%</p>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
