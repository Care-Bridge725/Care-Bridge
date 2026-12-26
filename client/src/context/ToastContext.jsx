import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  const value = useMemo(() => ({ toast, showToast, setToast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 right-6 rounded-xl px-4 py-3 text-sm shadow-lg border backdrop-blur-sm ${
            toast.type === 'error'
              ? 'bg-[var(--danger-soft)] text-[#a86f69] border-[#ebd6d3] dark:text-[#e8ccca] dark:border-[#5a4144]'
              : 'bg-[var(--success-soft)] text-[#5f8f7c] border-[#d7e9de] dark:text-[#b8ddc9] dark:border-[#456156]'
          }`}
        >
          <span>{toast.message}</span>
          <button className="ml-3 font-semibold opacity-70 hover:opacity-100" onClick={() => setToast(null)} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);