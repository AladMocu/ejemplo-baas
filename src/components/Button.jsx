export function Button({ children, className = "", ...props }) {
  return (
    <button
      className={
        "rounded-2xl px-4 py-2 font-medium shadow-sm bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 " +
        className
      }
      {...props}
    >
      {children}
    </button>
  );
}

export function DangerButton({ children, className = "", ...props }) {
  return (
    <button
      className={
        "rounded-2xl px-3 py-2 font-medium shadow-sm bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 " +
        className
      }
      {...props}
    >
      {children}
    </button>
  );
}