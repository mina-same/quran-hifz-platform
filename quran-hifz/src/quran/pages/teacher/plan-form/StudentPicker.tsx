export function StudentPicker({
  students,
  selected,
  onChange,
}: {
  students: { _id: string; name: string }[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  }
  return (
    <div>
      {selected.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
          {selected.map((id) => {
            const s = students.find((x) => x._id === id);
            return (
              <div
                key={id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  background: "var(--green-pale)",
                  color: "var(--green)",
                  borderRadius: 99,
                  padding: "5px 10px",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {s?.name ?? "—"}
                <button
                  type="button"
                  onClick={() => toggle(id)}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "inherit",
                    padding: 0,
                    lineHeight: 1,
                  }}
                >
                  <i className="ti ti-x" style={{ fontSize: 11 }} />
                </button>
              </div>
            );
          })}
        </div>
      )}
      <div
        style={{
          border: "1px solid var(--border)",
          borderRadius: 10,
          maxHeight: 160,
          overflowY: "auto",
        }}
      >
        {students.length === 0 && (
          <div style={{ padding: 12, fontSize: 12, color: "var(--text3)", textAlign: "center" }}>
            لا يوجد طلاب مسجّلون
          </div>
        )}
        {students.map((s, i) => {
          const isSel = selected.includes(s._id);
          return (
            <label
              key={s._id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "9px 12px",
                cursor: "pointer",
                borderBottom: i < students.length - 1 ? "1px solid var(--border)" : "none",
                background: isSel ? "var(--green-pale)" : "transparent",
              }}
            >
              <input
                type="checkbox"
                checked={isSel}
                onChange={() => toggle(s._id)}
                style={{ accentColor: "var(--green)", width: 15, height: 15 }}
              />
              <span
                style={{
                  fontSize: 13,
                  fontWeight: isSel ? 700 : 400,
                  color: isSel ? "var(--green)" : "var(--text)",
                }}
              >
                {s.name}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
