'use client';
import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { post } from '@/lib/client-api';

export function LogoutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button className="btn-ghost w-full justify-start sm:w-auto" disabled={busy}
      onClick={async () => { setBusy(true); await post('/auth/logout'); window.location.href = '/'; }}>
      <LogOut className="h-4 w-4" aria-hidden /> Log out
    </button>
  );
}
