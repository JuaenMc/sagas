import { Product, ProductVariation, StockData, CreateOrderPayload, CreateOrderResponse, ErpOrder } from '../types/erp';
import { Product as StoreProduct, ProductColor } from '../types';

// Obter variáveis de ambiente com suporte híbrido (Vite import.meta.env + Node process.env)
const getEnvVar = (key: string, defaultValue = ''): string => {
  try {
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
      // @ts-ignore
      return import.meta.env[key];
    }
  } catch {}

  try {
    if (typeof process !== 'undefined' && process.env && process.env[key]) {
      return process.env[key];
    }
  } catch {}

  return defaultValue;
};

const isMobileNative = (): boolean => {
  try {
    if (typeof window !== 'undefined') {
      // @ts-ignore
      if (window.Capacitor?.isNativePlatform?.()) return true;
      if (window.location.protocol === 'capacitor:' || window.location.protocol === 'ionic:') return true;
    }
  } catch {}
  return false;
};

export const resolveBackendUrl = (): string => {
  if (isMobileNative()) {
    const mobileUrl = getEnvVar('VITE_BACKEND_URL_MOBILE');
    if (mobileUrl) return mobileUrl.replace(/\/+$/, '');
  }
  const configured =
    getEnvVar('VITE_ERP_API_URL') ||
    getEnvVar('VITE_BACKEND_URL') ||
    getEnvVar('VITE_API_URL');
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  try {
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
      // Em desenvolvimento, usa o proxy do Vite (/api -> http://localhost:3001)
      return '';
    }
  } catch {}
  return 'https://erpsagas.onrender.com';
};

export const BASE_URL = resolveBackendUrl();
export const API_KEY = '';

const TIMEOUT_MS = 20000;
const RETRY_ATTEMPTS = 2;
const RETRY_BACKOFF_MS = [1000, 2000];

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export async function parseJsonResponse<T = any>(res: Response): Promise<T> {
  try {
    return await res.json() as T;
  } catch {
    throw new ApiError(res.status, 'InvalidJsonResponse', 'O servidor ERP retornou uma resposta inválida.');
  }
}

export async function throwHttpError(res: Response): Promise<never> {
  const data = await parseJsonResponse<any>(res).catch(() => null);
  throw new ApiError(
    res.status,
    data?.error || data?.code || `HTTP_${res.status}`,
    data?.message || `Falha na requisição ao ERP (HTTP ${res.status}).`
  );
}

// Paleta de cores oficial da SAGAS
const COLOR_PALETTE_MAP: Record<string, string> = {
  'rosê': '#E7B1A5',
  'rose': '#E7B1A5',
  'rosê floral': '#E7B1A5',
  'rosê algodão': '#E7B1A5',
  'rosa': '#F48FB1',
  'menta': '#A8D5BA',
  'menta / areia': '#A8D5BA',
  'menta suave': '#A8D5BA',
  'amarelo': '#F7DE9B',
  'amarelo manteiga': '#F7DE9B',
  'amarelo floral': '#F7DE9B',
  'terracota': '#C86D51',
  'terracota floral': '#C86D51',
  'azul': '#9BC4E2',
  'azul céu': '#9BC4E2',
  'azul ceu': '#9BC4E2',
  'marinho': '#1E3A8A',
  'lavanda': '#D4C5E2',
  'lilas': '#D4C5E2',
  'off-white': '#FAF9F6',
  'branco': '#FFFFFF',
  'branco neve': '#FFFFFF',
  'preto': '#171B2B',
  'preto race': '#171B2B',
  'cinza': '#9CA3AF',
  'areia': '#E5D3B3',
  'mostarda': '#E0A96D',
  'nude': '#E8D0C5',
  'verde militar': '#4B5320',
};

export function resolveColorHex(colorName: string): string {
  if (!colorName) return '#C86D51';
  const normalized = colorName.trim().toLowerCase();
  if (COLOR_PALETTE_MAP[normalized]) {
    return COLOR_PALETTE_MAP[normalized];
  }
  for (const [key, hex] of Object.entries(COLOR_PALETTE_MAP)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return hex;
    }
  }
  return '#C86D51';
}

