'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { AcceptanceTest } from '@/types/database';
import { getStatusColor, getStatusLabel } from '@/lib/utils';
import {
  Play,
  ExternalLink,
  CheckCircle2,
  XCircle,
  ChevronRight,
  ChevronLeft,
  AlertCircle,
  PartyPopper
} from 'lucide-react';

interface AcceptanceTestSectionProps {
  projectId: string;
  deliveryId: string;
  demoVideoUrl?: string | null;
  accessUrl?: string | null;
  accessCredentials?: string | null;
  notes?: string | null;
  tests: AcceptanceTest[];
  deliveryVersion: number;
}

export function AcceptanceTestSection({
  projectId,
  deliveryId,
  demoVideoUrl,
  accessUrl,
  accessCredentials,
  notes,
  tests,
  deliveryVersion,
}: AcceptanceTestSectionProps) {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0); // 0 = intro, 1-n = tests, n+1 = complete
  const [testResults, setTestResults] = useState<Record<string, {
    passed: boolean;
    issueType?: string;
    description?: string;
  }>>({});
  const [currentIssueType, setCurrentIssueType] = useState('');
  const [currentDescription, setCurrentDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const totalSteps = tests.length + 2; // intro + tests + complete
  const currentTest = currentStep > 0 && currentStep <= tests.length ? tests[currentStep - 1] : null;
  const allTestsComplete = tests.every(t => testResults[t.id] !== undefined);
  const allTestsPassed = tests.every(t => testResults[t.id]?.passed);
  const failedTests = tests.filter(t => testResults[t.id]?.passed === false);

  const handleTestResult = async (passed: boolean) => {
    if (!currentTest) return;

    const result = {
      passed,
      issueType: passed ? undefined : currentIssueType,
      description: passed ? undefined : currentDescription,
    };

    setTestResults(prev => ({
      ...prev,
      [currentTest.id]: result,
    }));

    // Save to database
    const supabase = createClient();
    await supabase
      .from('acceptance_tests')
      .update({
        status: passed ? 'passed' : 'failed',
        buyer_response: result,
        tested_at: new Date().toISOString(),
      })
      .eq('id', currentTest.id);

    // Reset form and move to next
    setCurrentIssueType('');
    setCurrentDescription('');
    setCurrentStep(prev => prev + 1);
  };

  const handleApprove = async () => {
    setIsLoading(true);

    try {
      // Release payment
      const response = await fetch('/api/payments/release', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId }),
      });

      if (!response.ok) {
        throw new Error('Failed to release payment');
      }

      router.refresh();
    } catch (error) {
      console.error('Error approving:', error);
      alert('Failed to approve project. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestRevision = async () => {
    setIsLoading(true);
    const supabase = createClient();

    try {
      // Update delivery status
      await supabase
        .from('deliveries')
        .update({ status: 'revision_needed' })
        .eq('id', deliveryId);

      // Update project status
      await supabase
        .from('projects')
        .update({ status: 'revision_requested' })
        .eq('id', projectId);

      router.refresh();
    } catch (error) {
      console.error('Error requesting revision:', error);
      alert('Failed to request revision. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Intro Step
  if (currentStep === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Play className="w-5 h-5 text-primary-600" />
            Review Delivery (Version {deliveryVersion})
          </CardTitle>
          <CardDescription>
            Watch the demo video and test the solution to ensure it meets your requirements.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Demo Video */}
          {demoVideoUrl && (
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Demo Video</h4>
              <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                <a
                  href={demoVideoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-primary-600 hover:underline"
                >
                  <Play className="w-8 h-8" />
                  Watch Demo Video
                </a>
              </div>
            </div>
          )}

          {/* Access Details */}
          {(accessUrl || accessCredentials) && (
            <div className="p-4 bg-gray-50 rounded-lg space-y-3">
              <h4 className="font-semibold text-gray-900">Access Your Solution</h4>
              {accessUrl && (
                <div>
                  <p className="text-sm text-gray-500">Access URL</p>
                  <a
                    href={accessUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-600 hover:underline flex items-center gap-1"
                  >
                    {accessUrl}
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              )}
              {accessCredentials && (
                <div>
                  <p className="text-sm text-gray-500">Login Credentials</p>
                  <p className="font-mono text-sm bg-white p-2 rounded border">
                    {accessCredentials}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Builder Notes */}
          {notes && (
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Builder&apos;s Notes</h4>
              <p className="text-gray-600 bg-gray-50 p-4 rounded-lg">{notes}</p>
            </div>
          )}

          <div className="pt-4">
            <Button onClick={() => setCurrentStep(1)} className="w-full" size="lg">
              Start Acceptance Testing
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
            <p className="text-sm text-gray-500 text-center mt-2">
              {tests.length} tests to complete
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Test Steps
  if (currentTest) {
    const existingResult = testResults[currentTest.id];

    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-500">
              Test {currentStep} of {tests.length}
            </span>
            <Badge className={existingResult ? getStatusColor(existingResult.passed ? 'passed' : 'failed') : 'bg-gray-100 text-gray-800'}>
              {existingResult ? getStatusLabel(existingResult.passed ? 'passed' : 'failed') : 'Pending'}
            </Badge>
          </div>
          <CardTitle>{currentTest.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Instructions */}
          <div>
            <h4 className="font-semibold text-gray-900 mb-2">What to do:</h4>
            <p className="text-gray-700">{currentTest.instructions}</p>
          </div>

          {/* Expected Result */}
          <div className="p-4 bg-green-50 rounded-lg">
            <h4 className="font-semibold text-green-800 mb-1">Expected Result:</h4>
            <p className="text-green-700">{currentTest.expected_result}</p>
          </div>

          {/* Tips */}
          {currentTest.tips && Array.isArray(currentTest.tips) && currentTest.tips.length > 0 && (
            <div className="p-4 bg-blue-50 rounded-lg">
              <h4 className="font-semibold text-blue-800 mb-2">Tips:</h4>
              <ul className="list-disc list-inside text-blue-700 space-y-1">
                {currentTest.tips.map((tip: string, i: number) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Quick Links */}
          {accessUrl && (
            <a
              href={accessUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-primary-600 hover:underline"
            >
              Open Solution
              <ExternalLink className="w-4 h-4" />
            </a>
          )}

          {/* Result Buttons */}
          {!existingResult && (
            <div className="space-y-4 pt-4 border-t">
              <p className="font-medium text-gray-900">Did this test pass?</p>

              <div className="grid grid-cols-2 gap-4">
                <Button
                  variant="outline"
                  className="border-green-300 text-green-700 hover:bg-green-50"
                  onClick={() => handleTestResult(true)}
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Yes, it works!
                </Button>
                <Button
                  variant="outline"
                  className="border-red-300 text-red-700 hover:bg-red-50"
                  onClick={() => {
                    // Show issue form
                    const form = document.getElementById('issue-form');
                    form?.classList.remove('hidden');
                  }}
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  No, there&apos;s a problem
                </Button>
              </div>

              {/* Issue Form */}
              <div id="issue-form" className="hidden space-y-4 p-4 bg-red-50 rounded-lg">
                <h4 className="font-medium text-red-800">What went wrong?</h4>
                <div className="space-y-2">
                  {['Nothing happened', 'Got an error', 'Works but not as expected', 'Could not access', 'Other'].map(type => (
                    <label key={type} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="issueType"
                        value={type}
                        checked={currentIssueType === type}
                        onChange={(e) => setCurrentIssueType(e.target.value)}
                        className="text-red-600"
                      />
                      <span className="text-gray-700">{type}</span>
                    </label>
                  ))}
                </div>
                <Textarea
                  placeholder="Describe what you saw..."
                  value={currentDescription}
                  onChange={(e) => setCurrentDescription(e.target.value)}
                />
                <Button
                  variant="danger"
                  onClick={() => handleTestResult(false)}
                  disabled={!currentIssueType}
                >
                  Submit Issue
                </Button>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between pt-4">
            <Button
              variant="ghost"
              onClick={() => setCurrentStep(prev => prev - 1)}
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            {existingResult && (
              <Button onClick={() => setCurrentStep(prev => prev + 1)}>
                Next
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Complete Step
  return (
    <Card>
      <CardHeader>
        <CardTitle>Testing Complete</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Summary */}
        <div className="space-y-3">
          {tests.map((test, index) => {
            const result = testResults[test.id];
            return (
              <div
                key={test.id}
                className={`flex items-center justify-between p-3 rounded-lg ${
                  result?.passed ? 'bg-green-50' : 'bg-red-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-sm font-medium">
                    {index + 1}
                  </span>
                  <span className={result?.passed ? 'text-green-800' : 'text-red-800'}>
                    {test.title}
                  </span>
                </div>
                {result?.passed ? (
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-600" />
                )}
              </div>
            );
          })}
        </div>

        {allTestsPassed ? (
          <div className="text-center py-6">
            <PartyPopper className="w-12 h-12 text-green-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              All Tests Passed!
            </h3>
            <p className="text-gray-500 mb-6">
              Your solution is working correctly. Approve to release payment to the builder.
            </p>
            <Button
              onClick={handleApprove}
              size="lg"
              className="bg-green-600 hover:bg-green-700"
              isLoading={isLoading}
            >
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Approve & Release Payment
            </Button>
          </div>
        ) : (
          <div className="text-center py-6">
            <AlertCircle className="w-12 h-12 text-orange-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {failedTests.length} Test{failedTests.length > 1 ? 's' : ''} Failed
            </h3>
            <p className="text-gray-500 mb-6">
              Request a revision so the builder can fix the issues.
            </p>
            <Button
              onClick={handleRequestRevision}
              size="lg"
              variant="outline"
              className="border-orange-300 text-orange-700"
              isLoading={isLoading}
            >
              Request Revision
            </Button>
          </div>
        )}

        <Button
          variant="ghost"
          onClick={() => setCurrentStep(0)}
          className="w-full"
        >
          <ChevronLeft className="w-4 h-4 mr-2" />
          Back to Delivery Details
        </Button>
      </CardContent>
    </Card>
  );
}
