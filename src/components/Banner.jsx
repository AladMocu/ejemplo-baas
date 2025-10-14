export default function Banner({ children, tone = "info" }) {
  const map = {
    info: "bg-blue-50 text-blue-800 border-blue-200",
    warn: "bg-yellow-50 text-yellow-900 border-yellow-200",
    ok: "bg-green-50 text-green-800 border-green-200",
    err: "bg-red-50 text-red-800 border-red-200",
  };
  return (
    <div className={`border rounded-xl px-3 py-2 text-sm ${map[tone]}`}>{children}</div>
  );
}