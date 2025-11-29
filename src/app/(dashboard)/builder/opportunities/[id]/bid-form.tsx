'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { formatCurrency } from '@/lib/utils';

interface BidFormProps {
  problemId: string;
  priceMin: number;
  priceMax: number;
  daysMin: number;
  daysMax: number;
}

export function BidForm({ problemId, priceMin, priceMax, daysMin, daysMax }: BidFormProps) {
  const router = useRouter();
  const [price, setPrice] = useState(Math.round((priceMin + priceMax) / 2));
  const [days, setDays] = useState(Math.round((daysMin + daysMax) / 2));
  const [message, setMessage] = useState('');
  const [similarProjects, setSimilarProjects] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (price < priceMin || price > priceMax) {
      setError(`Price must be between ${formatCurrency(priceMin)} and ${formatCurrency(priceMax)}`);
      return;
    }

    if (!message.trim()) {
      setError('Please add a message for the client');
      return;
    }

    setIsLoading(true);
    const supabase = createClient();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error: bidError } = await supabase.from('bids').insert({
        problem_id: problemId,
        builder_id: user.id,
        price,
        estimated_days: days,
        message,
        similar_projects_count: similarProjects,
        status: 'pending',
      });

      if (bidError) {
        if (bidError.code === '23505') {
          throw new Error('You have already submitted a bid for this opportunity');
        }
        throw bidError;
      }

      // Update problem status if this is the first bid
      await supabase
        .from('problems')
        .update({ status: 'bids_received' })
        .eq('id', problemId)
        .eq('status', 'seeking_bids');

      router.refresh();
    } catch (err) {
      console.error('Error submitting bid:', err);
      setError(err instanceof Error ? err.message : 'Failed to submit bid');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Submit Your Bid</CardTitle>
        <CardDescription>
          Budget: {formatCurrency(priceMin)} - {formatCurrency(priceMax)}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Your Price
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                $
              </span>
              <Input
                type="number"
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="pl-8"
                min={priceMin}
                max={priceMax}
                required
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Range: {formatCurrency(priceMin)} - {formatCurrency(priceMax)}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Delivery Time (days)
            </label>
            <Input
              type="number"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              min={1}
              max={14}
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              Estimated: {daysMin}-{daysMax} days
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Similar Projects Completed
            </label>
            <Input
              type="number"
              value={similarProjects}
              onChange={(e) => setSimilarProjects(Number(e.target.value))}
              min={0}
              placeholder="0"
            />
          </div>

          <Textarea
            label="Message to Client"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Briefly explain your approach and relevant experience..."
            className="min-h-[100px]"
            required
          />

          <Button type="submit" className="w-full" isLoading={isLoading}>
            Submit Bid
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
