export function ShareCard() {
  return (
    <div style={{
      width: "100%",
      height: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "72px 82px",
      background: "linear-gradient(135deg, #f7f6f0 0%, #e6efe6 58%, #dcefe5 100%)",
      color: "#153f35",
      fontFamily: "Arial, sans-serif",
      position: "relative",
      overflow: "hidden",
    }}>
      <div style={{
        position: "absolute", right: "-95px", top: "-180px", width: "580px", height: "580px",
        border: "1px solid rgba(21,63,53,.12)", borderRadius: "50%",
        boxShadow: "0 0 0 36px rgba(21,63,53,.035), 0 0 0 72px rgba(21,63,53,.025)",
      }} />
      <div style={{ display: "flex", flexDirection: "column", gap: "25px", maxWidth: "690px", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "14px", fontSize: "24px", fontWeight: 700, letterSpacing: "-1px" }}>
          <div style={{ width: "42px", height: "42px", border: "2px solid #153f35", borderRadius: "13px 5px 13px 5px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "27px" }}>M</div>
          <span>monopoli<span style={{ color: "#779085", fontWeight: 400 }}>bank</span></span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "13px" }}>
          <div style={{ fontSize: "15px", fontWeight: 700, letterSpacing: "3px", color: "#779085" }}>BANKIR DIGITAL UNTUK MALAM PERMAINAN</div>
          <div style={{ display: "flex", flexDirection: "column", fontFamily: "Georgia, serif", fontSize: "62px", lineHeight: 1.08, letterSpacing: "-2px", fontWeight: 700 }}>Fokus ke strategi.<br />Bukan uang kertas.</div>
          <div style={{ marginTop: "6px", fontSize: "20px", lineHeight: 1.5, color: "#63766a" }}>Saldo, transaksi, dan aset permainan dalam satu tempat.</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginTop: "10px" }}>
          {["Tanpa akun pemain", "Riwayat transparan", "Sinkron antarponsel"].map(text => <div key={text} style={{ padding: "10px 15px", background: "rgba(255,255,255,.75)", border: "1px solid rgba(21,63,53,.1)", borderRadius: "999px", color: "#526c5c", fontSize: "14px" }}>{text}</div>)}
        </div>
      </div>
      <div style={{ width: "218px", height: "218px", borderRadius: "50%", background: "linear-gradient(145deg,#205849,#123d33)", border: "10px solid rgba(255,255,255,.55)", boxShadow: "0 22px 55px rgba(21,63,53,.18)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#f5f0df", position: "relative" }}>
        <div style={{ fontSize: "14px", letterSpacing: "3px" }}>MONOPOLY</div>
        <div style={{ fontSize: "84px", lineHeight: 1.1, color: "#d9b66e" }}>♟</div>
        <div style={{ fontSize: "10px", letterSpacing: "3px", color: "#c5d4c9" }}>BANK DIGITAL</div>
      </div>
    </div>
  );
}
