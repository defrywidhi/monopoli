create extension if not exists pgcrypto;

create table public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  join_code text not null unique,
  status text not null default 'waiting' check (status in ('waiting', 'active', 'ended')),
  banker_user_id uuid not null references auth.users(id) on delete cascade,
  banker_plays boolean not null default false,
  starting_balance bigint not null default 150000 check (starting_balance >= 0),
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  delete_after timestamptz
);

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nickname text not null check (length(trim(nickname)) between 1 and 24),
  is_banker boolean not null default false,
  balance bigint not null default 150000,
  status text not null default 'active' check (status in ('active', 'bankrupt')),
  joined_at timestamptz not null default now(),
  unique (session_id, user_id)
);

create unique index participants_session_nickname_ci
  on public.participants (session_id, lower(nickname));

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions(id) on delete cascade,
  requester_id uuid not null references public.participants(id),
  recipient_id uuid references public.participants(id),
  amount bigint not null check (amount > 0),
  category text not null default 'Pembayaran',
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  decided_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  category text not null default 'Lainnya',
  owner_id uuid references public.participants(id),
  value bigint not null default 0 check (value >= 0),
  parent_asset_id uuid references public.assets(id) on delete set null,
  status text not null default 'Aktif',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.activity_log (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.game_sessions(id) on delete cascade,
  actor_user_id uuid references auth.users(id),
  participant_id uuid references public.participants(id),
  event_type text not null,
  description text not null,
  amount bigint,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index participants_session_idx on public.participants(session_id);
create index transactions_session_created_idx on public.transactions(session_id, created_at desc);
create index assets_session_idx on public.assets(session_id);
create index activity_log_session_created_idx on public.activity_log(session_id, created_at desc);

alter table public.game_sessions enable row level security;
alter table public.participants enable row level security;
alter table public.transactions enable row level security;
alter table public.assets enable row level security;
alter table public.activity_log enable row level security;

grant select on public.game_sessions, public.participants, public.transactions, public.assets, public.activity_log to authenticated;
revoke insert, update, delete on public.game_sessions, public.participants, public.transactions, public.assets, public.activity_log from anon, authenticated;

create or replace function public.is_session_member(p_session_id uuid)
returns boolean
language sql stable security definer set search_path = public, auth
as $$
  select exists (
    select 1 from public.participants
    where session_id = p_session_id and user_id = auth.uid()
  );
$$;
revoke all on function public.is_session_member(uuid) from public;
grant execute on function public.is_session_member(uuid) to authenticated;

create policy "session members can read session"
  on public.game_sessions for select to authenticated
  using (public.is_session_member(id));

create policy "session members can read participants"
  on public.participants for select to authenticated
  using (public.is_session_member(session_id));

create policy "session members can read transactions"
  on public.transactions for select to authenticated
  using (public.is_session_member(session_id));

create policy "session members can read assets"
  on public.assets for select to authenticated
  using (public.is_session_member(session_id));

create policy "session members can read activity"
  on public.activity_log for select to authenticated
  using (public.is_session_member(session_id));

create or replace function public.create_game_session(
  p_nickname text,
  p_banker_plays boolean default false,
  p_starting_balance bigint default 150000
) returns jsonb
language plpgsql security definer set search_path = public, auth, extensions
as $$
declare
  v_user_id uuid := auth.uid();
  v_session public.game_sessions;
  v_participant public.participants;
  v_code text;
begin
  if v_user_id is null then raise exception 'Silakan mulai sesi anonim terlebih dahulu.'; end if;
  if length(trim(p_nickname)) not between 1 and 24 then raise exception 'Nama harus berisi 1–24 karakter.'; end if;
  if p_starting_balance < 0 or p_starting_balance > 100000000 then raise exception 'Saldo awal tidak valid.'; end if;

  loop
    v_code := upper(substr(encode(gen_random_bytes(5), 'hex'), 1, 8));
    exit when not exists (select 1 from public.game_sessions where join_code = v_code);
  end loop;

  insert into public.game_sessions(join_code, banker_user_id, banker_plays, starting_balance)
  values (v_code, v_user_id, p_banker_plays, p_starting_balance)
  returning * into v_session;

  insert into public.participants(session_id, user_id, nickname, is_banker, balance)
  values (v_session.id, v_user_id, trim(p_nickname), true, case when p_banker_plays then p_starting_balance else 0 end)
  returning * into v_participant;

  insert into public.activity_log(session_id, actor_user_id, participant_id, event_type, description, details)
  values (v_session.id, v_user_id, v_participant.id, 'session_created', 'Sesi permainan dibuat',
          jsonb_build_object('starting_balance', p_starting_balance, 'banker_plays', p_banker_plays));

  return jsonb_build_object('session_id', v_session.id, 'join_code', v_code, 'participant_id', v_participant.id);
end;
$$;

create or replace function public.join_game_session(p_join_code text, p_nickname text)
returns jsonb
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_session public.game_sessions;
  v_participant public.participants;
begin
  if v_user_id is null then raise exception 'Silakan mulai sesi anonim terlebih dahulu.'; end if;
  if length(trim(p_nickname)) not between 1 and 24 then raise exception 'Nama harus berisi 1–24 karakter.'; end if;

  select * into v_session from public.game_sessions
  where join_code = upper(trim(p_join_code)) and status <> 'ended' for update;
  if not found then raise exception 'Kode sesi tidak ditemukan atau sesi sudah berakhir.'; end if;

  if exists (select 1 from public.participants where session_id = v_session.id and user_id = v_user_id) then
    select * into v_participant from public.participants where session_id = v_session.id and user_id = v_user_id;
    return jsonb_build_object('session_id', v_session.id, 'participant_id', v_participant.id, 'join_code', v_session.join_code);
  end if;

  if (select count(*) from public.participants where session_id = v_session.id and (not is_banker or v_session.banker_plays)) >= 6 then
    raise exception 'Sesi sudah mencapai batas 6 pemain.';
  end if;
  if exists (select 1 from public.participants where session_id = v_session.id and lower(nickname) = lower(trim(p_nickname))) then
    raise exception 'Nama panggilan sudah digunakan di sesi ini.';
  end if;

  insert into public.participants(session_id, user_id, nickname, balance)
  values (v_session.id, v_user_id, trim(p_nickname), v_session.starting_balance)
  returning * into v_participant;

  insert into public.activity_log(session_id, actor_user_id, participant_id, event_type, description)
  values (v_session.id, v_user_id, v_participant.id, 'player_joined', trim(p_nickname) || ' bergabung');

  update public.game_sessions set status = 'active' where id = v_session.id and status = 'waiting';
  return jsonb_build_object('session_id', v_session.id, 'participant_id', v_participant.id, 'join_code', v_session.join_code);
end;
$$;

create or replace function public.get_game_state(p_session_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if not exists (select 1 from public.participants where session_id = p_session_id and user_id = v_user_id) then
    raise exception 'Anda bukan peserta sesi ini.';
  end if;
  return jsonb_build_object(
    'session', (select to_jsonb(s) from public.game_sessions s where s.id = p_session_id),
    'participants', coalesce((select jsonb_agg(to_jsonb(p) order by p.joined_at) from public.participants p where p.session_id = p_session_id), '[]'::jsonb),
    'transactions', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at desc) from public.transactions t where t.session_id = p_session_id), '[]'::jsonb),
    'assets', coalesce((select jsonb_agg(to_jsonb(a) order by a.created_at desc) from public.assets a where a.session_id = p_session_id), '[]'::jsonb),
    'activity', coalesce((select jsonb_agg(to_jsonb(l) order by l.created_at desc) from public.activity_log l where l.session_id = p_session_id), '[]'::jsonb)
  );
