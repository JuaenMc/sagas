import React, { useRef, useState } from 'react';
import {
  Sparkles,
  X,
  Send,
  ShoppingBag,
  Check,
  ShieldCheck,
  Bot,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { Product } from '../types';
import apiClient, { ApiError } from '../services/apiClient';

interface AssistantRecommendation {
  product: Product;
  justification: string;
}

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  recommendations?: AssistantRecommendation[];
}

interface GuidedFilter {
  category?: string | null;
  occasion?: string | null;
  maxPrice?: number | null;
}

type WizardStep = 1 | 2 | 3 | 'done';

const STEP_1_CATEGORIES = [
  { label: 'Feminino', value: 'feminino' },
  { label: 'Infantil', value: 'infantil' },
  { label: 'Masculino', value: 'masculino' },
  { label: 'Combos', value: 'combos' },
  { label: 'Qualquer', value: 'qualquer' },
];

const STEP_2_OCCASIONS = [
  { label: 'Dia a dia', value: 'dia a dia casual' },
  { label: 'Festa / Evento', value: 'festa evento casamento vestido' },
  { label: 'Trabalho', value: 'trabalho social alfaiataria' },
  { label: 'Conforto / Lazer', value: 'conforto lazer passeio conjunto' },
  { label: 'Qualquer estilo', value: 'qualquer' },
];

const STEP_3_BUDGETS: { label: string; maxPrice: number | null }[] = [
  { label: 'Até R$ 50', maxPrice: 50 },
  { label: 'Até R$ 100', maxPrice: 100 },
  { label: 'Até R$ 200', maxPrice: 200 },
  { label: 'Qualquer valor', maxPrice: null },
];

const isSafeImageUrl = (value: string): boolean => {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.length > 2048) return false;
  // Permite URLs relativas seguras (ex.: /api/media/...)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  // Permite http://localhost ou http://127.0.0.1 em ambiente local
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/\S+$/i.test(trimmed)) return true;
  // Permite https://
  if (/^https:\/\/[^/\s]+\/\S+$/i.test(trimmed)) return true;
  return false;
};

const normalizeText = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const buildRealJustification = (product: Product): string => {
  const parts: string[] = [];
  const categoryLabel = product.subCategory || product.category;
  if (categoryLabel) parts.push(`Categoria: ${categoryLabel}`);
  if (product.sizes && product.sizes.length > 0) {
    parts.push(`Tamanhos: ${product.sizes.join(', ')}`);
  }
  if (typeof product.stock === 'number' && product.stock > 0) {
    parts.push(`Estoque: ${product.stock} un.`);
  }
  const summary = parts.join(' • ');
  if (product.description && product.description.trim()) {
    const cleanDesc = product.description.trim();
    const shortDesc = cleanDesc.length > 110 ? `${cleanDesc.slice(0, 107)}...` : cleanDesc;
    return summary ? `${shortDesc} (${summary})` : shortDesc;
  }
  return summary || `Disponível por R$ ${product.price.toFixed(2).replace('.', ',')}.`;
};

