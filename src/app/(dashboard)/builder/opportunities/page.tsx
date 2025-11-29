import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatRelativeTime } from '@/lib/utils';
import { Clock, CheckCircle2 } from 'lucide-react';

export default async function OpportunitiesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Get open problems with scopes
  const { data: problems } = await supabase
    .from('problems')
    .select(`
      *,
      scopes (*)
    `)
    .in('status', ['seeking_bids', 'bids_received'])
    .order('created_at', { ascending: false });

  // Get user's existing bids
  const { data: existingBids } = await supabase
    .from('bids')
    .select('problem_id')
    .eq('builder_id', user?.id);

  const biddedProblemIds = new Set(existingBids?.map(b => b.problem_id) || []);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Find Work</h1>
        <p className="text-gray-500">Browse open opportunities and submit bids</p>
      </div>

      {/* Filters - placeholder for now */}
      <div className="flex items-center gap-4">
        <Badge variant="info" className="bg-primary-100 text-primary-800">
          All Categories
        </Badge>
      </div>

      {/* Opportunities List */}
      <div className="space-y-4">
        {problems && problems.length > 0 ? (
          problems.map((problem) => {
            const scope = problem.scopes?.[0];
            const hasBid = biddedProblemIds.has(problem.id);

            return (
              <Link key={problem.id} href={`/builder/opportunities/${problem.id}`}>
                <Card className="hover:border-primary-300 hover:shadow-md transition-all cursor-pointer">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-6">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900 truncate">
                            {scope?.title || 'Opportunity'}
                          </h3>
                          {hasBid && (
                            <Badge className="bg-green-100 text-green-800">
                              Bid Submitted
                            </Badge>
                          )}
                        </div>

                        <p className="text-gray-600 line-clamp-2 mb-4">
                          {scope?.summary || problem.description}
                        </p>

                        {/* Deliverables preview */}
                        {scope && (
                          <div className="flex flex-wrap gap-2 mb-4">
                            {scope.deliverables.slice(0, 3).map((d: string, i: number) => (
                              <span
                                key={i}
                                className="inline-flex items-center gap-1 text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded"
                              >
                                <CheckCircle2 className="w-3 h-3 text-green-600" />
                                {d.length > 40 ? d.substring(0, 40) + '...' : d}
                              </span>
                            ))}
                            {scope.deliverables.length > 3 && (
                              <span className="text-xs text-gray-500 px-2 py-1">
                                +{scope.deliverables.length - 3} more
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex items-center gap-6 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {scope?.estimated_days_min}-{scope?.estimated_days_max} days
                          </span>
                          {problem.industry && (
                            <span>{problem.industry}</span>
                          )}
                          <span>Posted {formatRelativeTime(problem.created_at)}</span>
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <p className="text-xl font-bold text-gray-900">
                          {scope ? (
                            <>
                              {formatCurrency(scope.price_min)} - {formatCurrency(scope.price_max)}
                            </>
                          ) : (
                            'View Details'
                          )}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                          Budget Range
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })
        ) : (
          <Card>
            <CardContent className="py-16 text-center">
              <p className="text-gray-500">No open opportunities at the moment</p>
              <p className="text-sm text-gray-400 mt-1">
                Check back later for new projects
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
