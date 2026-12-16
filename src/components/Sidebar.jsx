import { NavLink } from 'react-router-dom';
import {
    Car,
    LayoutDashboard,
    Wallet,
    ChartColumn,
    Warehouse,
    ShieldCheck,
} from 'lucide-react';

function Sidebar({ isAdmin }) {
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

                {isAdmin && (
                    <NavLink to="/admin">
                        <ShieldCheck size={20} />
                        Админка
                    </NavLink>
                )}
            </nav>

            <div className="sidebar-footer">
                AutoLog · 2026
            </div>
        </aside>
    );
}

export default Sidebar;