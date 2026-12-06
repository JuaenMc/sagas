import React, { useState } from 'react';
import { useCart } from '../context/CartContext';
import { Product } from '../types';
import {
  ArrowLeft,
  Share2,
  Heart,
  Star,
  ChevronRight,
  Eye,
  Minus,
  Plus,
  Truck,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Tag,
  Sparkles,
  Check,
  ShoppingBag,
  Lock,
} from 'lucide-react';
import { VirtualFittingModal } from './VirtualFittingModal';
import { SizeGuideModal } from './SizeGuideModal';
import { getProductById } from '../services/apiClient';
import {
  generateProductJsonLd,
  injectJsonLdScript,
  removeJsonLdScript,
  updateLlmoMetaTags,
  inferProductSemanticAttributes,
  DEFAULT_OG_IMAGE,
} from '../lib/seo-schema-generator';

interface ProductDetailScreenProps {
  product: Product;
  onBack: () => void;
}

export const ProductDetailScreen: React.FC<ProductDetailScreenProps> = ({ product, onBack }) => {
  const {
    addToCart,
    toggleFavorite,
    isFavorite,
    openSubScreen,
    closeProductDetail,
  } = useCart();

  const [detailedProduct, setDetailedProduct] = useState<Product>(product);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedColor, setSelectedColor] = useState(product.colors?.[0]?.name || 'Padrão');
  const [selectedSize, setSelectedSize] = useState(product.sizes?.[0] || 'Único');
  const [quantity, setQuantity] = useState(1);
  const [isVirtualFittingOpen, setIsVirtualFittingOpen] = useState(false);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);

  // Buscar dados atualizados do ERP via getProductById(id)
  React.useEffect(() => {
    let isMounted = true;
    async function loadProduct() {
      if (!product.id) return;
      setIsLoadingDetail(true);
      try {
        const fresh = await getProductById(product.id);
        if (fresh && isMounted) {
          setDetailedProduct(fresh);
          if (
            fresh.colors &&
            fresh.colors.length > 0 &&
            !fresh.colors.some((c) => c.name === selectedColor)
          ) {
            setSelectedColor(fresh.colors[0].name);
          }
          if (
            fresh.sizes &&
            fresh.sizes.length > 0 &&
            !fresh.sizes.includes(selectedSize)
          ) {
            setSelectedSize(fresh.sizes[0]);
          }
        }
      } catch (err) {
        console.warn('[ProductDetailScreen] Não foi possível atualizar detalhes do ERP:', err);
      } finally {
        if (isMounted) setIsLoadingDetail(false);
      }
    }
    loadProduct();
    return () => {
      isMounted = false;
    };
  }, [product.id]);

  const handleSelectColor = (colorName: string) => {
    setSelectedColor(colorName);
    const vars = detailedProduct.variations || [];
    if (vars.length > 0) {
      const exactMatch = vars.find(
        (v) =>
          v.color?.toLowerCase() === colorName.toLowerCase() &&
          v.size?.toLowerCase() === selectedSize?.toLowerCase()
      );
      if (!exactMatch) {
        const firstForColor = vars.find(
          (v) => v.color?.toLowerCase() === colorName.toLowerCase()
        );
        if (firstForColor?.size) {
          setSelectedSize(firstForColor.size);
        }
      }
    }
  };

  const handleSelectSize = (sizeValue: string) => {
    setSelectedSize(sizeValue);
    const vars = detailedProduct.variations || [];
    if (vars.length > 0) {
      const exactMatch = vars.find(
        (v) =>
          v.size?.toLowerCase() === sizeValue.toLowerCase() &&
          v.color?.toLowerCase() === selectedColor?.toLowerCase()
      );
      if (!exactMatch) {
        const firstForSize = vars.find(
          (v) => v.size?.toLowerCase() === sizeValue.toLowerCase()
        );
        if (firstForSize?.color) {
          setSelectedColor(firstForSize.color);
        }
      }
    }
  };

  // Variação ativa selecionada (Tamanho + Cor)
  const activeVariation = React.useMemo(() => {
    const vars = detailedProduct.variations || [];
    if (vars.length === 0) return null;

    return (
      vars.find(
        (v) =>
          v.size?.toLowerCase() === selectedSize?.toLowerCase() &&
          v.color?.toLowerCase() === selectedColor?.toLowerCase()
      ) ||
      vars.find((v) => v.color?.toLowerCase() === selectedColor?.toLowerCase()) ||
      vars.find((v) => v.size?.toLowerCase() === selectedSize?.toLowerCase()) ||
      vars[0]
    );
  }, [detailedProduct.variations, selectedSize, selectedColor]);

  const activePrice = activeVariation?.price ?? detailedProduct.price ?? 0;
  const activeStock = activeVariation?.stock ?? detailedProduct.stock ?? 0;
  const activeSku = activeVariation?.sku || detailedProduct.masterSku || detailedProduct.id;
  const activeGtin = (
    activeVariation?.barcodeEan13 ||
    activeVariation?.gtin ||
    detailedProduct.gtin ||
    ''
  ).trim();
  const activeNcm = (detailedProduct.ncm || '').trim();
  const activeVarId = activeVariation?.id;
  const isOutOfStock = activeStock <= 0;

  React.useEffect(() => {
    if (activeStock > 0 && quantity > activeStock) {
      setQuantity(activeStock);
    } else if (activeStock <= 0 && quantity !== 1) {
      setQuantity(1);
    }
  }, [activeStock, quantity]);

  const semanticAttrs = React.useMemo(
    () => inferProductSemanticAttributes(detailedProduct),
    [detailedProduct]
  );

  // Imagens exclusivamente do produto real (sem fallback hardcoded do Unsplash)
  const galleryImages =
    detailedProduct.images && detailedProduct.images.length > 0
      ? detailedProduct.images.filter(Boolean)
      : detailedProduct.coverImageUrl
      ? [detailedProduct.coverImageUrl]
      : [];

  // LLMO & Schema.org JSON-LD + Open Graph dinâmico do produto
  React.useEffect(() => {
    const productSchema = generateProductJsonLd(detailedProduct);
    injectJsonLdScript('sagas-dynamic-product-jsonld', productSchema);
    const productUrl = `https://sagas.moda/?product=${encodeURIComponent(detailedProduct.id)}`;
    const primaryImage = galleryImages[0] || DEFAULT_OG_IMAGE;
    const stockSummary = activeStock > 0 ? `${activeStock} un. em estoque` : 'Indisponível no momento';
    updateLlmoMetaTags({
      title: `${detailedProduct.title || detailedProduct.name} | R$ ${activePrice.toFixed(2).replace('.', ',')} — SAGAS.MODA`,
      description: `Compre ${detailedProduct.title || detailedProduct.name} na SAGAS.MODA por R$ ${activePrice
        .toFixed(2)
        .replace('.', ',')} (ou R$ ${(activePrice * 0.95).toFixed(2).replace('.', ',')} no PIX). ${
        detailedProduct.description ? `${detailedProduct.description.slice(0, 110)} ` : ''
      }Estoque: ${stockSummary}. Primeira troca grátis em 30 dias.`,
      ogType: 'product',
      ogUrl: productUrl,
      canonicalUrl: productUrl,
      ogImage: primaryImage,
    });

    return () => {
      removeJsonLdScript('sagas-dynamic-product-jsonld');
    };
  }, [detailedProduct, activePrice, activeStock, semanticAttrs, galleryImages]);

  const [isDescOpen, setIsDescOpen] = useState(true);
  const [isFabricOpen, setIsFabricOpen] = useState(false);

  const favorited = isFavorite(detailedProduct.id);

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart(detailedProduct, selectedColor, selectedSize, quantity, activeSku, activeVarId);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    addToCart(detailedProduct, selectedColor, selectedSize, quantity, activeSku, activeVarId);
    closeProductDetail();
    openSubScreen('payment-checkout');
  };

  return (
    <div className="flex flex-col w-full pb-28 text-sagas-ink animate-fade-in">
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-sagas-border">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-sagas-borderSoft shrink-0"
            aria-label="Voltar"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="min-w-0">
            <nav className="flex items-center gap-1 text-[11px] text-sagas-stone mb-0.5">
              <span className="capitalize">{detailedProduct.category}</span>
              <ChevronRight size={12} />
              <span className="text-sagas-ink font-medium truncate">
                {detailedProduct.subCategory || 'Catálogo'}
              </span>
            </nav>
            <h1 className="font-extrabold text-xl sm:text-2xl text-sagas-ink truncate">
              {detailedProduct.title || detailedProduct.name}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => {
              if (navigator.share) {
                navigator.share({
                  title: detailedProduct.title || detailedProduct.name,
                  url: window.location.href,
                });
              }
            }}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-sagas-stone hover:bg-sagas-borderSoft"
            aria-label="Compartilhar"
          >
            <Share2 size={18} />
          </button>
          <button
            onClick={() => toggleFavorite(detailedProduct.id)}
            className="w-9 h-9 rounded-lg bg-sagas-white border border-sagas-border flex items-center justify-center"
            aria-label="Favoritar"
          >
            <Heart
              size={16}
              className={favorited ? 'text-sagas-terracotta fill-sagas-terracotta' : 'text-sagas-stone'}
            />
          </button>
        </div>
      </div>

      {/* Layout 2 Colunas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start mb-6 w-full">
        {/* Galeria de Imagens */}
        <div className="w-full flex flex-col">
          <div className="relative w-full aspect-[3/4] overflow-hidden bg-sagas-image shadow-md border border-sagas-border flex items-center justify-center">
            {galleryImages.length > 0 ? (
              <img
                src={galleryImages[currentImageIndex] || galleryImages[0]}
                alt={detailedProduct.title || detailedProduct.name}
                className="w-full h-full object-cover transition-all duration-300"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-sagas-stone gap-2 p-6 text-center">
                <ShoppingBag size={48} className="text-sagas-stone" />
                <span className="text-xs font-semibold">Sem imagem cadastrada</span>
              </div>
            )}

            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentImageIndex(
                      (currentImageIndex - 1 + galleryImages.length) % galleryImages.length
                    );
                  }}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-sagas-white/85 hover:bg-sagas-white text-[#2D3142] shadow-md flex items-center justify-center active:scale-90 transition-all backdrop-blur-xs z-10"
                  aria-label="Imagem anterior"
                >
                  <ChevronRight size={18} className="rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentImageIndex((currentImageIndex + 1) % galleryImages.length);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-sagas-white/85 hover:bg-sagas-white text-[#2D3142] shadow-md flex items-center justify-center active:scale-90 transition-all backdrop-blur-xs z-10"
                  aria-label="Próxima imagem"
                >
                  <ChevronRight size={18} />
                </button>
              </>
            )}

            <button
              onClick={() => setIsVirtualFittingOpen(true)}
              className="absolute bottom-4 left-4 bg-sagas-white/95 backdrop-blur-md px-3.5 py-2 rounded-full flex items-center gap-1.5 shadow-md active:scale-95 transition-all border border-sagas-borderSoft z-10"
            >
              <Eye size={17} className="text-sagas-terracotta" />
              <span className="text-xs font-bold text-sagas-ink">Provador Virtual</span>
            </button>

            {galleryImages.length > 0 && (
              <div className="absolute bottom-4 right-4 bg-black/75 text-white backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-bold tracking-wider flex items-center gap-1 z-10">
                <span>{currentImageIndex + 1}</span>
                <span className="opacity-60">/</span>
                <span className="opacity-60">{galleryImages.length}</span>
              </div>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="flex items-center gap-2.5 mt-3 overflow-x-auto no-scrollbar py-1">
              {galleryImages.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentImageIndex(idx)}
                  className={`w-14 h-14 rounded-xl overflow-hidden shadow-soft shrink-0 transition-all ${
                    currentImageIndex === idx
                      ? 'ring-2 ring-[#C85A3F] scale-105'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt={`Miniatura ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Informações do Produto */}
        <div className="w-full flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#2F5D46] uppercase tracking-wider">
              {detailedProduct.brand || 'SAGAS.MODA'}
            </span>
            {isLoadingDetail && (
              <span className="text-[11px] text-sagas-stone animate-pulse">Atualizando...</span>
            )}
          </div>

          <h2 className="font-extrabold text-2xl sm:text-3xl text-sagas-ink leading-snug">
            {detailedProduct.title || detailedProduct.name}
          </h2>

          {/* Preço e SKU */}
          <div className="flex flex-col">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-semibold text-sagas-terracotta">
                R$ {activePrice.toFixed(2).replace('.', ',')}
              </span>
              {detailedProduct.originalPrice && (
                <span className="text-sm text-sagas-stone line-through">
                  R$ {detailedProduct.originalPrice.toFixed(2).replace('.', ',')}
                </span>
              )}
              {activeSku && (
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-sagas-image text-sagas-stone">
                  SKU: {activeSku}
                </span>
              )}
            </div>
            {(activeGtin || activeNcm) && (
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                {activeGtin && (
                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-sagas-image text-sagas-stone border border-sagas-border">
                    GTIN/EAN: {activeGtin}
                  </span>
                )}
                {activeNcm && (
                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-sagas-image text-sagas-stone border border-sagas-border">
                    NCM: {activeNcm}
                  </span>
                )}
              </div>
            )}
            <span className="text-xs text-sagas-stone mt-0.5">
              ou até 3x de{' '}
              <strong className="text-sagas-ink">
                R$ {(activePrice / 3).toFixed(2).replace('.', ',')}
              </strong>{' '}
              sem juros
            </span>
            <span className="mt-1 inline-flex w-fit rounded-lg bg-sagas-sageSoft px-2 py-1 text-xs font-semibold text-sagas-sage">
              PIX com 5% OFF
            </span>
          </div>

          {/* Seletor de Cor */}
          {detailedProduct.colors && detailedProduct.colors.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-sagas-ink">
                  Cor: <strong className="text-sagas-ink">{selectedColor}</strong>
                </span>
                <span className="text-sagas-stone">{detailedProduct.colors.length} opções</span>
              </div>

              <div className="flex items-center gap-3">
                {detailedProduct.colors.map((col) => (
                  <button
                    key={col.name}
                    onClick={() => handleSelectColor(col.name)}
                    className={`w-9 h-9 rounded-full transition-all flex items-center justify-center shadow-soft ${
                      selectedColor === col.name
                        ? 'ring-3 ring-[#C85A3F] ring-offset-2 scale-110'
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: col.hex }}
                    title={col.name}
                  >
                    {selectedColor === col.name && (
                      <Check
                        size={14}
                        className={
                          col.hex === '#F7DE9B' || col.hex === '#FAF8F5' || col.hex === '#FFFFFF'
                            ? 'text-sagas-ink'
                            : 'text-white'
                        }
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Seletor de Tamanho */}
          {detailedProduct.sizes && detailedProduct.sizes.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-sagas-ink">Tamanho</span>
                <button
                  onClick={() => setIsSizeGuideOpen(true)}
                  className="text-sagas-terracotta font-bold text-xs flex items-center gap-1 hover:underline"
                >
                  <span>Tabela de Medidas</span>
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {detailedProduct.sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => handleSelectSize(size)}
                    className={`py-3 rounded-2xl text-xs font-semibold border transition-all ${
                      selectedSize === size
                        ? 'bg-sagas-ink text-white border-[#1A1918] shadow-md'
                        : 'bg-sagas-white text-sagas-ink border-sagas-border hover:bg-sagas-linen'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantidade e Estoque */}
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-sagas-ink">Quantidade</span>
              {isOutOfStock ? (
                <span className="text-[11px] font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                  Esgotado nesta variação
                </span>
              ) : (
                <span className="text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full">
                  {activeStock} em estoque
                </span>
              )}
            </div>

            <div className="flex items-center justify-between bg-sagas-white border border-sagas-border rounded-2xl p-1.5 w-32 shadow-soft">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={isOutOfStock}
                className="w-8 h-8 rounded-xl bg-sagas-image hover:bg-sagas-borderSoft disabled:opacity-40 flex items-center justify-center text-sagas-ink font-bold transition-colors"
              >
                <Minus size={14} />
              </button>
              <span className="font-semibold text-sm text-sagas-ink">{quantity}</span>
              <button
                onClick={() => setQuantity(Math.min(Math.max(1, activeStock), quantity + 1))}
                disabled={isOutOfStock || quantity >= activeStock}
                className="w-8 h-8 rounded-xl bg-sagas-image hover:bg-sagas-borderSoft disabled:opacity-40 flex items-center justify-center text-sagas-ink font-bold transition-colors"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          {/* Selos de Confiança */}
          <div className="grid grid-cols-3 gap-2 pt-2">
            <div className="p-3 rounded-2xl bg-sagas-white border border-sagas-border flex flex-col items-center text-center gap-1 shadow-soft">
              <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-700">
                <Truck size={16} />
              </div>
              <span className="text-[11px] font-semibold text-sagas-ink">Frete grátis</span>
              <span className="text-[9px] text-sagas-stone">Acima de R$ 199</span>
            </div>

            <div className="p-3 rounded-2xl bg-sagas-white border border-sagas-border flex flex-col items-center text-center gap-1 shadow-soft">
              <div className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center text-sagas-terracotta">
                <Sparkles size={16} />
              </div>
              <span className="text-[11px] font-semibold text-sagas-ink">Pix -5%</span>
              <span className="text-[9px] text-sagas-stone">
                R$ {(activePrice * 0.95).toFixed(2).replace('.', ',')} à vista
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-sagas-white border border-sagas-border flex flex-col items-center text-center gap-1 shadow-soft">
              <div className="w-8 h-8 rounded-full bg-[#FFF3E0] flex items-center justify-center text-[#E4602C]">
                <RotateCcw size={16} />
              </div>
              <span className="text-[11px] font-semibold text-sagas-ink">Troca Fácil</span>
              <span className="text-[9px] text-sagas-stone">Em até 30 dias</span>
            </div>
          </div>

          {/* Accordions */}
          <div className="space-y-2 pt-2">
            <div className="rounded-2xl bg-sagas-white border border-sagas-border overflow-hidden shadow-soft">
              <button
                onClick={() => setIsDescOpen(!isDescOpen)}
                className="w-full p-4 flex items-center justify-between text-left text-xs font-bold text-sagas-ink"
              >
                <span>Descrição do Produto</span>
                {isDescOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
              {isDescOpen && (
                <div className="px-4 pb-4 text-xs text-sagas-stone leading-relaxed border-t border-sagas-borderSoft pt-3">
                  {detailedProduct.description || 'Sem descrição adicional.'}
                </div>
              )}
            </div>

            {detailedProduct.fabricInfo && (
              <div className="rounded-2xl bg-sagas-white border border-sagas-border overflow-hidden shadow-soft">
                <button
                  onClick={() => setIsFabricOpen(!isFabricOpen)}
                  className="w-full p-4 flex items-center justify-between text-left text-xs font-bold text-sagas-ink"
                >
                  <span>Medidas e Tecido</span>
                  {isFabricOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {isFabricOpen && (
                  <div className="px-4 pb-4 text-xs text-sagas-stone leading-relaxed border-t border-sagas-borderSoft pt-3 space-y-2">
                    <p>
                      <strong>Composição:</strong> {detailedProduct.fabricInfo}
                    </p>
                    {detailedProduct.measurementsInfo && (
                      <pre className="whitespace-pre-wrap font-sans bg-sagas-linen p-2.5 rounded-xl text-[11px]">
                        {detailedProduct.measurementsInfo}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Botões Desktop */}
          <div className="hidden lg:flex items-center gap-3 pt-3">
            <button
              onClick={handleAddToCart}
              disabled={isOutOfStock}
              className={`flex-1 py-3.5 px-4 rounded-full border-2 font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-soft ${
                isOutOfStock
                  ? 'border-sagas-border bg-sagas-image text-sagas-stone cursor-not-allowed'
                  : 'border-sagas-terracotta text-sagas-terracotta hover:bg-sagas-terracotta/5 active:scale-95'
              }`}
            >
              <ShoppingBag size={18} />
              <span>{isOutOfStock ? 'Esgotado' : 'Adicionar ao Carrinho'}</span>
            </button>

            <button
              onClick={handleBuyNow}
              disabled={isOutOfStock}
              className={`flex-1 py-3.5 px-4 rounded-full font-semibold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 ${
                isOutOfStock
                  ? 'bg-sagas-border text-sagas-stone cursor-not-allowed'
                  : 'bg-sagas-terracotta hover:bg-sagas-terracottaHover text-white active:scale-95'
              }`}
            >
              <Lock size={16} />
              <span>{isOutOfStock ? 'Indisponível' : 'Comprar Agora'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Barra Fixa Mobile */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-sagas-white/95 backdrop-blur-md border-t border-sagas-border p-3 px-4 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] w-full lg:hidden">
        <div className="flex items-center gap-3">
          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            className={`flex-1 py-3 px-3 rounded-full border-2 font-bold text-xs transition-all flex items-center justify-center gap-1.5 ${
              isOutOfStock
                ? 'border-sagas-border bg-sagas-image text-sagas-stone cursor-not-allowed'
                : 'border-sagas-terracotta text-sagas-terracotta hover:bg-sagas-terracotta/5 active:scale-95'
            }`}
          >
            <ShoppingBag size={16} />
            <span>{isOutOfStock ? 'Esgotado' : 'Adicionar ao Carrinho'}</span>
          </button>

          <button
            onClick={handleBuyNow}
            disabled={isOutOfStock}
            className={`flex-1 py-3 px-3 rounded-full font-semibold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 ${
              isOutOfStock
                ? 'bg-sagas-border text-sagas-stone cursor-not-allowed'
                : 'bg-sagas-terracotta hover:bg-sagas-terracottaHover text-white active:scale-95'
            }`}
          >
            <Lock size={15} />
            <span>{isOutOfStock ? 'Indisponível' : 'Comprar Agora'}</span>
          </button>
        </div>
      </div>

      <VirtualFittingModal
        product={detailedProduct}
        selectedColor={selectedColor}
        selectedSize={selectedSize}
        isOpen={isVirtualFittingOpen}
        onClose={() => setIsVirtualFittingOpen(false)}
      />

      <SizeGuideModal isOpen={isSizeGuideOpen} onClose={() => setIsSizeGuideOpen(false)} />
    </div>
  );
};