export const AIShoppingAssistant: React.FC = () => {
  const { products, isLoadingProducts, addToCart, openProductDetail, setCurrentTab } = useCart();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const lastSentAtRef = useRef(0);

  // Estado do fluxo guiado por etapas
  const [wizardStep, setWizardStep] = useState<WizardStep>(1);
  const [wizardCategory, setWizardCategory] = useState<{ label: string; value: string } | null>(null);
  const [wizardOccasion, setWizardOccasion] = useState<{ label: string; value: string } | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      sender: 'assistant',
      text: 'Olá! Sou a consultora SAGAS. Escolha pelas etapas abaixo (Categoria → Estilo → Faixa de preço) ou escreva o que procura para eu sugerir peças reais disponíveis no estoque.',
    },
  ]);

  const resetWizard = () => {
    setWizardStep(1);
    setWizardCategory(null);
    setWizardOccasion(null);
  };

  const mapBackendProductsToCatalog = (
    backendItems: any[],
    catalog: Product[]
  ): AssistantRecommendation[] => {
    const inStockCatalog = catalog.filter((p) => (p.stock ?? 0) > 0);
    const matchedProducts: Product[] = [];
    const seenIds = new Set<string>();

    for (const raw of backendItems) {
      if (!raw) continue;
      const rawId = String(raw.id || raw.productId || '').trim();
      const rawSku = String(raw.sku || raw.masterSku || '').trim().toLowerCase();
      const rawName = normalizeText(String(raw.name || raw.title || ''));

      const found = inStockCatalog.find((p) => {
        if (rawId && String(p.id) === rawId) return true;
        if (
          rawSku &&
          ((p.sku && p.sku.toLowerCase() === rawSku) ||
            (p.masterSku && p.masterSku.toLowerCase() === rawSku))
        ) {
          return true;
        }
        if (rawName && normalizeText(p.name || p.title || '') === rawName) return true;
        return false;
      });

      if (found && !seenIds.has(found.id)) {
        seenIds.add(found.id);
        matchedProducts.push(found);
      }
      if (matchedProducts.length >= 3) break;
    }

    return matchedProducts.map((product) => ({
      product,
      justification: buildRealJustification(product),
    }));
  };

  const rankRealCatalog = (
    userQuery: string,
    catalog: Product[],
    guided?: GuidedFilter
  ): AssistantRecommendation[] => {
    const inStockCatalog = (catalog || []).filter((p) => (p.stock ?? 0) > 0);
    if (inStockCatalog.length === 0) return [];

    const q = normalizeText(userQuery);
    const stopWords = new Set([
      'para',
      'com',
      'sem',
      'uma',
      'uns',
      'umas',
      'quero',
      'preciso',
      'procuro',
      'roupa',
      'peca',
      'pecas',
      'look',
      'valor',
      'preco',
      'qualquer',
      'estilo',
      'ate',
    ]);
    const tokens = q
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !stopWords.has(w));

    const priceMatch = q.match(/(?:ate|r\$|max)\s*(\d+(?:[.,]\d+)?)/i);
    const parsedMaxPrice = priceMatch ? Number(priceMatch[1].replace(',', '.')) : null;
    const maxPrice = guided?.maxPrice ?? parsedMaxPrice;

    const categoryFilter =
      guided?.category && guided.category !== 'qualquer'
        ? normalizeText(guided.category)
        : null;
    const occasionFilter =
      guided?.occasion && guided.occasion !== 'qualquer'
        ? normalizeText(guided.occasion)
        : null;
    const occasionTokens = occasionFilter
      ? occasionFilter.split(/\s+/).filter((w) => w.length > 2)
      : [];

    const filteredByPrice = inStockCatalog.filter((p) =>
      maxPrice !== null ? p.price <= maxPrice : true
    );

    const hasOpenGuidedChoice =
      Boolean(guided) && !categoryFilter && !occasionFilter;

    const scored = filteredByPrice
      .map((p) => {
        const nameText = normalizeText(p.name || p.title || '');
        const descText = normalizeText(p.description || '');
        const catText = normalizeText(`${p.category || ''} ${p.subCategory || ''}`);
        const colorsText = normalizeText((p.colors || []).map((c) => c.name).join(' '));
        const sizesText = normalizeText((p.sizes || []).join(' '));
        const corpus = `${nameText} ${descText} ${catText} ${colorsText} ${sizesText}`;

        let matchScore = 0;

        if (categoryFilter) {
          if (categoryFilter === 'combos') {
            if (p.isComboEligible || catText.includes('combo')) matchScore += 6;
            else return { product: p, score: 0 };
          } else if (catText.includes(categoryFilter) || nameText.includes(categoryFilter)) {
            matchScore += 6;
          } else {
            return { product: p, score: 0 };
          }
        }

        for (const ot of occasionTokens) {
          if (corpus.includes(ot)) matchScore += 3;
        }

        for (const t of tokens) {
          if (nameText.includes(t)) matchScore += 4;
          else if (catText.includes(t)) matchScore += 3;
          else if (descText.includes(t) || colorsText.includes(t) || sizesText.includes(t)) {
            matchScore += 2;
          }
        }

        // Quando o cliente escolheu "Qualquer" categoria e "Qualquer" estilo na busca guiada,
        // todos os itens em estoque dentro da faixa de preço selecionada são correspondências válidas.
        if (hasOpenGuidedChoice && matchScore === 0) {
          matchScore = 1;
        }

        return { product: p, score: matchScore };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score || a.product.price - b.product.price)
      .slice(0, 3);

    return scored.map(({ product }) => ({
      product,
      justification: buildRealJustification(product),
    }));
  };

  const handleSendQuery = async (customPrompt?: string, guided?: GuidedFilter) => {
    const now = Date.now();
    if (!guided && now - lastSentAtRef.current < 1200) return;
    lastSentAtRef.current = now;

    const queryText = (customPrompt ?? input).trim().slice(0, 400).replace(/<[^>]*>/g, '');
    if (!queryText || isThinking) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: queryText.slice(0, 140),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!customPrompt) setInput('');

    if (!products || products.length === 0) {
      setMessages((prev) => [
        ...prev,
        {
          id: `empty-${Date.now()}`,
          sender: 'assistant',
          text: isLoadingProducts
            ? 'O catálogo da loja ainda está carregando. Aguarde alguns segundos e tente novamente.'
            : 'O catálogo da loja está vazio no momento ou não foi carregado. Atualize o catálogo para receber sugestões de peças reais.',
          recommendations: [],
        },
      ]);
      return;
    }

    setIsThinking(true);

    try {
      let backendReply: string | null = null;
      let backendStructuredRecs: AssistantRecommendation[] = [];

      try {
        const res = await apiClient.post<any>('/api/v2/agent/assistant', {
          message: queryText,
        });
        if (res?.reply) {
          backendReply = res.reply;
        }
        const structuredList = Array.isArray(res?.products)
          ? res.products
          : Array.isArray(res?.recommendations)
            ? res.recommendations
            : [];
        if (structuredList.length > 0) {
          backendStructuredRecs = mapBackendProductsToCatalog(structuredList, products);
        }
      } catch (error) {
        if (
          error instanceof ApiError &&
          (error.status === 400 || error.status === 429 || error.code === 'PromptBlocked')
        ) {
          setMessages((prev) => [
            ...prev,
            {
              id: `ast-${Date.now()}`,
              sender: 'assistant',
              text: error.message || 'Posso ajudar apenas com produtos e pedidos da loja SAGAS.',
            },
          ]);
          setIsThinking(false);
          return;
        }
        // Falha de rede/indisponibilidade continua com busca real no catálogo carregado.
      }

      const recommendations =
        backendStructuredRecs.length > 0
          ? backendStructuredRecs
          : rankRealCatalog(queryText, products, guided);

      if (recommendations.length > 0) {
        setMessages((prev) => [
          ...prev,
          {
            id: `ast-${Date.now()}`,
            sender: 'assistant',
            text:
              backendReply ||
              `Encontrei ${recommendations.length} ${
                recommendations.length === 1 ? 'peça real em estoque' : 'peças reais em estoque'
              } para "${queryText}". Escolha o tamanho abaixo para adicionar à sacola:`,
            recommendations,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `ast-${Date.now()}`,
            sender: 'assistant',
            text:
              backendReply ||
              `Consultei o estoque real para "${queryText}", mas nenhuma peça disponível correspondeu exatamente a esse critério. Tente ampliar a faixa de preço ou escolher outra categoria.`,
            recommendations: [],
          },
        ]);
      }
    } finally {
      setIsThinking(false);
    }
  };

  const handleSelectCategory = (cat: { label: string; value: string }) => {
    setWizardCategory(cat);
    setWizardStep(2);
  };

  const handleSelectOccasion = (occ: { label: string; value: string }) => {
    setWizardOccasion(occ);
    setWizardStep(3);
  };

  const handleSelectBudget = (budget: { label: string; maxPrice: number | null }) => {
    const catLabel = wizardCategory?.label || 'Qualquer';
    const occLabel = wizardOccasion?.label || 'Qualquer estilo';
    const promptParts = [
      catLabel !== 'Qualquer' ? `Categoria: ${catLabel}` : 'Todas as categorias',
      occLabel !== 'Qualquer estilo' ? `Estilo: ${occLabel}` : null,
      budget.maxPrice !== null ? budget.label : 'Qualquer faixa de preço',
    ].filter(Boolean);

    setWizardStep('done');
    handleSendQuery(promptParts.join(' • '), {
      category: wizardCategory?.value || 'qualquer',
      occasion: wizardOccasion?.value || 'qualquer',
      maxPrice: budget.maxPrice,
    });
  };

  const handleConfirmAddToCart = (rec: AssistantRecommendation) => {
    const prod = rec.product;
    const chosenSize =
      selectedSizes[prod.id] || (prod.sizes && prod.sizes[0]) || 'M';
    const chosenColor =
      (prod.colors && prod.colors[0]?.name) || 'Padrão';

    addToCart(prod, chosenColor, chosenSize, 1);
    setAddedIds((prev) => ({ ...prev, [prod.id]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [prod.id]: false }));
    }, 2500);

    setMessages((prev) => [
      ...prev,
      {
        id: `confirm-${Date.now()}`,
        sender: 'assistant',
        text: `Pronto! Adicionei "${prod.name}" (Tamanho ${chosenSize}) à sua sacola. Deseja ir para a sacola e aproveitar 5% OFF no PIX?`,
      },
    ]);
  };

  const inStockCount = (products || []).filter((p) => (p.stock ?? 0) > 0).length;

  return (
    <>
      {/* BOTÃO FLUTUANTE PILL ESCURO #2D3142 COM ÍCONE CORAL "AJUDA INTELIGENTE" */}
      <div className="fixed bottom-20 md:bottom-6 right-4 z-40">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label="Abrir Ajuda Inteligente de Compras IA"
          className="group flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[#2D3142] hover:bg-[#1E2130] text-white shadow-lg shadow-[#2D3142]/25 transition-all active:scale-95 cursor-pointer"
        >
          <span className="w-6 h-6 rounded-full bg-[#F87161] flex items-center justify-center shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </span>
          <span className="text-xs font-extrabold tracking-tight pr-1">
            Ajuda Inteligente
          </span>
        </button>
      </div>

      {/* Consultora virtual de moda SAGAS */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="w-full max-w-md bg-sagas-white dark:bg-stone-900 rounded-t-3xl sm:rounded-xl shadow-2xl border border-stone-200 dark:border-stone-800 flex flex-col max-h-[86vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabeçalho */}
            <div className="px-5 py-4 bg-stone-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-sagas-terracotta to-amber-500 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-semibold">Consultora IA SAGAS.MODA</h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      Busca guiada
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-300 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-400" />
                    Apenas peças reais em estoque
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Fluxo Guiado por Etapas */}
            <div className="px-4 py-3 bg-stone-50 dark:bg-stone-800/60 border-b border-stone-200 dark:border-stone-800 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-stone-700 dark:text-stone-200">
                  {wizardStep === 1 && 'Etapa 1/3 • Para quem / Categoria:'}
                  {wizardStep === 2 && `Etapa 2/3 • Estilo / Ocasião (${wizardCategory?.label}):`}
                  {wizardStep === 3 &&
                    `Etapa 3/3 • Faixa de preço (${wizardCategory?.label} • ${wizardOccasion?.label}):`}
                  {wizardStep === 'done' && 'Busca guiada concluída'}
                </span>
                {wizardStep !== 1 && (
                  <button
                    type="button"
                    onClick={resetWizard}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-sagas-terracotta hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Recomeçar
                  </button>
                )}
              </div>

              {wizardStep === 1 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {STEP_1_CATEGORIES.map((cat) => (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => handleSelectCategory(cat)}
                      className="text-[11px] font-semibold px-3 py-1.5 rounded-full bg-sagas-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-stone-700 hover:border-sagas-terracotta transition-colors cursor-pointer"
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              )}

              {wizardStep === 2 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {STEP_2_OCCASIONS.map((occ) => (
                    <button
                      key={occ.label}
                      type="button"
                      onClick={() => handleSelectOccasion(occ)}
                      className="text-[11px] font-semibold px-3 py-1.5 rounded-full bg-sagas-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-stone-700 hover:border-sagas-terracotta transition-colors cursor-pointer"
                    >
                      {occ.label}
                    </button>
                  ))}
                </div>
              )}

              {wizardStep === 3 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {STEP_3_BUDGETS.map((budget) => (
                    <button
                      key={budget.label}
                      type="button"
                      onClick={() => handleSelectBudget(budget)}
                      className="text-[11px] font-semibold px-3 py-1.5 rounded-full bg-sagas-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-stone-700 hover:border-sagas-terracotta transition-colors cursor-pointer"
                    >
                      {budget.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Histórico da Conversa */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-stone-50/50 dark:bg-stone-900">
              {products.length === 0 && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  {isLoadingProducts
                    ? 'Carregando catálogo real da loja...'
                    : 'Catálogo vazio ou ainda não sincronizado. Assim que houver peças disponíveis, elas aparecerão nas recomendações.'}
                </div>
              )}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-sagas-terracotta text-white font-medium rounded-br-xs'
                        : 'bg-sagas-white dark:bg-stone-800 text-stone-800 dark:text-stone-100 border border-stone-200 dark:border-stone-700 shadow-soft rounded-bl-xs'
                    }`}
                  >
                    <p>{msg.text}</p>
                  </div>

                  {/* Cards de Produtos Reais Recomendados */}
                  {msg.recommendations && msg.recommendations.length > 0 && (
                    <div className="w-full mt-3 space-y-2.5">
                      {msg.recommendations.map((rec) => {
                        const prod = rec.product;
                        const sizes =
                          prod.sizes && prod.sizes.length > 0
                            ? prod.sizes
                            : ['Único'];
                        const activeSize = selectedSizes[prod.id] || sizes[0];
                        const isAdded = Boolean(addedIds[prod.id]);
                        const imageUrl = prod.coverImageUrl || prod.images?.[0] || '';
                        const pixPrice = Math.round(prod.price * 0.95 * 100) / 100;

                        return (
                          <div
                            key={prod.id}
                            className="bg-sagas-white dark:bg-stone-800 rounded-2xl p-3 border border-stone-200 dark:border-stone-700 shadow-soft space-y-2.5"
                          >
                            <div className="flex gap-3">
                              {isSafeImageUrl(imageUrl) ? (
                                <img
                                  src={imageUrl}
                                  alt={prod.name}
                                  onClick={() => {
                                    setIsOpen(false);
                                    openProductDetail(prod);
                                  }}
                                  className="w-16 h-20 rounded-xl object-cover bg-stone-100 shrink-0 cursor-pointer"
                                />
                              ) : (
                                <div
                                  onClick={() => {
                                    setIsOpen(false);
                                    openProductDetail(prod);
                                  }}
                                  className="w-16 h-20 rounded-xl bg-stone-100 dark:bg-stone-700 shrink-0 flex items-center justify-center text-stone-400 cursor-pointer"
                                >
                                  <ShoppingBag className="w-5 h-5" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsOpen(false);
                                    openProductDetail(prod);
                                  }}
                                  className="text-xs font-semibold text-stone-900 dark:text-white hover:underline text-left truncate block w-full cursor-pointer"
                                >
                                  {prod.name}
                                </button>
                                <div className="flex items-baseline gap-2 mt-0.5">
                                  <span className="text-sm font-semibold text-sagas-terracotta">
                                    R$ {pixPrice.toFixed(2).replace('.', ',')} no PIX
                                  </span>
                                  <span className="text-[10px] text-stone-400 line-through">
                                    R$ {prod.price.toFixed(2).replace('.', ',')}
                                  </span>
                                </div>
                                <p className="text-[11px] text-stone-600 dark:text-stone-300 mt-1 line-clamp-2">
                                  {rec.justification}
                                </p>
                              </div>
                            </div>

                            {/* Seletor Rápido de Tamanho + Ação Real de Adicionar à Sacola */}
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100 dark:border-stone-700">
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] font-bold text-stone-500 mr-1">
                                  Tam:
                                </span>
                                {sizes.slice(0, 4).map((sz) => (
                                  <button
                                    key={sz}
                                    type="button"
                                    onClick={() =>
                                      setSelectedSizes((prev) => ({
                                        ...prev,
                                        [prod.id]: sz,
                                      }))
                                    }
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer ${
                                      activeSize === sz
                                        ? 'bg-stone-900 text-white border-stone-900'
                                        : 'bg-stone-50 text-stone-700 border-stone-200'
                                    }`}
                                  >
                                    {sz}
                                  </button>
                                ))}
                              </div>

                              <button
                                type="button"
                                onClick={() => handleConfirmAddToCart(rec)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                                  isAdded
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-sagas-terracotta hover:bg-sagas-terracottaHover text-white'
                                }`}
                              >
                                {isAdded ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    Na Sacola!
                                  </>
                                ) : (
                                  <>
                                    <ShoppingBag className="w-3.5 h-3.5" />
                                    Adicionar à Sacola
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}

              {isThinking && (
                <div className="flex items-center gap-2 text-xs text-stone-500 px-2">
                  <Sparkles className="w-4 h-4 text-sagas-terracotta animate-spin" />
                  <span>Consultando estoque real da SAGAS.MODA ...</span>
                </div>
              )}
            </div>

            {/* Atalho rápido para ir à sacola */}
            <div className="px-4 py-2 bg-stone-100 dark:bg-stone-800/90 flex items-center justify-between text-[11px]">
              <span className="text-stone-600 dark:text-stone-300 font-medium">
                {products.length === 0
                  ? 'Catálogo vazio / carregando'
                  : `Em estoque: ${inStockCount} de ${products.length} peças`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setCurrentTab('carrinho');
                }}
                className="inline-flex items-center gap-1 font-bold text-sagas-terracotta hover:underline cursor-pointer"
              >
                Ver Minha Sacola <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {/* Input de Conversa Natural */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendQuery();
              }}
              className="p-3 bg-sagas-white dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                maxLength={400}
                onChange={(e) => setInput(e.target.value.slice(0, 400))}
                placeholder="Ou digite livremente: ex. vestido até R$ 150..."
                className="flex-1 text-xs bg-stone-100 dark:bg-stone-800 text-stone-900 dark:text-white px-3.5 py-2.5 rounded-2xl focus:outline-none focus:ring-2 focus:ring-sagas-terracotta"
              />
              <span className="text-[10px] text-stone-400">{input.length}/400</span>
              <button
                type="submit"
                disabled={!input.trim() || isThinking}
                className="p-2.5 rounded-2xl bg-sagas-terracotta hover:bg-sagas-terracottaHover text-white disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default AIShoppingAssistant;