end;
$$;

create or replace function public.request_payment(
  p_session_id uuid,
  p_recipient_id uuid,
  p_amount bigint,
  p_category text default 'Pembayaran',
  p_note text default ''
) returns uuid
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_sender public.participants;
  v_recipient public.participants;
  v_transaction_id uuid;
begin
  select * into v_sender from public.participants where session_id = p_session_id and user_id = auth.uid() for update;
  if not found or v_sender.is_banker and not exists (select 1 from public.game_sessions where id = p_session_id and banker_plays) then
    raise exception 'Peserta tidak ditemukan.';
  end if;
  select * into v_recipient from public.participants p
  where p.id = p_recipient_id and p.session_id = p_session_id and p.status = 'active'
    and (not p.is_banker or exists (select 1 from public.game_sessions s where s.id = p_session_id and s.banker_plays));
  if not found or v_recipient.id = v_sender.id then raise exception 'Penerima tidak valid.'; end if;
  if p_amount <= 0 or p_amount > 100000000 then raise exception 'Jumlah transaksi tidak valid.'; end if;
  if v_sender.status <> 'active' then raise exception 'Pemain tidak aktif.'; end if;

  insert into public.transactions(session_id, requester_id, recipient_id, amount, category, note)
  values (p_session_id, v_sender.id, v_recipient.id, p_amount, left(trim(p_category), 40), left(trim(p_note), 240))
  returning id into v_transaction_id;
  insert into public.activity_log(session_id, actor_user_id, participant_id, event_type, description, amount)
  values (p_session_id, auth.uid(), v_sender.id, 'transaction_requested', v_sender.nickname || ' mengajukan pembayaran kepada ' || v_recipient.nickname, p_amount);
  return v_transaction_id;
