import { ChartColumn } from 'lucide-react';

function Statistics() {
    return (
        <section>
            <div className="page-heading">
                <h2>Статистика расходов</h2>
                <p>Анализ затрат на эксплуатацию автомобилей.</p>
            </div>

            <div className="card empty-state">
                <ChartColumn size={40} />
                <h3>Недостаточно данных</h3>
                <p>Статистика появится после добавления расходов.</p>
            </div>
        </section>
    );
}

export default Statistics;