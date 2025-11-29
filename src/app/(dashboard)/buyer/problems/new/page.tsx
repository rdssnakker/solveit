'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScopeGenerationResponse } from '@/types/database';
import { formatCurrency } from '@/lib/utils';
import { ArrowLeft, ArrowRight, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import Link from 'next/link';

type Step = 'describe' | 'scoping' | 'review' | 'confirmed';

export default function NewProblemPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('describe');
  const [description, setDescription] = useState('');
  const [industry, setIndustry] = useState('');
  const [currentTools, setCurrentTools] = useState('');
  const [scope, setScope] = useState<ScopeGenerationResponse | null>(null);
  const [problemId, setProblemId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGenerateScope = async () => {
    if (!description.trim()) {
      setError('Please describe your problem');
      return;
    }

    setError('');
    setIsLoading(true);
    setStep('scoping');

    const supabase = createClient();

    try {
      // First create the problem
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: problem, error: problemError } = await supabase
        .from('problems')
        .insert({
          buyer_id: user.id,
          description,
          industry: industry || null,
          current_tools: currentTools || null,
          status: 'scoping',
        })
        .select()
        .single();

      if (problemError) throw problemError;
      setProblemId(problem.id);

      // Generate scope
      const response = await fetch('/api/scope/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemId: problem.id,
          description,
          industry,
          currentTools,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate scope');
      }

      const data = await response.json();
      setScope(data.scope);
      setStep('review');
    } catch (err) {
      console.error('Error:', err);
      setError('Failed to generate scope. Please try again.');
      setStep('describe');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAcceptScope = async () => {
    if (!problemId) return;

    setIsLoading(true);
    const supabase = createClient();

    try {
      // Update problem status to seeking bids
      await supabase
        .from('problems')
        .update({ status: 'seeking_bids' })
        .eq('id', problemId);

      setStep('confirmed');
    } catch (err) {
      console.error('Error:', err);
      setError('Failed to accept scope. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRejectScope = async () => {
    // Reset and let them try again
    setScope(null);
    setStep('describe');
  };

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/buyer"
          className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Dashboard
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Describe Your Problem</h1>
        <p className="text-gray-500 mt-1">
          Tell us what business challenge you need solved
        </p>
      </div>

      {/* Progress Steps */}
      <div className="mb-8">
        <div className="flex items-center gap-2">
          <div className={`flex items-center gap-2 ${step === 'describe' ? 'text-primary-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              step === 'describe' ? 'bg-primary-600 text-white' :
              ['scoping', 'review', 'confirmed'].includes(step) ? 'bg-green-600 text-white' : 'bg-gray-200'
            }`}>
              {['scoping', 'review', 'confirmed'].includes(step) ? '✓' : '1'}
            </div>
            <span className="text-sm font-medium">Describe</span>
          </div>
          <div className="flex-1 h-px bg-gray-200" />
          <div className={`flex items-center gap-2 ${step === 'scoping' ? 'text-primary-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              step === 'scoping' ? 'bg-primary-600 text-white' :
              ['review', 'confirmed'].includes(step) ? 'bg-green-600 text-white' : 'bg-gray-200'
            }`}>
              {['review', 'confirmed'].includes(step) ? '✓' : '2'}
            </div>
            <span className="text-sm font-medium">AI Scoping</span>
          </div>
          <div className="flex-1 h-px bg-gray-200" />
          <div className={`flex items-center gap-2 ${step === 'review' || step === 'confirmed' ? 'text-primary-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              step === 'review' ? 'bg-primary-600 text-white' :
              step === 'confirmed' ? 'bg-green-600 text-white' : 'bg-gray-200'
            }`}>
              {step === 'confirmed' ? '✓' : '3'}
            </div>
            <span className="text-sm font-medium">Review & Accept</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {/* Step: Describe */}
      {step === 'describe' && (
        <Card>
          <CardHeader>
            <CardTitle>What problem do you need solved?</CardTitle>
            <CardDescription>
              Describe your challenge in plain language. Our AI will interpret it and create a structured scope.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Textarea
              label="Describe your problem"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Example: I waste 3 hours every week chasing tenants for rent payments. They often forget and I have to send reminders manually via text and email. I need an automated system that sends reminders before rent is due and follows up if they're late."
              className="min-h-[150px]"
            />

            <Input
              label="Industry (optional)"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="e.g., Real Estate, E-commerce, Professional Services"
            />

            <Input
              label="Current tools you use (optional)"
              value={currentTools}
              onChange={(e) => setCurrentTools(e.target.value)}
              placeholder="e.g., Google Sheets, QuickBooks, Slack"
              helperText="This helps us suggest solutions that integrate with your existing tools"
            />

            <div className="flex justify-end">
              <Button onClick={handleGenerateScope} size="lg">
                Generate Scope
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step: Scoping (Loading) */}
      {step === 'scoping' && (
        <Card>
          <CardContent className="py-16">
            <div className="text-center">
              <Loader2 className="w-12 h-12 text-primary-600 animate-spin mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Analyzing your problem...
              </h3>
              <p className="text-gray-500 max-w-md mx-auto">
                Our AI is interpreting your challenge and creating a structured scope with deliverables, timeline, and pricing.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step: Review Scope */}
      {step === 'review' && scope && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{scope.title}</CardTitle>
              <CardDescription>{scope.summary}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Deliverables */}
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Deliverables</h4>
                <ul className="space-y-2">
                  {scope.deliverables.map((deliverable, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">{deliverable}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Timeline & Price */}
              <div className="grid grid-cols-2 gap-6 p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Estimated Timeline</p>
                  <p className="text-xl font-semibold text-gray-900">
                    {scope.estimated_days_min}-{scope.estimated_days_max} days
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">Price Range</p>
                  <p className="text-xl font-semibold text-gray-900">
                    {formatCurrency(scope.price_min)} - {formatCurrency(scope.price_max)}
                  </p>
                </div>
              </div>

              {/* Acceptance Tests */}
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">
                  How We&apos;ll Verify It Works
                </h4>
                <p className="text-sm text-gray-500 mb-4">
                  These tests will be used to confirm the solution works correctly before you pay.
                </p>
                <div className="space-y-3">
                  {scope.acceptance_tests.map((test, index) => (
                    <div key={test.id} className="p-4 border border-gray-200 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-600 text-xs font-medium flex items-center justify-center">
                          {index + 1}
                        </span>
                        <span className="font-medium text-gray-900">{test.title}</span>
                      </div>
                      <p className="text-sm text-gray-600 ml-8">
                        {test.instructions}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex items-center justify-between">
            <Button variant="outline" onClick={handleRejectScope}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Start Over
            </Button>
            <Button onClick={handleAcceptScope} size="lg" isLoading={isLoading}>
              Accept & Find Builders
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      )}

      {/* Step: Confirmed */}
      {step === 'confirmed' && (
        <Card>
          <CardContent className="py-16">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Your problem is now live!
              </h3>
              <p className="text-gray-500 max-w-md mx-auto mb-6">
                Builders are being notified. You&apos;ll receive bids within the accepted price range. We&apos;ll notify you when bids come in.
              </p>
              <div className="flex items-center justify-center gap-4">
                <Link href={`/buyer/problems/${problemId}`}>
                  <Button>View Problem</Button>
                </Link>
                <Link href="/buyer">
                  <Button variant="outline">Back to Dashboard</Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
