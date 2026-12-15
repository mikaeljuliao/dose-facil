'use client';

import { useEffect, useState } from 'react';
import { UserRound, X } from 'lucide-react';
import { loginAccount, registerAccount } from '../../utils/apiSync';

export default function AccountModal({ isOpen, onClose, onSuccess, initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setErrorMessage('');
      setPassword('');
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const result = mode === 'register'
        ? await registerAccount({ name, email, password })
        : await loginAccount({ email, password });
      await onSuccess(result.user, mode);
      setPassword('');
      onClose();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setErrorMessage('');
    setPassword('');
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="account-modal-title">
      <button type="button" className="absolute inset-0 bg-slate-900/40" onClick={onClose} aria-label="Fechar" />
      <section className="relative w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-white">
          <UserRound className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 id="account-modal-title" className="mt-4 text-2xl font-black text-main">
          {mode === 'register' ? 'Criar minha conta' : 'Entrar no DoseFácil'}
        </h2>
        <p className="mt-2 text-sm font-semibold leading-6 text-secondary-custom">
          {mode === 'register'
            ? 'Suas informações poderão ser guardadas e acessadas em outros dispositivos.'
            : 'Acesse seus dados guardados no DoseFácil.'}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => changeMode('login')}
            aria-pressed={mode === 'login'}
            className={`min-h-12 rounded-lg text-sm font-black ${mode === 'login' ? 'bg-white text-primary shadow-sm' : 'text-slate-600'}`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => changeMode('register')}
            aria-pressed={mode === 'register'}
            className={`min-h-12 rounded-lg text-sm font-black ${mode === 'register' ? 'bg-white text-primary shadow-sm' : 'text-slate-600'}`}
          >
            Criar conta
          </button>
        </div>

        <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <label className="block">
              <span className="mb-2 block text-sm font-extrabold text-main">Seu nome</span>
              <input
                type="text"
                autoComplete="name"
                minLength={2}
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="min-h-14 w-full rounded-xl border-2 border-custom px-4 text-base"
              />
            </label>
          )}

          <label className="block">
            <span className="mb-2 block text-sm font-extrabold text-main">E-mail</span>
            <input
              type="email"
              autoComplete="email"
              maxLength={180}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="min-h-14 w-full rounded-xl border-2 border-custom px-4 text-base"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-extrabold text-main">Senha</span>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                minLength={8}
                maxLength={1024}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="min-h-14 w-full rounded-xl border-2 border-custom px-4 pr-16 text-base"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-1 top-1 min-h-12 min-w-12 rounded-lg text-sm font-bold text-secondary-custom"
              >
                {showPassword ? 'Ocultar' : 'Ver'}
              </button>
            </div>
          </label>

          {errorMessage && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-900">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting || !email || !password || (mode === 'register' && name.length < 2)}
            className="min-h-14 w-full rounded-xl bg-primary px-5 text-base font-black text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Aguarde...' : mode === 'register' ? 'Criar conta' : 'Entrar'}
          </button>
        </form>

        <button
          type="button"
          onClick={onClose}
          className="mt-3 min-h-12 w-full rounded-xl px-4 text-sm font-bold text-slate-600 hover:bg-slate-100"
        >
          Continuar sem conta
        </button>
      </section>
    </div>
  );
}
