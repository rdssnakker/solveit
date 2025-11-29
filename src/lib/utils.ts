import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(date));
}

export function formatRelativeTime(date: string | Date): string {
  const now = new Date();
  const then = new Date(date);
  const diffInSeconds = Math.floor((now.getTime() - then.getTime()) / 1000);

  if (diffInSeconds < 60) return 'just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;

  return formatDate(date);
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-800',
    scoping: 'bg-blue-100 text-blue-800',
    pending_acceptance: 'bg-yellow-100 text-yellow-800',
    seeking_bids: 'bg-purple-100 text-purple-800',
    bids_received: 'bg-purple-100 text-purple-800',
    builder_selected: 'bg-orange-100 text-orange-800',
    in_progress: 'bg-blue-100 text-blue-800',
    delivered: 'bg-cyan-100 text-cyan-800',
    in_review: 'bg-yellow-100 text-yellow-800',
    revision_requested: 'bg-orange-100 text-orange-800',
    completed: 'bg-green-100 text-green-800',
    disputed: 'bg-red-100 text-red-800',
    cancelled: 'bg-gray-100 text-gray-800',
    pending: 'bg-yellow-100 text-yellow-800',
    selected: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
    withdrawn: 'bg-gray-100 text-gray-800',
    passed: 'bg-green-100 text-green-800',
    failed: 'bg-red-100 text-red-800',
  };

  return colors[status] || 'bg-gray-100 text-gray-800';
}

export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    draft: 'Draft',
    scoping: 'Generating Scope',
    pending_acceptance: 'Review Scope',
    seeking_bids: 'Finding Builders',
    bids_received: 'Bids Ready',
    builder_selected: 'Awaiting Deposit',
    in_progress: 'In Progress',
    delivered: 'Delivered',
    in_review: 'Under Review',
    revision_requested: 'Revision Needed',
    completed: 'Completed',
    disputed: 'Disputed',
    cancelled: 'Cancelled',
    pending: 'Pending',
    selected: 'Selected',
    rejected: 'Rejected',
    withdrawn: 'Withdrawn',
    passed: 'Passed',
    failed: 'Failed',
  };

  return labels[status] || status;
}
