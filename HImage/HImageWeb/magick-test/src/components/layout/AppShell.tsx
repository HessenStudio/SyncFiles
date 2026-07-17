import { Outlet } from 'react-router-dom'; import { Header } from './Header';
export function AppShell() { return <div className="app-shell"><Header /><main><Outlet /></main></div>; }
