'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';
import { CreditCard, Shield, AlertCircle } from 'lucide-react';

interface PaymentSectionProps {
  projectId: string;
  depositAmount: number;
  totalPrice: number;
}

export function PaymentSection({ projectId, depositAmount, totalPrice }: PaymentSectionProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePayment = async () => {
    setIsLoading(true);
    setError('');

    try {
      // Create payment intent
      const response = await fetch('/api/payments/create-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Payment failed');
      }

      // For MVP, we'll simulate payment success
      // In production, you'd use Stripe Elements here

      // Confirm deposit
      const confirmResponse = await fetch('/api/payments/confirm-deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId }),
      });

      if (!confirmResponse.ok) {
        throw new Error('Failed to confirm deposit');
      }

      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="border-2 border-primary-200 bg-primary-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-primary-600" />
          Pay Deposit to Start Work
        </CardTitle>
        <CardDescription>
          Your deposit is held securely until you approve the completed work.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm flex items-center gap-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            {error}
          </div>
        )}

        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex justify-between items-center mb-4">
            <span className="text-gray-600">Deposit (50%)</span>
            <span className="text-2xl font-bold text-gray-900">
              {formatCurrency(depositAmount)}
            </span>
          </div>
          <div className="flex justify-between items-center text-sm text-gray-500">
            <span>Remaining on completion</span>
            <span>{formatCurrency(totalPrice - depositAmount)}</span>
          </div>
          <div className="flex justify-between items-center text-sm font-medium mt-2 pt-2 border-t border-gray-200">
            <span>Total project cost</span>
            <span>{formatCurrency(totalPrice)}</span>
          </div>
        </div>

        <div className="flex items-start gap-3 text-sm text-gray-600 bg-white p-4 rounded-lg border border-gray-200">
          <Shield className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-gray-900">Secure Escrow Payment</p>
            <p>
              Your money is held securely and only released to the builder after you approve
              the completed work and all acceptance tests pass.
            </p>
          </div>
        </div>

        <Button
          onClick={handlePayment}
          className="w-full"
          size="lg"
          isLoading={isLoading}
        >
          Pay {formatCurrency(depositAmount)} Deposit
        </Button>

        <p className="text-xs text-gray-500 text-center">
          By paying, you agree to our terms of service and escrow policy.
        </p>
      </CardContent>
    </Card>
  );
}
