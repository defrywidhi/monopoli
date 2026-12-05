alter table public.game_sessions
  add column if not exists last_activity_at timestamptz not null default now();

create index if not exists game_sessions_stale_idx
  on public.game_sessions(last_activity_at) where status <> 'ended';
create index if not exists game_sessions_retention_idx
  on public.game_sessions(delete_after) where status = 'ended';

create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.admin_audit_log (
  id bigint generated always as identity primary key,
  admin_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  session_id uuid,
  join_code text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index admin_audit_log_created_idx on public.admin_audit_log(created_at desc);

alter table public.admin_users enable row level security;
alter table public.admin_audit_log enable row level security;
revoke all on public.admin_users, public.admin_audit_log from anon, authenticated;

create or replace function public.is_global_admin()
returns boolean
language sql stable security definer set search_path = public, auth
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;
revoke all on function public.is_global_admin() from public;
grant execute on function public.is_global_admin() to authenticated;

create or replace function public.touch_game_session_activity()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  update public.game_sessions set last_activity_at = now() where id = new.session_id;
  return new;
end;
$$;

create trigger activity_log_touches_session
  after insert on public.activity_log
  for each row execute function public.touch_game_session_activity();

create or replace function public.admin_list_rooms()
returns jsonb
language plpgsql stable security definer set search_path = public, auth
as $$
declare
  v_rooms jsonb;
begin
  if not public.is_global_admin() then raise exception 'Akses admin diperlukan.'; end if;

  select coalesce(jsonb_agg(to_jsonb(room) order by room.created_at desc), '[]'::jsonb)
  into v_rooms
  from (
    select s.id, s.join_code, s.status, s.banker_plays, s.starting_balance,
           s.created_at, s.ended_at, s.delete_after, s.last_activity_at,
           (select count(*) from public.participants p
            where p.session_id = s.id and (not p.is_banker or s.banker_plays)) as player_count,
           (select count(*) from public.transactions t
            where t.session_id = s.id and t.status = 'pending') as pending_count
    from public.game_sessions s
  ) room;
  return v_rooms;
end;
$$;

create or replace function public.admin_end_room(p_session_id uuid)
returns void
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_join_code text;
  v_old_status text;
begin
  if not public.is_global_admin() then raise exception 'Akses admin diperlukan.'; end if;
  select join_code, status into v_join_code, v_old_status
  from public.game_sessions where id = p_session_id for update;
  if not found then raise exception 'Ruangan tidak ditemukan.'; end if;
  if v_old_status = 'ended' then raise exception 'Ruangan sudah berakhir.'; end if;

  update public.game_sessions set status = 'ended', ended_at = now(), delete_after = now() + interval '30 days'
  where id = p_session_id;
  insert into public.admin_audit_log(admin_user_id, action, session_id, join_code, details)
  values (auth.uid(), 'end_room', p_session_id, v_join_code,
          jsonb_build_object('previous_status', v_old_status, 'source', 'admin_panel'));
end;
$$;

create or replace function public.admin_delete_room(p_session_id uuid)
returns void
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_join_code text;
  v_status text;
begin
  if not public.is_global_admin() then raise exception 'Akses admin diperlukan.'; end if;
  select join_code, status into v_join_code, v_status
  from public.game_sessions where id = p_session_id for update;
  if not found then raise exception 'Ruangan tidak ditemukan.'; end if;

  insert into public.admin_audit_log(admin_user_id, action, session_id, join_code, details)
  values (auth.uid(), 'delete_room', p_session_id, v_join_code,
          jsonb_build_object('previous_status', v_status, 'source', 'admin_panel'));
  delete from public.game_sessions where id = p_session_id;
end;
$$;

create or replace function public.cleanup_expired_rooms()
returns integer
language plpgsql security definer set search_path = public
as $$
declare
  v_room record;
  v_deleted integer := 0;
begin
  for v_room in
    select id, join_code, status, last_activity_at
    from public.game_sessions
    where (status = 'ended' and delete_after is not null and delete_after <= now())
       or (status <> 'ended' and last_activity_at <= now() - interval '30 days')
    for update skip locked
  loop
    insert into public.admin_audit_log(admin_user_id, action, session_id, join_code, details)
    values (null, 'auto_cleanup', v_room.id, v_room.join_code,
            jsonb_build_object('previous_status', v_room.status, 'last_activity_at', v_room.last_activity_at));
    delete from public.game_sessions where id = v_room.id;
    v_deleted := v_deleted + 1;
  end loop;
  return v_deleted;
end;
$$;

revoke all on function public.admin_list_rooms() from public;
revoke all on function public.admin_end_room(uuid) from public;
revoke all on function public.admin_delete_room(uuid) from public;
revoke all on function public.cleanup_expired_rooms() from public, anon, authenticated;
grant execute on function public.admin_list_rooms() to authenticated;
grant execute on function public.admin_end_room(uuid) to authenticated;
grant execute on function public.admin_delete_room(uuid) to authenticated;
grant execute on function public.cleanup_expired_rooms() to service_role;
