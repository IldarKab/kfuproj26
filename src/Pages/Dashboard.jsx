import { Link } from 'react-router-dom';
import {
    dateKey,
    formatDate,
    formatMoney,
    recentMonths,
    sumExpenses,
    toKopecks,
    useExpenseData,
} from '../lib/expenseData';
import './Analytics.css';

function Dashboard() {
    const data = useExpenseData();

    if (data.status === 'loading') return <p role="status">Загружаем сводку…</p>;
    if (data.status === 'error') {
        return (
            <div className="card">
                <p role="alert">Не удалось загрузить сводку.</p>
                <button className="logout-button" onClick={data.retry}>Повторить</button>
            </div>
        );
    }

    const { cars, categories, expenses } = data;
    const today = new Date();
    const todayKey = dateKey(today);
    const [previousMonth, currentMonth] = recentMonths(2, today);
    const previousMonthDays = new Date(today.getFullYear(), today.getMonth(), 0).getDate();
    const previousDay = Math.min(today.getDate(), previousMonthDays);
    const previousEnd = previousMonth + '-' + String(previousDay).padStart(2, '0');

    const recordedExpenses = expenses.filter((expense) => expense.spent_on <= todayKey);
    const currentTotal = sumExpenses(recordedExpenses.filter((expense) =>
        expense.spent_on >= currentMonth + '-01',
    ));
    const previousTotal = sumExpenses(recordedExpenses.filter((expense) =>
        expense.spent_on >= previousMonth + '-01' && expense.spent_on <= previousEnd,
    ));
    const difference = currentTotal - previousTotal;

    const carsById = new Map(cars.map((car) => [car.id, car.brand + ' ' + car.model]));
    const categoriesById = new Map(categories.map((category) => [category.id, category.name]));

    return (
        <section>
            <div className="page-heading analytics-heading">
                <div>
                    <h2>Обзор расходов</h2>
                    <p>Сводка по вашему гаражу.</p>
                </div>
                <Link className="logout-button analytics-link" to={cars.length ? '/expenses' : '/garage'}>
                    {cars.length ? 'Открыть расходы' : 'Добавить автомобиль'}
                </Link>
            </div>

            <div className="stats-grid">
                <div className="card stat-card">
                    <p>Расходы с начала месяца</p>
                    <h3>{formatMoney(currentTotal)}</h3>
                </div>
                <div className="card stat-card">
                    <p>Разница с теми же днями прошлого месяца</p>
                    <h3>{difference > 0 ? '+' : ''}{formatMoney(difference)}</h3>
                </div>
                <div className="card stat-card">
                    <p>Автомобили в гараже</p>
                    <h3>{cars.length}</h3>
                </div>
            </div>

            <div className="card">
                <h3>Последние расходы</h3>
                {recordedExpenses.length === 0 ? (
                    <p className="analytics-empty">Записей о расходах пока нет.</p>
                ) : (
                    <ul className="analytics-list">
                        {recordedExpenses.slice(0, 5).map((expense) => (
                            <li className="analytics-row" key={expense.id}>
                                <div>
                                    <strong>{categoriesById.get(expense.category_id)}</strong>
                                    <p>{carsById.get(expense.car_id)} · {formatDate(expense.spent_on)}</p>
                                </div>
                                <strong>{formatMoney(toKopecks(expense.amount))}</strong>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
}

export default Dashboard;