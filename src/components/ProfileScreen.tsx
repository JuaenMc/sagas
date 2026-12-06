import React from 'react';
import { useCart } from '../context/CartContext';
import {
  ShoppingBag,
  CreditCard,
  MapPin,
  Tag,
  Ruler,
  ChevronRight,
  MessageCircle,
  RotateCcw,
  LogOut,
  User,
  LogIn,
  Database,
  Heart,
} from 'lucide-react';
import {
  resolveWhatsAppNumber,
  formatWhatsAppDisplay,
  createWhatsAppUrl,
} from '../lib/whatsapp';

export const ProfileScreen: React.FC = () => {
  const {
    currentUser,
    firebaseAuthUser,
    logoutUser,
    openSubScreen,
    setCurrentTab,
    showToast,
    addresses,
    selectedAddress,
    products,
    favorites,
    storeSettings,
  } = useCart();

  const isLoggedIn = Boolean(currentUser || firebaseAuthUser);
  const user = currentUser || firebaseAuthUser;
  const whatsapp = resolveWhatsAppNumber(storeSettings?.whatsappNumber);
  const whatsappDisplay = formatWhatsAppDisplay(whatsapp);

  const handleLogout = () => {
    if (confirm('Deseja realmente sair da sua conta SAGAS?')) {
      logoutUser();
    }
  };

  return (
    <div className="flex flex-col w-full pb-16 text-sagas-ink animate-fade-in">
      <div className="pb-4 mb-4 border-b border-sagas-border">
        <h1 className="font-extrabold text-3xl text-sagas-ink">Minha conta</h1>
        <p className="text-sm text-sagas-stone mt-1">
          Pedidos, endereços e preferências
        </p>
      </div>

      <div className="flex flex-col w-full max-w-3xl mx-auto space-y-5">
        {!isLoggedIn ? (
          <section className="bg-sagas-white border border-sagas-border p-6 flex flex-col items-center text-center gap-4">
            <div className="w-16 h-16 rounded-full bg-sagas-terracottaSoft text-sagas-terracotta flex items-center justify-center">
              <User size={28} />
            </div>
            <div>
              <h2 className="font-extrabold text-2xl text-sagas-ink">Olá, visitante</h2>
              <p className="text-sm text-sagas-stone mt-1 max-w-sm">
                Entre ou crie sua conta para acompanhar pedidos, salvar endereços e sincronizar
                favoritos.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 w-full max-w-xs">
              <button
                type="button"
                onClick={() => openSubScreen('login')}
                className="flex-1 py-3 bg-sagas-terracotta text-white text-xs font-semibold flex items-center justify-center gap-2 hover:bg-sagas-terracottaHover"
              >
                <LogIn size={14} />
                Entrar / Criar conta
              </button>
            </div>
            <p className="text-[11px] text-sagas-stone">
              Frete grátis acima de R$ 199 • 5% OFF no PIX • WhatsApp {whatsappDisplay}
            </p>
          </section>
        ) : (
          <section className="bg-sagas-white border border-sagas-border p-5 flex flex-col sm:flex-row items-center gap-4">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Avatar'}
                className="w-20 h-20 rounded-full object-cover border border-sagas-border"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-sagas-terracottaSoft text-sagas-terracotta flex items-center justify-center text-2xl font-semibold">
                {(user?.displayName || user?.email || 'S')[0].toUpperCase()}
              </div>
            )}
            <div className="flex-1 text-center sm:text-left min-w-0">
              <h2 className="font-extrabold text-2xl text-sagas-ink truncate">
                {user?.displayName || 'Cliente SAGAS'}
              </h2>
              <p className="text-sm text-sagas-stone truncate">{user?.email}</p>
              {firebaseAuthUser && (
                <span className="inline-block mt-2 px-2.5 py-0.5 bg-sagas-sageSoft text-sagas-sage text-[10px] font-semibold uppercase tracking-wide">
                  Conta Google conectada
                </span>
              )}
            </div>
            <div className="flex gap-3 text-center">
              <button
                type="button"
                onClick={() => openSubScreen('orders')}
                className="px-3 py-2 border border-sagas-border hover:border-sagas-ink/30"
              >
                <span className="block text-sm font-semibold">Pedidos</span>
                <span className="text-[10px] text-sagas-stone">Histórico</span>
              </button>
              <button
                type="button"
                onClick={() => setCurrentTab('favoritos')}
                className="px-3 py-2 border border-sagas-border hover:border-sagas-ink/30"
              >
                <span className="block text-sm font-semibold">{favorites.length}</span>
                <span className="text-[10px] text-sagas-stone">Favoritos</span>
              </button>
            </div>
          </section>
        )}

        <div className="flex flex-col gap-1.5">
          <span className="px-1 text-[11px] font-semibold uppercase tracking-wider text-sagas-stone">
            Compras
          </span>
          <div className="bg-sagas-white border border-sagas-border divide-y divide-sagas-borderSoft">
            <button
              type="button"
              onClick={() => openSubScreen('orders')}
              className="w-full flex items-center justify-between p-3.5 hover:bg-sagas-linen transition text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-sagas-terracottaSoft text-sagas-terracotta flex items-center justify-center">
                  <ShoppingBag size={18} />
                </div>
                <div>
                  <span className="text-xs font-semibold block">Meus pedidos</span>
                  <span className="text-[11px] text-sagas-stone">Histórico e rastreio</span>
                </div>
              </div>
              <ChevronRight size={16} className="text-sagas-stone" />
            </button>

            <button
              type="button"
              onClick={() => openSubScreen('add-card')}
              className="w-full flex items-center justify-between p-3.5 hover:bg-sagas-linen transition text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-sagas-sageSoft text-sagas-sage flex items-center justify-center">
                  <CreditCard size={18} />
                </div>
                <div>
                  <span className="text-xs font-semibold block">Formas de pagamento</span>
                  <span className="text-[11px] text-sagas-stone">Cartão e PIX (5% OFF)</span>
                </div>
              </div>
              <ChevronRight size={16} className="text-sagas-stone" />
            </button>

            <button
              type="button"
              onClick={() => openSubScreen('addresses')}
              className="w-full flex items-center justify-between p-3.5 hover:bg-sagas-linen transition text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 bg-sagas-linen text-sagas-ink flex items-center justify-center border border-sagas-border">
                  <MapPin size={18} />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-semibold block">
                    Meus endereços ({addresses.length})
                  </span>
                  <span className="text-[11px] text-sagas-stone truncate block">
                    {selectedAddress
                      ? `${selectedAddress.label}: ${selectedAddress.street}, ${selectedAddress.number}`
                      : 'Gerenciar endereços de entrega'}
                  </span>
                </div>
              </div>
              <ChevronRight size={16} className="text-sagas-stone shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setCurrentTab('favoritos')}
              className="w-full flex items-center justify-between p-3.5 hover:bg-sagas-linen transition text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-sagas-terracottaSoft text-sagas-terracotta flex items-center justify-center">
                  <Heart size={18} />
                </div>
                <div>
                  <span className="text-xs font-semibold block">Favoritos</span>
                  <span className="text-[11px] text-sagas-stone">
                    {favorites.length} {favorites.length === 1 ? 'peça salva' : 'peças salvas'}
                  </span>
                </div>
              </div>
              <ChevronRight size={16} className="text-sagas-stone" />
            </button>

            {(currentUser?.role === 'ADMIN' || currentUser?.role === 'SUPER_ADMIN') && <button
              type="button"
              onClick={() => openSubScreen('admin-catalog')}
              className="w-full flex items-center justify-between p-3.5 hover:bg-sagas-linen transition text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-sagas-ink text-white flex items-center justify-center">
                  <Database size={16} />
                </div>
                <div>
                  <span className="text-xs font-semibold block">Admin catálogo</span>
                  <span className="text-[11px] text-sagas-stone">
                    {products.length} peças no catálogo
                  </span>
                </div>
              </div>
              <ChevronRight size={16} className="text-sagas-stone" />
            </button>}

            <button
              type="button"
              onClick={() => showToast('Cupons: BEMVINDA10 e ofertas da coleção')}
              className="w-full flex items-center justify-between p-3.5 hover:bg-sagas-linen transition text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-sagas-terracottaSoft text-sagas-terracotta flex items-center justify-center">
                  <Tag size={18} />
                </div>
                <div>
                  <span className="text-xs font-semibold block">Cupons</span>
                  <span className="text-[11px] text-sagas-stone">Descontos e vales</span>
                </div>
              </div>
              <ChevronRight size={16} className="text-sagas-stone" />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="px-1 text-[11px] font-semibold uppercase tracking-wider text-sagas-stone">
            Conta e suporte
          </span>
          <div className="bg-sagas-white border border-sagas-border divide-y divide-sagas-borderSoft">
            <button
              type="button"
              onClick={() => openSubScreen('login')}
              className="w-full flex items-center justify-between p-3.5 hover:bg-sagas-linen transition text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-sagas-linen text-sagas-ink flex items-center justify-center border border-sagas-border">
                  <User size={18} />
                </div>
                <div>
                  <span className="text-xs font-semibold block">Dados e autenticação</span>
                  <span className="text-[11px] text-sagas-stone">Google, e-mail e senha</span>
                </div>
              </div>
              <ChevronRight size={16} className="text-sagas-stone" />
            </button>

            <button
              type="button"
              onClick={() => showToast('Guia de medidas disponível nos detalhes do produto')}
              className="w-full flex items-center justify-between p-3.5 hover:bg-sagas-linen transition text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-sagas-sageSoft text-sagas-sage flex items-center justify-center">
                  <Ruler size={18} />
                </div>
                <div>
                  <span className="text-xs font-semibold block">Tamanhos e medidas</span>
                  <span className="text-[11px] text-sagas-stone">Guia e provador virtual</span>
                </div>
              </div>
              <ChevronRight size={16} className="text-sagas-stone" />
            </button>

            <a
              href={createWhatsAppUrl(whatsapp, 'Olá! Gostaria de atendimento da SAGAS Brasil Moda.')}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-between p-3.5 hover:bg-sagas-linen transition text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-sagas-sageSoft text-sagas-sage flex items-center justify-center">
                  <MessageCircle size={18} />
                </div>
                <div>
                  <span className="text-xs font-semibold block">Atendimento WhatsApp</span>
                  <span className="text-[11px] text-sagas-stone">{whatsappDisplay}</span>
                </div>
              </div>
              <ChevronRight size={16} className="text-sagas-stone" />
            </a>

            <button
              type="button"
              onClick={() =>
                showToast('Primeira troca grátis em até 30 dias. Frete grátis acima de R$ 199.')
              }
              className="w-full flex items-center justify-between p-3.5 hover:bg-sagas-linen transition text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-sagas-terracottaSoft text-sagas-terracotta flex items-center justify-center">
                  <RotateCcw size={18} />
                </div>
                <div>
                  <span className="text-xs font-semibold block">Troca e devolução</span>
                  <span className="text-[11px] text-sagas-stone">
                    1ª troca grátis em até 30 dias
                  </span>
                </div>
              </div>
              <ChevronRight size={16} className="text-sagas-stone" />
            </button>
          </div>
        </div>

        {isLoggedIn && (
          <button
            type="button"
            onClick={handleLogout}
            className="w-full h-11 flex items-center justify-center gap-2 border border-sagas-border text-sagas-terracotta hover:bg-sagas-terracottaSoft font-semibold text-xs"
          >
            <LogOut size={15} />
            Sair da conta
          </button>
        )}

        <p className="text-center text-[11px] text-sagas-stone pb-4">
          SAGAS • Frete grátis acima de R$ 199 • 5% OFF no PIX
        </p>
      </div>
    </div>
  );
};
