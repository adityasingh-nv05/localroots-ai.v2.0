import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/server-api';
import { AuthShell } from '@/components/AuthShell';
import { RegisterForm } from './RegisterForm';

export const metadata: Metadata = { title: 'Create account' };
export default async function RegisterPage() {
  if (await getCurrentUser()) redirect('/');
  return <AuthShell title="Create your account" subtitle="Free for customers and a one-month trial for businesses."><Suspense><RegisterForm /></Suspense></AuthShell>;
}
