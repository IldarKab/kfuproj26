import { Wallet, CalendarDays, Car } from 'lucide-react';

function Dashboard() {
    return (
        <section>
            <div className="page-heading">
                <h2>Обзор расходов</h2>
                <p>Основная информация о ваших автомобилях и затратах.</p>
            </div>

            <div className="stats-grid">
                <div className="card stat-card">
                    <Wallet size={23} />
                    <p>Общие расходы</p>
                    <h2>0 ₽</h2>
                </div>

                <div className="card stat-card">
                    <CalendarDays size={23} />
                    <p>Расходы за месяц</p>
                    <h2>0 ₽</h2>
                </div>

                <div className="card stat-card">
                    <Car size={23} />
                    <p>Автомобили</p>
                    <h2>0</h2>
                </div>
            </div>

            <div className="card">
                <h3>Последние операции</h3>

                <div className="empty-state">
                    История расходов пока пуста.
                </div>
            </div>
        </section>
    );
}

export default Dashboard;