import { useEffect, useState } from 'react';
import { UPDATE_READY_EVENT } from '@/shared/lib/update-reload';

/** 새 판이 와서 기다리는 중인지. index.html 이 표시(`vhkUpdateReady`)하고 신호를 보낸다 */
export function useUpdateReady(): boolean {
  const [ready, setReady] = useState(() => Boolean(window.vhkUpdateReady));
  useEffect(() => {
    const on = () => setReady(true);
    window.addEventListener(UPDATE_READY_EVENT, on);
    if (window.vhkUpdateReady) setReady(true);
    return () => window.removeEventListener(UPDATE_READY_EVENT, on);
  }, []);
  return ready;
}
