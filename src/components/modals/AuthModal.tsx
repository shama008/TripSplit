import React, { useState, useEffect, useCallback } from 'react';
import { X, Mail, Lock, User, AtSign, LogIn, UserPlus, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type AuthTab = 'login' | 'register';

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { user, signIn, signUp, signInWithGoogle, isCloud } = useAuth();
  const [tab, setTab] = useState<AuthTab>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');

  const resetForm = useCallback(() => {
    setEmail('');
    setPassword('');
    setFullName('');
    setUsername('');
    setError(null);
    setSuccess(null);
  }, []);

  // Автоматично закриваємо модалку, щойно Supabase/локальний вхід або реєстрація створили активну сесію
  useEffect(() => {
    if (isOpen && user) {
      resetForm();
      onClose();
    }
  }, [isOpen, user, onClose, resetForm]);

  if (!isOpen) return null;

  const handleTabSwitch = (newTab: AuthTab) => {
    setTab(newTab);
    resetForm();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Заповніть усі поля');
      return;
    }
    setLoading(true);
    setError(null);
    const result = await signIn(email.trim(), password);
    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else {
      onClose();
      resetForm();
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !username.trim() || !email.trim() || !password.trim()) {
      setError('Заповніть усі поля');
      return;
    }
    if (password.length < 6) {
      setError('Пароль має бути щонайменше 6 символів');
      return;
    }
    const cleanUsername = username.toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (cleanUsername.length < 3) {
      setError('Нікнейм має бути щонайменше 3 символи (лише a-z, 0-9, _)');
      return;
    }

    setLoading(true);
    setError(null);
    const result = await signUp(email.trim(), password, fullName.trim(), cleanUsername);
    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else {
      if (isCloud) {
        setSuccess('Акаунт створено! Перевірте пошту для підтвердження email, або увійдіть, якщо не потрібно підтверджувати.');
      } else {
        onClose();
        resetForm();
      }
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    const res = await signInWithGoogle();
    setLoading(false);
    if (res.error) setError(res.error);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Авторизація"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-neutral-900 rounded-2xl max-w-md w-full border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center font-black text-xs tracking-wider">
              TS
            </div>
            <div>
              <h3 className="font-bold text-neutral-900 dark:text-neutral-100 text-base">
                {tab === 'login' ? 'Вхід до TripSplit' : 'Створити акаунт'}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {tab === 'login'
                  ? 'Увійдіть, щоб побачити свої подорожі з будь-якого пристрою'
                  : 'Реєстрація займе менше хвилини'}
              </p>
            </div>
          </div>
          <button
            onClick={() => { onClose(); resetForm(); }}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-neutral-200 dark:border-neutral-800">
          <button
            onClick={() => handleTabSwitch('login')}
            className={`flex-1 flex items-center justify-center gap-1.5 px-4 py-3 text-xs font-semibold transition border-b-2 ${
              tab === 'login'
                ? 'text-neutral-900 dark:text-neutral-100 border-neutral-900 dark:border-white'
                : 'text-neutral-500 dark:text-neutral-400 border-transparent hover:text-neutral-700 dark:hover:text-neutral-200'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Увійти</span>
          </button>
          <button
            onClick={() => handleTabSwitch('register')}
            className={`flex-1 flex items-center justify-center gap-1.5 px-4 py-3 text-xs font-semibold transition border-b-2 ${
              tab === 'register'
                ? 'text-neutral-900 dark:text-neutral-100 border-neutral-900 dark:border-white'
                : 'text-neutral-500 dark:text-neutral-400 border-transparent hover:text-neutral-700 dark:hover:text-neutral-200'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Реєстрація</span>
          </button>
        </div>

        {/* Mode indicator */}
        {isCloud ? (
          <div className="mx-5 mt-4 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
            Підключено хмарну БД Supabase — ваші подорожі синхронізуються між пристроями.
          </div>
        ) : (
          <div className="mx-5 mt-4 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-700 dark:text-amber-400 font-medium">
            Локальний режим (без ключів Supabase у .env). Профіль зберігається у вашому браузері.
          </div>
        )}

        {/* Form Body */}
        <form
          onSubmit={tab === 'login' ? handleLogin : handleRegister}
          className="p-5 space-y-4"
        >
          {/* Register-only fields */}
          {tab === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Повне ім'я
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Олексій Шевченко"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition"
                    autoComplete="name"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Нікнейм <span className="text-neutral-400">(унікальний, лише a-z, 0-9, _)</span>
                </label>
                <div className="relative">
                  <AtSign className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                    placeholder="oleg_traveler"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition"
                    autoComplete="username"
                  />
                </div>
                {username && (
                  <p className="text-[11px] text-neutral-400 mt-1">
                    Ваш нікнейм: <span className="font-mono-num text-neutral-900 dark:text-neutral-100">@{username.toLowerCase().replace(/[^a-z0-9_]/g, '')}</span>
                  </p>
                )}
              </div>
            </>
          )}

          {/* Email */}
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition"
                autoComplete="email"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Пароль {tab === 'register' && <span className="text-neutral-400">(мін. 6 символів)</span>}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                minLength={6}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition"
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
              />
            </div>
          </div>

          {/* Error / Success Messages */}
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-400 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-900 transition shadow-sm disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Обробка...</span>
              </>
            ) : tab === 'login' ? (
              <>
                <LogIn className="w-4 h-4" />
                <span>Увійти</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Створити акаунт</span>
              </>
            )}
          </button>

          {isCloud && (
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 transition disabled:opacity-60"
            >
              <span>Продовжити через Google</span>
            </button>
          )}

          {/* Switch prompt */}
          <p className="text-center text-xs text-neutral-500 dark:text-neutral-400">
            {tab === 'login' ? (
              <>
                Ще немає акаунту?{' '}
                <button
                  type="button"
                  onClick={() => handleTabSwitch('register')}
                  className="font-semibold text-neutral-900 dark:text-neutral-100 hover:underline"
                >
                  Зареєструватися
                </button>
              </>
            ) : (
              <>
                Вже є акаунт?{' '}
                <button
                  type="button"
                  onClick={() => handleTabSwitch('login')}
                  className="font-semibold text-neutral-900 dark:text-neutral-100 hover:underline"
                >
                  Увійти
                </button>
              </>
            )}
          </p>
        </form>
      </div>
    </div>
  );
}

