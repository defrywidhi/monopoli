"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { ActionDialog, type ActionDialogConfig } from "@/components/ActionDialog";

type Participant = { id: string; nickname: string; balance: number; status: string; is_banker: boolean };
type Transaction = { id: string; requester_id: string; recipient_id: string | null; direction: "player_to_player" | "player_to_bank" | "bank_to_player"; amount: number; category: string; note: string; status: string; created_at: string };
type Asset = { id: string; name: string; category: string; owner_id: string | null; value: number; status: string };
type Activity = { id: number; description: string; created_at: string; amount: number | null; event_type: string; details: Record<string, unknown> };
type GameState = { session: { id: string; join_code: string; status: string; starting_balance: number; banker_plays: boolean; ended_at: string | null }; participants: Participant[]; transactions: Transaction[]; assets: Asset[]; activity: Activity[] };
type JoinResult = { session_id: string; participant_id: string; join_code: string };

const money = (amount: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);
const formatMoneyInput = (value: string) => {
  const digits = value.replace(/\D/g, "");
  return digits ? new Intl.NumberFormat("id-ID").format(Number(digits)) : "";
};
const numericInputValue = (value: string) => value.replace(/\D/g, "");
const errorText = (error: unknown) => error instanceof Error ? error.message : "Terjadi kesalahan. Coba lagi.";

