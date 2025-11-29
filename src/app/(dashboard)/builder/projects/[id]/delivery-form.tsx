'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AcceptanceTestTemplate } from '@/types/database';
import { CheckCircle2, Upload, AlertCircle } from 'lucide-react';

interface DeliveryFormProps {
  projectId: string;
  version: number;
  acceptanceTests: AcceptanceTestTemplate[];
}

export function DeliveryForm({ projectId, version, acceptanceTests }: DeliveryFormProps) {
  const router = useRouter();
  const [accessUrl, setAccessUrl] = useState('');
  const [accessCredentials, setAccessCredentials] = useState('');
  const [demoVideoUrl, setDemoVideoUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [checkedDeliverables, setCheckedDeliverables] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const allChecked = acceptanceTests.every(t => checkedDeliverables.has(t.id));

  const toggleDeliverable = (id: string) => {
    setCheckedDeliverables(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!demoVideoUrl) {
      setError('Demo video is required');
      return;
    }

    if (!allChecked) {
      setError('Please confirm all deliverables are complete');
      return;
    }

    setIsLoading(true);
    const supabase = createClient();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Create delivery
      const { data: delivery, error: deliveryError } = await supabase
        .from('deliveries')
        .insert({
          project_id: projectId,
          builder_id: user.id,
          version,
          access_url: accessUrl || null,
          access_credentials: accessCredentials || null,
          demo_video_url: demoVideoUrl,
          notes: notes || null,
          status: 'submitted',
        })
        .select()
        .single();

      if (deliveryError) throw deliveryError;

      // Create acceptance tests
      const testsToCreate = acceptanceTests.map(test => ({
        project_id: projectId,
        delivery_id: delivery.id,
        template_id: test.id,
        title: test.title,
        instructions: test.instructions,
        expected_result: test.expected_result,
        tips: test.tips || [],
        status: 'pending',
      }));

      const { error: testsError } = await supabase
        .from('acceptance_tests')
        .insert(testsToCreate);

      if (testsError) throw testsError;

      // Update project and problem status
      await supabase
        .from('projects')
        .update({ status: 'delivered' })
        .eq('id', projectId);

      // Get problem_id and update
      const { data: project } = await supabase
        .from('projects')
        .select('problem_id')
        .eq('id', projectId)
        .single();

      if (project) {
        await supabase
          .from('problems')
          .update({ status: 'delivered' })
          .eq('id', project.problem_id);
      }

      router.refresh();
    } catch (err) {
      console.error('Error submitting delivery:', err);
      setError(err instanceof Error ? err.message : 'Failed to submit delivery');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="border-2 border-primary-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="w-5 h-5 text-primary-600" />
          Submit Delivery {version > 1 && `(Revision ${version - 1})`}
        </CardTitle>
        <CardDescription>
          Provide access to your solution and a demo video for the client to review.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Demo Video - Required */}
          <div>
            <Input
              label="Demo Video URL *"
              value={demoVideoUrl}
              onChange={(e) => setDemoVideoUrl(e.target.value)}
              placeholder="https://www.loom.com/share/..."
              helperText="Record a 2-5 minute walkthrough using Loom, YouTube, or similar"
              required
            />
          </div>

          {/* Access URL */}
          <Input
            label="Access URL"
            value={accessUrl}
            onChange={(e) => setAccessUrl(e.target.value)}
            placeholder="https://your-solution.com"
            helperText="Link where the client can access the solution"
          />

          {/* Credentials */}
          <Input
            label="Login Credentials"
            value={accessCredentials}
            onChange={(e) => setAccessCredentials(e.target.value)}
            placeholder="Email: test@example.com / Password: demo123"
            helperText="If login is required, provide test credentials"
          />

          {/* Notes */}
          <Textarea
            label="Notes for Client"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Any special instructions or things to note..."
          />

          {/* Deliverables Checklist */}
          <div>
            <h4 className="font-semibold text-gray-900 mb-3">
              Confirm Completion
            </h4>
            <p className="text-sm text-gray-500 mb-4">
              Check each item to confirm it&apos;s working and ready for review:
            </p>
            <div className="space-y-3">
              {acceptanceTests.map((test) => (
                <label
                  key={test.id}
                  className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    checkedDeliverables.has(test.id)
                      ? 'border-green-300 bg-green-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checkedDeliverables.has(test.id)}
                    onChange={() => toggleDeliverable(test.id)}
                    className="mt-1"
                  />
                  <div>
                    <p className="font-medium text-gray-900">{test.title}</p>
                    <p className="text-sm text-gray-500">{test.expected_result}</p>
                  </div>
                  {checkedDeliverables.has(test.id) && (
                    <CheckCircle2 className="w-5 h-5 text-green-600 ml-auto flex-shrink-0" />
                  )}
                </label>
              ))}
            </div>
          </div>

          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={!allChecked}
            isLoading={isLoading}
          >
            Submit Delivery for Review
          </Button>

          {!allChecked && (
            <p className="text-sm text-gray-500 text-center">
              Please confirm all deliverables are complete before submitting
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