end;
$$;

create or replace function public.decide_transaction(p_transaction_id uuid, p_approve boolean, p_reason text default '')
returns void
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_tx public.transactions;
  v_session_id uuid;
  v_sender public.participants;
  v_recipient public.participants;
begin
  select session_id into v_session_id from public.transactions where id = p_transaction_id;
  if not exists (select 1 from public.game_sessions where id = v_session_id and banker_user_id = auth.uid() and status <> 'ended') then
    raise exception 'Hanya bankir sesi yang dapat memutuskan transaksi.';
  end if;
  select * into v_tx from public.transactions where id = p_transaction_id for update;
  if v_tx.status <> 'pending' then raise exception 'Transaksi ini sudah diputuskan.'; end if;

  select * into v_sender from public.participants where id = v_tx.requester_id for update;
  select * into v_recipient from public.participants where id = v_tx.recipient_id for update;
  if p_approve and v_sender.balance < v_tx.amount then raise exception 'Saldo pemain tidak cukup.'; end if;

  if p_approve then
    update public.participants set balance = balance - v_tx.amount where id = v_sender.id;
    update public.participants set balance = balance + v_tx.amount where id = v_recipient.id;
  end if;
  update public.transactions set status = case when p_approve then 'approved' else 'rejected' end,
      decided_by = auth.uid(), decided_at = now(), note = case when p_reason <> '' then note || E'\nAlasan: ' || left(p_reason, 240) else note end
  where id = p_transaction_id;
  insert into public.activity_log(session_id, actor_user_id, participant_id, event_type, description, amount, details)
  values (v_tx.session_id, auth.uid(), v_sender.id, case when p_approve then 'transaction_approved' else 'transaction_rejected' end,
          case when p_approve then 'Bankir menyetujui transaksi' else 'Bankir menolak transaksi' end, v_tx.amount,
          jsonb_build_object('sender', v_sender.nickname, 'recipient', v_recipient.nickname,
                             'sender_balance_before', v_sender.balance,
                             'sender_balance_after', case when p_approve then v_sender.balance - v_tx.amount else v_sender.balance end,
                             'recipient_balance_before', v_recipient.balance,
                             'recipient_balance_after', case when p_approve then v_recipient.balance + v_tx.amount else v_recipient.balance end,
                             'reason', p_reason));
end;
$$;

create or replace function public.banker_cash_entry(
  p_session_id uuid,
  p_participant_id uuid,
  p_amount bigint,
  p_category text,
  p_note text default ''
) returns void
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_player public.participants;
begin
  if not exists (select 1 from public.game_sessions where id = p_session_id and banker_user_id = auth.uid() and status <> 'ended') then
    raise exception 'Hanya bankir sesi yang dapat mencatat transaksi.';
  end if;
  if p_amount = 0 or abs(p_amount) > 100000000 then raise exception 'Jumlah transaksi tidak valid.'; end if;
  select * into v_player from public.participants where id = p_participant_id and session_id = p_session_id for update;
  if not found then raise exception 'Pemain tidak ditemukan.'; end if;
  if v_player.balance + p_amount < 0 then raise exception 'Saldo tidak boleh kurang dari nol; catat lelang aset atau kebangkrutan secara terpisah.'; end if;
  update public.participants set balance = balance + p_amount where id = p_participant_id;
  insert into public.activity_log(session_id, actor_user_id, participant_id, event_type, description, amount, details)
  values (p_session_id, auth.uid(), p_participant_id, 'cash_entry', left(trim(p_category) || ': ' || trim(p_note), 280), p_amount,
          jsonb_build_object('balance_before', v_player.balance, 'balance_after', v_player.balance + p_amount,
                             'category', p_category, 'reason', p_note));
end;
$$;

