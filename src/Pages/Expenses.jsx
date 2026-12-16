import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import './Expenses.css';

const expenseColumns = 'id, car_id, category_id, amount, spent_on, description';

const currencyFormat = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
});

const dateFormat = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'UTC',
});

const localDateFormat = new Intl.DateTimeFormat('sv-SE');

async function loadExpenseHistory(signal) {
    const pageSize = 500;
    const history = [];

    for (let offset = 0; ; offset += pageSize) {
        const { data, error } = await supabase
            .from('expenses')
            .select(expenseColumns)
            .order('spent_on', { ascending: false })
            .order('id')
            .range(offset, offset + pageSize - 1)
            .abortSignal(signal);

        if (error) throw error;

        history.push(...data);
        if (data.length < pageSize) return history;
    }
}

function Expenses() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [cars, setCars] = useState([]);
    const [categories, setCategories] = useState([]);
    const [expenses, setExpenses] = useState([]);
    const [editingExpense, setEditingExpense] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');

    const carFilter = searchParams.get('car') ?? '';
    const categoryFilter = searchParams.get('category') ?? '';
    const dateFrom = searchParams.get('from') ?? '';
    const dateTo = searchParams.get('to') ?? '';
    const invalidPeriod = Boolean(dateFrom && dateTo && dateFrom > dateTo);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;

        async function loadPage() {
            try {
                const [carResult, categoryResult, history] = await Promise.all([
                    supabase.from('cars').select('id, brand, model').order('brand').order('model').abortSignal(signal),
                    supabase.from('categories').select('id, name, is_active').order('name').abortSignal(signal),
                    loadExpenseHistory(signal),
                ]);

                if (signal.aborted) return;
                if (carResult.error) throw carResult.error;
                if (categoryResult.error) throw categoryResult.error;

                setCars(carResult.data);
                setCategories(categoryResult.data);
                setExpenses(history);
            } catch {
                if (!signal.aborted) setLoadFailed(true);
            } finally {
                if (!signal.aborted) setIsLoading(false);
            }
        }

        loadPage();
        return () => controller.abort();
    }, [loadAttempt]);

    const carsById = new Map(cars.map((car) => [car.id, `${car.brand} ${car.model}`]));
    const categoriesById = new Map(categories.map((category) => [category.id, category.name]));
    const activeCategories = categories.filter((category) => category.is_active);
    const formCategories = categories.filter((category) =>
        category.is_active || category.id === editingExpense?.category_id,
    );

    const visibleExpenses = expenses
        .filter((expense) =>
            (!carFilter || expense.car_id === carFilter)
            && (!categoryFilter || String(expense.category_id) === categoryFilter)
            && (!dateFrom || expense.spent_on >= dateFrom)
            && (!dateTo || expense.spent_on <= dateTo),
        )
        .sort((first, second) => second.spent_on.localeCompare(first.spent_on));

    const totalInKopecks = visibleExpenses.reduce(
        (sum, expense) => sum + Math.round(Number(expense.amount) * 100),
        0,
    );

    function retryLoad() {
        setLoadFailed(false);
        setIsLoading(true);
        setLoadAttempt((attempt) => attempt + 1);
    }

    function changeFilter(name, value) {
        const nextParams = new URLSearchParams(searchParams);
        if (value) {
            nextParams.set(name, value);
        } else {
            nextParams.delete(name);
        }
        setSearchParams(nextParams, { replace: true });
    }

    function openForm(expense) {
        setError('');
        setEditingExpense(expense);
    }

    function addExpense() {
        openForm({
            car_id: carsById.has(carFilter) ? carFilter : cars[0].id,
            category_id: activeCategories.find(
                (category) => String(category.id) === categoryFilter,
            )?.id ?? activeCategories[0].id,
            amount: '',
            spent_on: localDateFormat.format(new Date()),
            description: '',
        });
    }

    async function saveExpense(event) {
        event.preventDefault();
        if (isSaving) return;

        const fields = new FormData(event.currentTarget);
        const amountText = String(fields.get('amount')).trim().replace(',', '.');

        if (!/^\d{1,10}(\.\d{1,2})?$/.test(amountText) || Number(amountText) <= 0) {
            setError('Введите сумму больше нуля, максимум с двумя знаками после запятой.');
            return;
        }

        const expense = {
            car_id: String(fields.get('car_id')),
            category_id: Number(fields.get('category_id')),
            amount: Number(amountText),
            spent_on: String(fields.get('spent_on')),
            description: String(fields.get('description')).trim(),
        };

        setError('');
        setIsSaving(true);

        try {
            const query = editingExpense.id
                ? supabase.from('expenses').update(expense).eq('id', editingExpense.id)
                : supabase.from('expenses').insert(expense);

            const { data, error: saveError } = await query.select(expenseColumns).single();
            if (saveError) throw saveError;

            setExpenses((current) => editingExpense.id
                ? current.map((item) => item.id === data.id ? data : item)
                : [...current, data]);
            setEditingExpense(null);
        } catch {
            setError('Не удалось сохранить расход. Попробуйте ещё раз.');
        } finally {
            setIsSaving(false);
        }
    }

    async function deleteExpense(expense) {
        if (isSaving || !window.confirm('Удалить этот расход из истории?')) return;

        setError('');
        setIsSaving(true);

        try {
            const { error: deleteError } = await supabase
                .from('expenses')
                .delete()
                .eq('id', expense.id)
                .select('id')
                .single();

            if (deleteError) throw deleteError;
            setExpenses((current) => current.filter((item) => item.id !== expense.id));
        } catch {
            setError('Не удалось удалить расход. Попробуйте ещё раз.');
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <section>
            <div className="page-heading expenses-heading">
                <h2>История расходов</h2>

                {!isLoading && !loadFailed && !editingExpense
                    && cars.length > 0 && activeCategories.length > 0 && (
                        <button type="button" className="auth-button" onClick={addExpense} disabled={isSaving}>
                            Добавить расход
                        </button>
                    )}
            </div>

            {isLoading && <p role="status">Загружаем расходы…</p>}

            {loadFailed && (
                <div className="card">
                    <p role="alert">Не удалось загрузить расходы.</p>
                    <button type="button" className="logout-button" onClick={retryLoad}>
                        Повторить
                    </button>
                </div>
            )}

            {error && <p className="auth-error expenses-error" role="alert">{error}</p>}

            {!isLoading && !loadFailed && cars.length === 0 && (
                <div className="card empty-state">
                    <p>Добавьте автомобиль, чтобы записать первый расход.</p>
                    <Link to="/garage">Перейти в гараж</Link>
                </div>
            )}

            {!isLoading && !loadFailed && cars.length > 0 && activeCategories.length === 0 && (
                <p>Для новых расходов пока нет доступных категорий.</p>
            )}

            {editingExpense && (
                <form className="card auth-form expense-form" onSubmit={saveExpense}>
                    <h3>{editingExpense.id ? 'Редактирование расхода' : 'Новый расход'}</h3>

                    <label>
                        Автомобиль
                        <select name="car_id" defaultValue={editingExpense.car_id} required>
                            {cars.map((car) => (
                                <option key={car.id} value={car.id}>{car.brand} {car.model}</option>
                            ))}
                        </select>
                    </label>

                    <label>
                        Категория
                        <select name="category_id" defaultValue={editingExpense.category_id} required>
                            {formCategories.map((category) => (
                                <option key={category.id} value={category.id}>
                                    {category.name}{category.is_active ? '' : ' (отключена)'}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>
                        Сумма, ₽
                        <input name="amount" inputMode="decimal" defaultValue={editingExpense.amount} required />
                    </label>

                    <label>
                        Дата
                        <input name="spent_on" type="date" defaultValue={editingExpense.spent_on} required />
                    </label>

                    <label>
                        Комментарий
                        <textarea name="description" rows={3} maxLength={500} defaultValue={editingExpense.description} />
                    </label>

                    <div className="expense-actions">
                        <button className="auth-button" disabled={isSaving}>
                            {isSaving ? 'Сохраняем…' : 'Сохранить'}
                        </button>
                        <button type="button" className="logout-button" onClick={() => openForm(null)} disabled={isSaving}>
                            Отмена
                        </button>
                    </div>
                </form>
            )}

            {!isLoading && !loadFailed && cars.length > 0 && (
                <>
                    <div className="card expense-filters">
                        <label>
                            Автомобиль
                            <select value={carFilter} onChange={(event) => changeFilter('car', event.target.value)}>
                                <option value="">Все автомобили</option>
                                {carFilter && !carsById.has(carFilter) && (
                                    <option value={carFilter}>Автомобиль недоступен</option>
                                )}
                                {cars.map((car) => (
                                    <option key={car.id} value={car.id}>{car.brand} {car.model}</option>
                                ))}
                            </select>
                        </label>

                        <label>
                            Категория
                            <select value={categoryFilter} onChange={(event) => changeFilter('category', event.target.value)}>
                                <option value="">Все категории</option>
                                {categoryFilter && !categoriesById.has(Number(categoryFilter)) && (
                                    <option value={categoryFilter}>Категория недоступна</option>
                                )}
                                {categories.map((category) => (
                                    <option key={category.id} value={category.id}>{category.name}</option>
                                ))}
                            </select>
                        </label>

                        <label>
                            Дата с
                            <input type="date" value={dateFrom} onChange={(event) => changeFilter('from', event.target.value)} />
                        </label>

                        <label>
                            Дата по
                            <input type="date" value={dateTo} onChange={(event) => changeFilter('to', event.target.value)} />
                        </label>

                        <button type="button" className="logout-button" onClick={() => setSearchParams({}, { replace: true })}>
                            Сбросить
                        </button>
                    </div>

                    {invalidPeriod ? (
                        <p className="auth-error" role="alert">Дата начала должна быть не позже даты окончания.</p>
                    ) : visibleExpenses.length === 0 ? (
                        <div className="card empty-state">
                            <p>{expenses.length ? 'По этим фильтрам расходов нет.' : 'Расходов пока нет.'}</p>
                        </div>
                    ) : (
                        <>
                            <p className="expense-total">
                                Сумма по выбранным записям — <strong>{currencyFormat.format(totalInKopecks / 100)}</strong>
                            </p>

                            <div className="expense-list">
                                {visibleExpenses.map((expense) => (
                                    <article className="card expense-item" key={expense.id}>
                                        <div>
                                            <h3>{categoriesById.get(expense.category_id) ?? 'Без категории'}</h3>
                                            <p>
                                                {carsById.get(expense.car_id) ?? 'Автомобиль'}
                                                {' · '}
                                                {dateFormat.format(new Date(expense.spent_on))}
                                            </p>
                                            {expense.description && <p>{expense.description}</p>}
                                        </div>

                                        <div className="expense-item-end">
                                            <strong>{currencyFormat.format(expense.amount)}</strong>
                                            <div className="expense-actions">
                                                <button type="button" className="logout-button" onClick={() => openForm(expense)}
                                                        disabled={isSaving || Boolean(editingExpense)}>
                                                    Изменить
                                                </button>
                                                <button type="button" className="logout-button expense-delete" onClick={() => deleteExpense(expense)}
                                                        disabled={isSaving || Boolean(editingExpense)}>
                                                    Удалить
                                                </button>
                                            </div>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </>
                    )}
                </>
            )}
        </section>
    );
}

export default Expenses;