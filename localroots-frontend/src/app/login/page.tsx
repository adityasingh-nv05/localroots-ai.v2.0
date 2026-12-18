import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/server-api';
import { AuthShell } from '@/components/AuthShell';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Log in' };
export default async function LoginPage() {
  if (await getCurrentUser()) redirect('/');
  return <AuthShell title="Welcome back" subtitle="Log in to review businesses or manage your own."><Suspense><LoginForm /></Suspense></AuthShell>;
}
