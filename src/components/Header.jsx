import { useLocation } from 'react-router-dom';

const pageTitles = {
    '/': 'Обзор',
    '/garage': 'Мой гараж',
    '/expenses': 'Расходы',
    '/statistics': 'Статистика'
};

function Header() {
    const location = useLocation();

    return (
        <header className="header">
            <h1>{pageTitles[location.pathname] || 'AutoLog'}</h1>

            <span className="header-description">
                Учёт автомобильных расходов
            </span>
        </header>
    );
}

export default Header;