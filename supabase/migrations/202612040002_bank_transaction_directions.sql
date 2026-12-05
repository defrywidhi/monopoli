alter table public.transactions
  add column if not exists direction text not null default 'player_to_player'
  check (direction in ('player_to_player', 'player_to_bank', 'bank_to_player'));

create or replace function public.request_game_transaction(
  p_session_id uuid,
  p_direction text,
  p_recipient_id uuid,
  p_amount bigint,
  p_category text default 'Pembayaran',
  p_note text default ''
) returns uuid
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_requester public.participants;
  v_recipient public.participants;
  v_recipient_name text := 'Bank';
  v_destination_name text;
  v_transaction_id uuid;
begin
  if p_direction not in ('player_to_player', 'player_to_bank', 'bank_to_player') then
    raise exception 'Arah transaksi tidak valid.';
  end if;
  if p_amount <= 0 or p_amount > 100000000 then raise exception 'Jumlah transaksi tidak valid.'; end if;
  if length(trim(coalesce(p_category, ''))) not between 1 and 40 then raise exception 'Kategori transaksi wajib diisi.'; end if;

  select * into v_requester from public.participants
  where session_id = p_session_id and user_id = v_user_id for update;
  if not found or v_requester.status <> 'active'
    or (v_requester.is_banker and not exists (
      select 1 from public.game_sessions where id = p_session_id and banker_plays
    )) then
    raise exception 'Peserta aktif tidak ditemukan.';
  end if;

  if p_direction = 'player_to_player' then
    select * into v_recipient from public.participants p
    where p.id = p_recipient_id and p.session_id = p_session_id and p.status = 'active'
      and p.id <> v_requester.id
      and (not p.is_banker or exists (
        select 1 from public.game_sessions s where s.id = p_session_id and s.banker_plays
      ));
    if not found then raise exception 'Penerima tidak valid.'; end if;
    v_recipient_name := v_recipient.nickname;
  elsif p_recipient_id is not null then
    raise exception 'Transaksi dengan bank tidak memerlukan penerima pemain.';
  end if;

  v_destination_name := case p_direction
    when 'player_to_player' then v_recipient_name
    when 'player_to_bank' then 'Bank'
    else v_requester.nickname
  end;

  insert into public.transactions(session_id, requester_id, recipient_id, direction, amount, category, note)
  values (p_session_id, v_requester.id,
          case when p_direction = 'player_to_player' then v_recipient.id else null end,
          p_direction, p_amount, left(trim(p_category), 40), left(trim(coalesce(p_note, '')), 240))
  returning id into v_transaction_id;

  insert into public.activity_log(session_id, actor_user_id, participant_id, event_type, description, amount, details)
  values (p_session_id, v_user_id, v_requester.id, 'transaction_requested',
          case p_direction
            when 'player_to_player' then v_requester.nickname || ' mengajukan pembayaran kepada ' || v_destination_name
            when 'player_to_bank' then v_requester.nickname || ' mengajukan pembayaran ke Bank'
            else v_requester.nickname || ' mengajukan penerimaan uang dari Bank'
          end,
          p_amount, jsonb_build_object('direction', p_direction, 'category', p_category, 'note', p_note));
  return v_transaction_id;
end;
$$;

create or replace function public.decide_transaction(p_transaction_id uuid, p_approve boolean, p_reason text default '')
returns void
language plpgsql security definer set search_path = public, auth
as $$
declare
  v_tx public.transactions;
  v_requester public.participants;
  v_recipient public.participants;
  v_session_id uuid;
  v_from_name text;
  v_to_name text;
  v_requester_after bigint;
  v_recipient_after bigint;
begin
  select session_id into v_session_id from public.transactions where id = p_transaction_id;
  if not found or not exists (
    select 1 from public.game_sessions where id = v_session_id and banker_user_id = auth.uid() and status <> 'ended'
  ) then raise exception 'Hanya bankir sesi yang dapat memutuskan transaksi.'; end if;

  select * into v_tx from public.transactions where id = p_transaction_id for update;
  if v_tx.status <> 'pending' then raise exception 'Transaksi ini sudah diputuskan.'; end if;
  select * into v_requester from public.participants where id = v_tx.requester_id for update;
  if not found then raise exception 'Pemain tidak ditemukan.'; end if;

  if v_tx.direction = 'player_to_player' then
    select * into v_recipient from public.participants where id = v_tx.recipient_id for update;
    if not found then raise exception 'Penerima tidak ditemukan.'; end if;
  end if;

  if p_approve and v_tx.direction in ('player_to_player', 'player_to_bank')
    and v_requester.balance < v_tx.amount then
    raise exception 'Saldo pemain tidak cukup.';
  end if;

  v_requester_after := v_requester.balance;
  v_recipient_after := case when v_tx.direction = 'player_to_player' then v_recipient.balance else null end;
  if p_approve then
    if v_tx.direction in ('player_to_player', 'player_to_bank') then
      v_requester_after := v_requester.balance - v_tx.amount;
      update public.participants set balance = v_requester_after where id = v_requester.id;
    elsif v_tx.direction = 'bank_to_player' then
      v_requester_after := v_requester.balance + v_tx.amount;
      update public.participants set balance = v_requester_after where id = v_requester.id;
    end if;
    if v_tx.direction = 'player_to_player' then
      v_recipient_after := v_recipient.balance + v_tx.amount;
      update public.participants set balance = v_recipient_after where id = v_recipient.id;
    end if;
  end if;

  v_from_name := case when v_tx.direction = 'bank_to_player' then 'Bank' else v_requester.nickname end;
  v_to_name := case
    when v_tx.direction = 'player_to_player' then v_recipient.nickname
    when v_tx.direction = 'player_to_bank' then 'Bank'
    else v_requester.nickname
  end;

  update public.transactions set status = case when p_approve then 'approved' else 'rejected' end,
      decided_by = auth.uid(), decided_at = now(),
      note = case when coalesce(p_reason, '') <> '' then note || E'\nAlasan: ' || left(p_reason, 240) else note end
  where id = p_transaction_id;

  insert into public.activity_log(session_id, actor_user_id, participant_id, event_type, description, amount, details)
  values (v_tx.session_id, auth.uid(), v_requester.id,
          case when p_approve then 'transaction_approved' else 'transaction_rejected' end,
          case when p_approve then 'Bankir menyetujui: ' || v_from_name || ' → ' || v_to_name
               else 'Bankir menolak transaksi: ' || v_from_name || ' → ' || v_to_name end,
          v_tx.amount,
          jsonb_build_object('direction', v_tx.direction, 'category', v_tx.category,
                             'from', v_from_name, 'to', v_to_name,
                             'requester_balance_before', v_requester.balance,
                             'requester_balance_after', v_requester_after,
                             'recipient_balance_before', case when v_tx.direction = 'player_to_player' then v_recipient.balance else null end,
                             'recipient_balance_after', v_recipient_after,
                             'reason', p_reason));
end;
$$;

revoke all on function public.request_game_transaction(uuid, text, uuid, bigint, text, text) from public;
grant execute on function public.request_game_transaction(uuid, text, uuid, bigint, text, text) to authenticated;