/**
 * Converte o formato do Produto retornado pelo ERP para o modelo consumido pela Loja SAGAS.
 * Mapeamentos essenciais:
 * - Imagem: product.coverImageUrl || product.images[0]
 * - Nome: product.title || product.name
 * - Preço: product.price (numérico)
 * - Estoque: product.stock (numérico)
 * - Variações: product.variations (sku, size, color, stock, price, id)
 */
export function mapErpProductToStoreProduct(raw: any): StoreProduct {
  const title = raw.title || raw.name || 'Produto SAGAS';
  const parsedPrice = typeof raw.price === 'number' ? raw.price : parseFloat(raw.price);
  const price = Number.isFinite(parsedPrice) ? parsedPrice : 0;
  const parsedCost = typeof raw.costPrice === 'number' ? raw.costPrice : raw.costPrice ? parseFloat(raw.costPrice) : NaN;
  const costPrice = Number.isFinite(parsedCost) ? parsedCost : undefined;

  // Imagens exclusivamente vindas da API (sem fallback fictício)
  const images: string[] = [];
  if (typeof raw.coverImageUrl === 'string' && raw.coverImageUrl.trim()) {
    images.push(raw.coverImageUrl.trim());
  }
  if (Array.isArray(raw.images)) {
    raw.images.forEach((img: any) => {
      const url = typeof img === 'string' ? img.trim() : typeof img?.url === 'string' ? img.url.trim() : '';
      if (url && !images.includes(url)) {
        images.push(url);
      }
    });
  }

  // Mapear variações (incluindo GTIN/EAN-13 quando fornecido pela API)
  const rawVariations: any[] = Array.isArray(raw.variations) ? raw.variations : [];
  const mappedVariations: ProductVariation[] = rawVariations.map((v: any, index: number) => {
    const varGtin = String(v.barcodeEan13 || v.gtin || v.ean13 || v.ean || '').trim();
    const parsedVarStock = typeof v.stock === 'number' ? v.stock : Number.parseInt(String(v.stock ?? ''), 10);
    const parsedVarPrice = typeof v.price === 'number' ? v.price : parseFloat(v.price);
    return {
      id: v.id || `var-${raw.id}-${v.sku || index}`,
      sku: v.sku || `${raw.masterSku || 'SKU'}-${v.size || 'U'}-${v.color || 'U'}`,
      size: v.size || 'Único',
      color: v.color || 'Única',
      stock: Number.isFinite(parsedVarStock) ? parsedVarStock : 0,
      price: Number.isFinite(parsedVarPrice) ? parsedVarPrice : price,
      barcodeEan13: varGtin || undefined,
      gtin: varGtin || undefined,
    };
  });

  const variationsTotalStock = mappedVariations.reduce((sum, v) => sum + (v.stock || 0), 0);
  const parsedStock = typeof raw.stock === 'number' ? raw.stock : Number.parseInt(String(raw.stock ?? ''), 10);
  const stock = Number.isFinite(parsedStock) ? parsedStock : variationsTotalStock;

  // NCM e GTIN somente quando vindos da API (sem mock/fallback fictício)
  const ncmRaw = typeof raw.ncm === 'string'
    ? raw.ncm.trim()
    : typeof raw.fiscal?.ncm === 'string'
      ? raw.fiscal.ncm.trim()
      : '';
  const ncm = ncmRaw || undefined;

  const gtinRaw = String(
    raw.gtin ||
      raw.barcodeEan13 ||
      raw.ean13 ||
      raw.ean ||
      mappedVariations.find((v) => v.barcodeEan13 || v.gtin)?.barcodeEan13 ||
      ''
  ).trim();
  const gtin = gtinRaw || undefined;

  // Extrair tamanhos e cores únicos
  const sizesFromVars = Array.from(new Set(mappedVariations.map(v => v.size).filter(Boolean)));
  const sizes = (raw.sizes && raw.sizes.length > 0) ? raw.sizes : (sizesFromVars.length > 0 ? sizesFromVars : ['Único']);

  const colorsFromVars = Array.from(new Set(mappedVariations.map(v => v.color).filter(Boolean)));
  const colorNames = (raw.colors && raw.colors.length > 0) ? raw.colors : (colorsFromVars.length > 0 ? colorsFromVars : ['Única']);

  const mappedColors: ProductColor[] = colorNames.map((col: string) => ({
    name: col,
    hex: resolveColorHex(col),
  }));

  const rawCategoryName = raw.categoryLabel || raw.category || '';
  const categoryLower = String(rawCategoryName).toLowerCase();
  let normalizedCategory: any = raw.categorySlug || raw.category || raw.categoryLabel || 'geral';
  if (categoryLower.includes('infant') || categoryLower.includes('beb')) normalizedCategory = 'infantil';
  else if (categoryLower.includes('comb')) normalizedCategory = 'combos';
  else if (categoryLower.includes('novid')) normalizedCategory = 'novidades';
  else if (categoryLower.includes('masculin')) normalizedCategory = 'masculino';
  else if (categoryLower.includes('femin') || categoryLower.includes('mulher')) normalizedCategory = 'feminino';

  return {
    id: String(raw.id),
    name: title,
    title,
    brand: raw.brand || 'SAGAS.MODA',
    sku: raw.masterSku,
    coverImageUrl: images[0] || '',
    category: normalizedCategory,
    subCategory: raw.categoryLabel || raw.category || 'Geral',
    ageGroup: typeof raw.ageGroup === 'string' && raw.ageGroup.trim() ? raw.ageGroup.trim() : undefined,
    price,
    originalPrice: typeof raw.originalPrice === 'number' ? raw.originalPrice : undefined,
    discountPercent: typeof raw.discountPercent === 'number' ? raw.discountPercent : undefined,
    images,
    rating: Number(raw.rating || 0),
    reviewsCount: Number(raw.reviewsCount || 0),
    badge: mappedVariations.length > 1 ? `${mappedVariations.length} variações` : undefined,
    secondaryBadge: stock > 0 ? undefined : 'Esgotado',
    colors: mappedColors,
    sizes,
    inStock: stock > 0,
    isComboEligible: Boolean(raw.isComboEligible),
    description: typeof raw.description === 'string' ? raw.description.trim() : '',
    fabricInfo: typeof raw.fabricInfo === 'string' ? raw.fabricInfo.trim() : '',
    measurementsInfo: typeof raw.measurementsInfo === 'string' && raw.measurementsInfo.trim() ? raw.measurementsInfo.trim() : undefined,
    masterSku: raw.masterSku,
    costPrice,
    stock,
    variations: mappedVariations,
    weightGrams: typeof raw.weightGrams === 'number' ? raw.weightGrams : undefined,
    ncm,
    gtin,
  };
}

