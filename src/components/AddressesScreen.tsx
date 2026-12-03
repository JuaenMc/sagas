import React, { useState } from 'react';
import { useCart } from '../context/CartContext';
import { DeliveryAddress } from '../types';
import { fetchAddressByCep, formatCep, cleanCep } from '../lib/viaCep';
import { 
  ArrowLeft, MapPin, Plus, Check, Trash2, Edit3, 
  Search, Loader2, Home, Briefcase, Building, ShieldCheck, Sparkles 
} from 'lucide-react';

export const AddressesScreen: React.FC = () => {
  const { 
    addresses, 
    selectedAddressId, 
    setSelectedAddressId, 
    saveAddress, 
    deleteAddress, 
    setDefaultAddress, 
    closeSubScreen, 
    showToast 
  } = useCart();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);

  // Form State
  const [cep, setCep] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [label, setLabel] = useState('Casa');
  const [isDefault, setIsDefault] = useState(false);

  // ViaCEP State
  const [isSearchingCep, setIsSearchingCep] = useState(false);
  const [cepFeedback, setCepFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const resetForm = () => {
    setCep('');
    setStreet('');
    setNumber('');
    setComplement('');
    setNeighborhood('');
    setCity('');
    setState('');
    setRecipientName('');
    setLabel('Casa');
    setIsDefault(false);
    setCepFeedback(null);
    setEditingAddressId(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    setIsFormOpen(true);
  };

  const handleEdit = (addr: DeliveryAddress) => {
    setEditingAddressId(addr.id);
    setCep(formatCep(addr.cep));
    setStreet(addr.street);
    setNumber(addr.number);
    setComplement(addr.complement || '');
    setNeighborhood(addr.neighborhood);
    setCity(addr.city);
    setState(addr.state);
    setRecipientName(addr.recipientName);
    setLabel(addr.label);
    setIsDefault(addr.isDefault);
    setCepFeedback(null);
    setIsFormOpen(true);
  };

  // Real-time ViaCEP lookup
  const handleCepSearch = async (targetCep = cep) => {
    const rawDigits = cleanCep(targetCep);
    if (rawDigits.length !== 8) {
      setCepFeedback({ type: 'error', message: 'Digite um CEP completo com 8 dígitos.' });
      return;
    }

    setIsSearchingCep(true);
    setCepFeedback(null);

    try {
      const data = await fetchAddressByCep(rawDigits);
      if (data) {
        setStreet(data.logradouro || '');
        setNeighborhood(data.bairro || '');
        setCity(data.localidade || '');
        setState(data.uf || '');
        setCepFeedback({
          type: 'success',
          message: `Endereço localizado: ${data.localidade} - ${data.uf}`
        });
        showToast('Endereço preenchido automaticamente');
        // Focus number input next
        setTimeout(() => {
          document.getElementById('address-number-input')?.focus();
        }, 150);
      } else {
        setCepFeedback({
          type: 'error',
          message: 'CEP não encontrado na base oficial. Preencha os campos manualmente.'
        });
      }
    } catch (err: any) {
      setCepFeedback({
        type: 'error',
        message: err.message || 'Erro ao consultar o CEP.'
      });
    } finally {
      setIsSearchingCep(false);
    }
  };

  const handleCepChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCep(e.target.value);
    setCep(formatted);
    const digits = cleanCep(formatted);
    if (digits.length === 8) {
      handleCepSearch(formatted);
    } else {
      setCepFeedback(null);
    }
  };

  const handleQuickCep = (testCep: string) => {
    const formatted = formatCep(testCep);
    setCep(formatted);
    handleCepSearch(formatted);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cleanCep(cep) || cleanCep(cep).length !== 8) {
      showToast('Por favor, informe um CEP válido com 8 números');
      return;
    }
    if (!street.trim()) {
      showToast('O logradouro/rua é obrigatório');
      return;
    }
    if (!number.trim()) {
      showToast('Informe o número da residência');
      return;
    }
    if (!city.trim() || !state.trim()) {
      showToast('Cidade e Estado são obrigatórios');
      return;
    }

    setIsSaving(true);
    try {
      await saveAddress({
        id: editingAddressId || undefined,
        label,
        recipientName: recipientName.trim() || 'Cliente SAGAS',
        cep: cleanCep(cep),
        street: street.trim(),
        number: number.trim(),
        complement: complement.trim(),
        neighborhood: neighborhood.trim(),
        city: city.trim(),
        state: state.trim().toUpperCase(),
        isDefault
      });
      setIsFormOpen(false);
      resetForm();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col w-full text-sagas-ink pb-16 animate-fade-in">
      <div className="flex items-center justify-between pb-4 mb-2 border-b border-sagas-border">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={closeSubScreen}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-sagas-ink hover:bg-sagas-borderSoft"
            aria-label="Voltar"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="font-extrabold text-2xl sm:text-3xl text-sagas-ink">Meus endereços</h1>
            <p className="text-xs text-sagas-stone">Cadastre e gerencie endereços de entrega</p>
          </div>
        </div>
        {!isFormOpen && (
          <button
            type="button"
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-sagas-terracotta hover:bg-sagas-terracottaHover text-white text-xs font-semibold"
          >
            <Plus size={15} />
            <span>Novo</span>
          </button>
        )}
      </div>

      {/* Main Content Area */}
      <main className="py-2 max-w-lg mx-auto w-full space-y-4">
        {/* Form Modal / Accordion */}
        {isFormOpen ? (
          <div className="bg-sagas-white rounded-xl border border-sagas-border shadow-soft p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-sagas-borderSoft pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-sagas-terracottaSoft text-sagas-terracotta flex items-center justify-center">
                  <MapPin size={16} />
                </div>
                <h2 className="font-bold text-lg text-sagas-ink">
                  {editingAddressId ? 'Editar Endereço' : 'Cadastrar Novo Endereço'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsFormOpen(false);
                  resetForm();
                }}
                className="text-xs font-semibold text-sagas-stone hover:text-sagas-ink"
              >
                Cancelar
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Type / Label selector */}
              <div>
                <label className="text-[11px] font-semibold text-sagas-stone uppercase tracking-wider block mb-1.5">
                  Identificação do Local
                </label>
                <div className="flex gap-2">
                  {[
                    { id: 'Casa', icon: Home },
                    { id: 'Trabalho', icon: Briefcase },
                    { id: 'Outro', icon: Building }
                  ].map(tab => {
                    const Icon = tab.icon;
                    const isSelected = label === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setLabel(tab.id)}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition ${
                          isSelected
                            ? 'bg-sagas-ink text-sagas-white border-sagas-ink'
                            : 'bg-sagas-linen text-sagas-stone border-sagas-border hover:bg-sagas-image'
                        }`}
                      >
                        <Icon size={14} />
                        {tab.id}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* CEP Lookup Section */}
              <div className="bg-sagas-linen p-3 rounded-xl border border-sagas-border space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="cep-input" className="text-[11px] font-semibold text-sagas-ink flex items-center gap-1">
                    <Sparkles size={13} className="text-sagas-terracotta" />
                    CEP (busca automática)
                  </label>
                  <span className="text-[10px] text-sagas-stone font-mono">Formato: 00000-000</span>
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      id="cep-input"
                      type="text"
                      maxLength={9}
                      value={cep}
                      onChange={handleCepChange}
                      placeholder="01310-200"
                      className="w-full h-11 px-3 bg-sagas-white rounded-lg text-sm font-mono font-semibold text-sagas-ink border border-sagas-border focus:outline-none focus:ring-2 focus:ring-sagas-terracotta/20"
                    />
                    {isSearchingCep && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <Loader2 size={18} className="animate-spin text-sagas-terracotta" />
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCepSearch()}
                    disabled={isSearchingCep}
                    className="px-4 h-11 rounded-lg bg-sagas-ink hover:bg-sagas-ink/90 text-sagas-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 transition"
                  >
                    <Search size={14} />
                    <span>Buscar</span>
                  </button>
                </div>

                {/* Quick CEP Test Chips */}
                <div className="pt-1">
                  <span className="text-[10px] text-sagas-stone font-semibold block mb-1">Exemplos:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { city: 'SP - Av. Paulista', cep: '01310-200' },
                      { city: 'RJ - Copacabana', cep: '22041-001' },
                      { city: 'MG - BH Savassi', cep: '30140-071' },
                      { city: 'PR - Curitiba', cep: '80420-000' },
                      { city: 'BA - Salvador', cep: '40140-110' }
                    ].map(preset => (
                      <button
                        key={preset.cep}
                        type="button"
                        onClick={() => handleQuickCep(preset.cep)}
                        className="px-2 py-0.5 rounded-md bg-sagas-white border border-sagas-border text-[10px] text-sagas-stone hover:border-sagas-terracotta hover:text-sagas-terracotta transition font-medium"
                      >
                        {preset.city}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Feedback message */}
                {cepFeedback && (
                  <div
                    className={`p-2.5 rounded-xl text-xs font-semibold flex items-start gap-2 ${
                      cepFeedback.type === 'success'
                        ? 'bg-sagas-sageSoft text-[#2F5D46] border border-[#CDEED9]'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    <span className="shrink-0">{cepFeedback.type === 'success' ? 'OK' : 'Aviso'}</span>
                    <span>{cepFeedback.message}</span>
                  </div>
                )}
              </div>

              {/* Logradouro / Rua */}
              <div>
                <label className="text-[11px] font-semibold text-sagas-stone block mb-1">
                  Logradouro (Rua, Avenida, Alameda)
                </label>
                <input
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Ex: Avenida Paulista"
                  className="w-full h-11 px-3 bg-sagas-linen rounded-lg text-xs font-semibold text-sagas-ink border border-sagas-border focus:bg-sagas-white focus:outline-none focus:ring-2 focus:ring-sagas-terracotta/20"
                />
              </div>

              {/* Número e Complemento */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-sagas-stone block mb-1">
                    Número *
                  </label>
                  <input
                    id="address-number-input"
                    type="text"
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                    placeholder="Ex: 1578"
                    className="w-full h-11 px-3 bg-sagas-white rounded-xl text-xs font-bold text-sagas-ink border border-sagas-border focus:outline-none focus:ring-2 focus:ring-[#C85A3F]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-sagas-stone block mb-1">
                    Complemento
                  </label>
                  <input
                    type="text"
                    value={complement}
                    onChange={(e) => setComplement(e.target.value)}
                    placeholder="Apto 82, Bloco B"
                    className="w-full h-11 px-3 bg-sagas-linen rounded-xl text-xs text-sagas-ink border border-sagas-border focus:bg-sagas-white focus:outline-none focus:ring-2 focus:ring-[#C85A3F]"
                  />
                </div>
              </div>

              {/* Bairro, Cidade e Estado */}
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-1">
                  <label className="text-[11px] font-bold text-sagas-stone block mb-1">
                    Bairro
                  </label>
                  <input
                    type="text"
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="Bairro"
                    className="w-full h-11 px-3 bg-sagas-linen rounded-xl text-xs text-sagas-ink border border-sagas-border focus:bg-sagas-white focus:outline-none focus:ring-2 focus:ring-[#C85A3F]"
                  />
                </div>
                <div className="col-span-1">
                  <label className="text-[11px] font-bold text-sagas-stone block mb-1">
                    Cidade
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Cidade"
                    className="w-full h-11 px-3 bg-sagas-linen rounded-xl text-xs text-sagas-ink border border-sagas-border focus:bg-sagas-white focus:outline-none focus:ring-2 focus:ring-[#C85A3F]"
                  />
                </div>
                <div className="col-span-1">
                  <label className="text-[11px] font-bold text-sagas-stone block mb-1">
                    Estado (UF)
                  </label>
                  <input
                    type="text"
                    maxLength={2}
                    value={state}
                    onChange={(e) => setState(e.target.value.toUpperCase())}
                    placeholder="SP"
                    className="w-full h-11 px-3 bg-sagas-linen rounded-xl text-xs font-mono font-bold uppercase text-sagas-ink border border-sagas-border focus:bg-sagas-white focus:outline-none focus:ring-2 focus:ring-[#C85A3F]"
                  />
                </div>
              </div>

              {/* Destinatário */}
              <div>
                <label className="text-[11px] font-bold text-sagas-stone block mb-1">
                  Nome do Destinatário (Quem recebe o pacote)
                </label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Nome de quem recebe"
                  className="w-full h-11 px-3 bg-sagas-linen rounded-xl text-xs text-sagas-ink border border-sagas-border focus:bg-sagas-white focus:outline-none focus:ring-2 focus:ring-[#C85A3F]"
                />
              </div>

              {/* Set as Default Checkbox */}
              <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="w-4 h-4 rounded text-sagas-terracotta focus:ring-[#C85A3F]"
                />
                <span className="text-xs font-bold text-sagas-ink">
                  Definir como meu endereço padrão de entrega
                </span>
              </label>

              {/* Action Buttons */}
              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsFormOpen(false);
                    resetForm();
                  }}
                  className="flex-1 py-3 rounded-2xl bg-sagas-image hover:bg-sagas-borderSoft text-sagas-ink text-xs font-bold transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-3 rounded-2xl bg-sagas-terracotta hover:bg-sagas-terracottaHover text-white text-xs font-semibold shadow-md flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                >
                  {isSaving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Check size={16} />
                  )}
                  <span>{editingAddressId ? 'Atualizar endereço' : 'Salvar endereço'}</span>
                </button>
              </div>
            </form>
          </div>
        ) : null}

        {/* Addresses List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-sagas-ink uppercase tracking-wider">
              Endereços Salvos ({addresses.length})
            </span>
            <span className="text-[11px] text-[#2F5D46] font-semibold flex items-center gap-1">
              <ShieldCheck size={13} /> Seguro
            </span>
          </div>

          {addresses.length === 0 ? (
            <div className="bg-sagas-white rounded-xl p-8 text-center border border-sagas-borderSoft shadow-soft space-y-3">
              <div className="w-14 h-14 rounded-full bg-sagas-terracottaSoft text-sagas-terracotta flex items-center justify-center mx-auto">
                <MapPin size={28} />
              </div>
              <h3 className="text-sm font-semibold text-sagas-ink">Nenhum endereço cadastrado</h3>
              <p className="text-xs text-sagas-stone max-w-xs mx-auto">
                Cadastre seu primeiro endereço usando a busca rápida de CEP para receber suas compras.
              </p>
              <button
                type="button"
                onClick={handleOpenAdd}
                className="px-5 py-2.5 rounded-full bg-sagas-terracotta text-white text-xs font-semibold shadow-md"
              >
                Cadastrar Endereço
              </button>
            </div>
          ) : (
            addresses.map(addr => {
              const isSelected = selectedAddressId === addr.id;
              return (
                <div
                  key={addr.id}
                  className={`bg-sagas-white rounded-xl p-4 border transition-all ${
                    isSelected
                      ? 'border-sagas-terracotta ring-2 ring-[#C85A3F]/15 shadow-sm'
                      : 'border-sagas-borderSoft shadow-soft hover:border-sagas-border'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-sagas-linen text-sagas-ink flex items-center justify-center font-bold text-xs border border-sagas-borderSoft">
                        {addr.label === 'Trabalho' ? <Briefcase size={15} /> : <Home size={15} />}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-sagas-ink">{addr.label}</span>
                          {addr.isDefault && (
                            <span className="px-2 py-0.5 rounded-full bg-sagas-sageSoft text-[#2F5D46] text-[9px] font-semibold uppercase">
                              Padrão
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-sagas-stone">Destinatário: {addr.recipientName}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleEdit(addr)}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-sagas-stone hover:bg-sagas-image transition"
                        title="Editar endereço"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAddress(addr.id)}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-sagas-stone hover:text-red-600 hover:bg-red-50 transition"
                        title="Excluir endereço"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {/* Address Body */}
                  <div className="mt-3 pt-3 border-t border-sagas-borderSoft text-xs text-sagas-ink space-y-1">
                    <p className="font-bold text-sagas-ink">
                      {addr.street}, {addr.number} {addr.complement ? `• ${addr.complement}` : ''}
                    </p>
                    <p className="text-sagas-stone">
                      {addr.neighborhood} — {addr.city}/{addr.state}
                    </p>
                    <p className="text-[11px] font-mono text-sagas-stone">
                      CEP: {formatCep(addr.cep)}
                    </p>
                  </div>

                  {/* Bottom selection options */}
                  <div className="mt-3 pt-2.5 flex items-center justify-between border-t border-sagas-borderSoft">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAddressId(addr.id);
                        showToast(`Endereço "${addr.label}" selecionado para entrega!`);
                      }}
                      className={`text-xs font-bold px-3 py-1.5 rounded-xl transition ${
                        isSelected
                          ? 'bg-sagas-terracotta text-white shadow-soft'
                          : 'bg-sagas-image hover:bg-sagas-borderSoft text-sagas-ink'
                      }`}
                    >
                      {isSelected ? 'Selecionado para Entrega' : 'Selecionar este Endereço'}
                    </button>

                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => setDefaultAddress(addr.id)}
                        className="text-[11px] font-bold text-[#2F5D46] hover:underline"
                      >
                        Definir como Padrão
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
};
