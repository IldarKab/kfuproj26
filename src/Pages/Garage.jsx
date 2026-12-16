import { useEffect, useState } from 'react';
import { Car } from 'lucide-react';
import { supabase } from '../lib/supabase';
import './Garage.css';
import { Link } from 'react-router-dom';

const carColumns = 'id, brand, model, year, mileage';

const emptyCar = {
    brand: '',
    model: '',
    year: '',
    mileage: 0,
};

const mileageFormat = new Intl.NumberFormat('ru-RU');

function Garage() {
    const [cars, setCars] = useState([]);
    const [editingCar, setEditingCar] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();

        async function loadCars() {
            try {
                const { data, error: loadError } = await supabase
                    .from('cars')
                    .select(carColumns)
                    .order('brand')
                    .order('model')
                    .abortSignal(controller.signal);

                if (controller.signal.aborted) return;
                if (loadError) throw loadError;

                setCars(data);
            } catch {
                if (!controller.signal.aborted) setLoadFailed(true);
            } finally {
                if (!controller.signal.aborted) setIsLoading(false);
            }
        }

        loadCars();
        return () => controller.abort();
    }, [loadAttempt]);

    function retryLoad() {
        setLoadFailed(false);
        setIsLoading(true);
        setLoadAttempt((attempt) => attempt + 1);
    }

    function openForm(car) {
        setError('');
        setEditingCar(car);
    }

    async function saveCar(event) {
        event.preventDefault();
        if (isSaving) return;

        const fields = new FormData(event.currentTarget);
        const car = {
            brand: String(fields.get('brand')).trim(),
            model: String(fields.get('model')).trim(),
            year: Number(fields.get('year')),
            mileage: Number(fields.get('mileage')),
        };

        if (!car.brand || !car.model) {
            setError('Укажите марку и модель автомобиля.');
            return;
        }

        setError('');
        setIsSaving(true);

        try {
            const query = editingCar.id
                ? supabase.from('cars').update(car).eq('id', editingCar.id)
                : supabase.from('cars').insert(car);

            const { data, error: saveError } = await query.select(carColumns).single();
            if (saveError) throw saveError;

            setCars((current) => editingCar.id
                ? current.map((item) => item.id === data.id ? data : item)
                : [...current, data]);
            setEditingCar(null);
        } catch {
            setError('Не удалось сохранить автомобиль. Попробуйте ещё раз.');
        } finally {
            setIsSaving(false);
        }
    }

    async function deleteCar(car) {
        if (isSaving) return;

        const confirmed = window.confirm(
            `Удалить ${car.brand} ${car.model}? Связанные расходы тоже будут удалены.`,
        );
        if (!confirmed) return;

        setError('');
        setIsSaving(true);

        try {
            const { error: deleteError } = await supabase
                .from('cars')
                .delete()
                .eq('id', car.id)
                .select('id')
                .single();

            if (deleteError) throw deleteError;
            setCars((current) => current.filter((item) => item.id !== car.id));
        } catch {
            setError('Не удалось удалить автомобиль. Попробуйте ещё раз.');
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <section>
            <div className="page-heading garage-heading">
                <div>
                    <h2>Ваши автомобили</h2>
                    <p>Управление автомобилями и информацией о них.</p>
                </div>
                {!editingCar && !isLoading && !loadFailed && (
                    <button
                        type="button"
                        className="auth-button"
                        onClick={() => openForm(emptyCar)}
                        disabled={isSaving}
                    >
                        Добавить автомобиль
                    </button>
                )}
            </div>

            {isLoading && <p role="status">Загружаем гараж…</p>}

            {loadFailed && (
                <div className="card">
                    <p role="alert">Не удалось загрузить гараж.</p>
                    <button type="button" className="logout-button" onClick={retryLoad}>
                        Повторить
                    </button>
                </div>
            )}

            {error && <p className="auth-error garage-error" role="alert">{error}</p>}

            {editingCar && (
                <form className="card auth-form garage-form" onSubmit={saveCar}>
                    <h3>{editingCar.id ? 'Редактирование автомобиля' : 'Новый автомобиль'}</h3>

                    <label>
                        Марка
                        <input name="brand" defaultValue={editingCar.brand} maxLength={80} required />
                    </label>

                    <label>
                        Модель
                        <input name="model" defaultValue={editingCar.model} maxLength={80} required />
                    </label>

                    <label>
                        Год выпуска
                        <input
                            name="year"
                            type="number"
                            min={1886}
                            max={2100}
                            step={1}
                            defaultValue={editingCar.year}
                            required
                        />
                    </label>

                    <label>
                        Пробег, км
                        <input
                            name="mileage"
                            type="number"
                            min={0}
                            max={2147483647}
                            step={1}
                            defaultValue={editingCar.mileage}
                            required
                        />
                    </label>

                    <div className="garage-actions">
                        <button className="auth-button" disabled={isSaving}>
                            {isSaving ? 'Сохраняем…' : 'Сохранить'}
                        </button>
                        <button
                            type="button"
                            className="logout-button"
                            onClick={() => openForm(null)}
                            disabled={isSaving}
                        >
                            Отмена
                        </button>
                    </div>
                </form>
            )}

            {!isLoading && !loadFailed && !editingCar && cars.length === 0 && (
                <div className="card empty-state">
                    <Car size={40} />
                    <h3>Гараж пока пуст</h3>
                    <p>Добавьте первый автомобиль.</p>
                </div>
            )}

            <div className="garage-list">
                {cars.map((car) => (
                    <article className="card garage-car" key={car.id}>
                        <div>
                            <h3>{car.brand} {car.model}</h3>
                            <p>{car.year} г. · {mileageFormat.format(car.mileage)} км</p>
                        </div>

                        <div className="garage-actions">
                            <Link className="logout-button"
                                to={`/expenses?car=${car.id}`}
                            >
                                Расходы
                            </Link>
                            <button
                                type="button"
                                className="logout-button"
                                onClick={() => openForm(car)}
                                disabled={isSaving || Boolean(editingCar)}
                            >
                                Изменить
                            </button>
                            <button
                                type="button"
                                className="logout-button garage-delete"
                                onClick={() => deleteCar(car)}
                                disabled={isSaving || Boolean(editingCar)}
                            >
                                Удалить
                            </button>
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}

export default Garage;