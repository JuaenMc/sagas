import React from 'react';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { Product } from '../types';
import { useCart } from '../context/CartContext';

interface ProductCardProps {
  product: Product;
  compact?: boolean;
  showQuickAdd?: boolean;
  highlightBadge?: string;
  flashProgressPct?: number;
}

const isTechnicalBadge = (badge?: string) => {
  if (!badge) return false;
  const lower = badge.toLowerCase();
  return (
    lower.includes('erp') ||
    lower.includes('sincroniz') ||
    lower.includes('varia') ||
    lower.includes('ai-native') ||
    lower.includes('m2m')
  );
};

const resolveEffectiveStock = (product: Product): number => {
  if (typeof product.stock === 'number' && !Number.isNaN(product.stock)) {
    return product.stock;
  }
  if (product.variations && product.variations.length > 0) {
    return product.variations.reduce((sum, v) => sum + (v.stock || 0), 0);
  }
  return product.inStock ? 1 : 0;
};

const shortOfferBadge = (product: Product, highlightBadge?: string): string | null => {
  if (resolveEffectiveStock(product) <= 0) return 'Esgotado';
  if (product.discountPercent && product.discountPercent > 0) {
    return `-${product.discountPercent}%`;
  }
  if (product.originalPrice && product.originalPrice > product.price) {
    const pct = Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
    if (pct > 0) return `-${pct}%`;
  }
  if (product.isFlashSale) return 'Oferta';
  if (product.isComboEligible || product.badge?.toLowerCase().includes('combo')) return 'Combo';
  if (highlightBadge) return highlightBadge;
  if (product.badge && !isTechnicalBadge(product.badge) && product.badge.length <= 18) {
    return product.badge;
  }
  return null;
};

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  compact = false,
  showQuickAdd = true,
  highlightBadge,
  flashProgressPct,
}) => {
  const { openProductDetail, toggleFavorite, isFavorite, addToCart } = useCart();

  const favorited = isFavorite(product.id);
  const displayImg = product.coverImageUrl || product.images?.[0] || '';
  const displayName = product.title || product.name;
  const isOutOfStock = resolveEffectiveStock(product) <= 0;
  const badge = shortOfferBadge(product, highlightBadge);
  const pixPrice = product.price * 0.95;

  return (
    <article
      onClick={() => openProductDetail(product)}
      className={`cursor-pointer flex flex-col bg-white rounded-2xl border border-[#EDEAE4] shadow-xs hover:shadow-md transition-all overflow-hidden group ${
        compact ? 'w-44 sm:w-48 shrink-0' : 'w-full'
      }`}
    >
      <div className="relative w-full aspect-[3/4] bg-[#F5F3EF] overflow-hidden flex items-center justify-center rounded-t-2xl">
        {displayImg ? (
          <img
            src={displayImg}
            alt={displayName}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            loading="lazy"
          />
        ) : (
          <ShoppingBag size={28} className="text-[#6B7280]/40" />
        )}

        {badge && (
          <div className="absolute top-2.5 left-2.5">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide shadow-xs ${
                badge === 'Esgotado'
                  ? 'bg-[#2D3142] text-white'
                  : badge === 'Combo'
                  ? 'bg-[#EAF4E4] text-[#254F3A] border border-[#A8C686]/60'
                  : badge === 'Mais Vendido'
                  ? 'bg-[#2D3142] text-white'
                  : 'bg-[#FF6B5B] text-white'
              }`}
            >
              {badge}
            </span>
          </div>
        )}

        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(product.id);
          }}
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 shadow-xs flex items-center justify-center transition active:scale-90 ${
            favorited ? 'text-[#FF6B5B]' : 'text-[#6B7280] hover:text-[#FF6B5B]'
          }`}
          aria-label="Favoritar produto"
        >
          <Heart size={15} className={favorited ? 'fill-[#FF6B5B]' : ''} />
        </button>

        {showQuickAdd && !isOutOfStock && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              addToCart(
                product,
                product.colors?.[0]?.name || 'Padrão',
                product.sizes?.[0] || 'M'
              );
            }}
            className="absolute bottom-2.5 left-2.5 right-2.5 py-2 rounded-full bg-[#FF6B5B] hover:bg-[#E4602C] text-white text-[11px] font-bold shadow-md opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 hidden sm:flex items-center justify-center gap-1.5"
          >
            <ShoppingBag size={13} />
            <span>Adicionar</span>
          </button>
        )}
      </div>

      <div className={`p-3 flex flex-col flex-1 ${compact ? 'gap-1' : 'gap-1.5'}`}>
        {product.colors && product.colors.length > 0 && (
          <div className="flex items-center gap-1 mb-0.5">
            {product.colors.slice(0, 4).map((color) => (
              <span
                key={color.name}
                title={color.name}
                className="w-2.5 h-2.5 rounded-full border border-[#EDEAE4]"
                style={{ backgroundColor: color.hex || '#ccc' }}
              />
            ))}
            {product.colors.length > 4 && (
              <span className="text-[10px] text-[#6B7280]">+{product.colors.length - 4}</span>
            )}
          </div>
        )}

        <h3
          className={`font-bold text-[#2D3142] leading-snug line-clamp-2 ${
            compact ? 'text-xs' : 'text-[13px]'
          }`}
        >
          {displayName}
        </h3>

        {product.rating > 0 && (
          <div className="flex items-center gap-1 text-[11px] text-[#6B7280]">
            <Star size={12} className="text-[#F4A26B] fill-[#F4A26B]" />
            <span className="font-bold text-[#2D3142]">{product.rating.toFixed(1)}</span>
            {product.reviewsCount > 0 && <span>({product.reviewsCount})</span>}
          </div>
        )}

        <div className="flex flex-col mt-auto pt-1">
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="text-[11px] text-[#6B7280] line-through">
              R$ {product.originalPrice.toFixed(2).replace('.', ',')}
            </span>
          )}
          <span className="text-base font-extrabold text-[#FF6B5B] leading-none">
            R$ {product.price.toFixed(2).replace('.', ',')}
          </span>
          <span className="text-[10px] text-[#6B7280] mt-1">
            6x de R$ {(product.price / 6).toFixed(2).replace('.', ',')} s/ juros
          </span>
          <span className="text-[10px] font-semibold text-[#254F3A] mt-0.5">
            R$ {pixPrice.toFixed(2).replace('.', ',')} no PIX
          </span>

          {flashProgressPct !== undefined && (
            <div className="mt-2 space-y-1">
              <div className="w-full h-1.5 rounded-full bg-[#FFF1EE] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#FF6B5B] to-[#F4A26B]"
                  style={{ width: `${Math.min(100, Math.max(10, flashProgressPct))}%` }}
                />
              </div>
              <span className="text-[10px] font-bold text-[#E4602C] block">
                {flashProgressPct}% vendido
              </span>
            </div>
          )}

          {showQuickAdd && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (isOutOfStock) return;
                addToCart(
                  product,
                  product.colors?.[0]?.name || 'Padrão',
                  product.sizes?.[0] || 'M'
                );
              }}
              disabled={isOutOfStock}
              className={`sm:hidden mt-2.5 w-full py-2 rounded-full text-[11px] font-bold flex items-center justify-center gap-1.5 transition ${
                isOutOfStock
                  ? 'bg-[#F4F1EC] text-[#6B7280] cursor-not-allowed'
                  : 'bg-[#FF6B5B] hover:bg-[#E4602C] text-white shadow-xs'
              }`}
            >
              <ShoppingBag size={13} />
              <span>{isOutOfStock ? 'Esgotado' : 'Adicionar'}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
