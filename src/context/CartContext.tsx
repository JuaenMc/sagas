import React, { createContext, useContext, useState, useMemo, useEffect, useRef } from 'react';
import { Product, CartItem, PaymentMethod, ScreenTab, SubScreen, UserProfile, SavedCardItem, DeliveryAddress, StoreSettings } from '../types';
import type { ShippingOption, ShippingCalculationResponse } from '../types/erp';
import { INITIAL_CART_ITEMS, PRODUCTS } from '../data/products';
import { auth, googleProvider, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc, setDoc, deleteDoc, collection, onSnapshot } from 'firebase/firestore';
import { erpClient } from '../services/erpClient';
import apiClient from '../services/apiClient';
import {
  DEFAULT_PIX_KEY,
  DEFAULT_PIX_KEY_TYPE,
  DEFAULT_PIX_MERCHANT_NAME,
  DEFAULT_PIX_MERCHANT_CITY,
} from '../lib/pix';
import { DEFAULT_WHATSAPP_NUMBER } from '../lib/whatsapp';

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, color: string, size: string, quantity?: number, variationSku?: string, variationId?: string) => void;
  removeFromCart: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, newQty: number) => void;
  clearCart: () => void;
  
  // Coupon
  appliedCoupon: string | null;
  couponDiscountAmount: number;
  applyCoupon: (code: string) => Promise<boolean> | boolean;
  removeCoupon: () => void;

  // Totals & Combo
  comboCount: number;
  comboItemsNeeded: number;
  comboDiscount: number;
  subtotal: number;
  totalDiscount: number;
  shipping: number;
  shippingOptions: ShippingOption[];
  selectedShippingOption: ShippingOption | null;
  setSelectedShippingOption: (option: ShippingOption | null) => void;
  total: number;
  pixTotal: number;

  // Favorites
  favorites: string[];
  toggleFavorite: (productId: string) => void;
  isFavorite: (productId: string) => boolean;

  // Payment
  selectedPayment: PaymentMethod;
  setSelectedPayment: (method: PaymentMethod) => void;

  // Navigation
  currentTab: ScreenTab;
  setCurrentTab: (tab: ScreenTab) => void;
  subScreen: SubScreen;
  setSubScreen: (sub: SubScreen) => void;
  openSubScreen: (sub: SubScreen) => void;
  closeSubScreen: () => void;
  
  selectedProduct: Product | null;
  setSelectedProduct: (product: Product | null) => void;
  openProductDetail: (product: Product) => void;
  closeProductDetail: () => void;

  // Device Preview Frame (APK Mobile Phone vs Full Web View)
  viewMode: 'mobile' | 'web';
  setViewMode: (mode: 'mobile' | 'web') => void;

  // Search
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  // Toast
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Tech Stack & APK Info Modal
  isTechGuideOpen: boolean;
  setIsTechGuideOpen: (open: boolean) => void;

  // Checkout Modal
  isCheckoutOpen: boolean;
  setIsCheckoutOpen: (open: boolean) => void;

  // ERP Checkout & Order Lifecycle (Fase 4)
  currentOrderId: string | null;
  currentOrderNumber: string | null;
  createCheckoutOrder: (paymentMethod?: 'PIX' | 'CREDIT_CARD' | 'BOLETO') => Promise<any>;
  confirmOrderPayment: (paymentData?: {
    externalPaymentId?: string;
    paidAt?: string;
    orderId?: string;
    orderNumber?: string;
  }) => Promise<boolean>;

  // Authentication & User Data
  currentUser: UserProfile | null;
  firebaseAuthUser: User | null;
  isAuthLoading: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string, phone?: string) => Promise<void>;
  calculateShippingForCep: (cep: string) => Promise<any>;
  logoutUser: () => Promise<void>;

  // Saved Cards
  savedCards: SavedCardItem[];
  saveCreditCard: (card: Omit<SavedCardItem, 'id'>) => Promise<void>;

  // Delivery Addresses (Firestore + ViaCEP)
  addresses: DeliveryAddress[];
  selectedAddressId: string | null;
  selectedAddress: DeliveryAddress | null;
  setSelectedAddressId: (id: string | null) => void;
  saveAddress: (addr: Omit<DeliveryAddress, 'id' | 'createdAt' | 'userId'> & { id?: string }) => Promise<DeliveryAddress>;
  deleteAddress: (id: string) => Promise<void>;
  setDefaultAddress: (id: string) => Promise<void>;

  // Dynamic Products Catalog (ERP Sincronizado + Fallback Local)
  products: Product[];
  isLoadingProducts: boolean;
  productsError: string | null;
  isSyncedWithErp: boolean;
  fetchProductsFromERP: () => Promise<void>;
  addProduct: (product: Product) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  seedCatalogToFirestore: () => Promise<void>;

  // Store & Merchant Gateway Settings (Mercado Pago, Banco Inter, WhatsApp)
  storeSettings: StoreSettings;
  updateStoreSettings: (settings: Partial<StoreSettings>) => void;
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'Sagas Brasil Moda',
  whatsappNumber: DEFAULT_WHATSAPP_NUMBER,
  pixKey: DEFAULT_PIX_KEY,
  pixKeyType: DEFAULT_PIX_KEY_TYPE,
  bankName: 'Mercado Pago (MEI)',
  merchantName: DEFAULT_PIX_MERCHANT_NAME,
  merchantCity: DEFAULT_PIX_MERCHANT_CITY,
  mercadoPagoPublicKey: '',
  gatewayMode: 'pix_chave'
};

