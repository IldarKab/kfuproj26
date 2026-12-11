import { NavLink } from 'react-router-dom';
import {
    Car,
    LayoutDashboard,
    Wallet,
    ChartColumn,
    Warehouse
} from 'lucide-react';

function Sidebar() {
    return (
        <aside className="sidebar">
            <div className="logo">
                <Car size={28} />
                <span>AutoLog</span>
            </div>

            <div className="nav-title">Управление</div>

            <nav className="navigation">
                <NavLink to="/" end>
                    <LayoutDashboard size={20} />
                    Обзор
                </NavLink>

                <NavLink to="/garage">
                    <Warehouse size={20} />
                    Мой гараж
                </NavLink>

                <NavLink to="/expenses">
                    <Wallet size={20} />
                    Расходы
                </NavLink>

                <NavLink to="/statistics">
                    <ChartColumn size={20} />
                    Статистика
                </NavLink>
            </nav>

            <div className="sidebar-footer">
                AutoLog · 2026
            </div>
        </aside>
    );
}

export default Sidebar;