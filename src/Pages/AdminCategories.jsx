import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import './AdminCategories.css';

const columns = 'id, name, is_active';

function AdminCategories() {
    const [categories, setCategories] = useState([]);
    const [status, setStatus] = useState('loading');
    const [attempt, setAttempt] = useState(0);
    const [editingId, setEditingId] = useState(null);
    const [name, setName] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();

        async function loadCategories() {
            try {
                const result = await supabase.from('categories')
                    .select(columns)
                    .order('name')
                    .abortSignal(controller.signal);

                if (result.error) throw result.error;
                if (controller.signal.aborted) return;

                setCategories(result.data);
                setStatus('ready');
            } catch {
                if (!controller.signal.aborted) setStatus('error');
            }
        }

        loadCategories();
        return () => controller.abort();
    }, [attempt]);

    function editCategory(category) {
        setError('');
        setEditingId(category?.id ?? null);
        setName(category?.name ?? '');
    }

    async function saveCategory(values, id) {
        if (isSaving) return false;
        setError('');
        setIsSaving(true);

        try {
            const table = supabase.from('categories');
            const query = id === null ? table.insert(values) : table.update(values).eq('id', id);
            const { data, error: saveError } = await query.select(columns).single();
            if (saveError) throw saveError;

            setCategories((current) => id === null
                ? [...current, data]
                : current.map((category) => category.id === id ? data : category));
            return true;
        } catch (saveError) {
            setError(saveError?.code === '23505'
                ? 'Категория с таким названием уже существует.'
                : 'Не удалось сохранить категорию. Обновите страницу и попробуйте ещё раз.');
            return false;
        } finally {
            setIsSaving(false);
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();
        const trimmedName = name.trim();

        if (!trimmedName) {
            setError('Введите название категории.');
            return;
        }

        if (await saveCategory({ name: trimmedName }, editingId)) editCategory(null);
    }

    if (status === 'loading') return <p role="status">Загружаем категории…</p>;

    if (status === 'error') {
        return (
            <div className="card">
                <p role="alert">Не удалось загрузить категории.</p>
                <button type="button" className="logout-button" onClick={() => {
                    setStatus('loading');
                    setAttempt((value) => value + 1);
                }}>
                    Повторить
                </button>
            </div>
        );
    }

    const sortedCategories = [...categories].sort((first, second) =>
        first.name.localeCompare(second.name, 'ru'));

    return (
        <section>
            <div className="page-heading">
                <h2>Категории расходов</h2>
                <p>Отключённые категории остаются в истории и скрываются при добавлении расхода.</p>
            </div>

            <form className="card auth-form category-form" onSubmit={handleSubmit}>
                <label htmlFor="category-name">
                    {editingId === null ? 'Новая категория' : 'Новое название'}
                </label>
                <input
                    id="category-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    maxLength={80}
                    disabled={isSaving}
                    required
                />

                <div className="category-actions">
                    <button className="auth-button" disabled={isSaving}>
                        {editingId === null ? 'Добавить' : 'Сохранить'}
                    </button>
                    {editingId !== null && (
                        <button type="button" className="logout-button" onClick={() => editCategory(null)} disabled={isSaving}>
                            Отмена
                        </button>
                    )}
                </div>
            </form>

            {error && <p className="auth-error" role="alert">{error}</p>}

            <ul className="category-list">
                {sortedCategories.map((category) => (
                    <li className="card category-item" key={category.id}>
                        <div>
                            <strong>{category.name}</strong>
                            <p>{category.is_active ? 'Активна' : 'Отключена'}</p>
                        </div>
                        <div className="category-actions">
                            <button type="button" className="logout-button"
                                    onClick={() => editCategory(category)} disabled={isSaving}>
                                Переименовать
                            </button>
                            <button type="button" className="logout-button"
                                    onClick={() => saveCategory({ is_active: !category.is_active }, category.id)}
                                    disabled={isSaving}>
                                {category.is_active ? 'Отключить' : 'Включить'}
                            </button>
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}

export default AdminCategories;