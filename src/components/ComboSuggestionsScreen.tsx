import React, { useState } from 'react';
import { useCart } from '../context/CartContext';
import { 
  ArrowLeft, CheckCircle, Plus, Star, Heart, 
  ShoppingBag, ArrowRight, Check, Flame 
} from 'lucide-react';
import { Product } from '../types';

interface ComboSuggestionsScreenProps {
  onBack?: () => void;
}

export const ComboSuggestionsScreen: React.FC<ComboSuggestionsScreenProps> = ({ onBack }) => {
  const { cart, addToCart, setCurrentTab, closeSubScreen, openProductDetail, toggleFavorite, isFavorite, products, comboDiscount } = useCart();
  const [activeFilter, setActiveFilter] = useState('Todos no Combo');
  const [addedItems, setAddedItems] = useState<string[]>([]);

  // Eligible combo items (somente produtos realmente marcados como elegíveis para combo)
  const comboProducts = (products || []).filter(p => Boolean(p.isComboEligible));

  const filteredComboProducts = comboProducts.filter(p => {
    if (activeFilter === 'Todos no Combo') return true;
    const text = `${p.name || ''} ${p.category || ''} ${p.subCategory || ''}`.toLowerCase();
    if (activeFilter === 'Vestidos') return text.includes('vestido');
    if (activeFilter === 'Conjuntos Kids') {
      return text.includes('infant') || text.includes('kids') || text.includes('beb') || text.includes('conjunto');
    }
    if (activeFilter === 'Blusas & Tops') {
      return text.includes('blusa') || text.includes('top') || text.includes('camisa') || text.includes('cropped');
    }
    if (activeFilter === 'Até R$ 49,90') return p.price <= 49.9;
    if (activeFilter === 'Tamanho M') return (p.sizes || []).some(s => s.toUpperCase() === 'M');
    return true;
  });

  const filterChips = [
    'Todos no Combo',
    'Vestidos',
    'Conjuntos Kids',
    'Blusas & Tops',
    'Até R$ 49,90',
    'Tamanho M'
  ];

  const handleQuickAdd = (product: Product) => {
    addToCart(product, product.colors[0]?.name || 'Padrão', product.sizes[0] || 'M');
    setAddedItems(prev => [...prev, product.id]);
    setTimeout(() => {
      setAddedItems(prev => prev.filter(id => id !== product.id));
    }, 1500);
  };

  const comboCartItems = cart.filter(item => item.isComboEligible);
  const comboCountInCart = comboCartItems.reduce((acc, item) => acc + item.quantity, 0);
  const comboPieces = comboCartItems.flatMap(item => Array.from({ length: item.quantity }, () => item.name));
  const remainingComboPieces = (3 - (comboCountInCart % 3)) % 3;
  const comboProgress = comboCountInCart > 0 && remainingComboPieces === 0
    ? 100
    : ((comboCountInCart % 3) / 3) * 100;

  return (
    <div className="flex flex-col w-full text-sagas-ink pb-28 animate-fade-in">
      <div className="flex items-center justify-between pb-4 mb-2 border-b border-sagas-border">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack || closeSubScreen}
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-sagas-borderSoft"
            aria-label="Voltar"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="font-extrabold text-2xl text-sagas-ink">Monte seu combo</h1>
            <p className="text-xs text-sagas-stone">Escolha suas peças favoritas</p>
          </div>
        </div>
        <button
          onClick={() => {
            closeSubScreen();
            setCurrentTab('carrinho');
          }}
          className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-sagas-borderSoft relative"
          aria-label="Carrinho"
        >
          <ShoppingBag size={20} />
          {cart.length > 0 && (
            <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-sagas-terracotta text-white text-[10px] font-semibold flex items-center justify-center">
              {cart.length}
            </span>
          )}
        </button>
      </div>

      <section className="pt-2 pb-3 border-b border-sagas-border mb-3">
        <div className="bg-sagas-white p-4 border border-sagas-border flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Flame size={16} className="text-sagas-terracotta shrink-0" />
              <span className="font-bold text-sm text-sagas-ink truncate">
                {comboCountInCart > 0 && remainingComboPieces === 0
                  ? 'Combo completo!'
                  : comboCountInCart > 0
                    ? `Faltam ${remainingComboPieces} peças para completar o combo`
                    : 'Adicione peças para montar seu combo'}
              </span>
            </div>
            <span className="bg-sagas-sageSoft text-[#2F5D46] text-xs font-bold px-2.5 py-0.5 rounded-full shrink-0">
              {comboDiscount > 0 ? `Economia de R$ ${comboDiscount.toFixed(2).replace('.', ',')}` : 'Desconto calculado na sacola'}
            </span>
          </div>

          {/* Stepper / Progress Bar */}
          <div className="flex items-center gap-2 mt-1">
            <div className="flex-1 flex flex-col gap-1.5">
              <div className="h-2 w-full bg-sagas-image rounded-full overflow-hidden flex">
                <div
                  className="h-full bg-sagas-terracotta rounded-full transition-all duration-500"
                  style={{ width: `${comboProgress}%` }}
                ></div>
              </div>
              <div className="flex justify-between items-center text-[11px]">
                {[0, 1, 2].map(index => {
                  const pieceName = comboPieces[index];
                  return (
                    <span
                      key={index}
                      className={`flex items-center gap-0.5 font-semibold ${
                        pieceName ? 'text-[#2F5D46]' : 'text-sagas-stone'
                      }`}
                    >
                      {pieceName ? <CheckCircle size={13} /> : null}
                      {pieceName ? `${index + 1}. ${pieceName}` : `Escolha a peça ${index + 1}`}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Quick Filter Horizontal Carousel */}
        <div className="flex items-center gap-2 overflow-x-auto pt-3 pb-1 no-scrollbar">
          {filterChips.map(chip => (
            <button
              key={chip}
              onClick={() => setActiveFilter(chip)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all shadow-soft ${
                activeFilter === chip
                  ? 'bg-sagas-ink text-white'
                  : 'bg-sagas-white text-sagas-ink hover:bg-sagas-linen border border-sagas-border'
              }`}
            >
              {chip}
            </button>
          ))}
        </div>
      </section>

      {/* Section Narrative Header */}
      <div className="px-4 pt-3 pb-2 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-sagas-ink">Sugestões para seu combo</h2>
          <p className="text-xs text-sagas-stone">Escolha entre as peças disponíveis no catálogo</p>
        </div>
        <span className="text-xs font-bold text-sagas-terracotta cursor-pointer hover:underline">
          Filtrar ({filteredComboProducts.length})
        </span>
      </div>

      {/* Product Discovery Grid (Responsive) */}
      <section className="px-4">
        {filteredComboProducts.length === 0 ? (
          <div className="py-12 px-6 border border-sagas-border bg-sagas-white rounded-2xl text-center">
            <p className="text-sm font-semibold text-sagas-ink">Nenhuma peça elegível para combo encontrada.</p>
            <p className="text-xs text-sagas-stone mt-1">
              {activeFilter !== 'Todos no Combo'
                ? 'Tente outro filtro ou volte para "Todos no Combo".'
                : 'No momento não há produtos marcados como elegíveis para combo no catálogo.'}
            </p>
          </div>
        ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {filteredComboProducts.map(product => {
            const isAdded = addedItems.includes(product.id);
            const favorited = isFavorite(product.id);
            const imageUrl = product.coverImageUrl || product.images?.[0] || '';
            const isOutOfStock = (product.stock ?? 0) <= 0;
            return (
              <article
                key={product.id}
                className="bg-sagas-white rounded-2xl p-3 shadow-soft border border-sagas-borderSoft flex flex-col justify-between relative group hover:shadow-md transition-all"
              >
                <div
                  onClick={() => openProductDetail(product)}
                  className="relative w-full aspect-[3/4] rounded-xl overflow-hidden bg-sagas-image mb-2 cursor-pointer"
                >
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-sagas-linen text-sagas-stone text-xs gap-1">
                      <ShoppingBag size={22} className="opacity-50" />
                      <span>Sem imagem</span>
                    </div>
                  )}
                  <span className="absolute top-2 left-2 bg-sagas-terracotta text-white text-[10px] font-semibold px-2 py-0.5 rounded-full shadow-soft">
                    Elegível para combo
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(product.id);
                    }}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-sagas-white/90 backdrop-blur-xs flex items-center justify-center text-sagas-stone shadow-soft active:scale-90 transition-transform"
                  >
                    <Heart size={14} className={favorited ? 'text-sagas-terracotta fill-[#C85A3F]' : ''} />
                  </button>
                </div>

                <div className="flex flex-col flex-1 justify-between">
                  <div onClick={() => openProductDetail(product)} className="cursor-pointer">
                    {product.rating > 0 && (
                      <div className="flex items-center gap-1 mb-1">
                        <Star size={12} className="text-[#F4A26B] fill-[#F4A26B]" />
                        <span className="text-xs font-bold text-sagas-ink">{product.rating.toFixed(1)}</span>
                        {product.reviewsCount > 0 && (
                          <span className="text-[10px] text-sagas-stone">({product.reviewsCount})</span>
                        )}
                      </div>
                    )}
                    <h3 className="text-xs font-bold text-sagas-ink line-clamp-1">
                      {product.name}
                    </h3>
                    <p className="text-[11px] text-sagas-stone truncate mt-0.5">
                      {product.subCategory || product.category || 'Catálogo'}
                    </p>
                  </div>

                  <div className="mt-2 pt-1 flex items-end justify-between border-t border-sagas-borderSoft">
                    <div className="flex flex-col">
                      {product.originalPrice && product.originalPrice > product.price && (
                        <span className="text-[10px] text-sagas-stone line-through">
                          R$ {product.originalPrice.toFixed(2).replace('.', ',')}
                        </span>
                      )}
                      <div className="flex items-baseline gap-1">
                        <span className="text-sm font-semibold text-sagas-terracotta">
                          R$ {product.price.toFixed(2).replace('.', ',')}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => !isOutOfStock && handleQuickAdd(product)}
                      className={`w-9 h-9 rounded-full flex items-center justify-center shadow-md active:scale-90 transition-all ${
                        isOutOfStock
                          ? 'bg-sagas-image text-sagas-stone cursor-not-allowed'
                          : isAdded
                            ? 'bg-[#2F5D46] text-white'
                            : 'bg-sagas-terracotta hover:bg-sagas-terracottaHover text-white'
                      }`}
                      aria-label={isOutOfStock ? 'Produto esgotado' : 'Adicionar ao Combo'}
                    >
                      {isAdded ? <Check size={16} /> : <Plus size={18} />}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        )}
      </section>

      {/* Sticky Bottom Floating Combo Bar */}
      <aside className="fixed bottom-0 inset-x-0 z-40 bg-sagas-white/95 backdrop-blur-md p-3 px-4 border-t border-sagas-border shadow-xl w-full lg:hidden flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex -space-x-2.5 items-center">
            {cart.slice(0, 2).map((item, idx) =>
              item.image ? (
                <img
                  key={idx}
                  src={item.image}
                  alt={item.name}
                  className="w-10 h-10 rounded-full object-cover ring-2 ring-white shadow-soft"
                />
              ) : (
                <div
                  key={idx}
                  className="w-10 h-10 rounded-full bg-sagas-image ring-2 ring-white flex items-center justify-center text-sagas-stone shadow-soft"
                >
                  <ShoppingBag size={14} />
                </div>
              )
            )}
            <div className="w-10 h-10 rounded-full bg-[#FFEBE8] ring-2 ring-white flex items-center justify-center text-sagas-terracotta shadow-soft">
              <Plus size={18} className="animate-bounce" />
            </div>
          </div>
          <div className="flex flex-col min-w-0 pl-1">
            <span className="text-xs font-bold text-sagas-ink truncate">
              {comboCountInCart} {comboCountInCart === 1 ? 'peça' : 'peças'} no combo
            </span>
            <span className="text-[11px] font-bold text-sagas-terracotta">
              {remainingComboPieces === 0 && comboCountInCart > 0
                ? 'Combo completo'
                : `Faltam ${comboCountInCart === 0 ? 3 : remainingComboPieces} peças`}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            closeSubScreen();
            setCurrentTab('carrinho');
          }}
          className="h-11 px-4 bg-sagas-terracotta hover:bg-sagas-terracottaHover text-white rounded-full font-bold text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition-all shrink-0"
        >
          <span>Ver Carrinho</span>
          <ArrowRight size={14} />
        </button>
      </aside>
    </div>
  );
};
