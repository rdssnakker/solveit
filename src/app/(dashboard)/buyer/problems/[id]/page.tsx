import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getStatusColor, getStatusLabel, formatCurrency, formatRelativeTime } from '@/lib/utils';
import { ArrowLeft, CheckCircle2, Clock, Star, User } from 'lucide-react';
import { SelectBidButton } from './select-bid-button';

export default async function ProblemDetailPage({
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
    .eq('buyer_id', user.id)
    .single();

  if (error || !problem) notFound();

  const scope = problem.scopes?.[0];

  // Get bids with builder info
  const { data: bids } = await supabase
    .from('bids')
    .select(`
      *,
      builder:users!bids_builder_id_fkey (
        id,
        full_name,
        company_name,
        avatar_url
      )
    `)
    .eq('problem_id', id)
    .order('created_at', { ascending: true });

  // Get builder stats for each bid
  const builderIds = bids?.map(b => b.builder_id) || [];
  const { data: builderStats } = await supabase
    .from('builder_stats')
    .select('*')
    .in('user_id', builderIds);

  const statsMap = new Map(builderStats?.map(s => [s.user_id, s]) || []);

  // Check if we have a project
  const { data: project } = await supabase
    .from('projects')
    .select('*')
    .eq('problem_id', id)
    .single();

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/buyer/problems"
          className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Problems
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {scope?.title || problem.title || 'Problem Details'}
            </h1>
            <p className="text-gray-500 mt-1">{scope?.summary}</p>
          </div>
          <Badge className={getStatusColor(problem.status)}>
            {getStatusLabel(problem.status)}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Original Problem */}
          <Card>
            <CardHeader>
              <CardTitle>Original Problem</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700 whitespace-pre-wrap">{problem.description}</p>
              {(problem.industry || problem.current_tools) && (
                <div className="mt-4 pt-4 border-t border-gray-200 flex gap-6">
                  {problem.industry && (
                    <div>
                      <p className="text-sm text-gray-500">Industry</p>
                      <p className="text-gray-900">{problem.industry}</p>
                    </div>
                  )}
                  {problem.current_tools && (
                    <div>
                      <p className="text-sm text-gray-500">Current Tools</p>
                      <p className="text-gray-900">{problem.current_tools}</p>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Scope Details */}
          {scope && (
            <Card>
              <CardHeader>
                <CardTitle>Scope & Deliverables</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <ul className="space-y-2">
                  {scope.deliverables.map((deliverable: string, index: number) => (
                    <li key={index} className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">{deliverable}</span>
                    </li>
                  ))}
                </ul>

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
              </CardContent>
            </Card>
          )}

          {/* Bids Section */}
          {['seeking_bids', 'bids_received'].includes(problem.status) && (
            <Card>
              <CardHeader>
                <CardTitle>Builder Bids</CardTitle>
                <CardDescription>
                  {bids && bids.length > 0
                    ? `${bids.length} builder${bids.length > 1 ? 's' : ''} have bid on your project`
                    : 'Waiting for builders to submit bids...'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {bids && bids.length > 0 ? (
                  <div className="space-y-4">
                    {bids.map((bid) => {
                      const stats = statsMap.get(bid.builder_id);
                      return (
                        <div
                          key={bid.id}
                          className="p-4 border border-gray-200 rounded-lg hover:border-primary-300 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-4">
                              <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center">
                                {bid.builder?.avatar_url ? (
                                  <img
                                    src={bid.builder.avatar_url}
                                    alt={bid.builder.full_name}
                                    className="w-12 h-12 rounded-full"
                                  />
                                ) : (
                                  <User className="w-6 h-6 text-primary-600" />
                                )}
                              </div>
                              <div>
                                <p className="font-semibold text-gray-900">
                                  {bid.builder?.full_name}
                                </p>
                                {bid.builder?.company_name && (
                                  <p className="text-sm text-gray-500">
                                    {bid.builder.company_name}
                                  </p>
                                )}
                                <div className="flex items-center gap-4 mt-2 text-sm">
                                  {stats && (
                                    <>
                                      <span className="flex items-center gap-1 text-gray-600">
                                        <Star className="w-4 h-4 text-yellow-500" />
                                        {stats.average_rating.toFixed(1)} ({stats.total_ratings})
                                      </span>
                                      <span className="text-gray-600">
                                        {stats.completed_projects} completed
                                      </span>
                                    </>
                                  )}
                                  {bid.similar_projects_count > 0 && (
                                    <span className="text-green-600">
                                      {bid.similar_projects_count} similar projects
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-xl font-bold text-gray-900">
                                {formatCurrency(bid.price)}
                              </p>
                              <p className="text-sm text-gray-500 flex items-center justify-end gap-1">
                                <Clock className="w-4 h-4" />
                                {bid.estimated_days} days
                              </p>
                            </div>
                          </div>
                          {bid.message && (
                            <p className="mt-4 text-gray-600 text-sm bg-gray-50 p-3 rounded">
                              &ldquo;{bid.message}&rdquo;
                            </p>
                          )}
                          <div className="mt-4 flex justify-end">
                            <SelectBidButton
                              bidId={bid.id}
                              problemId={problem.id}
                              builderId={bid.builder_id}
                              price={bid.price}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No bids yet</p>
                    <p className="text-sm text-gray-400 mt-1">
                      Builders are reviewing your problem. Check back soon!
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Project Info (if exists) */}
          {project && (
            <Card>
              <CardHeader>
                <CardTitle>Project Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500">Status</p>
                    <Badge className={getStatusColor(project.status)}>
                      {getStatusLabel(project.status)}
                    </Badge>
                  </div>
                  <Link href={`/buyer/projects/${project.id}`}>
                    <Button>View Project</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Created</p>
                    <p className="text-xs text-gray-500">
                      {formatRelativeTime(problem.created_at)}
                    </p>
                  </div>
                </div>
                {scope && (
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">Scope Generated</p>
                      <p className="text-xs text-gray-500">
                        {formatRelativeTime(scope.created_at)}
                      </p>
                    </div>
                  </div>
                )}
                {bids && bids.length > 0 && (
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {bids.length} Bid{bids.length > 1 ? 's' : ''} Received
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatRelativeTime(bids[bids.length - 1].created_at)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {scope && (
            <Card>
              <CardHeader>
                <CardTitle>Acceptance Tests</CardTitle>
                <CardDescription>
                  {scope.acceptance_tests.length} tests to verify the solution
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {scope.acceptance_tests.map((test: { id: string; title: string }, index: number) => (
                    <div key={test.id} className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-gray-100 text-gray-600 text-xs font-medium flex items-center justify-center">
                        {index + 1}
                      </span>
                      <span className="text-sm text-gray-700">{test.title}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
