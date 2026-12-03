import React, { useState, useEffect } from 'react';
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
import { generateStoreAndFaqJsonLd, injectJsonLdScript } from './lib/seo-schema-generator';

const MainAppContent: React.FC = () => {
  const {
    currentTab,
    subScreen,
    closeSubScreen,
    selectedProduct,
    closeProductDetail,
    toastMessage,
  } = useCart();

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