/**
 * Executa requisição HTTP com Timeout e Retry com Backoff exponencial.
 */
async function fetchWithRetry(url: string, options: RequestInit = {}): Promise<Response> {
  let lastError: any = null;

  for (let attempt = 0; attempt <= RETRY_ATTEMPTS; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const authToken = typeof localStorage !== 'undefined' ? localStorage.getItem('sagas_auth_token') : null;
      const guestOrderToken = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('sagas_guest_order_token') : null;
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'Accept': 'application/json',
          ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {}),
          ...(guestOrderToken ? { 'X-Order-Token': guestOrderToken } : {}),
          ...(options.headers || {}),
        },
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        return response;
      }

      // Se for 4xx (exceto 408 Timeout e 429 RateLimit), não faz retry
      if (response.status >= 400 && response.status < 500 && response.status !== 408 && response.status !== 429) {
        return response;
      }

      lastError = new Error(`HTTP error ${response.status}`);
    } catch (err: any) {
      clearTimeout(timeoutId);
      lastError = err;
      if (err.name === 'AbortError') {
        console.warn(`[apiClient] Timeout (${TIMEOUT_MS}ms) na tentativa ${attempt + 1} para ${url}`);
      } else {
        console.warn(`[apiClient] Erro na tentativa ${attempt + 1} para ${url}:`, err.message);
      }
    }

    if (attempt < RETRY_ATTEMPTS) {
      const delay = RETRY_BACKOFF_MS[attempt] || 1000;
      await new Promise(res => setTimeout(res, delay));
    }
  }

  throw lastError || new Error(`Falha ao conectar com ${url} após tentativas`);
}

