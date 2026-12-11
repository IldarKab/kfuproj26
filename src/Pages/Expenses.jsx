import { Wallet } from 'lucide-react';

function Expenses() {
    return (
        <section>
            <div className="page-heading">
                <h2>История расходов</h2>
                <p>Заправки, обслуживание, ремонт и другие затраты.</p>
            </div>

            <div className="card empty-state">
                <Wallet size={40} />
                <h3>Нет записей о расходах</h3>
                <p>Здесь будет храниться история ваших операций.</p>
            </div>
        </section>
    );
}

export default Expenses;