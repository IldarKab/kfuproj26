import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
    dateKey,
    formatMoney,
    formatMonth,
    recentMonths,
    toKopecks,
    useExpenseData,
} from '../lib/expenseData';
import './Analytics.css';

function SpendingChart({ title, rows }) {
    const maximum = Math.max(1, ...rows.map((row) => row.amount));

    return (
        <section className="card">
            <h3>{title}</h3>
            <ul className="analytics-list">
                {rows.map((row) => (
                    <li key={row.key} className="analytics-bar">
                        <div className="analytics-row">
                            <span>{row.label}</span>
                            <strong>{formatMoney(row.amount)}</strong>
                        </div>
                        <meter min={0} max={maximum} value={row.amount} aria-label={row.label} />
                    </li>
                ))}
            </ul>
        </section>
    );
}

function Statistics() {
    const data = useExpenseData();
    const [carId, setCarId] = useState('');
    const [monthCount, setMonthCount] = useState(6);

    if (data.status === 'loading') return <p role="status">Загружаем статистику…</p>;
    if (data.status === 'error') {
        return (
            <div className="card">
                <p role="alert">Не удалось загрузить статистику.</p>
                <button className="logout-button" onClick={data.retry}>Повторить</button>
            </div>
        );
    }

    const today = new Date();
    const months = recentMonths(monthCount, today);
    const from = months[0] + '-01';
    const to = dateKey(today);
    const monthTotals = new Map(months.map((month) => [month, 0]));
    const categoryTotals = new Map();
    let total = 0;
    let count = 0;

    for (const expense of data.expenses) {
        if (expense.spent_on < from || expense.spent_on > to) continue;
        if (carId && expense.car_id !== carId) continue;

        const amount = toKopecks(expense.amount);
        const month = expense.spent_on.slice(0, 7);
        const categoryId = expense.category_id;

        total += amount;
        count += 1;
        monthTotals.set(month, monthTotals.get(month) + amount);
        categoryTotals.set(categoryId, (categoryTotals.get(categoryId) ?? 0) + amount);
    }

    const monthlyRows = months.map((month) => ({
        key: month,
        label: formatMonth(month),
        amount: monthTotals.get(month),
    }));

    const categoryRows = data.categories
        .filter((category) => categoryTotals.has(category.id))
        .map((category) => ({
            key: category.id,
            label: category.name,
            amount: categoryTotals.get(category.id),
        }))
        .sort((first, second) => second.amount - first.amount);

    const historyParams = new URLSearchParams({ from, to });
    if (carId) historyParams.set('car', carId);

    return (
        <section>
            <div className="page-heading analytics-heading">
                <h2>Статистика расходов</h2>
                <Link className="logout-button analytics-link" to={'/expenses?' + historyParams}>
                    Открыть историю за период
                </Link>
            </div>

            <div className="card expense-filters">
                <label>
                    Автомобиль
                    <select value={carId} onChange={(event) => setCarId(event.target.value)}>
                        <option value="">Все автомобили</option>
                        {data.cars.map((car) => (
                            <option key={car.id} value={car.id}>{car.brand} {car.model}</option>
                        ))}
                    </select>
                </label>

                <label>
                    Период с учётом текущего месяца
                    <select value={monthCount} onChange={(event) => setMonthCount(Number(event.target.value))}>
                        <option value={3}>3 месяца</option>
                        <option value={6}>6 месяцев</option>
                        <option value={12}>12 месяцев</option>
                    </select>
                </label>
            </div>

            <div className="stats-grid">
                <div className="card stat-card">
                    <p>Всего за период</p>
                    <h3>{formatMoney(total)}</h3>
                </div>
                <div className="card stat-card">
                    <p>Расходных записей</p>
                    <h3>{count}</h3>
                </div>
                <div className="card stat-card">
                    <p>Средний расход за запись</p>
                    <h3>{count ? formatMoney(Math.round(total / count)) : '—'}</h3>
                </div>
            </div>

            {count > 0 ? (
                <div className="analytics-charts">
                    <SpendingChart title="По месяцам" rows={monthlyRows} />
                    <SpendingChart title="По категориям" rows={categoryRows} />
                </div>
            ) : (
                <p className="card">За выбранный период расходов нет.</p>
            )}
        </section>
    );
}

export default Statistics;