/**
 * 1. GET /api/products
 * Lista os produtos do ERP com suporte a filtros opcionais categoryId e search.
 */
export async function getProducts(categoryId?: string, search?: string): Promise<StoreProduct[]> {
  const currentBase = resolveBackendUrl();
  const params = new URLSearchParams();
  if (categoryId) params.set('category', categoryId);
  if (search) params.set('search', search);

  const qs = params.toString();
  const url = `${currentBase}/api/products${qs ? `?${qs}` : ''}`;

  try {
    const res = await fetchWithRetry(url);
    if (!res.ok) {
      await throwHttpError(res);
    }

    const json = await parseJsonResponse(res);
    const rawList: any[] = Array.isArray(json) ? json : (Array.isArray(json?.data) ? json.data : []);

    return rawList.map(mapErpProductToStoreProduct);
  } catch (err: any) {
    console.error('[apiClient.getProducts] Falha de comunicação com o ERP:', err.message);
    throw err;
  }
}

/**
 * 2. GET /api/products/:id
 * Busca um produto específico por ID no ERP.
 */
export async function getProductById(id: string): Promise<StoreProduct | null> {
  if (!id) return null;
  const currentBase = resolveBackendUrl();
  const url = `${currentBase}/api/products/${encodeURIComponent(id)}`;

  try {
    const res = await fetchWithRetry(url);
    if (!res.ok) {
      if (res.status === 404) return null;
      console.warn(`[apiClient.getProductById] HTTP ${res.status} para produto ${id}.`);
      return null;
    }

    const json = await parseJsonResponse(res);
    const rawProduct = json?.data || json;
    if (!rawProduct || !rawProduct.id) return null;

    return mapErpProductToStoreProduct(rawProduct);
  } catch (err: any) {
    console.error(`[apiClient.getProductById] Falha ao buscar produto ${id}:`, err.message);
    return null;
  }
}

/**
 * 3. POST /api/orders
 * Criação transacional de pedido no ERP com reserva de estoque.
 */
export async function createOrder(orderPayload: any): Promise<CreateOrderResponse> {
  const currentBase = resolveBackendUrl();
  const url = `${currentBase}/api/orders`;

  const res = await fetchWithRetry(url, {
    method: 'POST',
    body: JSON.stringify(orderPayload),
  });

  if (!res.ok) await throwHttpError(res);
  return parseJsonResponse<CreateOrderResponse>(res);
}

/**
 * 4. POST /api/orders/:id/payment-confirmed
 * Confirmação de pagamento no ERP.
 */
export async function confirmPayment(orderId: string, paymentData: { externalPaymentId?: string; paidAt?: string } = {}): Promise<any> {
  const currentBase = resolveBackendUrl();
  const url = `${currentBase}/api/orders/${encodeURIComponent(orderId)}/payment-confirmed`;

  const res = await fetchWithRetry(url, {
    method: 'POST',
    body: JSON.stringify(paymentData),
  });

  if (!res.ok) await throwHttpError(res);
  return parseJsonResponse(res);
}

/**
 * 5. POST /api/orders/:id/cancel
 * Cancelamento de pedido com liberação de estoque.
 */
export async function cancelOrder(orderId: string, reason = 'Cancelado pelo cliente'): Promise<any> {
  const currentBase = resolveBackendUrl();
  const url = `${currentBase}/api/orders/${encodeURIComponent(orderId)}/cancel`;

  const res = await fetchWithRetry(url, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });

  if (!res.ok) await throwHttpError(res);
  return parseJsonResponse(res);
}

/**
 * 6. GET /api/orders
 * Lista pedidos sincronizados no ERP.
 */
