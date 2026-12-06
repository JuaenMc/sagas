import React, { useState } from 'react';
import { useCart } from '../context/CartContext';
import { Heart, ShoppingBag } from 'lucide-react';
import { ProductCard } from './ProductCard';

export const FavoritesScreen: React.FC = () => {
  const {
    favorites,
    toggleFavorite,
    setCurrentTab,
    showToast,
    products,
    cart,
  } = useCart();
  const allProducts = products || [];
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<
    'todos' | 'feminino' | 'infantil'
  >('todos');

  const favoritedProducts = allProducts.filter((p) => favorites.includes(p.id));

  const filteredProducts = favoritedProducts.filter((p) => {
    if (activeCategoryFilter === 'feminino') {
      return (p.category || '').toLowerCase().includes('femin');
    }
    if (activeCategoryFilter === 'infantil') {
      return (
        (p.category || '').toLowerCase().includes('infan') ||
        (p.category || '').toLowerCase().includes('beb')
      );
    }
    return true;
  });

  return (
    <div className="flex flex-col w-full pb-16 text-sagas-ink animate-fade-in">
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-sagas-border">
        <div>
          <h1 className="font-extrabold text-3xl text-sagas-ink">Favoritos</h1>
          <p className="text-sm text-sagas-stone mt-1">
            {favoritedProducts.length}{' '}
            {favoritedProducts.length === 1 ? 'peça salva' : 'peças salvas'}
          </p>
        </div>
        {favoritedProducts.length > 0 && (
          <button
            onClick={() => {
              favorites.forEach((id) => toggleFavorite(id));
              showToast('Lista de favoritos limpa');
            }}
            className="text-xs font-semibold text-sagas-stone hover:text-sagas-terracotta"
          >
            Limpar
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar mb-5">
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'todos', label: `Todos (${favoritedProducts.length})` },
              { id: 'feminino', label: 'Feminino' },
              { id: 'infantil', label: 'Infantil' },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              onClick={() => setActiveCategoryFilter(chip.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold border transition ${
                activeCategoryFilter === chip.id
                  ? 'bg-sagas-ink text-white border-sagas-ink'
                  : 'bg-sagas-white text-sagas-ink border-sagas-border hover:border-sagas-terracotta/50'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={() => setCurrentTab('carrinho')}
            className="text-sagas-terracotta text-[11px] font-semibold flex items-center gap-1 shrink-0"
          >
            <ShoppingBag size={14} />
            Ver sacola ({cart.length})
          </button>
        )}
      </div>

      {filteredProducts.length === 0 ? (
        <div className="py-16 px-6 rounded-2xl shadow-soft flex flex-col items-center justify-center text-center space-y-3 border border-sagas-border bg-sagas-white">
          <Heart size={28} className="text-sagas-terracotta" />
          <h3 className="font-bold text-xl text-sagas-ink">Nenhuma peça favorita</h3>
          <p className="text-sm text-sagas-stone max-w-xs">
            Salve peças enquanto navega pela vitrine para encontrá-las aqui.
          </p>
          <button
            onClick={() => setCurrentTab('categorias')}
            className="mt-2 px-5 py-2.5 rounded-full bg-sagas-terracotta hover:bg-sagas-terracottaHover text-white text-xs font-semibold transition"
          >
            Explorar catálogo
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};
