import React from 'react';
import { useCart } from '../context/CartContext';
import { ShieldCheck, Truck, RotateCcw, CreditCard, MessageCircle, Lock } from 'lucide-react';
import { resolveWhatsAppNumber, formatWhatsAppDisplay, createWhatsAppUrl } from '../lib/whatsapp';

export const Footer: React.FC = () => {
  const { setCurrentTab, openSubScreen, setSearchQuery, storeSettings } = useCart();

  const goToCategory = (query: string) => {
    setSearchQuery(query);
    setCurrentTab('categorias');
  };

  const whatsapp = resolveWhatsAppNumber(storeSettings?.whatsappNumber);
  const whatsappDisplay = formatWhatsAppDisplay(whatsapp);

  return (
    <footer className="w-full bg-[#2D3142] text-white pt-12 pb-24 md:pb-12 mt-auto">
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pb-10 border-b border-white/10 text-xs">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-[#FF6B5B]/15 flex items-center justify-center text-[#FF6B5B] shrink-0">
              <Truck size={18} />
            </div>
            <div>
              <h4 className="font-bold text-white">Frete Grátis</h4>
              <p className="text-white/65 text-[11px] mt-0.5">Nas compras acima de R$ 199</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-[#A8C686]/15 flex items-center justify-center text-[#A8C686] shrink-0">
              <RotateCcw size={18} />
            </div>
            <div>
              <h4 className="font-bold text-white">Troca em 30 dias</h4>
              <p className="text-white/65 text-[11px] mt-0.5">Primeira troca grátis</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-[#F4A26B]/15 flex items-center justify-center text-[#F4A26B] shrink-0">
              <CreditCard size={18} />
            </div>
            <div>
              <h4 className="font-bold text-white">Até 6x sem juros</h4>
              <p className="text-white/65 text-[11px] mt-0.5">Ou 5% OFF no PIX</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-[#A8C686]/15 flex items-center justify-center text-[#A8C686] shrink-0">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h4 className="font-bold text-white">Compra segura</h4>
              <p className="text-white/65 text-[11px] mt-0.5">Ambiente protegido SSL</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 py-10 text-xs">
          <div>
            <div className="flex items-center gap-1.5 mb-3">
              <span className="text-2xl font-extrabold tracking-tight text-[#FF6B5B]">SAGAS</span>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-[#EAF4E4] text-[#254F3A] uppercase">
                BRASIL
              </span>
            </div>
            <p className="text-white/65 text-[11px] leading-relaxed mb-4">
              Moda feminina e infantil com conforto, cores vibrantes, modelagem brasileira e preço
              justo para toda a família.
            </p>
            <div className="flex items-center gap-2 text-white/55 text-[11px]">
              <Lock size={13} className="text-[#A8C686]" />
              <span>Proteção de dados e pagamento seguro</span>
            </div>
          </div>

          <div>
            <h5 className="font-bold text-white uppercase tracking-wider text-[11px] mb-3">
              Categorias
            </h5>
            <ul className="space-y-2 text-white/65">
              <li>
                <button onClick={() => goToCategory('Feminino')} className="hover:text-[#FF6B5B] transition">
                  Moda Feminina
                </button>
              </li>
              <li>
                <button onClick={() => goToCategory('Infantil')} className="hover:text-[#FF6B5B] transition">
                  Moda Infantil
                </button>
              </li>
              <li>
                <button onClick={() => goToCategory('Vestido')} className="hover:text-[#FF6B5B] transition">
                  Vestidos
                </button>
              </li>
              <li>
                <button onClick={() => goToCategory('Conjunto')} className="hover:text-[#FF6B5B] transition">
                  Conjuntos
                </button>
              </li>
              <li>
                <button onClick={() => goToCategory('Combo')} className="hover:text-[#A8C686] transition">
                  Combos 3x100
                </button>
              </li>
              <li>
                <button onClick={() => goToCategory('Promoção')} className="hover:text-[#FF6B5B] transition">
                  Ofertas
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h5 className="font-bold text-white uppercase tracking-wider text-[11px] mb-3">
              Atendimento
            </h5>
            <ul className="space-y-2 text-white/65">
              <li>
                <button onClick={() => openSubScreen('orders')} className="hover:text-white transition">
                  Rastrear Meus Pedidos
                </button>
              </li>
              <li>
                <button onClick={() => openSubScreen('addresses')} className="hover:text-white transition">
                  Meus Endereços
                </button>
              </li>
              <li>
                <a
                  href={createWhatsAppUrl(
                    whatsapp,
                    'Olá, gostaria de tirar uma dúvida sobre meu pedido na SAGAS'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition flex items-center gap-1.5 text-[#A8C686] font-semibold"
                >
                  <MessageCircle size={14} />
                  <span>WhatsApp: {whatsappDisplay}</span>
                </a>
              </li>
              <li className="text-[11px] text-white/45">Segunda a Sexta: 08:00 às 18:00</li>
            </ul>
          </div>

          <div>
            <h5 className="font-bold text-white uppercase tracking-wider text-[11px] mb-3">
              Pagamento
            </h5>
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="px-3 py-1 rounded-full bg-white/10 text-[10px] font-bold text-white/90">
                Pix (5% OFF)
              </span>
              <span className="px-3 py-1 rounded-full bg-white/10 text-[10px] font-bold text-white/90">
                Cartão até 6x s/ juros
              </span>
              <span className="px-3 py-1 rounded-full bg-white/10 text-[10px] font-bold text-white/90">
                Boleto Bancário
              </span>
            </div>
            <p className="text-[10px] text-white/50">
              Ambiente criptografado com pagamento seguro. PIX com confirmação em até 30 min após comprovante via WhatsApp.
            </p>
          </div>
        </div>

        <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-white/50 text-center sm:text-left">
          <p>© 2026 SAGAS Brasil Confecções Ltda. Todos os direitos reservados.</p>
          <p>CNPJ: 69.249.479/0001-09 • São Paulo - SP</p>
        </div>
      </div>
    </footer>
  );
};