export async function getOrders(filters: { status?: string; channel?: string; customerId?: string; firebaseUid?: string } = {}): Promise<ErpOrder[]> {
  const currentBase = resolveBackendUrl();
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.channel) params.set('channel', filters.channel);
  if (filters.customerId) params.set('customerId', filters.customerId);
  if (filters.firebaseUid) params.set('firebaseUid', filters.firebaseUid);

  const qs = params.toString();
  const url = `${currentBase}/api/orders${qs ? `?${qs}` : ''}`;

  try {
    const res = await fetchWithRetry(url);
    if (!res.ok) return [];
    const json = await parseJsonResponse(res);
    return Array.isArray(json) ? json : (json?.data || []);
  } catch (err: any) {
    console.warn('[apiClient.getOrders] Falha ao listar pedidos:', err.message);
    return [];
  }
}

/**
 * 7. GET /api/orders/:id
 * Detalhes de um pedido específico.
 */
export async function getOrderById(orderId: string): Promise<any | null> {
  const currentBase = resolveBackendUrl();
  const url = `${currentBase}/api/orders/${encodeURIComponent(orderId)}`;

  try {
    const res = await fetchWithRetry(url);
    if (!res.ok) return null;
    const json = await parseJsonResponse(res);
    return json?.data || json;
  } catch (err: any) {
    console.warn(`[apiClient.getOrderById] Falha ao buscar pedido ${orderId}:`, err.message);
    return null;
  }
}

/**
 * 7b. GET /api/orders/:id/danfe
 * Baixa o DANFE PDF real do pedido (disponível somente quando nfeKey44 existir).
 */
export async function fetchOrderDanfeBlob(orderId: string): Promise<Blob> {
  const currentBase = resolveBackendUrl();
  const url = `${currentBase}/api/orders/${encodeURIComponent(orderId)}/danfe`;
  const authToken =
    typeof localStorage !== 'undefined' ? localStorage.getItem('sagas_auth_token') : null;
  const guestOrderToken =
    typeof sessionStorage !== 'undefined'
      ? sessionStorage.getItem('sagas_guest_order_token')
      : null;

  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/pdf',
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...(guestOrderToken ? { 'X-Order-Token': guestOrderToken } : {}),
    },
  });

  if (!res.ok) {
    await throwHttpError(res);
  }
  return res.blob();
}

// ============================================================================
// 8. AUTENTICAÇÃO REAL (JWT + Neon DB)
// ============================================================================

export async function registerUser(payload: { email: string; password?: string; name: string; phone?: string; firebaseIdToken?: string }): Promise<any> {
  const currentBase = resolveBackendUrl();
  const res = await fetchWithRetry(`${currentBase}/api/auth/register`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok) await throwHttpError(res);
  const data = await parseJsonResponse<any>(res);
  if (typeof data.token !== 'string' || !data.token) {
    throw new ApiError(502, 'MissingAuthToken', 'O servidor não retornou o token de autenticação.');
  }
  if (typeof localStorage === 'undefined') {
    throw new ApiError(res.status, 'AuthStorageUnavailable', 'Não foi possível salvar a sessão neste dispositivo.');
  }
  localStorage.setItem('sagas_auth_token', data.token);
  return data;
}

export async function loginUser(payload: { email: string; password?: string; firebaseIdToken?: string; name?: string }): Promise<any> {
  const currentBase = resolveBackendUrl();
  const res = await fetchWithRetry(`${currentBase}/api/auth/login`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok) await throwHttpError(res);
  const data = await parseJsonResponse<any>(res);
  if (typeof data.token !== 'string' || !data.token) {
    throw new ApiError(502, 'MissingAuthToken', 'O servidor não retornou o token de autenticação.');
  }
  if (typeof localStorage === 'undefined') {
    throw new ApiError(res.status, 'AuthStorageUnavailable', 'Não foi possível salvar a sessão neste dispositivo.');
  }
  localStorage.setItem('sagas_auth_token', data.token);
  return data;
}

export async function getMe(): Promise<any | null> {
  const currentBase = resolveBackendUrl();
  try {
    const res = await fetchWithRetry(`${currentBase}/api/auth/me`);
    if (!res.ok) return null;
    const data = await parseJsonResponse<any>(res);
    return data.user || null;
  } catch {
    return null;
  }
}

export function logoutLocal() {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem('sagas_auth_token');
  }
}