create or replace function public.save_asset(
  p_session_id uuid,
  p_name text,
  p_category text,
  p_owner_id uuid,
  p_value bigint,
  p_parent_asset_id uuid default null,
  p_status text default 'Aktif'
) returns uuid
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_asset_id uuid;
begin
  if not exists (select 1 from public.game_sessions where id = p_session_id and banker_user_id = auth.uid() and status <> 'ended') then
    raise exception 'Hanya bankir sesi yang dapat mencatat aset.';
  end if;
  if length(trim(p_name)) not between 1 and 80 or length(trim(p_category)) not between 1 and 40
     or length(trim(p_status)) not between 1 and 40 or p_value < 0 then raise exception 'Data aset tidak valid.'; end if;
  if p_owner_id is not null and not exists (
    select 1 from public.participants p join public.game_sessions s on s.id = p.session_id
    where p.id = p_owner_id and p.session_id = p_session_id and p.status = 'active'
      and (not p.is_banker or s.banker_plays)
  ) then raise exception 'Pemilik aset tidak valid.'; end if;
  if p_parent_asset_id is not null and not exists (
    select 1 from public.assets where id = p_parent_asset_id and session_id = p_session_id
  ) then raise exception 'Properti terkait tidak valid.'; end if;
  insert into public.assets(session_id, name, category, owner_id, value, parent_asset_id, status)
  values (p_session_id, trim(p_name), left(trim(p_category), 40), p_owner_id, p_value, p_parent_asset_id, left(trim(p_status), 40))
  returning id into v_asset_id;
  insert into public.activity_log(session_id, actor_user_id, participant_id, event_type, description, amount, details)
  values (p_session_id, auth.uid(), p_owner_id, 'asset_recorded', 'Aset dicatat: ' || trim(p_name), p_value,
          jsonb_build_object('category', p_category, 'status', p_status));
  return v_asset_id;
end;
$$;

create or replace function public.change_asset_record(
  p_asset_id uuid,
  p_owner_id uuid,
  p_value bigint,
  p_status text default 'Aktif'
) returns void
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_asset public.assets;
begin
  select * into v_asset from public.assets where id = p_asset_id for update;
  if not found or not exists (
    select 1 from public.game_sessions where id = v_asset.session_id and banker_user_id = auth.uid() and status <> 'ended'
  ) then raise exception 'Aset tidak ditemukan atau Anda bukan bankir sesi.'; end if;
  if p_value < 0 or length(trim(p_status)) not between 1 and 40 then raise exception 'Nilai atau status aset tidak valid.'; end if;
  if p_owner_id is not null and not exists (
    select 1 from public.participants p join public.game_sessions s on s.id = p.session_id
    where p.id = p_owner_id and p.session_id = v_asset.session_id and p.status = 'active'
      and (not p.is_banker or s.banker_plays)
  ) then raise exception 'Pemilik aset tidak valid.'; end if;

  update public.assets set owner_id = p_owner_id, value = p_value, status = trim(p_status), updated_at = now() where id = p_asset_id;
  insert into public.activity_log(session_id, actor_user_id, participant_id, event_type, description, amount, details)
  values (v_asset.session_id, auth.uid(), p_owner_id, 'asset_updated', 'Aset diperbarui: ' || v_asset.name, p_value,
          jsonb_build_object('previous_owner_id', v_asset.owner_id, 'owner_id', p_owner_id,
                             'previous_value', v_asset.value, 'value', p_value,
                             'previous_status', v_asset.status, 'status', p_status));
end;
$$;

create or replace function public.mark_player_bankrupt(p_session_id uuid, p_participant_id uuid, p_reason text default '')
returns void
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_player public.participants;
begin
  if not exists (select 1 from public.game_sessions where id = p_session_id and banker_user_id = auth.uid() and status <> 'ended') then
    raise exception 'Hanya bankir sesi yang dapat mencatat kebangkrutan.';
  end if;
  select * into v_player from public.participants where id = p_participant_id and session_id = p_session_id for update;
  if not found or v_player.status <> 'active' then raise exception 'Pemain aktif tidak ditemukan.'; end if;
  update public.participants set status = 'bankrupt' where id = p_participant_id;
  insert into public.activity_log(session_id, actor_user_id, participant_id, event_type, description, details)
  values (p_session_id, auth.uid(), p_participant_id, 'player_bankrupt', v_player.nickname || ' dinyatakan bangkrut',
          jsonb_build_object('reason', left(trim(p_reason), 240)));
end;
$$;

create or replace function public.end_game_session(p_session_id uuid)
returns jsonb
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_winner_nick text;
  v_winner_count integer := 0;
  v_active_count integer := 0;
  v_broke boolean;
  v_result jsonb;
