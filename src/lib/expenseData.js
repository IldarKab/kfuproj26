import { useEffect, useState } from 'react';
import { supabase } from './supabase';

export const expenseColumns = 'id, car_id, category_id, amount, spent_on, description';

const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });
const dateFormat = new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC' });
const monthFormat = new Intl.DateTimeFormat('ru-RU', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
});

export const formatMoney = (kopecks) => rubles.format(kopecks / 100);
export const formatDate = (date) => dateFormat.format(new Date(date));
export const formatMonth = (month) => monthFormat.format(new Date(month + '-01'));
export const toKopecks = (amount) => Math.round(Number(amount) * 100);
export const sumExpenses = (rows) => rows.reduce((sum, row) => sum + toKopecks(row.amount), 0);

export function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return [year, month, day].join('-');
}

export function recentMonths(count, today) {
    return Array.from({ length: count }, (_, index) => {
        const offset = index - count + 1;
        return dateKey(new Date(today.getFullYear(), today.getMonth() + offset, 1)).slice(0, 7);
    });
}

export async function loadExpenseHistory(signal) {
    const pageSize = 500;
    const history = [];

    for (let offset = 0; ; offset += pageSize) {
        const { data, error } = await supabase
            .from('expenses')
            .select(expenseColumns)
            .order('spent_on', { ascending: false })
            .order('id')
            .range(offset, offset + pageSize - 1)
            .abortSignal(signal);

        if (error) throw error;
        history.push(...data);
        if (data.length < pageSize) return history;
    }
}

export function useExpenseData() {
    const [result, setResult] = useState({ status: 'loading' });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;

        async function load() {
            try {
                const [cars, categories, expenses] = await Promise.all([
                    supabase.from('cars').select('id, brand, model').order('brand').order('model').abortSignal(signal),
                    supabase.from('categories').select('id, name').abortSignal(signal),
                    loadExpenseHistory(signal),
                ]);

                if (cars.error) throw cars.error;
                if (categories.error) throw categories.error;
                if (!signal.aborted) {
                    setResult({ status: 'ready', cars: cars.data, categories: categories.data, expenses });
                }
            } catch {
                if (!signal.aborted) setResult({ status: 'error' });
            }
        }

        load();
        return () => controller.abort();
    }, [attempt]);

    function retry() {
        setResult({ status: 'loading' });
        setAttempt((previous) => previous + 1);
    }

    return { ...result, retry };
}