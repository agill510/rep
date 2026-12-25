import { createContext, useContext } from 'react';

export type Tab = 'home' | 'history' | 'progress' | 'profile';

export type Nav = {
  tab: Tab;
  go: (t: Tab) => void;
};

export const NavCtx = createContext<Nav | null>(null);
export const useNav = () => {
  const n = useContext(NavCtx);
  if (!n) throw new Error('useNav outside NavCtx');
  return n;
};
