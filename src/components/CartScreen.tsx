import React, { useState } from 'react';
import { useCart } from '../context/CartContext';
import {
  ArrowLeft,
  Trash2,
  Gift,
  Plus,
  Minus,
  Tag,
  Check,
  ShieldCheck,
  Zap,
  CreditCard,
  FileText,
  Lock,
  ShoppingBag,
  ArrowRight,
  Truck,
  Loader2,
} from 'lucide-react';
import { fetchAddressByCep, formatCep, cleanCep } from '../lib/viaCep';

export const CartScreen: React.FC = () => {
  const {
    cart,
    updateQuantity,
    removeFromCart,
    clearCart,
    subtotal,
    totalDiscount,
    total,
    pixTotal,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    selectedPayment,
    setSelectedPayment,
    setCurrentTab,
    openSubScreen,
    openProductDetail,
    products,
    shipping,
    shippingOptions,
    selectedShippingOption,
    setSelectedShippingOption,
    calculateShippingForCep,
    couponDiscountAmount,
  } = useCart();

  const [couponInput, setCouponInput] = useState('');
  const [isEditingCoupon, setIsEditingCoupon] = useState(false);
  const [cartCep, setCartCep] = useState('');
  const [isCalculatingShipping, setIsCalculatingShipping] = useState(false);
  const [shippingResult, setShippingResult] = useState<{
    city: string;
    uf: string;
    street?: string;
  } | null>(null);

  const handleCalculateShipping = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const raw = cleanCep(cartCep);
    if (raw.length !== 8) return;
    setIsCalculatingShipping(true);
    try {
      const data = await fetchAddressByCep(raw);
      if (data) {
        setShippingResult({
          city: data.localidade,
          uf: data.uf,
          street: data.logradouro,
        });
      }
      await calculateShippingForCep(raw);
    } catch (err) {
      console.warn('Shipping calc error:', err);
    } finally {
      setIsCalculatingShipping(false);
    }
  };

  const totalItemsCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const comboPiecesInCart = cart.reduce(
    (acc, item) => (item.isComboEligible ? acc + item.quantity : acc),
    0
  );
  const piecesRemainder = comboPiecesInCart % 3;
  const piecesNeeded =
    piecesRemainder === 0 && comboPiecesInCart > 0 ? 0 : 3 - piecesRemainder;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (couponInput.trim()) {
      applyCoupon(couponInput.trim());
      setIsEditingCoupon(false);
      setCouponInput('');
    }
  };

  const selectedShippingIsFree = selectedShippingOption?.isFree === true
    || Boolean(selectedShippingOption && shipping === 0);
  const selectedShippingLabel = selectedShippingOption
    ? selectedShippingIsFree
      ? 'GRÁTIS'
      : `R$ ${shipping.toFixed(2).replace('.', ',')}`
    : 'A calcular';

  return (
    <div className="flex flex-col w-full pb-40 md:pb-24 text-sagas-ink animate-fade-in">
      <div className="flex items-center justify-between pb-4 mb-2 border-b border-sagas-border">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentTab('home')}
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-sagas-borderSoft text-sagas-ink transition-colors"
            aria-label="Voltar"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="font-extrabold text-2xl sm:text-3xl text-sagas-ink">Sacola</h1>
            <span className="text-xs text-sagas-stone">
              {totalItemsCount} {totalItemsCount === 1 ? 'item' : 'itens'}
            </span>
          </div>
        </div>
        {cart.length > 0 && (
          <button
            onClick={clearCart}
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-sagas-terracottaSoft text-sagas-stone hover:text-sagas-terracotta transition-colors"
            title="Limpar sacola"
            aria-label="Limpar sacola"
          >
            <Trash2 size={18} />
          </button>
        )}
      </div>

      {cart.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-16 text-center space-y-4">
          <ShoppingBag size={36} className="text-sagas-stone/40" />
          <h2 className="font-extrabold text-2xl text-sagas-ink">Sua sacola está vazia</h2>
          <p className="text-sm text-sagas-stone max-w-xs">
            Explore a coleção e monte seu look — frete grátis acima de R$ 199 e 5% OFF no PIX.
          </p>
          <button
            onClick={() => setCurrentTab('categorias')}
            className="px-6 py-3 rounded-full bg-sagas-terracotta text-white text-xs font-semibold hover:bg-sagas-terracottaHover shadow-soft transition"
          >
            Explorar produtos
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="p-4 rounded-2xl border border-sagas-border bg-sagas-sageSoft/60 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-sagas-white flex items-center justify-center text-sagas-terracotta shrink-0">
                    <Gift size={16} />
                  </div>
                  <p className="text-xs font-semibold text-sagas-sage">
                    {piecesNeeded === 0 ? (
                      <span>Combo 3 por R$ 100 ativado</span>
                    ) : (
                      <span>
                        Falta {piecesNeeded} {piecesNeeded === 1 ? 'peça' : 'peças'} para o combo 3
                        por R$ 100
                      </span>
                    )}
                  </p>
                </div>
                <button
                  onClick={() => openSubScreen('combo-suggestions')}
                  className="px-3.5 py-1.5 rounded-full bg-sagas-white text-sagas-terracotta text-xs font-semibold border border-sagas-border shrink-0 hover:border-sagas-terracotta transition"
                >
                  Adicionar
                </button>
              </div>
              <div className="w-full h-1.5 rounded-full bg-sagas-white overflow-hidden">
                <div
                  className="h-full bg-sagas-terracotta transition-all duration-500"
                  style={{
                    width: `${
                      piecesNeeded === 0 ? 100 : Math.min(100, ((3 - piecesNeeded) / 3) * 100)
                    }%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-medium text-sagas-sage">
                {[1, 2, 3].map((n) => {
                  const filled = comboPiecesInCart >= n || (piecesNeeded === 0 && n <= 3);
                  return (
                    <span
                      key={n}
                      className={`inline-flex items-center gap-1 ${
                        filled ? 'text-sagas-sage' : 'text-sagas-stone/50'
                      }`}
                    >
                      {filled ? <Check size={12} /> : <span className="w-2.5 h-2.5 rounded-full border border-current" />}
                      Peça {n}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl shadow-soft bg-sagas-white border border-sagas-border flex items-center gap-3 relative"
                >
                  <div
                    onClick={() => {
                      const prod = (products || []).find((p) => p.id === item.productId);
                      if (prod) openProductDetail(prod);
                    }}
                    className="relative w-20 h-24 rounded-xl overflow-hidden bg-sagas-image shrink-0 cursor-pointer flex items-center justify-center"
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ShoppingBag size={22} className="text-sagas-stone/40" />
                    )}
                    {item.comboTag && (
                      <span className="absolute top-1 left-1 px-2 py-0.5 rounded-full bg-sagas-terracotta text-white text-[9px] font-semibold">
                        {item.comboTag}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 flex flex-col justify-between h-24 py-0.5 min-w-0">
                    <div className="pr-6">
                      <h3
                        onClick={() => {
                          const prod = (products || []).find((p) => p.id === item.productId);
                          if (prod) openProductDetail(prod);
                        }}
                        className="text-sm font-semibold text-sagas-ink line-clamp-1 cursor-pointer hover:text-sagas-terracotta"
                      >
                        {item.name}
                      </h3>
                      <p className="text-[11px] text-sagas-stone mt-0.5">
                        Tam: <strong className="text-sagas-ink font-medium">{item.selectedSize}</strong> •
                        Cor: <strong className="text-sagas-ink font-medium">{item.selectedColor}</strong>
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-sm font-semibold text-sagas-ink">
                        R$ {item.price.toFixed(2).replace('.', ',')}
                      </span>
                      <div className="flex items-center bg-sagas-linen border border-sagas-border">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="w-7 h-7 flex items-center justify-center text-sagas-ink hover:bg-sagas-borderSoft"
                          aria-label="Diminuir"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="w-7 h-7 flex items-center justify-center text-sagas-ink hover:bg-sagas-borderSoft"
                          aria-label="Aumentar"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => removeFromCart(item.id)}
                    className="absolute top-3 right-3 text-sagas-stone/40 hover:text-sagas-terracotta p-1"
                    aria-label="Remover item"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-4 lg:sticky lg:top-24">
            <div className="p-4 rounded-2xl shadow-soft bg-sagas-white border border-sagas-border">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Tag size={15} className="text-sagas-terracotta" />
                  <div>
                    <span className="text-[10px] font-medium text-sagas-stone uppercase tracking-wider block">
                      Cupom
                    </span>
                    <span className="text-xs font-semibold text-sagas-ink">
                      {appliedCoupon || 'Nenhum cupom aplicado'}
                    </span>
                  </div>
                </div>
                {appliedCoupon ? (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-sagas-sageSoft text-sagas-sage text-[11px] font-semibold">
                      <Check size={12} />
                      -R$ {couponDiscountAmount.toFixed(2).replace('.', ',')}
                    </span>
                    <button onClick={removeCoupon} className="text-sagas-stone hover:text-sagas-terracotta text-xs">
                      Remover
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setIsEditingCoupon(!isEditingCoupon)}
                    className="text-xs font-semibold text-sagas-terracotta hover:underline"
                  >
                    Adicionar
                  </button>
                )}
              </div>
              {isEditingCoupon && !appliedCoupon && (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Digite o cupom"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    className="flex-1 bg-sagas-linen border border-sagas-border px-3 py-2 text-xs font-semibold uppercase focus:outline-none focus:ring-1 focus:ring-sagas-terracotta/40"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 bg-sagas-terracotta text-white text-xs font-semibold"
                  >
                    Aplicar
                  </button>
                </form>
              )}
            </div>

            <div className="p-4 rounded-2xl shadow-soft bg-sagas-white border border-sagas-border space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Truck size={15} className="text-sagas-sage" />
                  <div>
                    <span className="text-[10px] font-medium text-sagas-stone uppercase tracking-wider block">
                      Frete e prazo
                    </span>
                    <span className="text-xs font-semibold text-sagas-ink">
                      {shippingResult
                        ? `${shippingResult.city} - ${shippingResult.uf}`
                        : 'Calcular para seu CEP'}
                    </span>
                  </div>
                </div>
                <span className="px-2 py-0.5 bg-sagas-sageSoft text-sagas-sage text-[10px] font-semibold uppercase">
                  {selectedShippingLabel}
                </span>
              </div>

              <form onSubmit={handleCalculateShipping} className="flex gap-2">
                <input
                  type="text"
                  maxLength={9}
                  placeholder="00000-000"
                  value={cartCep}
                  onChange={(e) => setCartCep(formatCep(e.target.value))}
                  className="flex-1 bg-sagas-linen border border-sagas-border px-3 py-2 text-xs font-mono font-semibold focus:outline-none focus:ring-1 focus:ring-sagas-terracotta/40"
                />
                <button
                  type="submit"
                  disabled={isCalculatingShipping}
                  className="px-3 py-2 bg-sagas-ink text-white text-xs font-semibold disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isCalculatingShipping ? <Loader2 size={13} className="animate-spin" /> : null}
                  Calcular
                </button>
              </form>

              {shippingResult && (
                <p className="text-[11px] text-sagas-sage font-medium flex items-center justify-between">
                  <span>{selectedShippingOption?.estimatedDeliveryText || 'Prazo conforme opção de entrega'}</span>
                  <span className="font-semibold">
                    {selectedShippingLabel}
                  </span>
                </p>
              )}

              {shippingOptions.length > 0 && (
                <div className="grid grid-cols-1 gap-2">
                  {shippingOptions.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setSelectedShippingOption(option)}
                      className={`flex items-center justify-between px-3 py-2 border text-left ${
                        selectedShippingOption?.id === option.id
                          ? 'border-sagas-terracotta bg-sagas-terracottaSoft'
                          : 'border-sagas-border bg-sagas-white'
                      }`}
                    >
                      <span className="text-[11px] font-semibold">{option.name}</span>
                      <span className="text-[11px] font-semibold">
                        {option.isFree === true || (selectedShippingOption?.id === option.id && shipping === 0)
                          ? 'GRÁTIS'
                          : `R$ ${option.price.toFixed(2).replace('.', ',')}`}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <p className="text-[10px] text-sagas-stone">Frete grátis em compras acima de R$ 199</p>
            </div>

            <div className="p-4 rounded-2xl shadow-soft bg-sagas-white border border-sagas-border space-y-2.5">
              <div className="flex items-center gap-1.5 pb-2 border-b border-sagas-borderSoft">
                <FileText size={15} className="text-sagas-terracotta" />
                <h3 className="text-xs font-semibold text-sagas-ink">Resumo</h3>
              </div>
              <div className="flex justify-between text-xs text-sagas-stone">
                <span>Subtotal ({totalItemsCount} peças)</span>
                <span className="font-semibold text-sagas-ink">
                  R$ {subtotal.toFixed(2).replace('.', ',')}
                </span>
              </div>
              <div className="flex justify-between text-xs text-sagas-terracotta">
                <span className="flex items-center gap-1">
                  <Tag size={12} /> Descontos
                </span>
                <span className="font-semibold">
                  -R$ {totalDiscount.toFixed(2).replace('.', ',')}
                </span>
              </div>
              <div className="flex justify-between text-xs text-sagas-stone items-center">
                <span>Frete</span>
                <span className="px-2 py-0.5 bg-sagas-sageSoft text-sagas-sage text-[10px] font-semibold">
                  {selectedShippingLabel}
                </span>
              </div>
              <div className="pt-2 border-t border-sagas-borderSoft flex items-baseline justify-between">
                <div>
                  <span className="text-sm font-semibold text-sagas-ink">Total</span>
                  <p className="text-[10px] text-sagas-stone">
                    em até 3x de R$ {(total / 3).toFixed(2).replace('.', ',')} sem juros
                  </p>
                </div>
                <div className="text-xl font-semibold text-sagas-ink">
                  R$ {total.toFixed(2).replace('.', ',')}
                </div>
              </div>
              <p className="text-[11px] text-sagas-sage font-medium">
                R$ {pixTotal.toFixed(2).replace('.', ',')} com 5% OFF no PIX
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setSelectedPayment('pix')}
                className={`p-3 rounded-2xl flex flex-col items-center text-center gap-1 border transition ${
                  selectedPayment === 'pix'
                    ? 'border-sagas-terracotta bg-sagas-terracottaSoft'
                    : 'border-sagas-border bg-sagas-white'
                }`}
              >
                <Zap size={16} className="text-sagas-sage" />
                <span className="text-[11px] font-semibold">PIX</span>
                <span className="text-[9px] text-sagas-sage font-medium">5% OFF</span>
              </button>
              <button
                onClick={() => setSelectedPayment('credit_card')}
                className={`p-3 rounded-2xl flex flex-col items-center text-center gap-1 border transition ${
                  selectedPayment === 'credit_card'
                    ? 'border-sagas-terracotta bg-sagas-terracottaSoft'
                    : 'border-sagas-border bg-sagas-white'
                }`}
              >
                <CreditCard size={16} className="text-sagas-stone" />
                <span className="text-[11px] font-semibold">Cartão</span>
                <span className="text-[9px] text-sagas-stone">3x s/juros</span>
              </button>
              <button
                onClick={() => setSelectedPayment('boleto')}
                className={`p-3 rounded-2xl flex flex-col items-center text-center gap-1 border transition ${
                  selectedPayment === 'boleto'
                    ? 'border-sagas-terracotta bg-sagas-terracottaSoft'
                    : 'border-sagas-border bg-sagas-white'
                }`}
              >
                <FileText size={16} className="text-sagas-stone" />
                <span className="text-[11px] font-semibold">Boleto</span>
                <span className="text-[9px] text-sagas-stone">À vista</span>
              </button>
            </div>

            <div className="flex items-center justify-center gap-1.5 text-xs text-sagas-sage font-medium">
              <ShieldCheck size={14} />
              <span>Compra segura</span>
            </div>

            <button
              onClick={() => openSubScreen('payment-checkout')}
              className="hidden lg:flex w-full py-3.5 px-6 rounded-full bg-sagas-terracotta hover:bg-sagas-terracottaHover text-white font-semibold text-sm items-center justify-center gap-2 shadow-soft transition"
            >
              <span>Avançar para pagamento</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {cart.length > 0 && (
        <div className="fixed bottom-16 md:bottom-0 inset-x-0 z-40 bg-sagas-white/95 backdrop-blur-md border-t border-sagas-border p-3 px-4 w-full lg:hidden flex items-center justify-between pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="flex flex-col">
            <span className="text-[10px] text-sagas-stone font-medium">Total</span>
            <div className="text-lg font-semibold text-sagas-ink leading-tight">
              R$ {total.toFixed(2).replace('.', ',')}
            </div>
            <span className="text-[10px] font-medium text-sagas-sage">
              R$ {pixTotal.toFixed(2).replace('.', ',')} no PIX
            </span>
          </div>
          <button
            onClick={() => openSubScreen('payment-checkout')}
            className="py-3 px-5 rounded-full bg-sagas-terracotta hover:bg-sagas-terracottaHover text-white font-semibold text-xs flex items-center gap-2 whitespace-nowrap shadow-soft transition"
          >
            <span>Finalizar Compra</span>
            <Lock size={14} />
          </button>
        </div>
      )}
    </div>
  );
};