begin
  if not exists (select 1 from public.game_sessions where id = p_session_id and banker_user_id = auth.uid() and status <> 'ended') then
    raise exception 'Hanya bankir sesi yang dapat mengakhiri permainan.';
  end if;
  select exists(
    select 1 from public.participants p
    where p.session_id = p_session_id and p.status = 'bankrupt'
      and (not p.is_banker or exists (select 1 from public.game_sessions s where s.id = p_session_id and s.banker_plays))
  ) into v_broke;

  with eligible as (
    select p.id, p.nickname, p.balance + coalesce(sum(a.value), 0) as total_wealth
    from public.participants p
    join public.game_sessions s on s.id = p.session_id
    left join public.assets a on a.owner_id = p.id
    where p.session_id = p_session_id and p.status = 'active'
      and (not p.is_banker or s.banker_plays)
    group by p.id
  )
  select count(*) into v_active_count from eligible;

  if v_broke and v_active_count = 1 then
    with eligible as (
      select p.nickname, p.balance + coalesce(sum(a.value), 0) as total_wealth
      from public.participants p
      join public.game_sessions s on s.id = p.session_id
      left join public.assets a on a.owner_id = p.id
      where p.session_id = p_session_id and p.status = 'active'
        and (not p.is_banker or s.banker_plays)
      group by p.id
    )
    select nickname into v_winner_nick from eligible limit 1;
    v_winner_count := 1;
  elsif not v_broke then
    with eligible as (
      select p.nickname, p.balance + coalesce(sum(a.value), 0) as total_wealth
      from public.participants p
      join public.game_sessions s on s.id = p.session_id
      left join public.assets a on a.owner_id = p.id
      where p.session_id = p_session_id and p.status = 'active'
        and (not p.is_banker or s.banker_plays)
      group by p.id
    ), ranked as (
      select nickname, total_wealth, rank() over (order by total_wealth desc) as wealth_rank
      from eligible
    )
    select max(nickname) filter (where wealth_rank = 1), count(*) filter (where wealth_rank = 1)
    into v_winner_nick, v_winner_count from ranked;
  end if;

  v_result := jsonb_build_object('winner', case when v_winner_count = 1 then v_winner_nick else null end,
                                 'is_tie', coalesce(v_winner_count > 1, false),
                                 'game_continues', v_broke and v_active_count > 1,
                                 'bankruptcy_ended', v_broke);
  update public.game_sessions set status = 'ended', ended_at = now(), delete_after = now() + interval '30 days' where id = p_session_id;
  insert into public.activity_log(session_id, actor_user_id, event_type, description, details)
  values (p_session_id, auth.uid(), 'session_ended', 'Sesi diakhiri', v_result);
  return v_result;
end;
$$;

revoke all on function public.create_game_session(text, boolean, bigint) from public;
revoke all on function public.join_game_session(text, text) from public;
revoke all on function public.get_game_state(uuid) from public;
revoke all on function public.request_payment(uuid, uuid, bigint, text, text) from public;
revoke all on function public.decide_transaction(uuid, boolean, text) from public;
revoke all on function public.banker_cash_entry(uuid, uuid, bigint, text, text) from public;
revoke all on function public.save_asset(uuid, text, text, uuid, bigint, uuid, text) from public;
revoke all on function public.change_asset_record(uuid, uuid, bigint, text) from public;
revoke all on function public.mark_player_bankrupt(uuid, uuid, text) from public;
revoke all on function public.end_game_session(uuid) from public;
grant execute on function public.create_game_session(text, boolean, bigint) to authenticated;
grant execute on function public.join_game_session(text, text) to authenticated;
grant execute on function public.get_game_state(uuid) to authenticated;
grant execute on function public.request_payment(uuid, uuid, bigint, text, text) to authenticated;
grant execute on function public.decide_transaction(uuid, boolean, text) to authenticated;
grant execute on function public.banker_cash_entry(uuid, uuid, bigint, text, text) to authenticated;
grant execute on function public.save_asset(uuid, text, text, uuid, bigint, uuid, text) to authenticated;
grant execute on function public.change_asset_record(uuid, uuid, bigint, text) to authenticated;
grant execute on function public.mark_player_bankrupt(uuid, uuid, text) to authenticated;
grant execute on function public.end_game_session(uuid) to authenticated;

do $$
begin
  alter publication supabase_realtime add table public.game_sessions;
  alter publication supabase_realtime add table public.participants;
  alter publication supabase_realtime add table public.transactions;
  alter publication supabase_realtime add table public.assets;
exception when duplicate_object then null;
end;
$$;
