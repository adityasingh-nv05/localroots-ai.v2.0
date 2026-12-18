import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthShell } from '@/components/AuthShell';
import { VerifyEmail } from './VerifyEmail';

export const metadata: Metadata = { title: 'Verify email' };
export default function Page() { return <AuthShell title="Email verification"><Suspense><VerifyEmail /></Suspense></AuthShell>; }
