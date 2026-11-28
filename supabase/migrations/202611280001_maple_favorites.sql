-- Web 端仅使用公开发布密钥；每条收藏的读写权限由 RLS 强制限制到当前登录用户。
create table if not exists public.maple_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  cultivar_id text not null check (
    length(cultivar_id) between 1 and 160
    and cultivar_id ~ '^[a-z0-9][a-z0-9-]*$'
  ),
  created_at timestamptz not null default now(),
  primary key (user_id, cultivar_id)
);

create index if not exists maple_favorites_user_created_at_idx
  on public.maple_favorites (user_id, created_at desc);

alter table public.maple_favorites enable row level security;
revoke all on table public.maple_favorites from anon, authenticated;
grant select, insert, delete on table public.maple_favorites to authenticated;

drop policy if exists "Users read own maple favorites" on public.maple_favorites;
create policy "Users read own maple favorites"
  on public.maple_favorites for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users add own maple favorites" on public.maple_favorites;
create policy "Users add own maple favorites"
  on public.maple_favorites for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own maple favorites" on public.maple_favorites;
create policy "Users delete own maple favorites"
  on public.maple_favorites for delete to authenticated
  using ((select auth.uid()) = user_id);
