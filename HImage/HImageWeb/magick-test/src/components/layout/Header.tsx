import { NavLink } from 'react-router-dom';
const links = [['/', '首頁'], ['/studio', '工作室'], ['/explore', '探索風格'], ['/gallery', '畫廊'], ['/about', '關於']];
export function Header() { return <header className="site-header"><NavLink to="/" className="brand" aria-label="HImage 首頁"><span>H</span>Image</NavLink><nav aria-label="主選單">{links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}</nav></header>; }
