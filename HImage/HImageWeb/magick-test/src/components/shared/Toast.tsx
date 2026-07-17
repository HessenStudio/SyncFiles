import { createContext, useCallback, useContext, useState, type PropsWithChildren } from 'react';
const ToastContext = createContext<(message: string) => void>(() => undefined);
export function ToastProvider({ children }: PropsWithChildren) { const [message, setMessage] = useState(''); const show = useCallback((next: string) => { setMessage(next); window.setTimeout(() => setMessage(''), 3200); }, []); return <ToastContext.Provider value={show}>{children}{message && <div className="toast" role="status">{message}</div>}</ToastContext.Provider>; }
export const useToast = () => useContext(ToastContext);
