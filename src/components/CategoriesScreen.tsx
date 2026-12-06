import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useCart } from '../context/CartContext';
import {
  SlidersHorizontal,
  Check,
  X,
  RefreshCw,
  AlertCircle,
  PackageOpen,
  ChevronRight,
} from 'lucide-react';
import { ProductCard } from './ProductCard';

const FREE_SHIPPING_MIN = 199;

type SortOption = 'mais_vendidos' | 'menor_preco' | 'maior_preco' | 'melhores_avaliados';

type DeptFilter = 'todos' | 'feminino' | 'infantil' | 'combos' | 'ofertas';

export const CategoriesScreen: React.FC = () => {
  const {
    setCurrentTab,
    products,
    isLoadingProducts,
    productsError,
    isSyncedWithErp,
    fetchProductsFromERP,
    searchQuery,
    setSearchQuery,
  } = useCart();

  const hasAttemptedRef = useRef(false);

  useEffect(() => {
    if (
      !hasAttemptedRef.current &&
      products.length === 0 &&
      !isSyncedWithErp &&
      !isLoadingProducts &&
      !productsError
    ) {
      hasAttemptedRef.current = true;
      fetchProductsFromERP();
    }
  }, [products.length, isSyncedWithErp, isLoadingProducts, productsError, fetchProductsFromERP]);

  const allProducts = products || [];

  const [filterFreeShipping, setFilterFreeShipping] = useState(false);
  const [filterMax50, setFilterMax50] = useState(false);
  const [deptFilter, setDeptFilter] = useState<DeptFilter>('todos');
  const [sortBy, setSortBy] = useState<SortOption>('mais_vendidos');
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  // Sync department chips with header/footer searchQuery when it looks like a category intent
  useEffect(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      setDeptFilter('todos');
      return;
    }
    if (q.includes('femin') || q.includes('vestido') || q.includes('conjunto')) {
      setDeptFilter('feminino');
    } else if (q.includes('infan') || q.includes('beb')) {
      setDeptFilter('infantil');
    } else if (q.includes('combo')) {
      setDeptFilter('combos');
    } else if (q.includes('promo') || q.includes('oferta') || q.includes('off')) {
      setDeptFilter('ofertas');
    }
  }, [searchQuery]);

  const activeFiltersCount =
    (filterFreeShipping ? 1 : 0) + (filterMax50 ? 1 : 0) + (deptFilter !== 'todos' ? 1 : 0);

  const displayedProducts = useMemo(() => {
    let list = [...allProducts];
    const q = searchQuery.trim().toLowerCase();

    if (q) {
      list = list.filter((p) => {
        const name = (p.title || p.name || '').toLowerCase();
        const category = (p.category || '').toLowerCase();
        const sub = (p.subCategory || '').toLowerCase();
        const badge = (p.badge || '').toLowerCase();
        return (
          name.includes(q) ||
          category.includes(q) ||
          sub.includes(q) ||
          badge.includes(q) ||
          (q.includes('promo') &&
            (Boolean(p.isFlashSale) ||
              Boolean(p.discountPercent) ||
              Boolean(p.originalPrice && p.originalPrice > p.price))) ||
          (q.includes('combo') && (p.isComboEligible || category.includes('combo')))
        );
      });
    }

    if (deptFilter === 'feminino') {
      list = list.filter((p) => {
        const c = (p.category || '').toLowerCase();
        const s = (p.subCategory || '').toLowerCase();
        return c.includes('femin') || s.includes('femin') || c === 'mulher';
      });
    } else if (deptFilter === 'infantil') {
      list = list.filter((p) => {
        const c = (p.category || '').toLowerCase();
        const s = (p.subCategory || '').toLowerCase();
        return c.includes('infan') || c.includes('beb') || s.includes('infan') || Boolean(p.ageGroup);
      });
    } else if (deptFilter === 'combos') {
      list = list.filter(
        (p) =>
          p.isComboEligible ||
          (p.category || '').toLowerCase().includes('combo') ||
          (p.badge || '').toLowerCase().includes('combo')
      );
    } else if (deptFilter === 'ofertas') {
      list = list.filter(
        (p) =>
          Boolean(p.isFlashSale) ||
          Boolean(p.discountPercent && p.discountPercent > 0) ||
          Boolean(p.originalPrice && p.originalPrice > p.price)
      );
    }

    if (filterMax50) {
      list = list.filter((p) => p.price <= 50.0);
    }

    if (filterFreeShipping) {
      list = list.filter(
        (p) =>
          p.price >= FREE_SHIPPING_MIN ||
          (p.secondaryBadge || '').toLowerCase().includes('frete')
      );
    }

    if (sortBy === 'menor_preco') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'maior_preco') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'melhores_avaliados') {
      list.sort((a, b) => b.rating - a.rating);
    } else {
      list.sort((a, b) => (b.reviewsCount || 0) - (a.reviewsCount || 0));
    }

    return list;
  }, [allProducts, searchQuery, filterMax50, filterFreeShipping, sortBy, deptFilter]);

  const pageTitle = searchQuery.trim()
    ? searchQuery.trim()
    : deptFilter === 'todos'
      ? 'Catálogo'
      : deptFilter.charAt(0).toUpperCase() + deptFilter.slice(1);

  const deptChips: { id: DeptFilter; label: string }[] = [
    { id: 'todos', label: 'Todos' },
    { id: 'feminino', label: 'Feminino' },
    { id: 'infantil', label: 'Infantil' },
    { id: 'combos', label: 'Combos' },
    { id: 'ofertas', label: 'Ofertas' },
  ];

  return (
    <div className="flex flex-col w-full pb-12 text-sagas-ink relative animate-fade-in">
      {/* Breadcrumb / page header — no duplicate global header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 mb-4 border-b border-sagas-border">
        <div>
          <nav className="flex items-center gap-1.5 text-[11px] text-sagas-stone mb-2">
            <button
              onClick={() => {
                setSearchQuery('');
                setCurrentTab('home');
              }}
              className="hover:text-sagas-ink transition"
            >
              Início
            </button>
            <ChevronRight size={12} />
            <span className="text-sagas-ink font-medium">Catálogo</span>
            {searchQuery.trim() && (
              <>
                <ChevronRight size={12} />
                <span className="text-sagas-ink font-medium truncate max-w-[160px]">
                  {searchQuery.trim()}
                </span>
              </>
            )}
          </nav>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2D3142] tracking-tight">
            {pageTitle}
          </h1>
          <p className="text-sm text-[#6B7280] mt-1 font-medium">
            {displayedProducts.length}{' '}
            {displayedProducts.length === 1 ? 'peça encontrada' : 'peças encontradas'}
          </p>
        </div>

        <button
          onClick={() => fetchProductsFromERP()}
          className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#EDEAE4] bg-white text-xs font-bold text-[#2D3142] hover:border-[#FF6B5B] hover:text-[#FF6B5B] transition self-start sm:self-auto"
        >
          <RefreshCw size={14} className={isLoadingProducts ? 'animate-spin text-[#FF6B5B]' : ''} />
          <span>Atualizar</span>
        </button>
      </div>

      {/* Filters bar */}
      <div className="flex flex-col gap-3 mb-5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setIsFilterModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#EDEAE4] bg-white text-xs font-bold text-[#2D3142] hover:border-[#FF6B5B] shrink-0 transition"
          >
            <SlidersHorizontal size={14} />
            <span>Filtros</span>
            {activeFiltersCount > 0 && (
              <span className="min-w-[16px] h-4 px-1 rounded-full bg-[#FF6B5B] text-white text-[10px] flex items-center justify-center font-extrabold">
                {activeFiltersCount}
              </span>
            )}
          </button>

          {deptChips.map((chip) => {
            const active = deptFilter === chip.id;
            return (
              <button
                key={chip.id}
                onClick={() => {
                  setDeptFilter(chip.id);
                  if (chip.id === 'todos') setSearchQuery('');
                  else if (chip.id === 'ofertas') setSearchQuery('Promoção');
                  else setSearchQuery(chip.label);
                }}
                className={`px-4 py-2 rounded-full text-xs font-bold shrink-0 border transition-colors ${
                  active
                    ? 'bg-[#2D3142] text-white border-[#2D3142]'
                    : 'bg-white text-[#2D3142] border-[#EDEAE4] hover:border-[#FF6B5B]/50 hover:text-[#FF6B5B]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}

          <button
            onClick={() => setFilterFreeShipping(!filterFreeShipping)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold shrink-0 border transition-colors ${
              filterFreeShipping
                ? 'bg-[#EAF4E4] text-[#254F3A] border-[#A8C686]'
                : 'bg-white text-[#6B7280] border-[#EDEAE4] hover:border-[#A8C686]'
            }`}
          >
            <Check size={13} />
            <span>Frete grátis (≥ R$ 199)</span>
          </button>
        </div>

        <div className="flex items-center justify-between text-xs text-sagas-stone">
          <span>
            <strong className="text-sagas-ink font-semibold">{displayedProducts.length}</strong>{' '}
            produtos
          </span>
          <div className="flex items-center gap-1.5">
            <span>Ordenar:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="bg-transparent font-semibold text-sagas-ink border-none focus:outline-none cursor-pointer text-xs"
            >
              <option value="mais_vendidos">Mais vendidos</option>
              <option value="menor_preco">Menor preço</option>
              <option value="maior_preco">Maior preço</option>
              <option value="melhores_avaliados">Melhor avaliados</option>
            </select>
          </div>
        </div>
      </div>

      {productsError && (
        <div className="mb-4 p-3 bg-sagas-terracottaSoft border border-sagas-border rounded-lg flex items-center justify-between text-xs text-sagas-ink gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle size={16} className="text-sagas-terracotta shrink-0" />
            <span className="truncate">{productsError}</span>
          </div>
          <button
            onClick={() => fetchProductsFromERP()}
            className="px-2.5 py-1 bg-sagas-ink text-white rounded-lg font-semibold text-[11px] flex items-center gap-1 shrink-0"
          >
            <RefreshCw size={11} />
            <span>Reconectar</span>
          </button>
        </div>
      )}

      {isLoadingProducts && allProducts.length === 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 w-full">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex flex-col bg-white rounded-2xl border border-[#EDEAE4] overflow-hidden animate-pulse">
              <div className="w-full aspect-[3/4] bg-[#F5F3EF]" />
              <div className="p-3 flex flex-col gap-2">
                <div className="h-3.5 w-3/4 rounded-full bg-[#EDEAE4]" />
                <div className="h-5 w-20 rounded-full bg-[#FFF1EE] mt-1" />
              </div>
            </div>
          ))}
        </div>
      ) : displayedProducts.length === 0 ? (
        <div className="py-14 px-6 rounded-2xl border border-[#EDEAE4] bg-white shadow-soft flex flex-col items-center justify-center text-center max-w-xl mx-auto w-full">
          <PackageOpen size={28} className="text-[#FF6B5B] mb-3" />
          <h3 className="text-xl font-extrabold text-[#2D3142]">
            {allProducts.length === 0 ? 'Nenhum produto cadastrado ainda' : 'Nenhuma peça encontrada'}
          </h3>
          <p className="text-sm text-[#6B7280] max-w-sm mt-1 leading-relaxed">
            {allProducts.length === 0
              ? 'Assim que os produtos forem cadastrados no ERP, eles aparecerão automaticamente aqui.'
              : 'Ajuste os filtros ou limpe a busca para ver o catálogo completo.'}
          </p>
          <div className="mt-4 flex items-center gap-2">
            {allProducts.length > 0 && (
              <button
                onClick={() => {
                  setFilterFreeShipping(false);
                  setFilterMax50(false);
                  setDeptFilter('todos');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-full border border-[#EDEAE4] text-xs font-bold text-[#2D3142] hover:border-[#FF6B5B]"
              >
                Limpar filtros
              </button>
            )}
            <button
              onClick={() => fetchProductsFromERP()}
              className="px-4 py-2 rounded-full bg-[#FF6B5B] hover:bg-[#E4602C] text-white text-xs font-bold flex items-center gap-1.5"
            >
              <RefreshCw size={13} />
              <span>Atualizar</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 w-full">
          {displayedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {isFilterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-sagas-ink/50 animate-fade-in">
          <div className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-xl shadow-elev p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-sagas-borderSoft pb-3">
              <h3 className="font-extrabold text-xl text-sagas-ink">Filtros</h3>
              <button
                onClick={() => setIsFilterModalOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-sagas-linen flex items-center justify-center text-sagas-stone"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-sagas-ink block mb-2">Faixa de preço</label>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => setFilterMax50(true)}
                    className={`px-3.5 py-1.5 rounded-full border font-medium ${
                      filterMax50
                        ? 'bg-sagas-ink text-white border-sagas-ink'
                        : 'bg-white text-sagas-ink border-sagas-border'
                    }`}
                  >
                    Até R$ 50
                  </button>
                  <button
                    onClick={() => setFilterMax50(false)}
                    className={`px-3.5 py-1.5 rounded-full border font-medium ${
                      !filterMax50
                        ? 'bg-sagas-ink text-white border-sagas-ink'
                        : 'bg-white text-sagas-ink border-sagas-border'
                    }`}
                  >
                    Qualquer valor
                  </button>
                </div>
              </div>

              <div>
                <label className="font-semibold text-sagas-ink block mb-2">Benefícios</label>
                <button
                  onClick={() => setFilterFreeShipping(!filterFreeShipping)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border font-medium ${
                    filterFreeShipping
                      ? 'bg-sagas-sageSoft text-sagas-sage border-sagas-sage/30'
                      : 'bg-white text-sagas-ink border-sagas-border'
                  }`}
                >
                  <Check size={14} />
                  <span>Frete grátis (acima de R$ 199)</span>
                </button>
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                onClick={() => {
                  setFilterFreeShipping(false);
                  setFilterMax50(false);
                  setDeptFilter('todos');
                  setSearchQuery('');
                  setIsFilterModalOpen(false);
                }}
                className="flex-1 py-2.5 rounded-full border border-sagas-border text-xs font-semibold text-sagas-ink"
              >
                Limpar
              </button>
              <button
                onClick={() => setIsFilterModalOpen(false)}
                className="flex-1 py-2.5 rounded-full bg-sagas-terracotta hover:bg-sagas-terracottaHover text-white text-xs font-semibold"
              >
                Aplicar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
