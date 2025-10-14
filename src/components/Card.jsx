export default function Card({ children }) {
  return (
    <div className="rounded-2xl shadow p-6 bg-white border border-gray-100">
      {children}
    </div>
  );
}