export function getStoredGuestId(): string | null {
  try {
    return localStorage.getItem('sagas_guest_id');
  } catch {
    return null;
  }
}

export function getOrCreateGuestId(): string {
  const storedId = getStoredGuestId();
  if (storedId) return storedId;

  const guestId = `guest-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
  try {
    localStorage.setItem('sagas_guest_id', guestId);
  } catch {
    // Continue with the per-session identifier when storage is unavailable.
  }
  return guestId;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('sagas_cart');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('sagas_favorites');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponDiscountAmount, setCouponDiscountAmount] = useState<number>(0);
  const [shippingCost, setShippingCost] = useState<number>(0);
  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([]);
  const [selectedShippingOption, setSelectedShippingOption] = useState<ShippingOption | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod>('pix');
  const [currentTab, setCurrentTab] = useState<ScreenTab>('home');
  const [subScreen, setSubScreen] = useState<SubScreen>('none');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [viewMode, setViewMode] = useState<'mobile' | 'web'>('web');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isTechGuideOpen, setIsTechGuideOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [currentOrderId, setCurrentOrderId] = useState<string | null>(null);
  const [currentOrderNumber, setCurrentOrderNumber] = useState<string | null>(null);
  const [currentExternalId, setCurrentExternalId] = useState<string | null>(null);
  const currentOrderIdRef = useRef<string | null>(null);
  const currentOrderNumberRef = useRef<string | null>(null);
  const checkoutCartSignatureRef = useRef<string | null>(null);
  const cartRef = useRef(cart);
  cartRef.current = cart;

  // Authentication State (sem dados mockados, com sessão persistente via localStorage e JWT)
  const [firebaseAuthUser, setFirebaseAuthUser] = useState<User | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('sagas_user');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [backendAuthReady, setBackendAuthReady] = useState(false);
  const [savedCards, setSavedCards] = useState<SavedCardItem[]>(() => {
    try {
      const saved = localStorage.getItem('sagas_saved_cards');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  // Delivery Addresses State (Neon DB + localStorage)
  const [addresses, setAddresses] = useState<DeliveryAddress[]>(() => {
    try {
      const saved = localStorage.getItem('sagas_addresses');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);

  // Dynamic Products Catalog (ERP Sincronizado + Fallback Local)
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState<boolean>(true);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [isSyncedWithErp, setIsSyncedWithErp] = useState<boolean>(false);

  // Store & Merchant Gateway Settings
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => {
    try {
      const saved = localStorage.getItem('sagas_store_settings');
      if (saved) {
        const merged: StoreSettings = { ...DEFAULT_STORE_SETTINGS, ...JSON.parse(saved) };
        if (!merged.pixKey?.trim()) merged.pixKey = DEFAULT_PIX_KEY;
        if (!merged.merchantName?.trim()) merged.merchantName = DEFAULT_PIX_MERCHANT_NAME;
        if (!merged.merchantCity?.trim()) merged.merchantCity = DEFAULT_PIX_MERCHANT_CITY;
        if (!merged.whatsappNumber?.trim()) merged.whatsappNumber = DEFAULT_WHATSAPP_NUMBER;
        return merged;
      }
    } catch (e) {
      // ignore
    }
    return DEFAULT_STORE_SETTINGS;
  });

  const updateStoreSettings = (newSettings: Partial<StoreSettings>) => {
    setStoreSettings(prev => {
      const updated = { ...prev, ...newSettings };
      try {
        localStorage.setItem('sagas_store_settings', JSON.stringify(updated));
      } catch (e) {
        // ignore
      }
      return updated;
    });
    showToast('Configurações da loja atualizadas!');
  };

  // Selected Address Helper
  const selectedAddress = useMemo(() => {
    return addresses.find(a => a.id === selectedAddressId) || addresses.find(a => a.isDefault) || addresses[0] || null;
  }, [addresses, selectedAddressId]);


  // Listen to Firebase Auth or local token
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseAuthUser(user);
      setBackendAuthReady(false);
      try {
        if (user) {
          const firebaseIdToken = await user.getIdToken();
          const authResult = await apiClient.loginUser({
            email: user.email || '',
            firebaseIdToken,
            name: user.displayName || 'Cliente SAGAS',
          });
          if (cartRef.current.length > 0) {
            await apiClient.syncCartItems(cartRef.current);
          }
          const userProfile: UserProfile = {
            uid: user.uid,
            displayName: user.displayName || 'Cliente SAGAS',
            email: user.email || '',
            photoURL: user.photoURL || undefined,
            isVip: false,
            cashback: 0,
            activeOrdersCount: 0,
            couponsCount: 0,
            role: authResult?.user?.role || 'CUSTOMER'
          };
          setCurrentUser(userProfile);
          localStorage.setItem('sagas_user', JSON.stringify(userProfile));
        } else {
          const storedToken = localStorage.getItem('sagas_auth_token');
          const profile = storedToken ? await apiClient.getMe() : null;
          if (profile) {
            const userProfile: UserProfile = {
              uid: profile.id,
              displayName: profile.name,
              email: profile.email,
              photoURL: profile.photoURL || null,
              isVip: false,
              cashback: 0,
              activeOrdersCount: 0,
              couponsCount: 0,
              role: profile.role || 'CUSTOMER'
            };
            setCurrentUser(userProfile);
            localStorage.setItem('sagas_user', JSON.stringify(userProfile));
          } else {
            localStorage.removeItem('sagas_auth_token');
            localStorage.removeItem('sagas_user');
            setCurrentUser(null);
          }
        }
      } catch (error) {
        console.error('[CartContext] Falha ao sincronizar autenticação:', error);
        if (user) showToast('Não foi possível sincronizar sua conta. Tente novamente.');
        setCurrentUser(null);
      }
      setIsAuthLoading(false);
      setBackendAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  // Sync cart with database when user is authenticated
  useEffect(() => {
    if (!backendAuthReady || !currentUser) return;
    apiClient.getCart()
      .then(res => {
        const items = res?.items || [];
        if (items.length > 0) {
          const mapped: CartItem[] = items.map((it: any) => ({
            id: it.id,
            productId: it.productId,
            name: it.name || it.title || it.product?.title || it.product?.name || 'Peça SAGAS',
            image: it.image || it.coverImageUrl || it.product?.coverImageUrl || '',
            price: Number(it.price ?? it.product?.price ?? 0),
            quantity: it.quantity,
            selectedColor: it.color || it.variation?.color || 'Padrão',
            selectedSize: it.size || it.variation?.size || 'M',
            variationId: it.variationId,
            variationSku: it.sku || it.variation?.sku,
            isComboEligible: Boolean(it.isComboEligible ?? it.product?.isComboEligible),
          }));
          setCart(mapped);
          try {
            localStorage.setItem('sagas_cart', JSON.stringify(mapped));
          } catch {}
        }
      })
      .catch(err => console.warn('[CartContext] Erro ao carregar carrinho do Neon DB:', err));

    // Carregar favoritos do Neon DB
    apiClient.getFavorites()
      .then(favs => {
        if (favs && Array.isArray(favs.productIds)) {
          const ids = favs.productIds.map((f: any) => String(f));
          setFavorites(ids);
          try {
            localStorage.setItem('sagas_favorites', JSON.stringify(ids));
          } catch {}
        }
      })
      .catch(err => console.warn('[CartContext] Erro ao carregar favoritos do Neon DB:', err));

    // Carregar endereços do Neon DB
    apiClient.getAddresses()
      .then(addrList => {
        if (Array.isArray(addrList) && addrList.length > 0) {
          setAddresses(addrList);
          const def = addrList.find((a: any) => a.isDefault) || addrList[0];
          setSelectedAddressId(def.id);
          try {
            localStorage.setItem('sagas_addresses', JSON.stringify(addrList));
          } catch {}
        }
      })
      .catch(err => console.warn('[CartContext] Erro ao carregar endereços do Neon DB:', err));
  }, [backendAuthReady, currentUser?.uid]);

  // Persist cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('sagas_cart', JSON.stringify(cart));
    } catch {}
  }, [cart]);

  // Persist favorites to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('sagas_favorites', JSON.stringify(favorites));
    } catch {}
  }, [favorites]);

  // Sincronização do catálogo 100% real com o ERP Backend (PostgreSQL/Neon)
  const fetchProductsFromERP = async () => {
    setIsLoadingProducts(true);
    setProductsError(null);
    try {
      const erpProducts = await erpClient.getProducts();
      if (Array.isArray(erpProducts)) {
        setProducts(erpProducts);
        setIsSyncedWithErp(true);
        console.info('[CartContext] Catálogo sincronizado com o ERP:', erpProducts.length);
      } else {
        setProducts([]);
        setIsSyncedWithErp(false);
      }
    } catch (err: any) {
      console.warn('[CartContext] Falha ao consultar catálogo no ERP:', err?.message);
      setProducts([]);
      setProductsError('Servidor ERP indisponível. Não foi possível carregar o catálogo.');
      setIsSyncedWithErp(false);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  useEffect(() => {
    fetchProductsFromERP();
  }, []);

  const loginWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      const firebaseIdToken = await user.getIdToken();
      const authResult = await apiClient.loginUser({
        email: user.email || '',
        firebaseIdToken,
        name: user.displayName || 'Cliente SAGAS',
      });
      if (cart.length > 0) {
        await apiClient.syncCartItems(cart);
      }
      const profile: UserProfile = {
        uid: user.uid,
        displayName: user.displayName || 'Cliente SAGAS',
        email: user.email || '',
        photoURL: user.photoURL || null,
        isVip: false,
        cashback: 0,
        activeOrdersCount: 0,
        couponsCount: 0,
        role: authResult?.user?.role || 'CUSTOMER'
      };
      setCurrentUser(profile);
      localStorage.setItem('sagas_user', JSON.stringify(profile));
      showToast(`Bem-vinda(o), ${user.displayName || 'Cliente'}!`);
      setSubScreen('none');
    } catch (error: any) {
      console.error('Google Sign-In Error:', error);
      showToast('Falha no login com Google. Tente novamente.');
    }
  };

  const loginWithEmail = async (email: string, pass: string) => {
    try {
      const res = await apiClient.loginUser({ email, password: pass });
      if (res && res.user) {
        if (cart.length > 0) {
          await apiClient.syncCartItems(cart);
        }
        const u = res.user;
        const profile: UserProfile = {
          uid: u.id,
          displayName: u.name,
          email: u.email,
          photoURL: u.photoURL || null,
          isVip: false,
          cashback: 0,
          activeOrdersCount: 0,
          couponsCount: 0,
          role: u.role || 'CUSTOMER'
        };
        setCurrentUser(profile);
        localStorage.setItem('sagas_user', JSON.stringify(profile));
        showToast(`Bem-vinda de volta, ${u.name}!`);
        setSubScreen('none');
      }
    } catch (err: any) {
      console.error('[CartContext] Login error:', err);
      showToast(err.message || 'Falha no login. Verifique seus dados.');
      throw err;
    }
  };

  const registerWithEmail = async (name: string, email: string, pass: string, phone?: string) => {
    try {
      const res = await apiClient.registerUser({ name, email, password: pass, phone });
      if (res && res.user) {
        if (cart.length > 0) {
          await apiClient.syncCartItems(cart);
        }
        const u = res.user;
        const profile: UserProfile = {
          uid: u.id,
          displayName: u.name,
          email: u.email,
          photoURL: u.photoURL || null,
          isVip: false,
          cashback: 0,
          activeOrdersCount: 0,
          couponsCount: 0,
          role: u.role || 'CUSTOMER'
        };
        setCurrentUser(profile);
        localStorage.setItem('sagas_user', JSON.stringify(profile));
        showToast(`Conta criada com sucesso! Bem-vinda, ${u.name}!`);
        setSubScreen('none');
      }
    } catch (err: any) {
      console.error('[CartContext] Register error:', err);
      showToast(err.message || 'Falha ao criar conta. Tente outro e-mail.');
      throw err;
    }
  };

  const calculateShippingForCep = async (cep: string) => {
    try {
      const weightGrams = Math.max(350, cart.reduce((acc, it) => {
        const product = products.find(p => p.id === it.productId);
        return acc + (product?.weightGrams || 350) * it.quantity;
      }, 0));
      const res = await apiClient.calculateShipping(cep, subtotal, weightGrams) as ShippingCalculationResponse;
      if (res && res.options && res.options.length > 0) {
        setShippingOptions(res.options);
        const currentOption = selectedShippingOption
          ? res.options.find(option => option.id === selectedShippingOption.id) || res.options[0]
          : res.options[0];
        setSelectedShippingOption(currentOption);
        setShippingCost(Number(currentOption.price || 0));
        return res;
      }
    } catch (err: any) {
      console.warn('[CartContext] Calculate shipping error:', err);
      showToast(err.message || 'Não foi possível calcular o frete.');
    }
    return null;
  };

  const logoutUser = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      // ignore
    }
    apiClient.logoutLocal();
    setCurrentUser(null);
    setFirebaseAuthUser(null);
    showToast('Sessão encerrada com sucesso.');
  };

  const saveCreditCard = async (newCardData: Omit<SavedCardItem, 'id'>) => {
    const cardId = `card-${Date.now()}`;
    const newCard: SavedCardItem = {
      id: cardId,
      ...newCardData
    };
    setSavedCards(prev => [newCard, ...prev]);

    if (firebaseAuthUser) {
      const path = `users/${firebaseAuthUser.uid}/savedCards/${cardId}`;
      try {
        await setDoc(doc(db, 'users', firebaseAuthUser.uid, 'savedCards', cardId), {
          cardId,
          userId: firebaseAuthUser.uid,
          brand: newCard.brand,
          last4: newCard.last4,
          holder: newCard.holder,
          expiry: newCard.expiry,
          isDefault: newCard.isDefault,
          createdAt: new Date().toISOString()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    }
    showToast('Cartão salvo com segurança!');
  };

  const saveAddress = async (addrData: Omit<DeliveryAddress, 'id' | 'createdAt' | 'userId'> & { id?: string }): Promise<DeliveryAddress> => {
    const isNewAddress = !addrData.id;
    const addressId = addrData.id || `addr-temp-${Date.now()}`;
    const uid = firebaseAuthUser?.uid || currentUser?.uid || getOrCreateGuestId();
    let newAddress: DeliveryAddress = {
      id: addressId,
      userId: uid,
      label: addrData.label || 'Casa',
      recipientName: addrData.recipientName || currentUser?.displayName || 'Cliente SAGAS',
      cep: addrData.cep,
      street: addrData.street,
      number: addrData.number,
      complement: addrData.complement || '',
      neighborhood: addrData.neighborhood,
      city: addrData.city,
      state: addrData.state,
      isDefault: addrData.isDefault ?? false,
      createdAt: new Date().toISOString()
    };

    setAddresses(prev => {
      let updated = prev.filter(a => a.id !== addressId);
      if (newAddress.isDefault) {
        updated = updated.map(a => ({ ...a, isDefault: false }));
      }
      updated = [newAddress, ...updated];
      try {
        localStorage.setItem('sagas_addresses', JSON.stringify(updated));
      } catch {}
      return updated;
    });
    setSelectedAddressId(addressId);

    if (typeof localStorage !== 'undefined' && localStorage.getItem('sagas_auth_token')) {
      try {
        const addressPayload = isNewAddress
          ? (({ id: _id, ...address }) => address)(newAddress)
          : newAddress;
        const persisted = await apiClient.saveAddress(addressPayload);
        if (persisted?.id) {
          const persistedId = String(persisted.id);
          newAddress = { ...newAddress, id: persistedId };
          setAddresses(prev => {
            const updated = prev.map(a => a.id === addressId ? newAddress : a);
            try {
              localStorage.setItem('sagas_addresses', JSON.stringify(updated));
            } catch {}
            return updated;
          });
          setSelectedAddressId(persistedId);
        }
      } catch (err: any) {
        console.warn('[CartContext] Falha ao salvar endereço no ERP:', err);
        showToast(err.message || 'Endereço salvo localmente, mas não no servidor.');
      }
    }

    if (firebaseAuthUser) {
      const path = `users/${firebaseAuthUser.uid}/addresses/${addressId}`;
      try {
        await setDoc(doc(db, 'users', firebaseAuthUser.uid, 'addresses', addressId), {
          addressId,
          userId: firebaseAuthUser.uid,
          label: newAddress.label,
          recipientName: newAddress.recipientName,
          cep: newAddress.cep,
          street: newAddress.street,
          number: newAddress.number,
          complement: newAddress.complement || '',
          neighborhood: newAddress.neighborhood,
          city: newAddress.city,
          state: newAddress.state,
          isDefault: newAddress.isDefault,
          createdAt: newAddress.createdAt
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    }
    showToast('Endereço salvo com sucesso!');
    return newAddress;
  };

  const deleteAddress = async (id: string) => {
    setAddresses(prev => prev.filter(a => a.id !== id));
    if (selectedAddressId === id) {
      const remaining = addresses.filter(a => a.id !== id);
      setSelectedAddressId(remaining[0]?.id || null);
    }

    if (typeof localStorage !== 'undefined' && localStorage.getItem('sagas_auth_token')) {
      try {
        await apiClient.deleteAddress(id);
      } catch (err: any) {
        console.warn('[CartContext] Falha ao remover endereço no ERP:', err);
        showToast(err.message || 'Falha ao remover endereço no servidor.');
      }
    }

    if (firebaseAuthUser) {
      const path = `users/${firebaseAuthUser.uid}/addresses/${id}`;
      try {
        await deleteDoc(doc(db, 'users', firebaseAuthUser.uid, 'addresses', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    }
    showToast('Endereço removido');
  };

  const setDefaultAddress = async (id: string) => {
    setAddresses(prev => prev.map(a => ({ ...a, isDefault: a.id === id })));
    setSelectedAddressId(id);

    if (typeof localStorage !== 'undefined' && localStorage.getItem('sagas_auth_token')) {
      const target = addresses.find(a => a.id === id);
      if (target) {
        try {
          await apiClient.saveAddress({ ...target, id, isDefault: true });
        } catch (err: any) {
          console.warn('[CartContext] Falha ao definir endereço padrão no ERP:', err);
        }
      }
    }

    if (firebaseAuthUser) {
      try {
        for (const addr of addresses) {
          const isTarget = addr.id === id;
          await setDoc(
            doc(db, 'users', firebaseAuthUser.uid, 'addresses', addr.id),
            { isDefault: isTarget },
            { merge: true }
          );
        }
      } catch (err) {
        console.warn('Set default address notice:', err);
      }
    }
    showToast('Endereço padrão atualizado!');
  };

  const addProduct = async (newProd: Product) => {
    setProducts(prev => [newProd, ...prev.filter(p => p.id !== newProd.id)]);
    try {
      await setDoc(doc(db, 'products', newProd.id), {
        ...newProd,
        createdAt: new Date().toISOString()
      });
      showToast(`Peça "${newProd.name}" salva no catálogo!`);
    } catch (err) {
      console.warn('Firestore add product notice:', err);
      showToast(`Peça "${newProd.name}" adicionada ao catálogo!`);
    }
  };

  const deleteProduct = async (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
    try {
      await deleteDoc(doc(db, 'products', id));
      showToast('Produto removido do catálogo');
    } catch (err) {
      console.warn('Firestore delete product notice:', err);
    }
  };

  const seedCatalogToFirestore = async () => {
    showToast('Sincronizando catálogo...');
    try {
      let count = 0;
      for (const prod of PRODUCTS) {
        await setDoc(doc(db, 'products', prod.id), {
          ...prod,
          createdAt: new Date().toISOString()
        });
        count++;
      }
      showToast(`${count} produtos sincronizados!`);
    } catch (err) {
      console.error('Seed catalog error:', err);
      showToast('Erro ao sincronizar catálogo.');
    }
  };

  // Auto-hide toast
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  const addToCart = (
    product: Product,
    color: string,
    size: string,
    quantity = 1,
    variationSku?: string,
    variationId?: string
  ) => {
    // Resolver SKU, ID, preço e estoque da variação selecionada
    let targetSku = variationSku;
    let targetVarId = variationId;
    let targetPrice = product.price;
    let availableStock = typeof product.stock === 'number' ? product.stock : (product.inStock ? 1 : 0);
    if (product.variations && product.variations.length > 0) {
      const matched = product.variations.find(
        v => (targetSku && v.sku === targetSku) ||
          (v.size?.toLowerCase() === size?.toLowerCase() && v.color?.toLowerCase() === color?.toLowerCase())
      ) || product.variations.find(v => v.size?.toLowerCase() === size?.toLowerCase()) || product.variations[0];

      if (matched) {
        if (!targetSku) targetSku = matched.sku;
        if (!targetVarId) targetVarId = matched.id;
        if (typeof matched.price === 'number' && !Number.isNaN(matched.price)) {
          targetPrice = matched.price;
        }
        if (typeof matched.stock === 'number' && !Number.isNaN(matched.stock)) {
          availableStock = matched.stock;
        }
      }
    }

    if (availableStock <= 0) {
      showToast('Esta variação está esgotada no momento.');
      return;
    }

    const existingIndex = cart.findIndex(
      item => (targetSku && item.variationSku === targetSku) ||
        (item.productId === product.id && item.selectedColor === color && item.selectedSize === size)
    );

    const displayName = product.title || product.name;
    const coverImg = product.coverImageUrl || (product.images && product.images.length > 0 ? product.images[0] : '');

    if (existingIndex > -1) {
      const newCart = [...cart];
      newCart[existingIndex].quantity += quantity;
      newCart[existingIndex].price = targetPrice;
      if (targetSku) newCart[existingIndex].variationSku = targetSku;
      if (targetVarId) newCart[existingIndex].variationId = targetVarId;
      setCart(newCart);
    } else {
      const newItem: CartItem = {
        id: `cart-${product.id}-${color}-${size}-${targetSku || Date.now()}`,
        productId: product.id,
        name: displayName,
        image: coverImg,
        price: targetPrice,
        originalPrice: product.originalPrice,
        selectedColor: color,
        selectedSize: size,
        quantity,
        isComboEligible: Boolean(product.isComboEligible),
        comboTag: product.isComboEligible ? 'Combo' : undefined,
        variationSku: targetSku,
        variationId: targetVarId,
      };
      setCart([...cart, newItem]);
    }
    showToast(`"${displayName}" adicionado à sacola!`);

    // Sincronizar com Neon PostgreSQL se logado
    if (currentUser) {
      apiClient.addCartItem({
        productId: product.id,
        variationId: targetVarId,
        quantity,
        size,
        color,
      }).then((res: any) => {
        const dbId = res?.data?.id;
        if (dbId) {
          setCart(prev => prev.map(item =>
            item.productId === product.id &&
            item.selectedSize === size &&
            item.selectedColor === color
              ? { ...item, id: String(dbId) }
              : item
          ));
        }
      }).catch(err => console.warn('[CartContext] Falha ao persistir item no Neon DB:', err));
    }
  };

  const removeFromCart = (cartItemId: string) => {
    setCart(cart.filter(item => item.id !== cartItemId));
    showToast('Item removido do carrinho');
    if (currentUser) {
      apiClient.removeCartItem(cartItemId)
        .catch(err => console.warn('[CartContext] Falha ao remover item do Neon DB:', err));
    }
  };

  const updateQuantity = (cartItemId: string, newQty: number) => {
    if (newQty <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    setCart(cart.map(item => (item.id === cartItemId ? { ...item, quantity: newQty } : item)));
    if (currentUser) {
      apiClient.updateCartItem(cartItemId, newQty)
        .catch(err => console.warn('[CartContext] Falha ao atualizar quantidade no Neon DB:', err));
    }
  };

  const clearCart = () => {
    setCart([]);
    setCurrentExternalId(null);
    checkoutCartSignatureRef.current = null;
    showToast('Carrinho limpo');
    if (currentUser) {
      apiClient.clearCartDb()
        .catch(err => console.warn('[CartContext] Falha ao limpar carrinho no Neon DB:', err));
    }
  };

  /**
   * B2. Inicia o checkout no ERP criando o pedido e reservando estoque (status: PENDING_PAYMENT)
   */
  const createCheckoutOrder = async (method: 'PIX' | 'CREDIT_CARD' | 'BOLETO' = 'PIX') => {
    if (cart.length === 0) {
      showToast('Carrinho vazio!');
      return null;
    }

    try {
      const cartSignature = JSON.stringify({
        method,
        coupon: appliedCoupon || null,
        shippingCost,
        addressId: selectedAddress?.id || selectedAddress?.cep || null,
        items: cart.map(item => ({
          productId: item.productId,
          variationId: item.variationId,
          variationSku: item.variationSku,
          quantity: item.quantity,
          price: item.price,
          selectedSize: item.selectedSize,
          selectedColor: item.selectedColor,
        })),
      });
      const cartChanged = checkoutCartSignatureRef.current !== null
        && checkoutCartSignatureRef.current !== cartSignature;
      if (cartChanged) {
        setCurrentOrderId(null);
        setCurrentOrderNumber(null);
        currentOrderIdRef.current = null;
        currentOrderNumberRef.current = null;
        setCurrentExternalId(null);
      }

      const extId = !cartChanged && currentExternalId
        ? currentExternalId
        : `order-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
      if (cartChanged || !currentExternalId) {
        setCurrentExternalId(extId);
      }
      checkoutCartSignatureRef.current = cartSignature;

      const orderItems = cart.map(item => {
        const prod = products.find(p => p.id === item.productId);
        let varId = item.variationId;
        let varSku = item.variationSku;

        if (prod && prod.variations && prod.variations.length > 0) {
          const matched = prod.variations.find(v =>
            (varSku && v.sku === varSku) ||
            (v.size?.toLowerCase() === item.selectedSize?.toLowerCase() &&
             v.color?.toLowerCase() === item.selectedColor?.toLowerCase())
          ) || prod.variations.find(v => v.size?.toLowerCase() === item.selectedSize?.toLowerCase()) || prod.variations[0];

          if (matched) {
            varId = matched.id;
            varSku = matched.sku;
          }
        }

        const resolvedSku = varSku || varId || item.productId;
        return {
          variationId: varId || item.productId,
          variationSku: resolvedSku,
          sku: resolvedSku,
          quantity: item.quantity,
          unitPrice: item.price
        };
      });

      const resolvedFirebaseUid = firebaseAuthUser?.uid || currentUser?.uid || getOrCreateGuestId();
      const addressPayload = selectedAddress
        ? {
            street: selectedAddress.street,
            number: selectedAddress.number,
            complement: selectedAddress.complement || '',
            neighborhood: selectedAddress.neighborhood,
            city: selectedAddress.city,
            state: selectedAddress.state,
            cep: selectedAddress.cep,
            zipCode: selectedAddress.cep,
          }
        : undefined;

      const customerPayload = {
        firebaseUid: resolvedFirebaseUid,
        name: currentUser?.displayName || firebaseAuthUser?.displayName || selectedAddress?.recipientName || 'Cliente SAGAS',
        email: currentUser?.email || firebaseAuthUser?.email || '',
        phone: firebaseAuthUser?.phoneNumber || '',
        zipCode: selectedAddress?.cep || undefined,
        address: addressPayload
      };

      const roundedSubtotal = Math.round(subtotal * 100) / 100;
      const baseDiscount = Math.round(totalDiscount * 100) / 100;
      const pixDiscount = method === 'PIX'
        ? Math.round(Math.max(0, roundedSubtotal - baseDiscount) * 0.05 * 100) / 100
        : 0;
      const finalDiscountTotal = Math.round((baseDiscount + pixDiscount) * 100) / 100;
      const finalTotal = Math.round(Math.max(0, roundedSubtotal - finalDiscountTotal + shippingCost) * 100) / 100;

      const result = await erpClient.createOrder({
        externalId: extId,
        channel: 'APP_SAGAS',
        customer: customerPayload,
        address: addressPayload,
        items: orderItems,
        subtotal: roundedSubtotal,
        shipping: {
          cost: shippingCost,
          method: selectedShippingOption?.id || 'CORREIOS_PAC'
        },
        total: finalTotal,
        discountTotal: finalDiscountTotal,
        addressId: selectedAddress?.id && !selectedAddress.id.startsWith('addr-')
          ? selectedAddress.id
          : undefined,
        paymentMethod: method,
        couponCode: appliedCoupon || undefined
      });

      if (result && result.orderId) {
        if (result.guestOrderToken) {
          sessionStorage.setItem('sagas_guest_order_token', result.guestOrderToken);
        }
        setCurrentOrderId(result.orderId);
        setCurrentOrderNumber(result.orderNumber);
        currentOrderIdRef.current = result.orderId;
        currentOrderNumberRef.current = result.orderNumber;
        return result;
      }
      throw new Error(result?.message || 'Erro ao criar pedido no ERP');
    } catch (err: any) {
      console.error('[CartContext.createCheckoutOrder] Erro:', err);
      showToast(err.message || 'Erro ao criar pedido no ERP');
      throw err;
    }
  };

  /**
   * B2. Confirma o pagamento no ERP (status: PAID) e realiza a baixa definitiva de estoque
   */
  const confirmOrderPayment = async (paymentData: {
    externalPaymentId?: string;
    paidAt?: string;
    orderId?: string;
    orderNumber?: string;
  } = {}) => {
    const targetOrderId = paymentData.orderId || currentOrderIdRef.current || currentOrderId;
    const targetOrderNumber = paymentData.orderNumber || currentOrderNumberRef.current || currentOrderNumber;
    if (!targetOrderId) {
      console.warn('[CartContext.confirmOrderPayment] Nenhum pedido ativo para confirmar no momento.');
      return false;
    }

    try {
      await erpClient.confirmPayment(targetOrderId, {
        externalPaymentId: paymentData.externalPaymentId,
        paidAt: paymentData.paidAt,
      });
      sessionStorage.removeItem('sagas_guest_order_token');
      showToast(`Pedido ${targetOrderNumber || ''} aprovado com sucesso!`);
      setCurrentOrderId(null);
      setCurrentOrderNumber(null);
      setCurrentExternalId(null);
      currentOrderIdRef.current = null;
      currentOrderNumberRef.current = null;
      checkoutCartSignatureRef.current = null;
      clearCart();
      return true;
    } catch (err: any) {
      console.error('[CartContext.confirmOrderPayment] Erro:', err);
      showToast('Falha ao confirmar pagamento no ERP');
      return false;
    }
  };

  const toggleFavorite = async (productId: string) => {
    const exists = favorites.includes(productId);
    const updated = exists ? favorites.filter(id => id !== productId) : [...favorites, productId];
    setFavorites(updated);
    showToast(exists ? 'Removido dos favoritos' : 'Salvo nos favoritos!');
    if (currentUser) {
      try {
        if (exists) {
          await apiClient.removeFavorite(productId);
        } else {
          await apiClient.addFavorite(productId);
        }
      } catch (e) {
        console.warn('[CartContext] Falha ao sincronizar favorito com banco:', e);
      }
    }
  };

  const isFavorite = (productId: string) => favorites.includes(productId);

  const applyCoupon = async (code: string) => {
    const cleanCode = code.trim().toUpperCase();
    try {
      const res = await apiClient.validateCoupon(cleanCode, subtotal);
      if (res && res.valid) {
        setAppliedCoupon(cleanCode);
        setCouponDiscountAmount(res.discountAmount || 0);
        showToast(`Cupom ${cleanCode} aplicado com sucesso! Desconto: R$ ${(res.discountAmount || 0).toFixed(2)}`);
        return true;
      } else {
        showToast(res?.message || 'Cupom inválido ou requisitos não atendidos');
        return false;
      }
    } catch (err: any) {
      showToast(err?.message || 'Cupom inválido, expirado ou servidor indisponível');
      return false;
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponDiscountAmount(0);
    showToast('Cupom removido');
  };

  const openProductDetail = (product: Product) => {
    setSelectedProduct(product);
  };

  const closeProductDetail = () => {
    setSelectedProduct(null);
  };

  const openSubScreen = (sub: SubScreen) => {
    setSubScreen(sub);
  };

  const closeSubScreen = () => {
    setSubScreen('none');
  };

  // Calculations
  const { subtotal, comboCount, comboItemsNeeded, comboDiscount, totalDiscount, total, pixTotal } = useMemo(() => {
    let sub = 0;
    let comboEligiblePieces = 0;

    cart.forEach(item => {
      sub += item.price * item.quantity;
      if (item.isComboEligible) {
        comboEligiblePieces += item.quantity;
      }
    });

    const fullCombos = Math.floor(comboEligiblePieces / 3);
    const piecesInRemainingCombo = comboEligiblePieces % 3;
    const itemsNeeded = piecesInRemainingCombo === 0 ? (comboEligiblePieces === 0 ? 3 : 0) : 3 - piecesInRemainingCombo;

    // Desconto de combo somente quando há pelo menos 3 peças elegíveis para combo
    const cDiscount = fullCombos > 0 ? fullCombos * 15.00 : 0;

    // Garante que o desconto de cupom nunca exceda o subtotal
    const clampedCouponDiscount = Math.min(couponDiscountAmount, Math.max(0, sub - cDiscount));
    const tDiscount = Math.min(sub, Math.round((cDiscount + clampedCouponDiscount) * 100) / 100);
    const finalTotal = Math.round(Math.max(0, sub - tDiscount + shippingCost) * 100) / 100;
    const pixDiscount = Math.round(Math.max(0, sub - tDiscount) * 0.05 * 100) / 100;
    const pixVal = Math.round(Math.max(0, sub - (tDiscount + pixDiscount) + shippingCost) * 100) / 100;

    return {
      subtotal: sub,
      comboCount: comboEligiblePieces,
      comboItemsNeeded: itemsNeeded,
      comboDiscount: cDiscount,
      totalDiscount: tDiscount,
      total: finalTotal,
      pixTotal: pixVal
    };
  }, [cart, couponDiscountAmount, shippingCost]);

  // Garante que couponDiscountAmount no estado também não exceda o subtotal quando o carrinho mudar
  useEffect(() => {
    if (appliedCoupon && couponDiscountAmount > subtotal) {
      setCouponDiscountAmount(Math.max(0, Math.round(subtotal * 100) / 100));
    }
  }, [appliedCoupon, couponDiscountAmount, subtotal]);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        appliedCoupon,
        couponDiscountAmount,
        applyCoupon,
        removeCoupon,
        comboCount,
        comboItemsNeeded,
        comboDiscount,
        subtotal,
        totalDiscount,
        shipping: shippingCost,
        shippingOptions,
        selectedShippingOption,
        setSelectedShippingOption: (option: ShippingOption | null) => {
          setSelectedShippingOption(option);
          setShippingCost(option ? Number(option.price || 0) : 0);
        },
        total,
        pixTotal,
        favorites,
        toggleFavorite,
        isFavorite,
        selectedPayment,
        setSelectedPayment,
        currentTab,
        setCurrentTab,
        subScreen,
        setSubScreen,
        openSubScreen,
        closeSubScreen,
        selectedProduct,
        setSelectedProduct,
        openProductDetail,
        closeProductDetail,
        viewMode,
        setViewMode,
        searchQuery,
        setSearchQuery,
        toastMessage,
        showToast,
        isTechGuideOpen,
        setIsTechGuideOpen,
        isCheckoutOpen,
        setIsCheckoutOpen,
        currentUser,
        firebaseAuthUser,
        isAuthLoading,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        calculateShippingForCep,
        logoutUser,
        savedCards,
        saveCreditCard,
        addresses,
        selectedAddressId,
        selectedAddress,
        setSelectedAddressId,
        saveAddress,
        deleteAddress,
        setDefaultAddress,
        currentOrderId,
        currentOrderNumber,
        createCheckoutOrder,
        confirmOrderPayment,
        products,
        isLoadingProducts,
        productsError,
        isSyncedWithErp,
        fetchProductsFromERP,
        addProduct,
        deleteProduct,
        seedCatalogToFirestore,
        storeSettings,
        updateStoreSettings
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
