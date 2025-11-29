'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';

interface SelectBidButtonProps {
  bidId: string;
  problemId: string;
  builderId: string;
  price: number;
}

export function SelectBidButton({ bidId, problemId, builderId, price }: SelectBidButtonProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleSelect = async () => {
    setIsLoading(true);
    const supabase = createClient();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Update bid status to selected
      await supabase
        .from('bids')
        .update({ status: 'selected' })
        .eq('id', bidId);

      // Reject other bids
      await supabase
        .from('bids')
        .update({ status: 'rejected' })
        .eq('problem_id', problemId)
        .neq('id', bidId);

      // Create project
      const depositAmount = Math.round(price * 0.5); // 50% deposit
      const { data: project, error: projectError } = await supabase
        .from('projects')
        .insert({
          problem_id: problemId,
          bid_id: bidId,
          buyer_id: user.id,
          builder_id: builderId,
          price: price,
          deposit_amount: depositAmount,
          status: 'builder_selected',
        })
        .select()
        .single();

      if (projectError) throw projectError;

      // Update problem status
      await supabase
        .from('problems')
        .update({ status: 'builder_selected' })
        .eq('id', problemId);

      // Redirect to project page for payment
      router.push(`/buyer/projects/${project.id}`);
      router.refresh();
    } catch (error) {
      console.error('Error selecting bid:', error);
      alert('Failed to select bid. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button onClick={handleSelect} isLoading={isLoading}>
      Select This Builder
    </Button>
  );
}