async function ensureGuestSession() {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Konfigurasi Supabase belum diisi. Salin .env.example ke .env.local dan masukkan URL serta anon key proyek Supabase.");
  const { data: { session } } = await supabase.auth.getSession();
  if (session) return supabase;
  const { error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return supabase;
}

export default function Home() {
  const [screen, setScreen] = useState<"home" | "game">("home");
  const [nickname, setNickname] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [startingBalance, setStartingBalance] = useState("150000");
  const [bankerPlays, setBankerPlays] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [participantId, setParticipantId] = useState("");
  const [game, setGame] = useState<GameState | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const refreshGame = useCallback(async (id = sessionId) => {
    const supabase = getSupabase();
    if (!supabase || !id) return;
    const { data, error: rpcError } = await supabase.rpc("get_game_state", { p_session_id: id });
    if (rpcError) { setError(rpcError.message); return; }
    setGame(data as GameState);
  }, [sessionId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const savedSession = sessionStorage.getItem("monopoli-session");
      const savedParticipant = sessionStorage.getItem("monopoli-participant");
      if (savedSession && savedParticipant) {
        setSessionId(savedSession);
        setParticipantId(savedParticipant);
        setScreen("game");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!sessionId || screen !== "game") return;
    const timer = window.setTimeout(() => void refreshGame(sessionId), 0);
    return () => window.clearTimeout(timer);
  }, [screen, sessionId, refreshGame]);

  useEffect(() => {
    if (!sessionId) return;
    const supabase = getSupabase();
    if (!supabase) return;
    const channel = supabase.channel(`game-${sessionId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "game_sessions", filter: `id=eq.${sessionId}` }, () => void refreshGame())
            .on("postgres_changes", { event: "*", schema: "public", table: "participants", filter: `session_id=eq.${sessionId}` }, () => void refreshGame())
      .on("postgres_changes", { event: "*", schema: "public", table: "transactions", filter: `session_id=eq.${sessionId}` }, () => void refreshGame())
      .on("postgres_changes", { event: "*", schema: "public", table: "assets", filter: `session_id=eq.${sessionId}` }, () => void refreshGame())
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [sessionId, refreshGame]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true); setError(""); setNotice("");
    try { await action(); } catch (e) { setError(errorText(e)); }
    finally { setBusy(false); }
  };

  const enterGame = (result: JoinResult) => {
    setSessionId(result.session_id);
    setParticipantId(result.participant_id);
    sessionStorage.setItem("monopoli-session", result.session_id);
    sessionStorage.setItem("monopoli-participant", result.participant_id);
    setScreen("game");
  };

  const createGame = () => run(async () => {
    if (!nickname.trim()) throw new Error("Masukkan nama panggilan bankir.");
    const supabase = await ensureGuestSession();
    const { data, error: rpcError } = await supabase.rpc("create_game_session", {
      p_nickname: nickname.trim(), p_banker_plays: bankerPlays, p_starting_balance: Number(startingBalance),
    });
    if (rpcError) throw rpcError;
    const result = data as JoinResult;
    setNotice(`Sesi dibuat. Bagikan kode ${result.join_code} kepada pemain.`);
    enterGame(result);
  });

  const joinGame = () => run(async () => {
    if (!nickname.trim() || !joinCode.trim()) throw new Error("Masukkan kode sesi dan nama panggilan.");
    const supabase = await ensureGuestSession();
    const { data, error: rpcError } = await supabase.rpc("join_game_session", { p_join_code: joinCode.trim(), p_nickname: nickname.trim() });
    if (rpcError) throw rpcError;
    enterGame(data as JoinResult);
  });

  if (screen === "game" && sessionId) {
    return <GameRoom game={game} sessionId={sessionId} participantId={participantId} busy={busy} error={error} notice={notice} run={run} refresh={refreshGame} onLeave={() => {
      sessionStorage.removeItem("monopoli-session"); sessionStorage.removeItem("monopoli-participant");
      setScreen("home"); setGame(null); setSessionId(""); setParticipantId(""); setError("");
    }} />;
  }

  return (
    <main className="landing">
      <header className="topbar"><a className="brand" href="#"><span className="brand-mark">M</span><span>monopoli<span className="brand-light">bank</span></span></a><span className="top-pill"><i /> Gratis untuk mulai</span></header>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span>✦</span> BANKIR DIGITAL UNTUK MALAM PERMAINAN</div>
          <h1>Fokus ke strategi.<br /><em>Bukan uang kertas.</em></h1>
          <p>Saldo semua pemain, transaksi tercatat, bankir tetap pegang kendali. Mulai permainan tanpa perlu membagikan uang satu per satu.</p>
          <div className="hero-points"><span><b>✓</b> Tanpa akun</span><span><b>✓</b> Riwayat transparan</span><span><b>✓</b> Sinkron antarponsel</span></div>
          <div className="board-art" aria-hidden="true"><div className="board-orbit orbit-one" /><div className="board-orbit orbit-two" /><div className="board-center"><span>MONOPOLY</span><b>♟</b><small>BANK DIGITAL</small></div><div className="floating-card card-one"><span className="card-dot green" /> SALDO PEMAIN <strong>Rp 150.000</strong></div><div className="floating-card card-two"><span className="card-dot gold" /> TRANSAKSI <strong>✓ Disetujui</strong></div><div className="sparkle sparkle-one">✦</div><div className="sparkle sparkle-two">✧</div></div>
        </div>
        <section className="entry-card" aria-label="Buat atau gabung sesi">
          <div className="card-kicker">MULAI MAIN</div><h2>Siapkan meja permainan</h2><p className="card-description">Buat sesi baru sebagai bankir, atau gabung ke sesi teman.</p>
          <label className="field-label" htmlFor="nickname">Nama panggilan</label><input id="nickname" value={nickname} onChange={e => setNickname(e.target.value)} maxLength={24} placeholder="Contoh: Alex" autoComplete="nickname" />
          <div className="entry-divider"><span>BUAT SESI BARU</span></div>
          <label className="field-label" htmlFor="balance">Uang awal per pemain</label><div className="input-affix"><span>Rp</span><input id="balance" inputMode="numeric" type="text" value={formatMoneyInput(startingBalance)} onChange={e => setStartingBalance(numericInputValue(e.target.value))} /></div>
          <label className="check-row"><input type="checkbox" checked={bankerPlays} onChange={e => setBankerPlays(e.target.checked)} /><span className="fake-check" /><span>Bankir ikut bermain</span></label>
          <button className="button button-primary full" disabled={busy} onClick={createGame}>{busy ? "Menyiapkan sesi…" : "Buat sesi permainan"}<span>→</span></button>
          <div className="entry-divider join-divider"><span>ATAU GABUNG SESI</span></div>
          <div className="join-fields"><input aria-label="Kode sesi" value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())} maxLength={8} placeholder="KODE SESI" /><button className="button button-outline" disabled={busy} onClick={joinGame}>Gabung</button></div>
          <p className="card-footnote">Dengan bergabung, nama panggilanmu terlihat oleh peserta sesi.</p>
          {error && <div className="alert alert-error">{error}</div>}
        </section>
      </section>
      <footer className="landing-footer"><span>MONOPOLI BANK</span><span>Dibuat untuk permainan yang lebih seru bersama.</span><span><a className="admin-entry-link" href="/admin">Admin</a> · © 2026</span></footer>
    </main>
  );
}

function GameRoom({ game, sessionId, participantId, busy, error, notice, run, refresh, onLeave }: {
  game: GameState | null; sessionId: string; participantId: string; busy: boolean; error: string; notice: string;
  run: (action: () => Promise<void>) => Promise<void>; refresh: () => Promise<void>; onLeave: () => void;
}) {
  const supabase = getSupabase();
  const [recipient, setRecipient] = useState("");
  const [direction, setDirection] = useState<Transaction["direction"]>("player_to_player");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Pembayaran");
  const [note, setNote] = useState("");
  const [assetName, setAssetName] = useState("");
  const [assetCategory, setAssetCategory] = useState("Properti");
  const [assetParentId, setAssetParentId] = useState("");
  const [assetValue, setAssetValue] = useState("");
  const [assetOwner, setAssetOwner] = useState("");
  const [tab, setTab] = useState<"bank" | "assets" | "history">("bank");
  const [resultNotice, setResultNotice] = useState("");
  const [dialog, setDialog] = useState<ActionDialogConfig | null>(null);

  const me = game?.participants.find(p => p.id === participantId);
  const isBanker = Boolean(me?.is_banker);
  const bankerIsPlaying = isBanker && game?.session.banker_plays === true;
  const sessionEnded = game?.session.status === "ended";
  const players = useMemo(() => game?.participants.filter(p => !p.is_banker || game.session.banker_plays) ?? [], [game]);
  const assetsByOwner = useMemo(() => {
    if (!game) return [];
    const groups = [
      ...players.map(player => ({ ownerId: player.id, ownerName: player.nickname, items: game.assets.filter(asset => asset.owner_id === player.id) })),
      { ownerId: "bank", ownerName: "Bank / belum dimiliki", items: game.assets.filter(asset => !asset.owner_id) },
    ];
    return groups.filter(group => group.items.length > 0);
  }, [game, players]);
  const playerName = (id: string | null) => game?.participants.find(p => p.id === id)?.nickname ?? "Bank";
  const cash = async (playerId: string, signedAmount: number, label: string, reason = "") => {
    if (!supabase) throw new Error("Supabase belum terkonfigurasi.");
    const { error: rpcError } = await supabase.rpc("banker_cash_entry", { p_session_id: sessionId, p_participant_id: playerId, p_amount: signedAmount, p_category: label, p_note: reason });
    if (rpcError) throw rpcError;
    await refresh();
  };
  const openCashAdjustment = (player: Participant, sign: 1 | -1) => setDialog({
    title: sign > 0 ? `Tambah saldo — ${player.nickname}` : `Kurangi saldo — ${player.nickname}`,
    description: "Perubahan saldo akan masuk ke riwayat sesi.",
    confirmLabel: sign > 0 ? "Tambah saldo" : "Catat pembayaran",
    fields: [{ name: "amount", label: "Jumlah (Rp)", type: "currency", min: 1, required: true, placeholder: "0" }],
    onConfirm: async values => {
      await cash(player.id, Number(numericInputValue(values.amount)) * sign, sign > 0 ? "Penerimaan manual" : "Pembayaran manual");
    },
  });
  const openCorrection = (player: Participant) => setDialog({
    title: `Koreksi saldo — ${player.nickname}`,
    description: "Nilai positif menambah saldo, nilai negatif menguranginya. Alasan wajib dicatat.",
    confirmLabel: "Simpan koreksi",
    fields: [
      { name: "amount", label: "Perubahan saldo", type: "number", required: true, placeholder: "Contoh: -5000 atau 5000", step: 1 },
      { name: "reason", label: "Alasan koreksi", type: "textarea", required: true, maxLength: 240, placeholder: "Jelaskan alasan perubahan saldo" },
    ],
    onConfirm: async values => {
      const amount = Number(values.amount);
      if (!Number.isFinite(amount) || amount === 0) throw new Error("Perubahan saldo harus berupa angka selain nol.");
      await cash(player.id, amount, "Koreksi saldo", values.reason.trim());
    },
  });
  const markBankrupt = (player: Participant) => setDialog({
    title: `Tandai ${player.nickname} bangkrut?`,
    description: "Pemain tidak lagi dihitung sebagai peserta aktif. Catatan ini akan masuk ke riwayat.",
    confirmLabel: "Tandai bangkrut",
    danger: true,
    fields: [{ name: "reason", label: "Alasan", type: "textarea", required: true, maxLength: 240, placeholder: "Contoh: hasil lelang aset masih belum menutup utang" }],
    onConfirm: async values => {
      if (!supabase) throw new Error("Supabase belum terkonfigurasi.");
      const { error: rpcError } = await supabase.rpc("mark_player_bankrupt", { p_session_id: sessionId, p_participant_id: player.id, p_reason: values.reason.trim() });
      if (rpcError) throw rpcError;
      await refresh();
    },
  });
  const updateAsset = (asset: Asset) => setDialog({
    title: `Ubah aset — ${asset.name}`,
    description: "Pemilik, nilai, dan status baru akan tercatat di riwayat.",
    confirmLabel: "Simpan perubahan",
    fields: [
      { name: "owner", label: "Pemilik", type: "select", initialValue: asset.owner_id ?? "", options: [{ label: "Bank / belum dimiliki", value: "" }, ...players.map(player => ({ label: player.nickname, value: player.id }))] },
      { name: "value", label: "Nilai aset (Rp)", type: "currency", min: 0, required: true, initialValue: String(asset.value) },
      { name: "status", label: "Status", type: "text", required: true, maxLength: 40, initialValue: asset.status },
    ],
    onConfirm: async values => {
      if (!supabase) throw new Error("Supabase belum terkonfigurasi.");
      const { error: rpcError } = await supabase.rpc("change_asset_record", {
        p_asset_id: asset.id, p_owner_id: values.owner || null, p_value: Number(numericInputValue(values.value)), p_status: values.status.trim(),
      });
      if (rpcError) throw rpcError;
      await refresh();
    },
  });
  const endGame = () => setDialog({
    title: "Akhiri sesi permainan?",
    description: "Sesi tidak bisa dilanjutkan setelah diakhiri. Hasil akan dihitung dari saldo dan aset yang tercatat.",
    confirmLabel: "Akhiri sesi",
    danger: true,
    onConfirm: async () => {
      if (!supabase) throw new Error("Supabase belum terkonfigurasi.");
      const { data, error: rpcError } = await supabase.rpc("end_game_session", { p_session_id: sessionId });
      if (rpcError) throw rpcError;
      await refresh();
      setResultNotice(data?.is_tie ? "Sesi selesai — hasil seri." : `Sesi selesai — pemenang: ${data?.winner ?? "belum ditentukan"}.`);
    },
  });

  if (!game) return <main className="game-shell"><div className="loading-card"><span className="spinner" /><h2>Menghubungkan ke meja…</h2><p>Memuat saldo dan sesi permainan.</p>{error && <div className="alert alert-error">{error}<button onClick={() => void refresh()}>Coba lagi</button></div>}<button className="text-button" onClick={onLeave}>Kembali</button></div></main>;

  return <main className="game-shell">
    <header className="game-topbar"><a className="brand brand-inverse" href="#"><span className="brand-mark">M</span><span>monopoli<span className="brand-light">bank</span></span></a><div className="session-meta"><span className="live-dot" /> {game.session.status === "ended" ? "Sesi selesai" : "Sesi aktif"}<span className="code-chip">{game.session.join_code}</span></div><button className="icon-button" onClick={onLeave} aria-label="Keluar dari sesi">Keluar</button></header>
    <div className="game-content">
      <div className="welcome-row"><div><span className="eyebrow">MEJA PERMAINAN</span><h1>Hai, {me?.nickname ?? "pemain"} <span>✦</span></h1><p>{isBanker ? "Kamu bankir untuk sesi ini." : "Semoga beruntung di papan permainan."} Bagikan kode <b>{game.session.join_code}</b> untuk mengundang pemain.</p></div><button className="button button-outline refresh-button" onClick={() => void refresh()}>↻ Segarkan</button></div>
      {(error || notice) && <div className={`alert ${error ? "alert-error" : "alert-success"}`}>{error || notice}</div>}
      {sessionEnded && <section className="session-result-card" aria-live="polite"><span className="session-result-icon">✓</span><div><span className="eyebrow">SESI SELESAI</span><h2>{resultNotice || (game.activity.find(item => item.event_type === "session_ended")?.details.is_tie ? "Permainan berakhir seri" : game.activity.find(item => item.event_type === "session_ended")?.details.winner ? `Pemenang: ${String(game.activity.find(item => item.event_type === "session_ended")?.details.winner)}` : "Permainan telah diakhiri")}</h2><p>Transaksi dan perubahan saldo sudah ditutup. Riwayat serta ringkasan tetap bisa dilihat.</p></div><button className="button button-outline" onClick={() => setTab("history")}>Lihat riwayat</button></section>}
      <div className="game-grid">
        {isBanker && !game.session.banker_plays ? <section className="balance-card bank-only-card"><div className="balance-top"><span>MODE BANKIR</span><span className="balance-icon">♜</span></div><strong>Bank terkelola</strong><div className="balance-bottom"><span><i className="live-dot" /> Kamu tidak ikut bermain</span><span>{players.length} pemain</span></div></section> : <section className="balance-card"><div className="balance-top"><span>SALDO KAMU</span><span className="balance-icon">$</span></div><strong>{money(me?.balance ?? 0)}</strong><div className="balance-bottom"><span><i className="live-dot" /> Tersinkron langsung</span><span>{players.length} pemain</span></div></section>}
        {isBanker && <section className="banker-card"><div className="banker-card-heading"><div className="banker-icon">♜</div><div><span>PANEL BANKIR</span><strong>{sessionEnded ? "Sesi selesai" : `${game.transactions.filter(t => t.status === "pending").length} menunggu`}</strong></div></div><p>{sessionEnded ? "Sesi sudah ditutup. Riwayat transaksi tetap tersedia." : "Setujui transaksi atau catat pembayaran, pajak, dan hadiah."}</p><div className="banker-shortcuts"><button onClick={() => setTab("bank")}>Kelola transaksi <span>→</span></button><button onClick={() => setTab("assets")}>{sessionEnded ? "Lihat aset" : "Catat aset"} <span>→</span></button></div></section>}
      </div>
      <div className="section-heading"><div><span className="eyebrow">RINGKASAN MEJA</span><h2>{sessionEnded ? "Ringkasan permainan" : "Permainan berlangsung"}</h2></div><div className="segmented"><button className={tab === "bank" ? "selected" : ""} onClick={() => setTab("bank")}>Transaksi</button><button className={tab === "assets" ? "selected" : ""} onClick={() => setTab("assets")}>Aset</button><button className={tab === "history" ? "selected" : ""} onClick={() => setTab("history")}>Riwayat</button></div></div>
      {tab === "bank" && <div className="content-grid">
        <section className="panel"><div className="panel-header"><div><h3>{isBanker ? "Permintaan transaksi" : "Ajukan pembayaran"}</h3><p>{isBanker ? "Tinjau sebelum mengubah saldo pemain." : "Permintaan akan diproses oleh bankir."}</p></div><span className="count-badge">{game.transactions.filter(t => isBanker ? t.status === "pending" : t.requester_id === participantId).length}</span></div>
          {!sessionEnded && (!isBanker || bankerIsPlaying) && <form className="form-stack" onSubmit={e => { e.preventDefault(); void run(async () => { if (!supabase) throw new Error("Supabase belum terkonfigurasi."); const { error: rpcError } = await supabase.rpc("request_game_transaction", { p_session_id: sessionId, p_direction: direction, p_recipient_id: direction === "player_to_player" ? recipient : null, p_amount: Number(amount), p_category: category, p_note: note }); if (rpcError) throw rpcError; setAmount(""); setNote(""); setRecipient(""); await refresh(); setTab("history"); }); }}>
            <label className="field-label">Jenis transaksi<select value={direction} onChange={e => { setDirection(e.target.value as Transaction["direction"]); setRecipient(""); }}><option value="player_to_player">Bayar ke pemain</option><option value="player_to_bank">Bayar ke bank</option><option value="bank_to_player">Terima dari bank</option></select></label>
            {direction === "player_to_player" && <label className="field-label">Penerima<select required value={recipient} onChange={e => setRecipient(e.target.value)}><option value="">Pilih pemain</option>{players.filter(p => p.id !== participantId).map(p => <option value={p.id} key={p.id}>{p.nickname}</option>)}</select></label>}
            <label className="field-label">Kategori<select value={category} onChange={e => setCategory(e.target.value)}><option>Pembayaran</option><option>Sewa</option><option>Pajak</option><option>Denda</option><option>Kartu Kesempatan</option><option>Dana Umum</option><option>Pembelian aset</option><option>Melewati Start</option><option>Lainnya</option></select></label>
            <label className="field-label">Jumlah<div className="input-affix"><span>Rp</span><input required type="text" inputMode="numeric" value={formatMoneyInput(amount)} onChange={e => setAmount(numericInputValue(e.target.value))} placeholder="0" /></div></label>
            <label className="field-label">Catatan (opsional)<input maxLength={240} value={note} onChange={e => setNote(e.target.value)} placeholder="Contoh: sewa Jalan Sudirman" /></label>
            <button className="button button-primary full" disabled={busy || (direction === "player_to_player" && !players.some(p => p.id !== participantId)) || (direction === "player_to_player" && !recipient)}>{busy ? "Mengirim…" : "Ajukan transaksi"}<span>→</span></button>
          </form>}
          {sessionEnded && <div className="session-locked-note">Sesi sudah berakhir. Tidak ada transaksi baru yang dapat diajukan atau disetujui.</div>}
          {isBanker && <div className="transaction-list">{game.transactions.filter(t => t.status === "pending").map(t => <div className="transaction-row transaction-pending-row" key={t.id}><div className="transaction-avatar">{playerName(t.requester_id).slice(0, 1).toUpperCase()}</div><div className="transaction-info"><strong>{t.direction === "bank_to_player" ? `Bank → ${playerName(t.requester_id)}` : `${playerName(t.requester_id)} → ${t.direction === "player_to_bank" ? "Bank" : playerName(t.recipient_id)}`}</strong><span>{t.category}{t.note ? ` · ${t.note}` : ""}</span><small>Saldo saat ini: {money(game.participants.find(p => p.id === t.requester_id)?.balance ?? 0)} · belum berubah</small></div><div className="transaction-action"><b>{money(t.amount)}</b>{sessionEnded ? <span className="transaction-closed-label">Tidak diproses · sesi berakhir</span> : <div><button className="approve-button" disabled={busy} onClick={() => void run(async () => { const { error: rpcError } = await supabase!.rpc("decide_transaction", { p_transaction_id: t.id, p_approve: true, p_reason: "" }); if (rpcError) throw rpcError; await refresh(); })}>Setujui</button><button className="reject-button" disabled={busy} onClick={() => void run(async () => { const { error: rpcError } = await supabase!.rpc("decide_transaction", { p_transaction_id: t.id, p_approve: false, p_reason: "" }); if (rpcError) throw rpcError; await refresh(); })}>Tolak</button></div>}</div></div>)}{game.transactions.every(t => t.status !== "pending") && <EmptyState text="Belum ada permintaan yang menunggu." />}</div>}
          <div className="panel-subheading"><h4>{isBanker ? "Semua pemain" : "Pemain di meja"}</h4><span>{players.length} orang</span></div>
          <div className="player-list">{players.map((p, index) => <div className="player-row" key={p.id}><div className={`player-avatar avatar-${index % 5}`}>{p.nickname.slice(0, 1).toUpperCase()}</div><div className="player-name">{p.nickname}{p.id === participantId && <small> (kamu)</small>}{p.is_banker && <small className="banker-label"> BANKIR</small>}</div><strong>{money(p.balance)}</strong>{isBanker && !sessionEnded && <div className="quick-cash"><button className="start-pass-button" title="Lewat Start: tambah Rp20.000" onClick={() => void run(() => cash(p.id, 20000, "Melewati Start", "Bonus melewati Start +Rp20.000"))}>+20k</button><button title="Kurangi saldo" onClick={() => openCashAdjustment(p, -1)}>−</button><button title="Tambah saldo" onClick={() => openCashAdjustment(p, 1)}>+</button><button title="Koreksi saldo dengan alasan" onClick={() => openCorrection(p)}>✎</button>{p.status === "active" && <button title="Tandai bangkrut" className="reject-button" onClick={() => markBankrupt(p)}>×</button>}</div>}</div>)}</div>
        </section>
        <aside className="side-column"><section className="panel"><div className="panel-header"><div><h3>Aset tercatat</h3><p>Properti dan aset para pemain.</p></div><span className="count-badge">{game.assets.length}</span></div><div className="mini-asset-list">{game.assets.slice(0, 4).map(a => <div className="mini-asset" key={a.id}><span className="asset-square" /><div><strong>{a.name}</strong><small>{playerName(a.owner_id)} · {a.category}</small></div><b>{money(a.value)}</b></div>)}{!game.assets.length && <EmptyState text="Aset yang dicatat akan muncul di sini." />}</div><button className="text-button" onClick={() => setTab("assets")}>Lihat semua aset →</button></section>
          {isBanker && <section className="panel end-panel"><span className="end-icon">✦</span><h3>Akhiri sesi?</h3><p>Saldo dan nilai aset tercatat akan diringkas untuk menentukan hasil permainan.</p><button className="button button-outline full" disabled={busy || game.session.status === "ended"} onClick={endGame}>{game.session.status === "ended" ? "Sesi telah berakhir" : "Akhiri sesi"}</button></section>}
        </aside>
      </div>}
      {tab === "assets" && <div className="content-grid"><section className="panel"><div className="panel-header"><div><h3>Aset permainan</h3><p>Catat manual saat aset diperoleh atau dibangun.</p></div><span className="count-badge">{game.assets.length}</span></div><div className="asset-table">{assetsByOwner.map(group => <section className="asset-owner-group" key={group.ownerId}><h4>{group.ownerName}<span>{group.items.length} aset</span></h4>{group.items.map(a => <div className="asset-table-row" key={a.id}><div className="asset-square"/><div><strong>{a.name}</strong><small>{a.category} · {a.status}</small></div><b>{money(a.value)}</b>{isBanker && !sessionEnded && <button className="text-button" onClick={() => updateAsset(a)}>Ubah</button>}</div>)}</section>)}{!game.assets.length && <EmptyState text="Belum ada aset. Bankir dapat menambahkannya di samping." />}</div></section>
        {isBanker && !sessionEnded && <section className="panel"><div className="panel-header"><div><h3>Catat aset</h3><p>Harga yang dicatat dipakai pada ringkasan kekayaan.</p></div></div><form className="form-stack" onSubmit={e => { e.preventDefault(); void run(async () => { const { error: rpcError } = await supabase!.rpc("save_asset", { p_session_id: sessionId, p_name: assetName, p_category: assetCategory, p_owner_id: assetOwner || null, p_value: Number(assetValue), p_parent_asset_id: assetParentId || null, p_status: "Aktif" }); if (rpcError) throw rpcError; setAssetName(""); setAssetValue(""); setAssetParentId(""); await refresh(); }); }}><label className="field-label">Nama aset<input required maxLength={80} value={assetName} onChange={e => setAssetName(e.target.value)} placeholder="Contoh: Boardwalk" /></label><label className="field-label">Kategori<input required list="asset-category-options" maxLength={40} value={assetCategory} onChange={e => setAssetCategory(e.target.value)} placeholder="Pilih atau ketik kategori" /><datalist id="asset-category-options"><option value="Properti"/><option value="Rumah"/><option value="Hotel"/><option value="Stasiun"/><option value="Utilitas"/><option value="Lainnya"/></datalist></label>{["Rumah", "Hotel"].includes(assetCategory) && <label className="field-label">Properti terkait<select value={assetParentId} onChange={e => setAssetParentId(e.target.value)}><option value="">Pilih properti (opsional)</option>{game.assets.filter(asset => asset.category.toLowerCase() === "properti").map(asset => <option key={asset.id} value={asset.id}>{asset.name}</option>)}</select></label>}<label className="field-label">Pemilik<select value={assetOwner} onChange={e => setAssetOwner(e.target.value)}><option value="">Bank / belum dimiliki</option>{players.map(p => <option key={p.id} value={p.id}>{p.nickname}</option>)}</select></label><label className="field-label">Nilai aset<div className="input-affix"><span>Rp</span><input required type="text" inputMode="numeric" value={formatMoneyInput(assetValue)} onChange={e => setAssetValue(numericInputValue(e.target.value))} placeholder="0" /></div></label><button className="button button-primary full" disabled={busy}>{busy ? "Menyimpan…" : "Simpan aset"}<span>→</span></button></form></section>}</div>}
      {tab === "history" && <section className="panel"><div className="panel-header"><div><h3>Riwayat permainan</h3><p>Catatan transaksi dan aktivitas sesi.</p></div></div><div className="history-list">{game.activity.map(item => { const details = item.details ?? {}; const from = details.from ?? details.sender; const to = details.to ?? details.recipient; const balanceAfter = details.requester_balance_after ?? details.balance_after; const recipientBalanceAfter = details.recipient_balance_after; const requesterLabel = details.direction === "bank_to_player" ? to : from; return <div className="history-row" key={item.id}><span className="history-dot"/><div className="history-info"><strong>{item.description}</strong>{typeof from === "string" && typeof to === "string" && <span className="history-route">{from} <b>→</b> {to}</span>}<small>{new Date(item.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</small>{typeof balanceAfter === "number" && <small>Sisa saldo {typeof requesterLabel === "string" ? requesterLabel : "pemain"}: <b>{money(balanceAfter)}</b></small>}{typeof recipientBalanceAfter === "number" && typeof to === "string" && <small>Sisa saldo {to}: <b>{money(recipientBalanceAfter)}</b></small>}</div>{item.amount !== null && <b className="history-amount">{money(Math.abs(item.amount))}</b>}</div>; })}{!game.activity.length && <EmptyState text="Belum ada aktivitas." />}</div></section>}
      <footer className="game-footer"><span>MONOPOLI BANK · KODE {game.session.join_code}</span><span>Saldo dan transaksi disinkronkan langsung</span></footer>
    </div>
    {dialog && <ActionDialog key={dialog.title} config={dialog} onCloseAction={() => setDialog(null)} />}
  </main>;
}

function EmptyState({ text }: { text: string }) { return <div className="empty-state"><span>✧</span><p>{text}</p></div>; }
