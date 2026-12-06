import React, { useState, useEffect } from 'react';
import { getStoredGuestId, useCart } from '../context/CartContext';
import { Order, OrderStatus } from '../types';
import { erpClient } from '../services/erpClient';
import {
  ArrowLeft,
  ShoppingBag,
  Truck,
  PackageCheck,
  CheckCircle2,
  Clock,
  ChevronRight,
  Search,
  FileText,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  MapPin,
  MessageCircle,
} from 'lucide-react';
import { createWhatsAppUrl, resolveWhatsAppNumber } from '../lib/whatsapp';

interface OrdersScreenProps {
  onBack?: () => void;
}


export const OrdersScreen: React.FC<OrdersScreenProps> = ({ onBack }) => {
  const { closeSubScreen, openSubScreen, currentUser, firebaseAuthUser, showToast, setCurrentTab, storeSettings } = useCart();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'todos' | 'em_andamento' | 'entregues'>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTrackingOrder, setSelectedTrackingOrder] = useState<Order | null>(null);

  const userId = firebaseAuthUser?.uid || currentUser?.uid || getStoredGuestId();
  const isGuest = !firebaseAuthUser && !currentUser;

  const loadOrders = async () => {
    setLoading(true);
    if (!userId) {
      setOrders([]);
      setLoading(false);
      return;
    }
    try {
      const erpOrders = await erpClient.getOrders({ firebaseUid: userId });
      if (erpOrders && erpOrders.length > 0) {
        const mapped: Order[] = erpOrders.map((o: any) => {
          let statusLabel = 'Pagamento Pendente';
          let mappedStatus: any = 'em_preparacao';
          if (o.status === 'PAID') {
            statusLabel = 'Pagamento Aprovado';
            mappedStatus = 'aprovado';
          } else if (o.status === 'SHIPPED') {
            statusLabel = 'Em Trânsito';
            mappedStatus = 'em_transito';
          } else if (o.status === 'DELIVERED') {
            statusLabel = 'Entregue com Sucesso';
            mappedStatus = 'entregue';
          } else if (o.status === 'CANCELLED') {
            statusLabel = 'Cancelado';
            mappedStatus = 'cancelado';
          } else if (o.status === 'PENDING_PAYMENT') {
            statusLabel = 'Aguardando Pagamento';
            mappedStatus = 'em_preparacao';
          }

          const rawMethod = String(o.paymentMethod || o.payment_method || '').toUpperCase();
          const mappedPaymentMethod =
            rawMethod === 'CREDIT_CARD'
              ? 'credit_card'
              : rawMethod === 'BOLETO'
                ? 'boleto'
                : rawMethod === 'PIX'
                  ? 'pix'
                  : (rawMethod ? rawMethod.toLowerCase() : 'online');
          const paymentMethodLabel =
            rawMethod === 'PIX'
              ? 'Pix Instantâneo'
              : rawMethod === 'CREDIT_CARD'
                ? 'Cartão de Crédito'
                : rawMethod === 'BOLETO'
                  ? 'Boleto Bancário'
                  : 'Pagamento online';

          return {
            id: o.id,
            orderNumber: o.orderNumber?.startsWith('#') ? o.orderNumber : `#${o.orderNumber || ''}`,
            userId,
            createdAt: new Date(o.createdAt).toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
              hour: '2-digit',
              minute: '2-digit'
            }),
            status: mappedStatus,
            statusLabel,
            total: Number(o.total || 0),
            paymentMethod: mappedPaymentMethod,
            paymentMethodLabel,
            trackingCode: o.trackingCode || o.tracking_code || undefined,
            nfeKey44: o.nfeKey44 ? String(o.nfeKey44).trim() : null,
            nfeNumber: o.nfeNumber || null,
            nfeStatus: o.nfeStatus || (o.nfeKey44 ? 'AUTORIZADA' : null),
            danfeUrl: o.danfeUrl || (o.nfeKey44 ? `/api/orders/${o.id}/danfe` : null),
            estimatedDelivery: 'Em até 2 dias úteis',
            deliveryAddress: o.deliveryAddress
              ? (typeof o.deliveryAddress === 'string'
                ? o.deliveryAddress
                : `${o.deliveryAddress.street || ''}, ${o.deliveryAddress.number || ''}${o.deliveryAddress.complement ? ` (${o.deliveryAddress.complement})` : ''} - ${o.deliveryAddress.neighborhood || ''}, ${o.deliveryAddress.city || ''}/${o.deliveryAddress.state || ''}`)
              : o.address
                ? (typeof o.address === 'string'
                  ? o.address
                  : `${o.address.street || ''}, ${o.address.number || ''}${o.address.complement ? ` (${o.address.complement})` : ''} - ${o.address.neighborhood || ''}, ${o.address.city || ''}/${o.address.state || ''}`)
                : undefined,
            items: (o.items || []).map((it: any) => ({
              id: it.id,
              name: it.name,
              image: it.image || '',
              price: Number(it.unitPrice || 0),
              quantity: it.quantity,
              size: it.size,
              color: it.color
            }))
          };
        });

        setOrders(mapped);
        setLoading(false);
        return;
      }

      setOrders([]);
    } catch (err) {
      console.warn('[OrdersScreen] Falha ao carregar pedidos do ERP:', err);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      showToast('Cancelando pedido...');
      await erpClient.cancelOrder(orderId, 'Cancelado pelo cliente');
      showToast('Pedido cancelado com sucesso.');
      loadOrders();
    } catch (err: any) {
      console.error('Cancel order error:', err);
      showToast(err.message || 'Erro ao cancelar pedido.');
    }
  };

  const handleOpenOrderDanfe = async (order: Order) => {
    if (!order.nfeKey44) return;
    try {
      showToast('Abrindo Nota Fiscal (DANFE)...');
      const pdfBlob = await erpClient.fetchOrderDanfeBlob(order.id);
      const blobUrl = URL.createObjectURL(pdfBlob);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (err: any) {
      console.error('DANFE download error:', err);
      showToast(err?.message || 'Não foi possível abrir o DANFE no momento.');
    }
  };

  useEffect(() => {
    loadOrders();
  }, [userId]);

  // Filter orders by tab and search
  const filteredOrders = orders.filter((order) => {
    if (activeTab === 'em_andamento' && (order.status === 'entregue' || order.status === 'cancelado')) return false;
    if (activeTab === 'entregues' && order.status !== 'entregue') return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchesNumber = order.orderNumber.toLowerCase().includes(q);
      const matchesProduct = order.items.some((it) => it.name.toLowerCase().includes(q));
      return matchesNumber || matchesProduct;
    }
    return true;
  });

  const getStatusBadge = (status: OrderStatus | string) => {
    switch (status) {
      case 'PENDING_PAYMENT':
      case 'em_preparacao':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sagas-terracottaSoft border border-sagas-border text-sagas-terracotta text-[11px] font-semibold">
            <Clock size={12} />
            Aguardando Pagamento
          </span>
        );
      case 'PAID':
      case 'aprovado':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sagas-sageSoft border border-sagas-border text-sagas-sage text-[11px] font-semibold">
            <CheckCircle2 size={12} />
            Pagamento Aprovado
          </span>
        );
      case 'SHIPPED':
      case 'em_transito':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sagas-image border border-sagas-border text-sagas-ink text-[11px] font-semibold">
            <Truck size={12} />
            Em Trânsito
          </span>
        );
      case 'DELIVERED':
      case 'entregue':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sagas-sageSoft border border-sagas-border text-sagas-sage text-[11px] font-semibold">
            <CheckCircle2 size={12} />
            Entregue
          </span>
        );
      case 'CANCELLED':
      case 'cancelado':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sagas-terracottaSoft border border-sagas-border text-sagas-terracotta text-[11px] font-semibold">
            <AlertCircle size={12} />
            Cancelado
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sagas-image text-sagas-stone text-[11px] font-semibold">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="flex flex-col w-full text-sagas-ink pb-16 animate-fade-in">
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
            <h1 className="font-extrabold text-2xl sm:text-3xl text-sagas-ink">
              Meus pedidos <span className="text-base text-sagas-stone font-sans font-medium">({orders.length})</span>
            </h1>
            <span className="text-xs text-sagas-stone">Histórico e rastreio</span>
          </div>
        </div>
        <button
          onClick={async () => {
            showToast('Atualizando pedidos...');
            await loadOrders();
          }}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-sagas-stone hover:text-sagas-terracotta hover:bg-sagas-borderSoft"
          title="Recarregar Pedidos"
        >
          <RefreshCw size={18} className={loading ? 'animate-spin text-sagas-terracotta' : ''} />
        </button>
      </div>

      <div className="py-4 flex flex-col w-full max-w-4xl mx-auto space-y-4">
        {/* Search Input */}
        <div className="relative flex items-center w-full">
          <div className="absolute left-3.5 flex items-center pointer-events-none text-sagas-stone">
            <Search size={16} />
          </div>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por código (#SG...) ou produto"
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-sagas-white text-xs text-sagas-ink placeholder:text-sagas-stone border border-sagas-border focus:outline-none focus:ring-2 focus:ring-sagas-terracotta/20 transition-all"
          />
        </div>

        {/* Status Tab Pills */}
        <div className="flex items-center gap-1.5 p-1 bg-sagas-image rounded-xl">
          <button
            onClick={() => setActiveTab('todos')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all text-center ${
              activeTab === 'todos'
                ? 'bg-sagas-white text-sagas-ink shadow-soft'
                : 'text-sagas-stone hover:text-sagas-ink'
            }`}
          >
            Todos ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab('em_andamento')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all text-center ${
              activeTab === 'em_andamento'
                ? 'bg-sagas-white text-sagas-ink shadow-soft'
                : 'text-sagas-stone hover:text-sagas-ink'
            }`}
          >
            Em Andamento ({orders.filter((o) => o.status !== 'entregue' && o.status !== 'cancelado').length})
          </button>
          <button
            onClick={() => setActiveTab('entregues')}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all text-center ${
              activeTab === 'entregues'
                ? 'bg-sagas-white text-sagas-ink shadow-soft'
                : 'text-sagas-stone hover:text-sagas-ink'
            }`}
          >
            Entregues ({orders.filter((o) => o.status === 'entregue').length})
          </button>
        </div>

        {/* Live Active Delivery Banner if any order is 'em_transito' */}
        {orders.some((o) => o.status === 'em_transito') && (
          <div className="p-4 rounded-xl bg-sagas-ink text-sagas-white shadow-elev flex flex-col gap-3">
            {(() => {
              const transitOrder = orders.find((order) => order.status === 'em_transito');
              return (
                <>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sagas-terracotta text-sagas-white text-[10px] font-semibold uppercase tracking-wider">
                      <Truck size={12} /> Em trânsito
                    </span>
                    <span className="text-xs font-mono text-sagas-white/80">{transitOrder?.orderNumber}</span>
                  </div>
                  <div>
                    <h3 className="text-base font-bold leading-snug">Seu pedido está a caminho</h3>
                    <p className="text-xs text-sagas-white/80 mt-1">
                      {transitOrder?.estimatedDelivery || 'Prazo informado pelo transportador'}
                    </p>
                  </div>
                </>
              );
            })()}
            <button
              onClick={() => {
                const target = orders.find((o) => o.status === 'em_transito') || orders[0];
                setSelectedTrackingOrder(target);
              }}
              className="mt-1 w-full py-2.5 rounded-lg border border-sagas-white/20 bg-sagas-white/10 hover:bg-sagas-white/20 text-sagas-white text-xs font-semibold transition flex items-center justify-center gap-1.5"
            >
              <span>Ver Rastreamento Detalhado</span>
              <ChevronRight size={14} />
            </button>
          </div>
        )}

        {/* Orders List */}
        {loading ? (
          <div className="flex flex-col gap-3.5">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="p-4 rounded-2xl bg-sagas-white border border-sagas-border shadow-soft animate-pulse space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="h-4 w-36 rounded-full bg-sagas-image" />
                  <div className="h-4 w-20 rounded-full bg-sagas-image" />
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-14 rounded-lg bg-sagas-image" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-2/3 rounded-full bg-sagas-image" />
                    <div className="h-3 w-1/3 rounded-full bg-sagas-image" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-8 bg-sagas-white rounded-2xl border border-sagas-border shadow-soft text-center flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-sagas-image flex items-center justify-center text-sagas-stone">
              <ShoppingBag size={26} />
            </div>
            <h3 className="font-bold text-lg text-sagas-ink">
              {orders.length === 0 ? 'Você ainda não tem pedidos' : 'Nenhum pedido encontrado'}
            </h3>
            <p className="text-xs text-sagas-stone max-w-xs">
              {orders.length > 0
                ? 'Nenhum pedido corresponde ao filtro ou termo de busca selecionado.'
                : isGuest && !getStoredGuestId()
                  ? 'Entre na sua conta para acompanhar seus pedidos. Os pedidos de visitantes ficam salvos neste dispositivo.'
                  : 'Assim que você concluir uma compra, o histórico, rastreio e Nota Fiscal aparecerão aqui.'}
            </p>
            {orders.length > 0 && (
              <button
                onClick={() => {
                  setActiveTab('todos');
                  setSearchQuery('');
                }}
                className="mt-1 px-5 py-2.5 rounded-full border border-sagas-border text-sagas-ink text-xs font-semibold hover:border-sagas-terracotta"
              >
                Limpar filtros
              </button>
            )}
            {orders.length === 0 && isGuest && (
              <button
                onClick={() => openSubScreen('login')}
                className="mt-1 px-5 py-2.5 rounded-full border border-sagas-terracotta text-sagas-terracotta text-xs font-semibold hover:bg-sagas-terracottaSoft"
              >
                Entrar na conta
              </button>
            )}
            <button
              onClick={() => {
                closeSubScreen();
                setCurrentTab('categorias');
              }}
              className="mt-1 px-5 py-2.5 rounded-full bg-sagas-terracotta text-sagas-white text-xs font-semibold shadow-soft hover:bg-sagas-terracottaHover"
            >
              Explorar Produtos
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3.5">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="p-4 rounded-xl bg-sagas-white border border-sagas-border shadow-soft flex flex-col gap-3 hover:shadow-elev transition-shadow"
              >
                {/* Header: Order ID, Date & Status */}
                <div className="flex items-start justify-between pb-2.5 border-b border-sagas-borderSoft">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-sagas-ink">{order.orderNumber}</span>
                      {getStatusBadge(order.status)}
                    </div>
                    <span className="text-[11px] text-sagas-stone mt-0.5 block">{order.createdAt}</span>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-sagas-stone block">Total</span>
                    <span className="text-sm font-semibold text-sagas-ink">
                      R$ {order.total.toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                </div>

                {/* Items List */}
                <div className="flex flex-col gap-2">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-12 h-14 object-cover rounded-lg bg-sagas-image shrink-0 border border-sagas-borderSoft"
                        />
                      ) : (
                        <div className="w-12 h-14 rounded-lg bg-sagas-image shrink-0 border border-sagas-borderSoft flex items-center justify-center text-sagas-stone">
                          <ShoppingBag size={16} />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-semibold text-sagas-ink truncate">{item.name}</h4>
                        <div className="flex items-center gap-2 text-[11px] text-sagas-stone mt-0.5">
                          {item.size && <span>Tam: <strong>{item.size}</strong></span>}
                          {item.color && <span>• Cor: {item.color}</span>}
                          <span>• Qtd: {item.quantity}</span>
                        </div>
                        <span className="text-xs font-semibold text-sagas-ink mt-0.5 block">
                          R$ {item.price.toFixed(2).replace('.', ',')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Footer Actions */}
                <div className="pt-2 border-t border-sagas-borderSoft flex items-center justify-between gap-2">
                  <span className="text-[11px] text-sagas-stone flex items-center gap-1 truncate">
                    <ShieldCheck size={14} className="text-sagas-sage shrink-0" />
                    <span>{order.paymentMethodLabel}</span>
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => setSelectedTrackingOrder(order)}
                      className="px-3 py-1.5 rounded-lg bg-sagas-ink hover:bg-sagas-ink/90 text-sagas-white text-xs font-semibold transition flex items-center gap-1"
                    >
                      <Truck size={13} />
                      <span>Rastrear</span>
                    </button>
                    {(order.status === 'em_preparacao' || (order as any).status === 'PENDING_PAYMENT') && (
                      <button
                        onClick={() => handleCancelOrder(order.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-sagas-terracottaSoft hover:bg-sagas-terracottaSoft text-sagas-terracotta text-xs font-semibold transition"
                        title="Cancelar Pedido"
                      >
                        Cancelar
                      </button>
                    )}
                    {order.nfeKey44 ? (
                      <button
                        onClick={() => handleOpenOrderDanfe(order)}
                        className="px-2.5 py-1.5 rounded-lg bg-sagas-sageSoft hover:bg-sagas-sageSoft/80 border border-sagas-border text-sagas-sage text-xs font-semibold transition flex items-center gap-1"
                        title={`Abrir DANFE NF-e nº ${order.nfeNumber || ''}`}
                      >
                        <FileText size={13} />
                        <span>Ver Nota Fiscal</span>
                      </button>
                    ) : order.status !== 'cancelado' ? (
                      <span
                        className="px-2 py-1 rounded-full bg-sagas-image text-sagas-stone text-[10px] font-medium"
                        title="A nota fiscal será liberada automaticamente após a emissão"
                      >
                        NF-e em processamento
                      </span>
                    ) : null}
                    <a
                      href={createWhatsAppUrl(
                        resolveWhatsAppNumber(storeSettings.whatsappNumber),
                        `Olá! Gostaria de informações sobre meu pedido *${order.orderNumber}* (${order.items.length} itens, Total R$ ${order.total.toFixed(2).replace('.', ',')}) na Sagas Brasil Moda.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-full bg-[#EEF5F1] text-[#25D366] hover:bg-[#d8f3e3] transition flex items-center justify-center"
                      title="Falar com a Loja no WhatsApp"
                    >
                      <MessageCircle size={16} />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tracking Modal / Details Modal */}
      {selectedTrackingOrder && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-sagas-ink/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-sagas-white w-full max-w-md rounded-t-2xl sm:rounded-xl shadow-elev p-5 flex flex-col gap-4 max-h-[85vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-2 border-b border-sagas-borderSoft">
              <div>
                <span className="text-[10px] text-sagas-stone uppercase tracking-wider font-semibold">
                  Rastreamento da entrega
                </span>
                <h3 className="font-extrabold text-xl text-sagas-ink">
                  Pedido {selectedTrackingOrder.orderNumber}
                </h3>
              </div>
              <button
                onClick={() => setSelectedTrackingOrder(null)}
                className="w-8 h-8 rounded-full bg-sagas-image text-sagas-stone hover:text-sagas-ink flex items-center justify-center"
                aria-label="Fechar rastreamento"
              >
                ×
              </button>
            </div>

            {/* Tracking Code Pill */}
            <div className="p-3 rounded-xl bg-sagas-linen border border-sagas-border flex items-center justify-between">
              <div>
                <span className="text-[10px] text-sagas-stone uppercase font-semibold">Código de Rastreio</span>
                <p className="font-mono font-semibold text-xs text-sagas-ink">
                  {selectedTrackingOrder.trackingCode || 'Não informado'}
                </p>
              </div>
              <button
                onClick={() => {
                  if (selectedTrackingOrder.trackingCode) navigator.clipboard.writeText(selectedTrackingOrder.trackingCode);
                  showToast('Código de rastreio copiado!');
                }}
                className="px-2.5 py-1 rounded-lg bg-sagas-white border border-sagas-border text-xs font-semibold text-sagas-ink hover:bg-sagas-borderSoft disabled:opacity-50"
                disabled={!selectedTrackingOrder.trackingCode}
              >
                Copiar
              </button>
            </div>

            {/* Destination Address */}
            <div className="flex items-start gap-2.5 text-xs text-sagas-stone">
              <MapPin size={16} className="text-sagas-terracotta shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-sagas-ink block">Endereço de Entrega:</span>
                <span>{selectedTrackingOrder.deliveryAddress || 'Endereço não informado no pedido'}</span>
              </div>
            </div>

            {/* Timeline */}
            {(() => {
              const st = selectedTrackingOrder.status;
              const isCancelled = st === 'cancelado';
              const isPaid = st === 'aprovado' || st === 'em_transito' || st === 'entregue';
              const isShipped = st === 'em_transito' || st === 'entregue';
              const isDelivered = st === 'entregue';

              if (isCancelled) {
                return (
                  <div className="space-y-3 pt-2 border-t border-sagas-borderSoft">
                    <div className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full bg-sagas-terracottaSoft text-sagas-terracotta flex items-center justify-center shrink-0">
                        <AlertCircle size={16} />
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-sagas-terracotta">Pedido cancelado</h4>
                        <p className="text-[11px] text-sagas-stone">
                          Este pedido foi cancelado e não será enviado.
                        </p>
                        <span className="text-[10px] text-sagas-stone">{selectedTrackingOrder.createdAt}</span>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div className="space-y-4 pt-2 border-t border-sagas-borderSoft">
                  <div className="flex items-start gap-3">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      isPaid
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-sagas-terracottaSoft text-sagas-terracotta'
                    }`}>
                      {isPaid ? <CheckCircle2 size={16} /> : <Clock size={16} />}
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-sagas-ink">
                        {isPaid ? 'Pagamento confirmado' : 'Aguardando confirmação do pagamento'}
                      </h4>
                      <p className="text-[11px] text-sagas-stone">{selectedTrackingOrder.paymentMethodLabel}</p>
                      <span className="text-[10px] text-sagas-stone">{selectedTrackingOrder.createdAt}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      isShipped
                        ? 'bg-emerald-100 text-emerald-800'
                        : isPaid
                          ? 'bg-sagas-terracotta text-sagas-white'
                          : 'bg-sagas-image text-sagas-stone'
                    }`}>
                      <PackageCheck size={16} />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-sagas-ink">Preparação do pedido</h4>
                      <p className="text-[11px] text-sagas-stone">
                        {isShipped
                          ? 'Pedido separado e despachado'
                          : isPaid
                            ? 'Pedido em preparação para envio'
                            : 'Inicia após a confirmação do pagamento'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      isDelivered
                        ? 'bg-emerald-100 text-emerald-800'
                        : st === 'em_transito'
                          ? 'bg-sagas-terracotta text-sagas-white'
                          : 'bg-sagas-image text-sagas-stone'
                    }`}>
                      <Truck size={16} />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-sagas-ink">Objeto em transporte</h4>
                      <p className="text-[11px] text-sagas-stone">
                        {isDelivered
                          ? 'Transporte concluído'
                          : st === 'em_transito'
                            ? 'Pedido em trânsito'
                            : 'Aguardando postagem'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      isDelivered
                        ? 'bg-emerald-500 text-white'
                        : 'bg-sagas-image text-sagas-stone'
                    }`}>
                      <CheckCircle2 size={16} />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-sagas-ink">Entrega ao destinatário</h4>
                      <p className="text-[11px] text-sagas-stone">
                        {isDelivered
                          ? 'Pacote entregue com confirmação'
                          : selectedTrackingOrder.estimatedDelivery}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}

            <button
              onClick={() => setSelectedTrackingOrder(null)}
              className="mt-2 w-full py-3 rounded-lg bg-sagas-terracotta hover:bg-sagas-terracottaHover text-sagas-white text-xs font-semibold shadow-soft transition"
            >
              Fechar Rastreamento
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
