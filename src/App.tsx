import React, { useState, useEffect, useRef } from 'react';
import { CartProvider, useCart } from './context/CartContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { BottomNavigation } from './components/BottomNavigation';
import { HomeScreen } from './components/HomeScreen';
import { CategoriesScreen } from './components/CategoriesScreen';
import { ProductDetailScreen } from './components/ProductDetailScreen';
import { CartScreen } from './components/CartScreen';
import { FavoritesScreen } from './components/FavoritesScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { LoginScreen } from './components/LoginScreen';
import { AddCardScreen } from './components/AddCardScreen';
import { PaymentCheckoutScreen } from './components/PaymentCheckoutScreen';
import { ComboSuggestionsScreen } from './components/ComboSuggestionsScreen';
import { OrdersScreen } from './components/OrdersScreen';
import { AddressesScreen } from './components/AddressesScreen';
import { AdminCatalogScreen } from './components/AdminCatalogScreen';
import { TechStackGuideModal } from './components/TechStackGuideModal';
import { AIShoppingAssistant } from './components/AIShoppingAssistant';
import { AIContextPage } from './components/AIContextPage';
import {
  generateStoreAndFaqJsonLd,
  injectJsonLdScript,
  removeJsonLdScript,
  updateLlmoMetaTags,
  DEFAULT_OG_IMAGE,
} from './lib/seo-schema-generator';

