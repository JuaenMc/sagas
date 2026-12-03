import React, { useState } from 'react';
import { useCart } from '../context/CartContext';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Check,
  Lock,
  Truck,
  Tag,
  Heart,
  ArrowRight,
} from 'lucide-react';

interface LoginScreenProps {
  onBack?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onBack }) => {
  const {
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    closeSubScreen,
    showToast,
    currentUser,
    firebaseAuthUser,
    logoutUser,
  } = useCart();
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  const isAuthenticated = Boolean(currentUser || firebaseAuthUser);
  const authUser = currentUser || firebaseAuthUser;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier || !password) {
      showToast('Por favor, preencha todos os campos.');
      return;
    }
    if (authMode === 'register' && !name) {
      showToast('Por favor, informe seu nome completo.');
      return;
    }
    setIsLoading(true);
    try {
      if (authMode === 'login') {
        await loginWithEmail(identifier, password);
      } else {
        await registerWithEmail(name, identifier, password);
      }
      if (onBack) onBack();
      else closeSubScreen();
    } catch (err: any) {
      console.error('Auth error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col w-full text-sagas-ink pb-16 animate-fade-in">
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-sagas-border">
        <button
          onClick={onBack || closeSubScreen}
          className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-sagas-borderSoft"
          aria-label="Voltar"
        >
          <ArrowLeft size={20} />
        </button>
        <span className="font-serif text-2xl tracking-[0.04em]">SAGAS</span>
        <a
          href="https://wa.me/556791188356"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11px] font-semibold text-sagas-stone hover:text-sagas-terracotta"
        >
          Ajuda
        </a>
      </div>

      <div className="w-full max-w-md mx-auto">
        {isAuthenticated && authUser ? (
          <div className="p-6 bg-sagas-white border border-sagas-border flex flex-col items-center text-center space-y-4">
            {authUser.photoURL ? (
              <img
                src={authUser.photoURL}
                alt="Foto"
                className="w-20 h-20 object-cover rounded-full border border-sagas-border"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-sagas-terracottaSoft text-sagas-terracotta flex items-center justify-center text-xl font-semibold">
                {(authUser.displayName || authUser.email || 'S')[0].toUpperCase()}
              </div>
            )}
            <div>
              <span className="inline-block px-2.5 py-0.5 bg-sagas-sageSoft text-sagas-sage text-[10px] font-semibold uppercase tracking-wider mb-1">
                Conta conectada
              </span>
              <h2 className="font-serif text-2xl text-sagas-ink">
                {authUser.displayName || 'Cliente SAGAS'}
              </h2>
              <p className="text-xs text-sagas-stone">{authUser.email}</p>
            </div>
            <div className="w-full pt-2 flex flex-col gap-2">
              <button
                onClick={onBack || closeSubScreen}
                className="w-full py-3 bg-sagas-terracotta text-white text-xs font-semibold hover:bg-sagas-terracottaHover"
              >
                Continuar comprando
              </button>
              <button
                onClick={logoutUser}
                className="w-full py-3 border border-sagas-border text-sagas-ink text-xs font-semibold"
              >
                Sair da conta
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-sagas-white border border-sagas-border p-5 sm:p-6 space-y-5">
            <div className="text-center">
              <h1 className="font-serif text-3xl text-sagas-ink">
                {authMode === 'login' ? 'Entrar' : 'Criar conta'}
              </h1>
              <p className="text-sm text-sagas-stone mt-1">
                {authMode === 'login'
                  ? 'Acesse pedidos, favoritos e ofertas exclusivas.'
                  : 'Cadastre-se em menos de um minuto.'}
              </p>
            </div>

            <div className="p-3 border border-sagas-border bg-sagas-linen flex items-center gap-2.5">
              <Tag size={16} className="text-sagas-terracotta shrink-0" />
              <div className="text-left min-w-0">
                <p className="text-[10px] text-sagas-terracotta font-semibold uppercase tracking-wider">
                  Boas-vindas
                </p>
                <p className="text-xs font-semibold text-sagas-ink">
                  Frete grátis acima de R$ 199 • 5% OFF no PIX
                </p>
              </div>
              <Check size={16} className="text-sagas-sage shrink-0 ml-auto" />
            </div>

            <button
              type="button"
              onClick={loginWithGoogle}
              className="w-full h-11 px-4 bg-sagas-white text-sagas-ink border border-sagas-border hover:bg-sagas-linen transition flex items-center justify-center gap-3"
            >
              <svg aria-hidden="true" className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  fill="#EA4335"
                />
              </svg>
              <span className="text-xs font-semibold">Continuar com o Google</span>
            </button>

            <div className="relative flex items-center justify-center">
              <div className="w-full h-px bg-sagas-border" />
              <span className="absolute px-3 bg-sagas-white text-[10px] font-medium text-sagas-stone uppercase tracking-wider">
                ou e-mail
              </span>
            </div>

            <div className="p-1 bg-sagas-linen border border-sagas-border flex">
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`flex-1 py-2 text-xs font-semibold transition ${
                  authMode === 'login' ? 'bg-sagas-white text-sagas-ink shadow-soft' : 'text-sagas-stone'
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className={`flex-1 py-2 text-xs font-semibold transition ${
                  authMode === 'register' ? 'bg-sagas-white text-sagas-ink shadow-soft' : 'text-sagas-stone'
                }`}
              >
                Criar conta
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              {authMode === 'register' && (
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold">Nome completo</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome"
                    className="w-full h-11 px-3 bg-sagas-linen border border-sagas-border text-xs focus:outline-none focus:ring-1 focus:ring-sagas-terracotta/40 focus:bg-sagas-white"
                  />
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold">E-mail</label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="seu@email.com"
                  className="w-full h-11 px-3 bg-sagas-linen border border-sagas-border text-xs focus:outline-none focus:ring-1 focus:ring-sagas-terracotta/40 focus:bg-sagas-white"
                />
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-semibold">Senha</label>
                  {authMode === 'login' && (
                    <button
                      type="button"
                      onClick={() => showToast('Instruções de redefinição enviadas para seu e-mail')}
                      className="text-[11px] font-semibold text-sagas-terracotta hover:underline"
                    >
                      Esqueceu?
                    </button>
                  )}
                </div>
                <div className="relative flex items-center">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 pl-3 pr-10 bg-sagas-linen border border-sagas-border text-xs focus:outline-none focus:ring-1 focus:ring-sagas-terracotta/40 focus:bg-sagas-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 text-sagas-stone hover:text-sagas-ink p-1"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 accent-sagas-terracotta"
                />
                <span className="text-xs text-sagas-stone">
                  {authMode === 'login'
                    ? 'Lembrar meu acesso neste aparelho'
                    : 'Quero receber novidades e cupons'}
                </span>
              </label>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 mt-1 bg-sagas-terracotta hover:bg-sagas-terracottaHover disabled:opacity-60 text-white font-semibold text-xs flex items-center justify-center gap-2"
              >
                <span>
                  {isLoading
                    ? 'Aguarde...'
                    : authMode === 'login'
                      ? 'Entrar'
                      : 'Criar conta'}
                </span>
                {!isLoading && <ArrowRight size={14} />}
              </button>
            </form>

            <p className="text-center text-xs text-sagas-stone">
              {authMode === 'login' ? 'Ainda não tem conta?' : 'Já possui cadastro?'}{' '}
              <button
                type="button"
                onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
                className="font-semibold text-sagas-terracotta hover:underline"
              >
                {authMode === 'login' ? 'Criar conta' : 'Entrar'}
              </button>
            </p>

            <div className="pt-2 space-y-2 border-t border-sagas-borderSoft">
              <div className="flex items-center gap-3 text-xs">
                <Truck size={14} className="text-sagas-sage shrink-0" />
                <span className="text-sagas-stone">Frete grátis acima de R$ 199</span>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <Heart size={14} className="text-sagas-terracotta shrink-0" />
                <span className="text-sagas-stone">Favoritos sincronizados na sua conta</span>
              </div>
              <div className="flex items-center gap-3 text-xs justify-center pt-2 text-sagas-sage">
                <Lock size={13} />
                <span className="text-[11px] font-medium">Ambiente seguro</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
