import type { BusinessCard as Biz } from '@/lib/types';
import { SignboardCard } from './SignboardCard';

export function BusinessCard({ b }: { b: Biz }) {
  return <SignboardCard b={b} compact />;
}
