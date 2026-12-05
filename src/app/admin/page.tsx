"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getAdminSupabase } from "@/lib/supabase";
import { ActionDialog, type ActionDialogConfig } from "@/components/ActionDialog";

type Room = {
  id: string;
  join_code: string;
  status: "waiting" | "active" | "ended";
  banker_plays: boolean;
  starting_balance: number;
  created_at: string;
  ended_at: string | null;
  delete_after: string | null;
  last_activity_at: string;
  player_count: number;
  pending_count: number;
};

const dateTime = (value: string) => new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium", timeStyle: "short",
}).format(new Date(value));

const statusName: Record<Room["status"], string> = {
  waiting: "Menunggu",
  active: "Aktif",
  ended: "Berakhir",
};

export default function AdminPage() {
  const supabase = getAdminSupabase();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [dialog, setDialog] = useState<ActionDialogConfig | null>(null);

  const loadRooms = useCallback(async () => {
    if (!supabase) throw new Error("Konfigurasi Supabase belum tersedia.");
    const { data, error: rpcError } = await supabase.rpc("admin_list_rooms");
    if (rpcError) throw rpcError;
    setRooms((data ?? []) as Room[]);
    setAuthorized(true);
  }, [supabase]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      const checkAdminSession = async () => {
        if (!supabase) {
          if (active) { setError("Konfigurasi Supabase belum tersedia."); setChecking(false); }
          return;
        }
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          if (active) setChecking(false);
          return;
        }
        const { data, error: rpcError } = await supabase.rpc("admin_list_rooms");
        if (!active) return;
        if (rpcError) {
          await supabase.auth.signOut();
          setError("Akun ini belum memiliki akses admin.");
          setChecking(false);
          return;
        }
        setRooms((data ?? []) as Room[]);
        setAuthorized(true);
        setChecking(false);
      };
      void checkAdminSession();
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [supabase]);

  const filteredRooms = useMemo(() => rooms.filter(room => {
    const matchesSearch = room.join_code.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || room.status === statusFilter;
    return matchesSearch && matchesStatus;
  }), [rooms, search, statusFilter]);

  const login = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) { setError("Konfigurasi Supabase belum tersedia."); return; }
    setBusy(true); setError(""); setNotice("");
    const { error: loginError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (loginError) {
      setError(loginError.message);
      setBusy(false);
      return;
    }
    try {
      await loadRooms();
      setNotice("Login admin berhasil.");
    } catch {
      await supabase.auth.signOut();
      setError("Akun ini belum terdaftar sebagai admin. Periksa daftar admin di Supabase.");
    } finally {
      setBusy(false);
      setChecking(false);
    }
  };

  const endRoom = (room: Room) => setDialog({
    title: `Akhiri ruangan ${room.join_code}?`,
    description: "Pemain tidak dapat melanjutkan sesi. Riwayat tetap tersedia selama masa retensi.",
    confirmLabel: "Akhiri ruangan",
    danger: true,
    onConfirm: async () => {
      if (!supabase) throw new Error("Konfigurasi Supabase belum tersedia.");
      const { error: rpcError } = await supabase.rpc("admin_end_room", { p_session_id: room.id });
      if (rpcError) throw rpcError;
      setNotice(`Ruangan ${room.join_code} diakhiri dan akan dibersihkan setelah masa retensi.`);
      await loadRooms();
    },
  });

  const deleteRoom = (room: Room) => setDialog({
    title: `Hapus ruangan ${room.join_code} secara permanen?`,
    description: "Seluruh saldo, aset, transaksi, dan riwayat sesi akan dihapus. Tindakan ini tidak dapat dibatalkan.",
    confirmLabel: "Hapus permanen",
    danger: true,
    onConfirm: async () => {
      if (!supabase) throw new Error("Konfigurasi Supabase belum tersedia.");
      const { error: rpcError } = await supabase.rpc("admin_delete_room", { p_session_id: room.id });
      if (rpcError) throw rpcError;
      setNotice(`Ruangan ${room.join_code} dan seluruh datanya telah dihapus.`);
      await loadRooms();
    },
  });

  const logout = async () => {
    if (supabase) await supabase.auth.signOut();
    setAuthorized(false); setRooms([]); setNotice(""); setError("");
  };

  if (checking) return <main className="admin-page"><div className="admin-loading"><span className="spinner"/><p>Memeriksa sesi admin…</p></div></main>;

  if (!authorized) return <main className="admin-page admin-login-wrap">
    <Link className="brand admin-brand" href="/"><span className="brand-mark">M</span><span>monopoli<span className="brand-light">bank</span></span></Link>
    <form className="admin-login-card" onSubmit={login}>
      <span className="eyebrow">AREA TERBATAS</span>
      <h1>Admin ruangan</h1>
      <p>Masuk dengan akun admin privat untuk mengelola semua sesi permainan.</p>
      <label className="field-label" htmlFor="admin-email">Email admin<input id="admin-email" type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} /></label>
      <label className="field-label" htmlFor="admin-password">Kata sandi<input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} /></label>
      <button className="button button-primary full" disabled={busy}>{busy ? "Memeriksa…" : "Masuk sebagai admin"}</button>
      {error && <div className="alert alert-error">{error}</div>}
      <Link className="admin-back-link" href="/">← Kembali ke aplikasi</Link>
    </form>
    <p className="admin-security-note">Akun admin dibuat dan dikelola melalui Supabase; pendaftaran publik tidak tersedia.</p>
  </main>;

  const activeCount = rooms.filter(room => room.status === "active").length;
  const waitingCount = rooms.filter(room => room.status === "waiting").length;
  const endedCount = rooms.filter(room => room.status === "ended").length;

  return <main className="admin-page">
    <header className="admin-header"><Link className="brand admin-brand" href="/"><span className="brand-mark">M</span><span>monopoli<span className="brand-light">bank</span></span></Link><div className="admin-header-right"><span className="admin-tag">ADMINISTRATOR</span><button className="button button-outline" onClick={logout}>Keluar</button></div></header>
    <section className="admin-content">
      <div className="admin-title-row"><div><span className="eyebrow">PENGELOLAAN SISTEM</span><h1>Semua ruangan</h1><p>Kelola sesi aktif, tutup ruangan terbengkalai, atau hapus data yang tidak diperlukan.</p></div><button className="button button-outline" disabled={busy} onClick={() => { setError(""); void loadRooms().catch(e => setError(e instanceof Error ? e.message : "Gagal memuat ruangan.")); }}>↻ Segarkan</button></div>
      {(error || notice) && <div className={`alert ${error ? "alert-error" : "alert-success"}`}>{error || notice}</div>}
      <div className="admin-stats"><div><span>SELURUH RUANGAN</span><strong>{rooms.length}</strong></div><div><span>AKTIF</span><strong>{activeCount}</strong></div><div><span>MENUNGGU</span><strong>{waitingCount}</strong></div><div><span>BERAKHIR</span><strong>{endedCount}</strong></div></div>
      <section className="admin-table-card"><div className="admin-table-toolbar"><div><h2>Daftar ruangan</h2><p>Ruangan berakhir dihapus otomatis setelah 30 hari; ruangan terbengkalai setelah 30 hari tanpa aktivitas.</p></div><div className="admin-filters"><input aria-label="Cari kode ruangan" placeholder="Cari kode…" value={search} onChange={event => setSearch(event.target.value)} /><select aria-label="Filter status" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="all">Semua status</option><option value="active">Aktif</option><option value="waiting">Menunggu</option><option value="ended">Berakhir</option></select></div></div>
        <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>KODE</th><th>STATUS</th><th>PEMAIN</th><th>MENUNGGU</th><th>DIBUAT</th><th>AKTIVITAS TERAKHIR</th><th>TINDAKAN</th></tr></thead><tbody>{filteredRooms.map(room => <tr key={room.id}><td><strong className="admin-room-code">{room.join_code}</strong></td><td><span className={`room-status status-${room.status}`}>{statusName[room.status]}</span></td><td>{room.player_count}</td><td>{room.pending_count}</td><td>{dateTime(room.created_at)}</td><td>{dateTime(room.last_activity_at)}</td><td><div className="admin-row-actions">{room.status !== "ended" && <button className="admin-action-end" disabled={busy} onClick={() => void endRoom(room)}>Akhiri</button>}<button className="admin-action-delete" disabled={busy} onClick={() => void deleteRoom(room)}>Hapus</button></div></td></tr>)}{filteredRooms.length === 0 && <tr><td colSpan={7} className="admin-empty">{rooms.length ? "Tidak ada ruangan yang cocok dengan filter." : "Belum ada ruangan."}</td></tr>}</tbody></table></div>
      </section>
      <p className="admin-retention-note">Penghapusan manual bersifat permanen dan dicatat di audit admin. Penghapusan otomatis berjalan melalui jadwal Vercel Cron.</p>
    </section>
    {dialog && <ActionDialog key={dialog.title} config={dialog} onCloseAction={() => setDialog(null)} />}
  </main>;
}
