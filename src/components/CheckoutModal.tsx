import React, { useMemo, useState } from 'react';
import { useCart } from '../context/CartContext';
import { X, Check, Copy, ShieldCheck, Lock, Truck, CreditCard, MessageCircle } from 'lucide-react';
import { generatePixBrCode } from '../lib/pix';
import { createWhatsAppUrl } from '../lib/whatsapp';

export const CheckoutModal: React.FC = () => {
  const { 
    isCheckoutOpen, 
    setIsCheckoutOpen, 
    total, 
    shipping,
    selectedShippingOption,
    pixTotal, 
    selectedPayment, 
    clearCart, 
    setCurrentTab,
    createCheckoutOrder,
    currentOrderNumber,
    storeSettings,
    showToast,
  } = useCart();
  const [copied, setCopied] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [completedOrderNumber, setCompletedOrderNumber] = useState<string | null>(null);

  const envPixKey = (() => {
    try {
      // @ts-ignore
      return String(import.meta?.env?.VITE_PIX_KEY || '').trim();
    } catch {
      return '';
    }
  })();
  const resolvedPixKey = (storeSettings.pixKey || envPixKey || '').trim();

  const pixBrCode = useMemo(() => {
    if (!resolvedPixKey) return '';
    try {
      return generatePixBrCode({
        pixKey: resolvedPixKey,
        merchantName: storeSettings.merchantName || 'SAGAS MODA',
        merchantCity: storeSettings.merchantCity || 'SAO PAULO',
        amount: pixTotal,
        txId: (completedOrderNumber || currentOrderNumber || '***').replace(/[^a-zA-Z0-9]/g, '').slice(0, 25) || '***',
      });
    } catch {
      return '';
    }
  }, [resolvedPixKey, storeSettings.merchantName, storeSettings.merchantCity, pixTotal, completedOrderNumber, currentOrderNumber]);

  if (!isCheckoutOpen) return null;

  const whatsapp = storeSettings?.whatsappNumber || '556791188356';

  const handleCopyPix = async () => {
    if (!pixBrCode) return;
    try {
      await navigator.clipboard.writeText(pixBrCode);
    } catch {
      // ignore
    }
    setCopied(true);
    showToast('Código Pix Copia e Cola copiado! Envie o comprovante via WhatsApp.');
    setTimeout(() => setCopied(false), 2500);
  };

  const handleConfirmPayment = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    try {
      const pMethod = selectedPayment === 'pix' ? 'PIX' : selectedPayment === 'credit_card' ? 'CREDIT_CARD' : 'BOLETO';
      const res = await createCheckoutOrder(pMethod);
      if (!res?.orderId || !res?.orderNumber) {
        throw new Error('Não foi possível registrar o pedido.');
      }
      setCompletedOrderNumber(res.orderNumber);
      setIsSuccess(true);
      clearCart();
      showToast(
        selectedPayment === 'pix'
          ? `Pedido ${res.orderNumber} registrado! Envie o comprovante via WhatsApp.`
          : `Pedido ${res.orderNumber} registrado! Aguardando pagamento.`
      );
    } catch (e) {
      console.error('[CheckoutModal] Falha ao registrar o pedido:', e);
      showToast(e instanceof Error ? e.message : 'Não foi possível registrar o pedido.');
    } finally {
      setIsProcessing(false);
    }
  };

  const amountToPay = selectedPayment === 'pix' ? pixTotal : total;
  const shippingLabel = selectedShippingOption
    ? selectedShippingOption.isFree || shipping === 0
      ? 'Grátis'
      : `R$ ${shipping.toFixed(2).replace('.', ',')}`
    : 'A calcular';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-sagas-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-sagas-borderSoft">
        {/* Header */}
        <div className="bg-sagas-ink text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-sagas-terracotta flex items-center justify-center text-white">
              <Lock size={16} />
            </div>
            <div>
              <h3 className="font-semibold text-sm tracking-tight">Finalizar Pedido Seguro</h3>
              <p className="text-[11px] text-white/70">SAGAS Brasil • Pagamento Seguro</p>
            </div>
          </div>
          <button
            onClick={() => setIsCheckoutOpen(false)}
            className="w-8 h-8 rounded-full bg-sagas-white/10 hover:bg-sagas-white/20 flex items-center justify-center text-white"
          >
            <X size={18} />
          </button>
        </div>

        {isSuccess ? (
          <div className="p-6 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-sagas-sageSoft text-sagas-sage flex items-center justify-center">
              <Check size={30} />
            </div>
            <h4 className="text-xl font-extrabold text-sagas-ink">Pedido Registrado — Aguardando Pagamento</h4>
            <p className="text-xs text-sagas-stone max-w-xs">
              {selectedPayment === 'pix'
                ? 'Confirmação em até 30 min após comprovante via WhatsApp.'
                : 'Acompanhe o status do seu pedido em Meus Pedidos.'}
            </p>
            <div className="p-3 bg-sagas-sageSoft rounded-2xl text-xs text-sagas-sage font-semibold border border-sagas-secondary/40 w-full">
              Código do Pedido: <span className="font-mono font-bold">{completedOrderNumber || currentOrderNumber || 'Número indisponível'}</span>
            </div>
            <a
              href={createWhatsAppUrl(
                whatsapp,
                `Olá! Realizei o pedido ${completedOrderNumber || currentOrderNumber || ''} na ${storeSettings.storeName} (Total: R$ ${amountToPay.toFixed(2).replace('.', ',')}) e estou enviando o comprovante PIX.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 rounded-full bg-[#25D366] hover:bg-[#20BD5A] text-white font-bold text-xs flex items-center justify-center gap-2 transition"
            >
              <MessageCircle size={16} />
              <span>Enviar comprovante no WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => {
                setIsSuccess(false);
                setIsCheckoutOpen(false);
                setCurrentTab('home');
              }}
              className="w-full py-2.5 rounded-full bg-sagas-terracotta hover:bg-sagas-terracottaHover text-white font-semibold text-xs transition"
            >
              Voltar para a loja
            </button>
          </div>
        ) : (
          <div className="p-4 sm:p-5 space-y-4">
            {/* Value card */}
            <div className="bg-sagas-linen p-4 rounded-2xl border border-sagas-border flex items-center justify-between">
              <div>
                <span className="text-xs text-sagas-stone font-medium">Total a Pagar</span>
                <div className="text-2xl font-semibold text-sagas-ink">
                  R$ {amountToPay.toFixed(2).replace('.', ',')}
                </div>
              </div>
              <div className="text-right">
                <span className="inline-block px-2.5 py-1 rounded-full bg-sagas-sageSoft text-sagas-sage text-[11px] font-bold">
                  {selectedPayment === 'pix' ? 'Pix (-5% aplicado)' : `Frete: ${shippingLabel}`}
                </span>
                <p className="text-[11px] text-sagas-stone mt-1">Frete: {shippingLabel}</p>
              </div>
            </div>

            {selectedPayment === 'pix' && (
              <div className="space-y-3 text-center">
                {pixBrCode ? (
                  <>
                    <div className="p-4 bg-sagas-white rounded-2xl border border-sagas-border flex flex-col items-center justify-center">
                      <div className="w-36 h-36 bg-sagas-image rounded-xl flex items-center justify-center border border-sagas-border relative overflow-hidden">
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(pixBrCode)}`}
                          alt="QR Code Pix"
                          className="w-32 h-32 object-contain"
                        />
                      </div>
                      <span className="text-[11px] text-sagas-stone mt-2 font-medium">
                        Abra o app do seu banco e escaneie o QR Code
                      </span>
                    </div>

                    <div className="space-y-1.5 text-left">
                      <label className="text-[11px] font-bold text-sagas-stone">Código Pix Copia e Cola:</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          readOnly
                          value={pixBrCode}
                          className="flex-1 bg-sagas-linen text-[11px] font-mono p-2 rounded-xl border border-sagas-border text-sagas-stone truncate focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleCopyPix}
                          className="px-3 py-2 bg-sagas-terracotta text-white text-xs font-bold rounded-full flex items-center gap-1 hover:bg-sagas-terracottaHover active:scale-95 transition-all shadow-soft"
                        >
                          {copied ? <Check size={14} /> : <Copy size={14} />}
                          <span>{copied ? 'Copiado!' : 'Copiar'}</span>
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="p-4 bg-sagas-linen rounded-2xl border border-sagas-border text-xs text-sagas-stone">
                    Confirme o pedido para gerar o QR Code Pix e enviar o comprovante.
                  </p>
                )}

                <p className="text-[11px] text-sagas-sage font-semibold bg-sagas-sageSoft rounded-xl px-3 py-2">
                  Confirmação em até 30 min após comprovante via WhatsApp
                </p>

                <a
                  href={createWhatsAppUrl(
                    whatsapp,
                    `Olá! Estou pagando meu pedido via PIX na ${storeSettings.storeName} (Total: R$ ${amountToPay.toFixed(2).replace('.', ',')}) e vou enviar o comprovante por aqui.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 rounded-full bg-[#25D366] hover:bg-[#20BD5A] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <MessageCircle size={15} />
                  <span>Enviar comprovante via WhatsApp</span>
                </a>
              </div>
            )}

            {selectedPayment === 'credit_card' && (
              <div className="p-4 bg-sagas-linen rounded-2xl border border-sagas-border text-xs text-center space-y-2">
                <CreditCard size={20} className="mx-auto text-sagas-terracotta" />
                <span className="font-bold text-sagas-ink block">Checkout Seguro Mercado Pago</span>
                <p className="text-sagas-stone text-[11px]">
                  Os dados do cartão são inseridos exclusivamente no ambiente criptografado do gateway.
                </p>
              </div>
            )}

            {selectedPayment === 'boleto' && (
              <div className="p-4 bg-sagas-linen rounded-2xl border border-sagas-border text-xs text-center space-y-2">
                <span className="font-bold text-sagas-ink">Boleto Bancário Registrado</span>
                <p className="text-sagas-stone text-[11px]">
                  O boleto será gerado com vencimento para 3 dias úteis.
                </p>
              </div>
            )}

            {/* Guarantee badges */}
            <div className="flex items-center justify-center gap-4 text-[11px] text-sagas-stone pt-1">
              <span className="flex items-center gap-1">
                <ShieldCheck size={14} className="text-sagas-sage" /> Garantia SAGAS
              </span>
              <span className="flex items-center gap-1">
                <Truck size={14} className="text-sagas-terracotta" /> Rastreamento no WhatsApp
              </span>
            </div>

            {/* Action */}
            <button
              type="button"
              onClick={handleConfirmPayment}
              disabled={isProcessing}
              className="w-full py-3.5 rounded-full bg-sagas-terracotta hover:bg-sagas-terracottaHover text-white font-semibold text-sm shadow-md transition-all active:scale-98 flex items-center justify-center gap-2"
            >
              <Check size={18} />
              <span>{isProcessing ? 'Registrando pedido...' : 'Confirmar Pedido'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