const MainAppContent: React.FC = () => {
  const {
    currentTab,
    subScreen,
    closeSubScreen,
    selectedProduct,
    openProductDetail,
    closeProductDetail,
    products,
    searchQuery,
    toastMessage,
  } = useCart();

  const deepLinkHandledRef = useRef(false);

  const [aiContextSlug, setAiContextSlug] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const path = window.location.pathname;
    if (path.startsWith('/ai-context/')) {
      return path.replace('/ai-context/', '').replace(/\/+$/, '');
    }
    const params = new URLSearchParams(window.location.search);
    return params.get('ai_context');
  });

  useEffect(() => {
    injectJsonLdScript('sagas-global-store-faq-jsonld', generateStoreAndFaqJsonLd());
  }, []);

  // Suporte a deep-link /?product=<id> para URLs compartilhadas via Open Graph
  useEffect(() => {
    if (deepLinkHandledRef.current || typeof window === 'undefined' || products.length === 0) return;
    const productParam = new URLSearchParams(window.location.search).get('product');
    if (productParam) {
      const found = products.find((p) => p.id === productParam);
      if (found) {
        deepLinkHandledRef.current = true;
        openProductDetail(found);
      }
    }
  }, [products, openProductDetail]);

  // SEO dinâmico (title, meta description e Open Graph) por tela/aba/sub-rota
  useEffect(() => {
    if (aiContextSlug || selectedProduct) return;

    removeJsonLdScript('sagas-dynamic-product-jsonld');

    const baseUrl = 'https://sagas.moda';
    const firstCatalogImage = products.find((p) => p.coverImageUrl || p.images?.[0])?.coverImageUrl
      || products.find((p) => p.images?.[0])?.images?.[0]
      || DEFAULT_OG_IMAGE;

    if (subScreen !== 'none') {
      const subScreenMeta: Record<string, { title: string; description: string; path: string }> = {
        login: {
          title: 'Entrar ou Criar Conta — SAGAS.MODA',
          description: 'Acesse sua conta SAGAS.MODA para acompanhar pedidos, endereços de entrega e favoritos.',
          path: '/?screen=login',
        },
        'add-card': {
          title: 'Cartões e Pagamento — SAGAS.MODA',
          description: 'Gerencie formas de pagamento seguras na SAGAS.MODA com cartão de crédito ou PIX com 5% OFF.',
          path: '/?screen=add-card',
        },
        'payment-checkout': {
          title: 'Finalizar Compra — SAGAS.MODA',
          description: 'Conclua seu pedido na SAGAS.MODA via PIX (5% OFF), Cartão de Crédito ou Boleto com segurança.',
          path: '/?screen=checkout',
        },
        'combo-suggestions': {
          title: 'Monte seu Combo 3 por R$ 100 — SAGAS.MODA',
          description: 'Combine peças elegíveis da SAGAS.MODA e garanta desconto especial no combo.',
          path: '/?screen=combos',
        },
        orders: {
          title: 'Meus Pedidos — SAGAS.MODA',
          description: 'Acompanhe o status, rastreamento e Nota Fiscal (DANFE) dos seus pedidos na SAGAS.MODA.',
          path: '/?screen=orders',
        },
        addresses: {
          title: 'Meus Endereços — SAGAS.MODA',
          description: 'Cadastre e gerencie seus endereços de entrega com busca automática de CEP na SAGAS.MODA.',
          path: '/?screen=addresses',
        },
        'admin-catalog': {
          title: 'Painel da Loja — SAGAS.MODA',
          description: 'Gestão de catálogo, pagamentos e atendimento oficial da SAGAS.MODA.',
          path: '/?screen=admin',
        },
      };

      const meta = subScreenMeta[subScreen] || {
        title: 'SAGAS.MODA — Moda Feminina, Infantil & Bebê',
        description: 'Moda feminina, infantil e bebê com estoque real em São Paulo (SP).',
        path: '/',
      };
      updateLlmoMetaTags({
        title: meta.title,
        description: meta.description,
        ogType: 'website',
        ogUrl: `${baseUrl}${meta.path}`,
        canonicalUrl: `${baseUrl}${meta.path}`,
        ogImage: DEFAULT_OG_IMAGE,
      });
      return;
    }

    const trimmedQuery = searchQuery.trim();
    const tabMeta: Record<string, { title: string; description: string; path: string; image?: string }> = {
      home: {
        title: trimmedQuery
          ? `Busca: "${trimmedQuery}" — SAGAS.MODA`
          : 'SAGAS.MODA — Moda Feminina, Infantil & Bebê',
        description: trimmedQuery
          ? `Confira resultados para "${trimmedQuery}" na SAGAS.MODA com estoque real, 5% OFF no PIX e primeira troca grátis em 30 dias.`
          : 'SAGAS.MODA: moda feminina contemporânea, vestidos para ocasiões e moda infantil/bebê em algodão orgânico. Frete grátis acima de R$ 199, 5% OFF no PIX e primeira troca grátis em 30 dias.',
        path: trimmedQuery ? `/?q=${encodeURIComponent(trimmedQuery)}` : '/',
        image: firstCatalogImage,
      },
      categorias: {
        title: trimmedQuery
          ? `${trimmedQuery} | Catálogo — SAGAS.MODA`
          : 'Catálogo de Moda Feminina & Infantil — SAGAS.MODA',
        description: trimmedQuery
          ? `Peças da categoria "${trimmedQuery}" na SAGAS.MODA. Estoque real em São Paulo (SP) e 5% OFF no PIX.`
          : 'Explore todo o catálogo da SAGAS.MODA: vestidos, conjuntos, combos e moda infantil com estoque real e 5% OFF no PIX.',
        path: trimmedQuery
          ? `/?tab=categorias&q=${encodeURIComponent(trimmedQuery)}`
          : '/?tab=categorias',
        image: firstCatalogImage,
      },
      carrinho: {
        title: 'Sacola de Compras — SAGAS.MODA',
        description: 'Revise os itens da sua sacola, calcule o frete por CEP e aproveite 5% OFF no PIX na SAGAS.MODA.',
        path: '/?tab=carrinho',
      },
      favoritos: {
        title: 'Meus Favoritos — SAGAS.MODA',
        description: 'Veja as peças salvas na sua lista de desejos da SAGAS.MODA.',
        path: '/?tab=favoritos',
      },
      perfil: {
        title: 'Minha Conta — SAGAS.MODA',
        description: 'Gerencie seus pedidos, endereços de entrega, favoritos e dados de acesso na SAGAS.MODA.',
        path: '/?tab=perfil',
      },
    };

    const currentMeta = tabMeta[currentTab] || tabMeta.home;
    updateLlmoMetaTags({
      title: currentMeta.title,
      description: currentMeta.description,
      ogType: 'website',
      ogUrl: `${baseUrl}${currentMeta.path}`,
      canonicalUrl: `${baseUrl}${currentMeta.path}`,
      ogImage: currentMeta.image || DEFAULT_OG_IMAGE,
    });
  }, [aiContextSlug, selectedProduct, subScreen, currentTab, searchQuery, products]);

  if (aiContextSlug) {
    return (
      <AIContextPage
        slug={aiContextSlug}
        onExitToStore={() => {
          if (typeof window !== 'undefined') {
            window.history.pushState({}, '', '/');
          }
          setAiContextSlug(null);
        }}
      />
    );
  }

  const renderActiveScreen = () => {
    // 1. Full Screen Sub-routes
    if (subScreen === 'login') {
      return <LoginScreen onBack={closeSubScreen} />;
    }
    if (subScreen === 'add-card') {
      return <AddCardScreen onBack={closeSubScreen} />;
    }
    if (subScreen === 'payment-checkout') {
      return <PaymentCheckoutScreen onBack={closeSubScreen} />;
    }
    if (subScreen === 'combo-suggestions') {
      return <ComboSuggestionsScreen onBack={closeSubScreen} />;
    }
    if (subScreen === 'orders') {
      return <OrdersScreen onBack={closeSubScreen} />;
    }
    if (subScreen === 'addresses') {
      return <AddressesScreen />;
    }
    if (subScreen === 'admin-catalog') {
      return <AdminCatalogScreen />;
    }

    // 2. Product Detail Page
    if (selectedProduct) {
      return (
        <ProductDetailScreen
          product={selectedProduct}
          onBack={closeProductDetail}
        />
      );
    }

    // 3. Tab Screens
    switch (currentTab) {
      case 'home':
        return <HomeScreen />;
      case 'categorias':
        return <CategoriesScreen />;
      case 'carrinho':
        return <CartScreen />;
      case 'favoritos':
        return <FavoritesScreen />;
      case 'perfil':
        return <ProfileScreen />;
      default:
        return <HomeScreen />;
    }
  };

  const showBottomNav = !selectedProduct && subScreen === 'none';

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#2D3142] flex flex-col w-full antialiased font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 z-50 animate-fade-up pointer-events-none">
          <div className="bg-[#2D3142] text-white px-5 py-2.5 rounded-full shadow-lg text-xs font-semibold flex items-center gap-2 border border-white/10">
            <span className="w-2 h-2 rounded-full bg-[#FF6B5B]" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      <Header />

      <main className="flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-4 sm:py-6">
        {renderActiveScreen()}
      </main>

      <Footer />

      {showBottomNav && (
        <div className="md:hidden">
          <BottomNavigation />
        </div>
      )}

      <AIShoppingAssistant />
      <TechStackGuideModal />
    </div>
  );
};

export default function App() {
  return (
    <CartProvider>
      <MainAppContent />
    </CartProvider>
  );
}
