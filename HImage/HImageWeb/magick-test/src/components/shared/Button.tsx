import type { ButtonHTMLAttributes, PropsWithChildren } from 'react';
export function Button({ children, className = '', variant = 'primary', ...props }: PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' }>) { return <button className={`button button--${variant} ${className}`} {...props}>{children}</button>; }
