import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useCart } from '../context/CartContext';
import {
  ArrowLeft,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Zap,
  CreditCard,
  FileText,
  Lock,
  Copy,
  Check,
  Truck,
  CheckCircle2,
  MapPin,
  MessageCircle,
} from 'lucide-react';
import {
  createWhatsAppUrl,
  generateOrderWhatsAppMessage,
  resolveWhatsAppNumber,
  formatWhatsAppDisplay,
} from '../lib/whatsapp';
import {
  generatePixBrCode,
  resolveStorePixKey,
  DEFAULT_PIX_MERCHANT_NAME,
  DEFAULT_PIX_MERCHANT_CITY,
} from '../lib/pix';
import { Order } from '../types';
import apiClient from '../services/apiClient';

interface PaymentCheckoutScreenProps {
  onBack?: () => void;
}

export const PaymentCheckoutScreen: React.FC<PaymentCheckoutScreenProps> = ({ onBack }) => {
  const {
    cart,
    total,
    subtotal,
    shipping,
    pixTotal,
    selectedPayment,
    setSelectedPayment,
    closeSubScreen,
    clearCart,
    setCurrentTab,
    showToast,
    savedCards,
    openSubScreen,
    firebaseAuthUser,
    currentUser,
    selectedAddress,
    selectedShippingOption,
    storeSettings,
    createCheckoutOrder,
    currentOrderId,
    currentOrderNumber,
  } = useCart();

  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [copiedPix, setCopiedPix] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(14 * 60 + 59);
  const [isOrderFinished, setIsOrderFinished] = useState(false);
  const [completedOrderData, setCompletedOrderData] = useState<Order | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dynamicPixCode, setDynamicPixCode] = useState('');
  const [dynamicPixQrBase64, setDynamicPixQrBase64] = useState('');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const lastOrderSignatureRef = useRef<string | null>(null);
  const stableTxIdRef = useRef<string>(`SGS${Date.now().toString().slice(-6)}`);

  const [installments, setInstallments] = useState('3');

  useEffect(() => {
    if (selectedPayment !== 'pix') return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [selectedPayment]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const formattedCountdown = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const activeTotal = selectedPayment === 'pix' ? pixTotal : total;
  const pixSavings = total - pixTotal;
  const shippingLabel = selectedShippingOption
    ? selectedShippingOption.isFree || shipping === 0
      ? 'GRÁTIS'
      : `R$ ${shipping.toFixed(2).replace('.', ',')}`
    : 'A calcular';

  const resolvedPixKey = resolveStorePixKey(storeSettings.pixKey);
  const isStaticPix = !dynamicPixCode;

  const pixBrCode = useMemo(() => {
    if (dynamicPixCode) return dynamicPixCode;
    if (!resolvedPixKey) return '';
    try {
      const txIdSource = currentOrderNumber
        ? currentOrderNumber.replace(/[^a-zA-Z0-9]/g, '').slice(0, 25)
        : stableTxIdRef.current;
      return generatePixBrCode({
        pixKey: resolvedPixKey,
        merchantName: storeSettings.merchantName || DEFAULT_PIX_MERCHANT_NAME,
        merchantCity: storeSettings.merchantCity || DEFAULT_PIX_MERCHANT_CITY,
        amount: completedOrderData?.total ?? pixTotal,
        txId: txIdSource || '***',
      });
    } catch {
      return '';
    }
  }, [resolvedPixKey, storeSettings.merchantName, storeSettings.merchantCity, pixTotal, dynamicPixCode, currentOrderNumber, completedOrderData?.total]);

  const pixQrImageSrc = useMemo(() => {
    if (dynamicPixQrBase64) {
      return dynamicPixQrBase64.startsWith('data:')
        ? dynamicPixQrBase64
        : `data:image/png;base64,${dynamicPixQrBase64}`;
    }
    if (!pixBrCode) return '';
    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(pixBrCode)}`;
  }, [dynamicPixQrBase64, pixBrCode]);

  const copyTextSafe = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
  };

  const handleCopyPix = async () => {
    if (!pixBrCode) return;
    await copyTextSafe(pixBrCode);
    setCopiedPix(true);
    showToast('Código Pix Copia e Cola copiado! Após pagar, envie o comprovante via WhatsApp.');
    setTimeout(() => setCopiedPix(false), 3500);
  };

  const handleVerifyPayment = async () => {
    if (!currentOrderId) return;
    try {
      const result = await apiClient.getOrderById(currentOrderId);
      if (result?.data?.status === 'PAID' || result?.status === 'PAID') {
        setCompletedOrderData((previous) => previous ? { ...previous, status: 'aprovado', statusLabel: 'Pagamento Aprovado' } : previous);
        showToast('Pagamento confirmado pelo servidor.');
      } else {
        showToast('Aguardando pagamento. Confirmação em até 30 min após comprovante via WhatsApp.');
      }
    } catch {
      showToast('Não foi possível verificar o status agora.');
    }
  };

  const handleFinishPayment = async () => {
    if (isProcessing) return;
    setCheckoutError(null);

    if (!selectedAddress) {
      const msg = 'Cadastre ou selecione um endereço de entrega antes de finalizar o pedido.';
      setCheckoutError(msg);
      showToast(msg);
      return;
    }

    setIsProcessing(true);

    try {
      const pMethod =
        selectedPayment === 'pix'
          ? 'PIX'
          : selectedPayment === 'credit_card'
            ? 'CREDIT_CARD'
            : 'BOLETO';

      const currentCheckoutSignature = JSON.stringify({
        selectedPayment,
        addressId: selectedAddress.id,
        total: activeTotal,
        items: cart.map((i) => ({ id: i.id, qty: i.quantity, price: i.price })),
      });

      const canReuseOrder =
        Boolean(currentOrderId) && lastOrderSignatureRef.current === currentCheckoutSignature;

      let orderId = canReuseOrder ? currentOrderId : null;
      let orderNumber = canReuseOrder ? currentOrderNumber : null;

      if (!orderId) {
        showToast('Criando pedido...');
        const createRes = await createCheckoutOrder(pMethod);
        if (createRes && (createRes.orderId || createRes.orderNumber)) {
          orderId = createRes.orderId;
          orderNumber = createRes.orderNumber;
          lastOrderSignatureRef.current = currentCheckoutSignature;
        } else {
          setIsProcessing(false);
          return;
        }
      }

      if (selectedPayment === 'credit_card' || selectedPayment === 'boleto') {
        showToast('Conectando ao gateway de pagamento...');
        try {
          const mpPref = await apiClient.createMercadoPagoPreference({
            orderId: orderId!,
          });

          const redirectUrl =
            mpPref?.init_point ||
            mpPref?.sandbox_init_point ||
            mpPref?.initPoint ||
            mpPref?.sandboxInitPoint;

          if (redirectUrl) {
            clearCart();
            window.location.href = redirectUrl;
            return;
          }

          const msg = 'Não foi possível iniciar o checkout do Mercado Pago. Tente novamente ou escolha PIX.';
          setCheckoutError(msg);
          showToast(msg);
          return;
        } catch (mpErr: any) {
          console.error('[PaymentCheckout] Falha ao gerar preferência Mercado Pago:', mpErr);
          const msg =
            mpErr?.message ||
            'Falha ao conectar com o Mercado Pago para Cartão/Boleto. Tente novamente ou utilize PIX.';
          setCheckoutError(msg);
          showToast(msg);
          return;
        }
      }

      let receivedDynamicPix = false;
      if (selectedPayment === 'pix') {
        try {
          const pixRes = await apiClient.createMercadoPagoPix({
            orderId: orderId!,
          });
          if (pixRes && pixRes.qrCode) {
            setDynamicPixCode(pixRes.qrCode);
            if (pixRes.qrCodeBase64) {
              setDynamicPixQrBase64(pixRes.qrCodeBase64);
            }
            receivedDynamicPix = true;
            console.info('[PaymentCheckout] Pix dinâmico gerado:', pixRes.id);
          }
        } catch (pixErr: any) {
          console.warn('[PaymentCheckout] Falha ao gerar Pix dinâmico, usando PIX estático:', pixErr);
          if (!resolvedPixKey) {
            const msg =
              pixErr?.message ||
              'Não foi possível gerar o QR Code Pix no servidor. Tente novamente.';
            setCheckoutError(msg);
            showToast(msg);
            return;
          }
        }
      }

      if (!orderId) {
        throw new Error('Não foi possível identificar o pedido para confirmar o pagamento.');
      }

      const finalOrderNumber = orderNumber || `#${orderId.slice(0, 8)}`;
      const userId = firebaseAuthUser?.uid || currentUser?.uid || 'guest';

      const orderData: Order = {
        id: orderId,
        orderNumber: finalOrderNumber,
        userId,
        status: 'em_preparacao',
        statusLabel: 'Aguardando Pagamento',
        total: activeTotal,
        paymentMethod: selectedPayment,
        paymentMethodLabel:
          selectedPayment === 'pix'
            ? receivedDynamicPix
              ? 'PIX'
              : 'PIX (Comprovante via WhatsApp)'
            : selectedPayment === 'credit_card'
              ? 'Cartão de Crédito'
              : 'Boleto',
        items: cart.map((item) => ({
          id: item.id,
          name: item.name,
          image: item.image,
          price: item.price,
          quantity: item.quantity,
          size: item.selectedSize,
          color: item.selectedColor,
        })),
        createdAt: 'Agora mesmo',
        trackingCode: undefined,
        estimatedDelivery: 'Em até 2 dias úteis',
        deliveryAddress: `${selectedAddress.street}, ${selectedAddress.number}${
          selectedAddress.complement ? ` (${selectedAddress.complement})` : ''
        } - ${selectedAddress.neighborhood}, ${selectedAddress.city}/${selectedAddress.state} (CEP: ${selectedAddress.cep})`,
      };

      setCompletedOrderData(orderData);
      setIsOrderFinished(true);
      clearCart();
      showToast(
        selectedPayment === 'pix'
          ? `Pedido ${finalOrderNumber} registrado! Envie o comprovante via WhatsApp para confirmação.`
          : `Pedido ${finalOrderNumber} registrado! Aguardando pagamento.`
      );
    } catch (err: any) {
      console.error('Erro no fluxo de pagamento:', err);
      const msg = err.message || 'Erro ao processar pagamento';
      setCheckoutError(msg);
      showToast(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const whatsapp = resolveWhatsAppNumber(storeSettings?.whatsappNumber);
  const whatsappDisplay = formatWhatsAppDisplay(whatsapp);

  return (
    <div className="flex flex-col w-full text-sagas-ink pb-28 animate-fade-in">
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-sagas-border">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack || closeSubScreen}
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-sagas-borderSoft"
            aria-label="Voltar"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="font-extrabold text-2xl sm:text-3xl text-sagas-ink">Finalizar compra</h1>
            <p className="text-xs text-sagas-stone">Pagamento seguro • Consulte as opções de entrega</p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-sagas-sageSoft text-sagas-sage text-[10px] font-semibold uppercase tracking-wide">
          <ShieldCheck size={14} />
          Seguro
        </div>
      </div>

      {isOrderFinished ? (
        <div className="flex-1 flex flex-col items-center justify-center py-10 text-center space-y-4 max-w-md mx-auto">
          <CheckCircle2 size={44} className="text-sagas-sage" />
          <h2 className="font-extrabold text-3xl text-sagas-ink">
            {completedOrderData?.statusLabel || 'Aguardando Pagamento'}
          </h2>
          <p className="text-sm text-sagas-stone max-w-sm">
            Seu pedido {completedOrderData?.orderNumber ? `(${completedOrderData.orderNumber})` : ''} foi registrado.{' '}
            {selectedPayment === 'pix'
              ? 'Confirmação em até 30 min após comprovante via WhatsApp.'
              : 'Acompanhe o status em Meus Pedidos ou fale conosco pelo WhatsApp.'}
          </p>
          {selectedPayment === 'pix' && pixBrCode && (
            <div className="w-full p-4 bg-sagas-white border border-sagas-border rounded-2xl shadow-soft space-y-3 text-left">
              <div className="flex items-center justify-between text-xs font-bold text-sagas-ink">
                <span className="flex items-center gap-1.5">
                  <Zap size={14} className="text-sagas-terracotta" />
                  QR Code & Pix Copia e Cola
                </span>
                <span className="font-mono text-[11px] text-sagas-stone">Expira em {formattedCountdown}</span>
              </div>
              {pixQrImageSrc && (
                <div className="p-3 bg-sagas-linen border border-sagas-border rounded-2xl flex flex-col items-center">
                  <img
                    src={pixQrImageSrc}
                    alt="QR Code Pix SAGAS"
                    className="w-40 h-40 object-contain rounded-lg bg-white p-1"
                  />
                  <p className="text-[11px] text-sagas-stone mt-2 text-center">
                    Escaneie com o app do seu banco ou copie o código abaixo
                  </p>
                </div>
              )}
              <div className="p-2.5 bg-sagas-linen border border-sagas-border rounded-xl font-mono text-[11px] text-sagas-ink break-all max-h-24 overflow-y-auto select-all">
                {pixBrCode}
              </div>
              <button
                type="button"
                onClick={handleCopyPix}
                className="w-full py-2.5 bg-sagas-terracotta hover:bg-sagas-terracottaHover text-white font-semibold text-xs rounded-full flex items-center justify-center gap-1.5 transition"
              >
                {copiedPix ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedPix ? 'Código Pix Copiado!' : 'Copiar Código Pix Copia e Cola'}</span>
              </button>
              <p className="text-[11px] text-sagas-sage font-semibold text-center bg-sagas-sageSoft rounded-xl px-3 py-2">
                Confirmação em até 30 min após comprovante via WhatsApp
              </p>
            </div>
          )}
          <div className="w-full p-3 rounded-2xl bg-sagas-sageSoft border border-sagas-sage/20 text-xs text-sagas-sage font-semibold">
            Previsão de entrega: em até 2 dias úteis após confirmação do pagamento
          </div>
          <div className="w-full pt-2 flex flex-col gap-2.5">
            <a
              href={createWhatsAppUrl(
                whatsapp,
                completedOrderData
                  ? generateOrderWhatsAppMessage(
                      completedOrderData,
                      selectedAddress,
                      storeSettings.storeName
                    )
                  : `Olá! Acabei de realizar o pedido na ${storeSettings.storeName} e estou enviando o comprovante PIX.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 rounded-full bg-[#25D366] hover:bg-[#20BD5A] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-soft transition"
            >
              <MessageCircle size={16} />
              Enviar comprovante via WhatsApp ({whatsappDisplay})
            </a>
            <button
              type="button"
              onClick={handleVerifyPayment}
              className="w-full py-3.5 rounded-full bg-sagas-ink hover:bg-sagas-ink/90 text-white font-semibold text-xs transition"
            >
              Verificar Status do Pedido
            </button>
            <button
              onClick={() => {
                closeSubScreen();
                openSubScreen('orders');
              }}
              className="w-full py-3 rounded-full bg-sagas-terracotta hover:bg-sagas-terracottaHover text-white font-semibold text-xs transition"
            >
              Acompanhar em Meus Pedidos
            </button>
            <button
              onClick={() => {
                closeSubScreen();
                setCurrentTab('home');
              }}
              className="w-full py-3 rounded-full border border-sagas-border bg-sagas-white text-sagas-ink font-semibold text-xs hover:bg-sagas-linen transition"
            >
              Continuar comprando
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="bg-sagas-white rounded-2xl shadow-soft border border-sagas-border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin size={16} className="text-sagas-terracotta" />
                  <div>
                    <h2 className="text-sm font-semibold text-sagas-ink">Endereço de entrega</h2>
                    <p className="text-[11px] text-sagas-stone">Selecione ou cadastre um endereço</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openSubScreen('addresses')}
                  className="text-xs font-semibold text-sagas-terracotta hover:underline"
                >
                  {selectedAddress ? 'Trocar' : 'Cadastrar'}
                </button>
              </div>

              {selectedAddress ? (
                <div className="bg-sagas-linen p-3 border border-sagas-border text-xs text-sagas-stone">
                  <div className="flex items-center justify-between pb-1 mb-1 border-b border-sagas-borderSoft">
                    <span className="font-semibold text-sagas-ink">
                      {selectedAddress.label} • {selectedAddress.recipientName}
                    </span>
                    <span className="text-[10px] font-mono">CEP {selectedAddress.cep}</span>
                  </div>
                  <p className="text-sagas-ink font-medium">
                    {selectedAddress.street}, {selectedAddress.number}
                    {selectedAddress.complement ? ` • ${selectedAddress.complement}` : ''}
                  </p>
                  <p className="text-[11px]">
                    {selectedAddress.neighborhood} — {selectedAddress.city}/{selectedAddress.state}
                  </p>
                </div>
              ) : (
                <div className="p-3 bg-sagas-terracottaSoft border border-sagas-border text-xs flex items-center justify-between gap-3">
                  <span>Nenhum endereço selecionado</span>
                  <button
                    type="button"
                    onClick={() => openSubScreen('addresses')}
                    className="px-3 py-1.5 bg-sagas-terracotta text-white font-semibold text-xs shrink-0"
                  >
                    Cadastrar
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h2 className="font-extrabold text-xl text-sagas-ink">Forma de pagamento</h2>

              <div
                onClick={() => setSelectedPayment('pix')}
                className={`bg-sagas-white rounded-2xl shadow-soft p-4 cursor-pointer border transition ${
                  selectedPayment === 'pix'
                    ? 'border-sagas-terracotta ring-1 ring-sagas-terracotta/20'
                    : 'border-sagas-border hover:border-sagas-ink/20'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        selectedPayment === 'pix'
                          ? 'border-sagas-terracotta'
                          : 'border-sagas-border'
                      }`}
                    >
                      {selectedPayment === 'pix' && (
                        <div className="w-2 h-2 rounded-full bg-sagas-terracotta" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">PIX</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-sagas-sageSoft text-sagas-sage text-[10px] font-semibold">
                          5% OFF
                        </span>
                      </div>
                      <span className="text-xs text-sagas-sage font-medium">
                        {isStaticPix
                          ? 'Confirmação em até 30 min após comprovante via WhatsApp'
                          : 'QR Code Pix dinâmico'}
                      </span>
                    </div>
                  </div>
                  <Zap size={18} className="text-sagas-sage" />
                </div>

                {selectedPayment === 'pix' && (
                  <div
                    className="mt-4 pt-4 border-t border-sagas-borderSoft flex flex-col items-center space-y-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="w-full p-3 rounded-xl bg-sagas-sageSoft border border-sagas-sage/20 text-xs">
                      <span className="font-semibold text-sagas-sage block">
                        Economia de R$ {pixSavings.toFixed(2).replace('.', ',')}
                      </span>
                      <span className="text-sagas-stone block">
                        Valor final: R$ {pixTotal.toFixed(2).replace('.', ',')}
                      </span>
                      <span className="text-[11px] text-sagas-sage font-semibold block mt-1">
                        Confirmação em até 30 min após comprovante via WhatsApp
                      </span>
                    </div>

                    <div className="p-3 rounded-2xl bg-sagas-white border border-sagas-border">
                      {pixBrCode && pixQrImageSrc ? (
                        <>
                          <img
                            src={pixQrImageSrc}
                            alt="QR Code Pix SAGAS"
                            className="w-40 h-40 object-contain mx-auto"
                          />
                          <p className="text-[11px] text-sagas-stone mt-2 text-center">
                            Aponte a câmera no app do seu banco
                          </p>
                        </>
                      ) : (
                        <p className="py-10 px-4 text-xs text-sagas-stone text-center">
                          Confirme o pedido para gerar o QR Code Pix e o código Copia e Cola
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-sagas-stone">
                      <span>Expira em:</span>
                      <strong className="text-sagas-ink font-mono">{formattedCountdown}</strong>
                    </div>

                    {resolvedPixKey && (
                      <div className="w-full p-3 rounded-xl border border-sagas-border bg-sagas-linen text-xs space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[11px]">
                            Chave Pix ({storeSettings.pixKeyType.toUpperCase()})
                          </span>
                          <span className="text-[10px] text-sagas-stone">{storeSettings.bankName}</span>
                        </div>
                        <div className="flex items-center justify-between bg-sagas-white px-2.5 py-1.5 rounded-lg border border-sagas-border">
                          <span className="font-mono font-semibold text-xs text-sagas-terracotta truncate mr-2">
                            {resolvedPixKey}
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              await copyTextSafe(resolvedPixKey);
                              showToast('Chave Pix copiada!');
                            }}
                            className="text-[11px] font-semibold text-sagas-stone hover:text-sagas-terracotta flex items-center gap-1 shrink-0"
                          >
                            <Copy size={12} /> Copiar
                          </button>
                        </div>
                        <p className="text-[10px] text-sagas-stone">
                          Titular: <strong>{storeSettings.merchantName}</strong>
                        </p>
                      </div>
                    )}

                    {pixBrCode && (
                      <div className="w-full space-y-2">
                        <label className="text-xs font-semibold block">Pix Copia e Cola</label>
                        <div className="p-2.5 rounded-xl bg-sagas-linen text-[11px] font-mono text-sagas-stone break-all select-all border border-sagas-border">
                          {pixBrCode}
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyPix}
                          className="w-full py-2.5 rounded-full bg-sagas-ink hover:bg-black text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                        >
                          {copiedPix ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                          <span>{copiedPix ? 'Código copiado' : 'Copiar código Pix Copia e Cola'}</span>
                        </button>
                      </div>
                    )}

                    <a
                      href={createWhatsAppUrl(
                        whatsapp,
                        `Olá! Estou finalizando uma compra via PIX na ${storeSettings.storeName} (Total: R$ ${pixTotal.toFixed(2).replace('.', ',')}) e vou enviar o comprovante por aqui.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 rounded-full bg-[#25D366] hover:bg-[#20BD5A] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <MessageCircle size={15} />
                      <span>Enviar comprovante no WhatsApp</span>
                    </a>
                  </div>
                )}
              </div>

              <div
                onClick={() => setSelectedPayment('credit_card')}
                className={`bg-sagas-white rounded-2xl shadow-soft p-4 cursor-pointer border transition ${
                  selectedPayment === 'credit_card'
                    ? 'border-sagas-terracotta ring-1 ring-sagas-terracotta/20'
                    : 'border-sagas-border hover:border-sagas-ink/20'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        selectedPayment === 'credit_card'
                          ? 'border-sagas-terracotta'
                          : 'border-sagas-border'
                      }`}
                    >
                      {selectedPayment === 'credit_card' && (
                        <div className="w-2 h-2 rounded-full bg-sagas-terracotta" />
                      )}
                    </div>
                    <div>
                      <span className="font-semibold text-sm">Cartão de crédito</span>
                      <p className="text-xs text-sagas-stone">
                        Até 3x sem juros de R$ {(total / 3).toFixed(2).replace('.', ',')}
                      </p>
                    </div>
                  </div>
                  <CreditCard size={18} className="text-sagas-stone" />
                </div>

                {selectedPayment === 'credit_card' && (
                  <div
                    className="mt-4 pt-4 border-t border-sagas-borderSoft space-y-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-sagas-stone">Dados do cartão</span>
                      <button
                        type="button"
                        onClick={() => openSubScreen('add-card')}
                        className="text-xs font-semibold text-sagas-terracotta hover:underline"
                      >
                        + Novo cartão
                      </button>
                    </div>
                    <div className="p-3 bg-sagas-linen border border-sagas-border rounded-lg text-xs text-sagas-stone">
                      Os dados do cartão são inseridos exclusivamente no ambiente criptografado do Mercado Pago Checkout Pro.
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-sagas-stone">Parcelamento</label>
                      <select
                        value={installments}
                        onChange={(e) => setInstallments(e.target.value)}
                        className="w-full h-11 px-3 mt-1 bg-sagas-linen text-xs border border-sagas-border focus:outline-none"
                      >
                        <option value="1">
                          1x de R$ {total.toFixed(2).replace('.', ',')} sem juros
                        </option>
                        <option value="2">
                          2x de R$ {(total / 2).toFixed(2).replace('.', ',')} sem juros
                        </option>
                        <option value="3">
                          3x de R$ {(total / 3).toFixed(2).replace('.', ',')} sem juros
                        </option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div
                onClick={() => setSelectedPayment('boleto')}
                className={`bg-sagas-white rounded-2xl shadow-soft p-4 cursor-pointer border transition ${
                  selectedPayment === 'boleto'
                    ? 'border-sagas-terracotta ring-1 ring-sagas-terracotta/20'
                    : 'border-sagas-border hover:border-sagas-ink/20'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        selectedPayment === 'boleto'
                          ? 'border-sagas-terracotta'
                          : 'border-sagas-border'
                      }`}
                    >
                      {selectedPayment === 'boleto' && (
                        <div className="w-2 h-2 rounded-full bg-sagas-terracotta" />
                      )}
                    </div>
                    <div>
                      <span className="font-semibold text-sm">Boleto bancário</span>
                      <p className="text-xs text-sagas-stone">
                        Total R$ {total.toFixed(2).replace('.', ',')} • até 3 dias úteis
                      </p>
                    </div>
                  </div>
                  <FileText size={18} className="text-sagas-stone" />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
            <div className="bg-sagas-white rounded-2xl shadow-soft border border-sagas-border overflow-hidden">
              <button
                type="button"
                onClick={() => setIsSummaryOpen(!isSummaryOpen)}
                className="w-full flex items-center justify-between p-4 text-left"
              >
                <div>
                  <span className="text-[10px] text-sagas-stone uppercase tracking-wider font-medium">
                    Total a pagar
                  </span>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-xl font-semibold text-sagas-terracotta">
                      R$ {activeTotal.toFixed(2).replace('.', ',')}
                    </span>
                    {selectedPayment === 'pix' && (
                      <>
                        <span className="text-xs text-sagas-stone line-through">
                          R$ {total.toFixed(2).replace('.', ',')}
                        </span>
                        <span className="px-1.5 py-0.5 bg-sagas-sageSoft text-sagas-sage text-[10px] font-semibold">
                          5% OFF
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 text-sagas-stone text-xs font-medium">
                  <span>{cart.length} itens</span>
                  {isSummaryOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </div>
              </button>

              {isSummaryOpen && (
                <div className="px-4 pb-4 pt-1 bg-sagas-linen border-t border-sagas-borderSoft space-y-3">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-10 h-12 object-cover bg-sagas-image"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-sagas-ink truncate">{item.name}</p>
                          <p className="text-[11px] text-sagas-stone">
                            Tam: {item.selectedSize} • Qtd: {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="font-semibold">
                        R$ {(item.price * item.quantity).toFixed(2).replace('.', ',')}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between text-xs text-sagas-stone">
                    <span>Frete</span>
                    <span className="font-semibold text-sagas-ink">
                      {shippingLabel}
                    </span>
                  </div>
                  {selectedPayment === 'pix' && (
                    <div className="flex justify-between text-sagas-sage text-xs font-medium">
                      <span>Desconto PIX (5%)</span>
                      <span>- R$ {pixSavings.toFixed(2).replace('.', ',')}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="p-3.5 bg-sagas-white rounded-2xl shadow-soft border border-sagas-border flex items-center justify-around text-center text-[11px] text-sagas-stone">
              <div>
                <ShieldCheck size={18} className="text-sagas-sage mx-auto mb-1" />
                <span className="font-semibold">Protegida</span>
              </div>
              <div className="w-px h-7 bg-sagas-border" />
              <div>
                <Lock size={18} className="text-sagas-sage mx-auto mb-1" />
                <span className="font-semibold">SSL</span>
              </div>
              <div className="w-px h-7 bg-sagas-border" />
              <div>
                <Truck size={18} className="text-sagas-sage mx-auto mb-1" />
                <span className="font-semibold">Troca 30 dias</span>
              </div>
            </div>

            {checkoutError && (
              <div className="p-3 rounded-2xl bg-sagas-terracottaSoft border border-sagas-terracotta/40 text-xs text-sagas-terracotta font-medium">
                {checkoutError}
              </div>
            )}

            <button
              type="button"
              onClick={handleFinishPayment}
              disabled={isProcessing}
              className="hidden lg:flex w-full py-3.5 rounded-full bg-sagas-terracotta hover:bg-sagas-terracottaHover disabled:opacity-60 text-white font-semibold text-sm items-center justify-center gap-2 shadow-soft transition"
            >
              <Lock size={15} />
              <span>
                {isProcessing
                  ? 'Processando...'
                  : selectedPayment === 'pix'
                    ? 'Confirmar pedido via PIX'
                    : 'Concluir pagamento'}
              </span>
            </button>
          </div>
        </div>
      )}

      {!isOrderFinished && (
        <div className="fixed bottom-0 inset-x-0 bg-sagas-white/95 backdrop-blur-md p-4 border-t border-sagas-border z-40 w-full lg:hidden pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between mb-2">
            <div>
              <span className="text-[10px] text-sagas-stone font-medium uppercase">Total</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-semibold text-sagas-ink">
                  R$ {activeTotal.toFixed(2).replace('.', ',')}
                </span>
                {selectedPayment === 'pix' && (
                  <span className="text-xs text-sagas-sage font-medium">
                    (−R$ {pixSavings.toFixed(2).replace('.', ',')})
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1 text-sagas-sage text-xs font-semibold">
              <Truck size={14} />
              <span>
                {shippingLabel === 'A calcular' ? 'Frete a calcular' : `Frete ${shippingLabel}`}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleFinishPayment}
            disabled={isProcessing}
            className="w-full py-3.5 rounded-full bg-sagas-terracotta hover:bg-sagas-terracottaHover disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-soft transition"
          >
            <Lock size={15} />
            <span>
              {isProcessing
                ? 'Processando...'
                : selectedPayment === 'pix'
                  ? 'Confirmar pedido via PIX'
                  : 'Concluir pagamento'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
