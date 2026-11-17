'use client';

import { useSyncExternalStore } from 'react';

const getYear = () => new Date().getFullYear();

const subscribe = (onStoreChange: () => void) => {
  const interval = setInterval(onStoreChange, 60_000);
  return () => clearInterval(interval);
};

const getServerYear = () => null;

const CopyrightYear = () => {
  const year = useSyncExternalStore(subscribe, getYear, getServerYear);

  return <>{year ?? ''}</>;
};

export default CopyrightYear;
