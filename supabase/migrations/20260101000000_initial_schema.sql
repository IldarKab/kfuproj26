begin;

create table public.profiles (
                                 id uuid primary key references auth.users (id) on delete cascade,
                                 display_name text not null default '' check (char_length(display_name) <= 100),
                                 role text not null default 'user' check (role in ('user', 'admin'))
);

create table public.cars (
                             id uuid primary key default gen_random_uuid(),
                             user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
                             brand text not null check (char_length(btrim(brand)) between 1 and 80),
                             model text not null check (char_length(btrim(model)) between 1 and 80),
                             year integer not null check (year between 1886 and 2100),
    mileage integer not null default 0 check (mileage >= 0),
    unique (id, user_id)
);

create table public.categories (
                                   id bigint generated always as identity primary key,
                                   name text not null unique check (char_length(btrim(name)) between 1 and 80),
                                   is_active boolean not null default true
);

create table public.expenses (
                                 id uuid primary key default gen_random_uuid(),
                                 user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
                                 car_id uuid not null,
                                 category_id bigint not null references public.categories (id),
                                 amount numeric(12, 2) not null check (amount > 0 and amount <> 'NaN'::numeric),
    spent_on date not null default current_date,
    description text not null default '' check (char_length(description) <= 500),
    foreign key (car_id, user_id) references public.cars (id, user_id) on delete cascade
);

create index cars_user_id_idx on public.cars (user_id);
create index expenses_user_id_spent_on_idx on public.expenses (user_id, spent_on desc);
create index expenses_car_id_user_id_idx on public.expenses (car_id, user_id);
create index expenses_category_id_idx on public.expenses (category_id);

insert into public.categories (name)
values ('Топливо'), ('Обслуживание'), ('Ремонт'), ('Страхование'),
       ('Парковка'), ('Другое');

create function public.create_profile_for_new_user()
    returns trigger
    language plpgsql
security definer
set search_path = ''
as $$
begin
insert into public.profiles (id) values (new.id);
return new;
end;
$$;

revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;

create trigger autolog_create_profile
    after insert on auth.users
    for each row execute function public.create_profile_for_new_user();

insert into public.profiles (id)
select id from auth.users
    on conflict (id) do nothing;

alter table public.profiles enable row level security;
alter table public.cars enable row level security;
alter table public.categories enable row level security;
alter table public.expenses enable row level security;

revoke all on public.profiles, public.cars, public.categories, public.expenses
    from public, anon, authenticated;

grant select on public.profiles, public.cars, public.categories, public.expenses
    to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant insert (brand, model, year, mileage), update (brand, model, year, mileage), delete
    on public.cars to authenticated;
grant insert (car_id, category_id, amount, spent_on, description),
    update (car_id, category_id, amount, spent_on, description), delete
    on public.expenses to authenticated;
grant insert (name, is_active), update (name, is_active), delete
    on public.categories to authenticated;

create policy "Users read their own profile"
on public.profiles for select to authenticated
                                  using (id = (select auth.uid()));

create policy "Users update their own display name"
on public.profiles for update to authenticated
                                  using (id = (select auth.uid()))
                       with check (id = (select auth.uid()));

create policy "Users manage their own cars"
on public.cars for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "Users manage their own expenses"
on public.expenses for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "Signed-in users read categories"
on public.categories for select to authenticated
                                                  using (true);

create policy "Admins manage categories"
on public.categories for all to authenticated
using (exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
))
with check (exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
));

commit;