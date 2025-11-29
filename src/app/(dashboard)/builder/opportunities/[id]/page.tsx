import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatRelativeTime } from '@/lib/utils';
import { ArrowLeft, CheckCircle2, Clock } from 'lucide-react';
import { BidForm } from './bid-form';

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  // Get problem with scope
  const { data: problem, error } = await supabase
    .from('problems')
    .select(`
      *,
      scopes (*)
    `)
    .eq('id', id)
    .in('status', ['seeking_bids', 'bids_received'])
    .single();

  if (error || !problem) notFound();

  const scope = problem.scopes?.[0];

  // Check if builder already bid
  const { data: existingBid } = await supabase
    .from('bids')
    .select('*')
    .eq('problem_id', id)
    .eq('builder_id', user.id)
    .single();

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/builder/opportunities"
          className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Opportunities
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {scope?.title || 'Opportunity Details'}
            </h1>
            <p className="text-gray-500 mt-1 flex items-center gap-4">
              <span>Posted {formatRelativeTime(problem.created_at)}</span>
              {problem.industry && (
                <>
                  <span>•</span>
                  <span>{problem.industry}</span>
                </>
              )}
            </p>
          </div>
          {existingBid && (
            <Badge className="bg-green-100 text-green-800">
              Bid Submitted
            </Badge>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Scope Details */}
          {scope && (
            <Card>
              <CardHeader>
                <CardTitle>Project Scope</CardTitle>
                <CardDescription>{scope.summary}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Deliverables */}
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Deliverables</h4>
                  <ul className="space-y-2">
                    {scope.deliverables.map((deliverable: string, index: number) => (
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
                    <p className="text-sm text-gray-500 mb-1">Budget Range</p>
                    <p className="text-xl font-semibold text-gray-900">
                      {formatCurrency(scope.price_min)} - {formatCurrency(scope.price_max)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Original Problem */}
          <Card>
            <CardHeader>
              <CardTitle>Client&apos;s Problem Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700 whitespace-pre-wrap">{problem.description}</p>
              {problem.current_tools && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <p className="text-sm text-gray-500">Current Tools</p>
                  <p className="text-gray-900">{problem.current_tools}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Acceptance Tests */}
          {scope && (
            <Card>
              <CardHeader>
                <CardTitle>Acceptance Criteria</CardTitle>
                <CardDescription>
                  The client will use these tests to verify your solution works
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {scope.acceptance_tests.map((test: { id: string; title: string; instructions: string; expected_result: string }, index: number) => (
                    <div key={test.id} className="p-4 border border-gray-200 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-600 text-xs font-medium flex items-center justify-center">
                          {index + 1}
                        </span>
                        <span className="font-medium text-gray-900">{test.title}</span>
                      </div>
                      <p className="text-sm text-gray-600 ml-8 mb-2">
                        {test.instructions}
                      </p>
                      <p className="text-sm text-green-600 ml-8">
                        Expected: {test.expected_result}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar - Bid Form */}
        <div className="space-y-6">
          {existingBid ? (
            <Card>
              <CardHeader>
                <CardTitle>Your Bid</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500">Your Price</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatCurrency(existingBid.price)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Delivery Time</p>
                  <p className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    {existingBid.estimated_days} days
                  </p>
                </div>
                {existingBid.message && (
                  <div>
                    <p className="text-sm text-gray-500">Your Message</p>
                    <p className="text-gray-700 mt-1">{existingBid.message}</p>
                  </div>
                )}
                <div className="pt-4 border-t border-gray-200">
                  <Badge className="bg-yellow-100 text-yellow-800">
                    Waiting for client response
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ) : (
            <BidForm
              problemId={problem.id}
              priceMin={scope?.price_min || 0}
              priceMax={scope?.price_max || 0}
              daysMin={scope?.estimated_days_min || 1}
              daysMax={scope?.estimated_days_max || 7}
            />
          )}

          {/* Tips */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tips for Winning</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  Bid within the budget range
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  Be realistic about timeline
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  Mention relevant experience
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                  Explain your approach briefly
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
