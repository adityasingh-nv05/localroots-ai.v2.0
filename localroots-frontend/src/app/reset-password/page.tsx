import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthShell } from '@/components/AuthShell';
import { ResetForm } from './ResetForm';
export const metadata: Metadata = { title: 'Reset password' };
export default function Page() { return <AuthShell title="Choose a new password"><Suspense><ResetForm /></Suspense></AuthShell>; }