export async function post<T = any>(path: string, body: any): Promise<T> {
  const currentBase = resolveBackendUrl();
  const res = await fetchWithRetry(`${currentBase}${path.startsWith('/') ? path : `/${path}`}`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
  if (!res.ok) await throwHttpError(res);
  return parseJsonResponse<T>(res);
}

// ============================================================================
// 9. CARRINHO PERSISTENTE NO NEON DB
// ============================================================================

export async function getCart(): Promise<{ items: any[]; count: number; subtotal: number }> {
  const currentBase = resolveBackendUrl();
  try {
    const res = await fetchWithRetry(`${currentBase}/api/cart`);
    if (!res.ok) return { items: [], count: 0, subtotal: 0 };
    const data = await parseJsonResponse<any>(res);
    return {
      items: data.items || data.data || [],
      count: data.count || 0,
      subtotal: data.subtotal || 0,
    };
  } catch {
    return { items: [], count: 0, subtotal: 0 };
  }
}

export async function addCartItem(payload: { productId: string; variationId?: string; quantity: number; size?: string; color?: string }): Promise<any> {
  const currentBase = resolveBackendUrl();
  const res = await fetchWithRetry(`${currentBase}/api/cart`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok) await throwHttpError(res);
  return parseJsonResponse(res);
}

export async function updateCartItem(id: string, quantity: number): Promise<any> {
  const currentBase = resolveBackendUrl();
  const res = await fetchWithRetry(`${currentBase}/api/cart/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({ quantity }),
  });
  if (!res.ok) await throwHttpError(res);
  return parseJsonResponse(res);
}

export async function removeCartItem(id: string): Promise<any> {
  const currentBase = resolveBackendUrl();
  const res = await fetchWithRetry(`${currentBase}/api/cart/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) await throwHttpError(res);
  return parseJsonResponse(res);
}

export async function clearCartDb(): Promise<any> {
  const currentBase = resolveBackendUrl();
  const res = await fetchWithRetry(`${currentBase}/api/cart`, {
    method: 'DELETE',
  });
  if (!res.ok) await throwHttpError(res);
  return parseJsonResponse(res);
}

export async function syncCartItems(items: any[]): Promise<any> {
  const currentBase = resolveBackendUrl();
  const res = await fetchWithRetry(`${currentBase}/api/cart/sync`, {
    method: 'POST',
    body: JSON.stringify({ items }),
  });
  if (!res.ok) await throwHttpError(res);
  return parseJsonResponse(res);
}

// ============================================================================
// 10. FAVORITOS / WISHLIST NO NEON DB
// ============================================================================

export async function getFavorites(): Promise<{ productIds: string[]; products: StoreProduct[] }> {
  const currentBase = resolveBackendUrl();
  try {
    const res = await fetchWithRetry(`${currentBase}/api/favorites`);
    if (!res.ok) return { productIds: [], products: [] };
    const data = await parseJsonResponse<any>(res);
    return {
      productIds: data.productIds || [],
      products: (data.data || []).map(mapErpProductToStoreProduct),
    };
  } catch {
    return { productIds: [], products: [] };
  }
}

export async function addFavorite(productId: string): Promise<any> {
  const currentBase = resolveBackendUrl();
  const res = await fetchWithRetry(`${currentBase}/api/favorites`, {
    method: 'POST',
    body: JSON.stringify({ productId }),
  });
  if (!res.ok) await throwHttpError(res);
  return parseJsonResponse(res);
}

export async function removeFavorite(productId: string): Promise<any> {
  const currentBase = resolveBackendUrl();
  const res = await fetchWithRetry(`${currentBase}/api/favorites/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
  });
  if (!res.ok) await throwHttpError(res);
  return parseJsonResponse(res);
}

// ============================================================================
// 11. ENDEREÇOS DE ENTREGA NO NEON DB
// ============================================================================

export async function getAddresses(): Promise<any[]> {
  const currentBase = resolveBackendUrl();
  try {
    const res = await fetchWithRetry(`${currentBase}/api/addresses`);
    if (!res.ok) return [];
    const data = await parseJsonResponse<any>(res);
    return data.data || [];
  } catch {
    return [];
  }
}

export async function saveAddress(addr: any): Promise<any> {
  const currentBase = resolveBackendUrl();
  const id = typeof addr?.id === 'string' ? addr.id : '';
  const isCreate = !id || id.startsWith('addr-temp') || id.startsWith('addr-');
  const url = isCreate
    ? `${currentBase}/api/addresses`
    : `${currentBase}/api/addresses/${encodeURIComponent(id)}`;
  const createPayload = { ...(addr || {}) };
  delete createPayload.id;

  const res = await fetchWithRetry(url, {
    method: isCreate ? 'POST' : 'PUT',
    body: JSON.stringify(isCreate ? createPayload : addr),
  });
  if (!res.ok) await throwHttpError(res);
  const data = await parseJsonResponse<any>(res);
  return data.data || data;
}

export async function deleteAddress(id: string): Promise<any> {
  const currentBase = resolveBackendUrl();
  const res = await fetchWithRetry(`${currentBase}/api/addresses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) await throwHttpError(res);
  return parseJsonResponse(res);
}

// ============================================================================
// 12. CUPONS DE DESCONTO NO NEON DB
// ============================================================================

export async function validateCoupon(code: string, subtotal: number): Promise<{ valid: boolean; discountAmount: number; message?: string }> {
  const currentBase = resolveBackendUrl();
  const res = await fetchWithRetry(`${currentBase}/api/coupons/validate`, {
    method: 'POST',
    body: JSON.stringify({ code, subtotal }),
  });
  if (!res.ok) await throwHttpError(res);
  const data = await parseJsonResponse<any>(res);
  return {
    valid: true,
    discountAmount: data.coupon?.discountAmount || 0,
    message: data.message,
  };
}

// ============================================================================
// 13. CÁLCULO DE FRETE REAL (CEP)
// ============================================================================

export async function calculateShipping(cep: string, subtotal = 0, weightGrams = 350): Promise<any> {
  const currentBase = resolveBackendUrl();
  const res = await fetchWithRetry(`${currentBase}/api/shipping/calculate`, {
    method: 'POST',
    body: JSON.stringify({ cep, subtotal, weightGrams }),
  });
  if (!res.ok) await throwHttpError(res);
  return parseJsonResponse<any>(res);
}

// ============================================================================
// 14. MERCADO PAGO GATEWAY REAL
// ============================================================================

export interface MercadoPagoPreferenceResponse {
  success: boolean;
  id?: string;
  init_point?: string;
  sandbox_init_point?: string;
  initPoint?: string;
  sandboxInitPoint?: string;
}

export async function createMercadoPagoPreference(orderPayload: {
  orderId: string;
}): Promise<MercadoPagoPreferenceResponse> {
  const currentBase = resolveBackendUrl();
  const res = await fetchWithRetry(`${currentBase}/api/payment/create-preference`, {
    method: 'POST',
    body: JSON.stringify(orderPayload),
  });
  if (!res.ok) await throwHttpError(res);
  return parseJsonResponse<MercadoPagoPreferenceResponse>(res);
}

export async function createMercadoPagoPix(pixPayload: { orderId: string }): Promise<any> {
  const currentBase = resolveBackendUrl();
  const res = await fetchWithRetry(`${currentBase}/api/payment/create-pix`, {
    method: 'POST',
    body: JSON.stringify(pixPayload),
  });
  if (!res.ok) await throwHttpError(res);
  return parseJsonResponse<any>(res);
}

/**
 * Objeto cliente unificado
 */
export const apiClient = {
  post,
  getProducts,
  getProductById,
  createOrder,
  confirmPayment,
  cancelOrder,
  getOrders,
  getOrderById,
  fetchOrderDanfeBlob,
  registerUser,
  loginUser,
  getMe,
  logoutLocal,
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  clearCartDb,
  syncCartItems,
  getFavorites,
  addFavorite,
  removeFavorite,
  getAddresses,
  saveAddress,
  deleteAddress,
  validateCoupon,
  calculateShipping,
  createMercadoPagoPreference,
  createMercadoPagoPix,
  mapErpProductToStoreProduct,
  resolveColorHex,
  resolveBackendUrl,
};

export default apiClient;
