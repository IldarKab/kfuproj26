import { Car } from 'lucide-react';

function Garage() {
    return (
        <section>
            <div className="page-heading">
                <h2>Ваши автомобили</h2>
                <p>Управление автомобилями и информацией о них.</p>
            </div>

            <div className="card empty-state">
                <Car size={40} />
                <h3>Гараж пока пуст</h3>
                <p>Здесь будут отображаться ваши автомобили.</p>
            </div>
        </section>
    );
}

export default Garage;