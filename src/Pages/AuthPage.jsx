import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import './AuthPage.css';

const authErrors = {
    invalid_credentials: 'Проверьте электронную почту и пароль.',
    email_not_confirmed: 'Подтвердите электронную почту по ссылке из письма.',
    user_already_exists: 'Попробуйте войти с этой электронной почтой.',
    weak_password: 'Выберите более надёжный пароль.',
    over_email_send_rate_limit: 'Слишком много запросов. Попробуйте чуть позже.',
};

function AuthPage({ mode, returnLocation }) {
    const isRegister = mode === 'register';
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();

        if (!supabase || isSubmitting) return;

        const formData = new FormData(event.currentTarget);
        const email = String(formData.get('email')).trim();
        const password = String(formData.get('password'));

        setError('');
        setMessage('');
        setIsSubmitting(true);

        try {
            const result = isRegister
                ? await supabase.auth.signUp({
                    email,
                    password,
                    options: { emailRedirectTo: `${window.location.origin}/` },
                })
                : await supabase.auth.signInWithPassword({ email, password });

            if (result.error) {
                setError(authErrors[result.error.code] ?? 'Не удалось выполнить запрос. Попробуйте ещё раз.');
                return;
            }

            if (isRegister && !result.data.session) {
                setMessage('Проверьте почту и перейдите по ссылке подтверждения.');
            }
        } catch {
            setError('Не удалось связаться с сервером. Проверьте подключение и повторите попытку.');
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <main className="auth-page">
            <section className="card auth-card">
                <h1>{isRegister ? 'Регистрация' : 'Вход в AutoLog'}</h1>

                {!supabase && (
                    <p className="auth-error" role="alert">
                        Добавьте адрес проекта и ключ Publishable в .env.local, затем перезапустите Vite.
                    </p>
                )}

                <form className="auth-form" onSubmit={handleSubmit}>
                    <label>
                        Электронная почта
                        <input name="email" type="email" autoComplete="email" required />
                    </label>

                    <label>
                        Пароль
                        <input
                            name="password"
                            type="password"
                            autoComplete={isRegister ? 'new-password' : 'current-password'}
                            minLength={isRegister ? 6 : undefined}
                            required
                        />
                    </label>

                    {error && <p className="auth-error" role="alert">{error}</p>}
                    {message && <p className="auth-message" role="status">{message}</p>}

                    <button className="auth-button" disabled={!supabase || isSubmitting}>
                        {isSubmitting ? 'Подождите…' : isRegister ? 'Создать аккаунт' : 'Войти'}
                    </button>
                </form>

                <p className="auth-switch">
                    {isRegister ? 'Уже есть аккаунт? ' : 'Ещё нет аккаунта? '}
                    <Link
                        to={isRegister ? '/login' : '/register'}
                        state={{ from: returnLocation }}
                    >
                        {isRegister ? 'Войти' : 'Зарегистрироваться'}
                    </Link>
                </p>
            </section>
        </main>
    );
}

export default AuthPage;