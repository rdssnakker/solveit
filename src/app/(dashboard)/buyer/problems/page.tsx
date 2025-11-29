import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getStatusColor, getStatusLabel, formatCurrency, formatRelativeTime } from '@/lib/utils';
import { Plus, FileText } from 'lucide-react';

export default async function ProblemsListPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: problems } = await supabase
    .from('problems')
    .select(`
      *,
      scopes (*)
    `)
    .eq('buyer_id', user?.id)
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Problems</h1>
          <p className="text-gray-500">All your submitted problems and their status</p>
        </div>
        <Link href="/buyer/problems/new">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            New Problem
          </Button>
        </Link>
      </div>

      {/* Problems List */}
      <div className="space-y-4">
        {problems && problems.length > 0 ? (
          problems.map((problem) => {
            const scope = problem.scopes?.[0];
            return (
              <Link key={problem.id} href={`/buyer/problems/${problem.id}`}>
                <Card className="hover:border-primary-300 hover:shadow-md transition-all cursor-pointer">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-6">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900 truncate">
                            {scope?.title || problem.title || 'Untitled Problem'}
                          </h3>
                          <Badge className={getStatusColor(problem.status)}>
                            {getStatusLabel(problem.status)}
                          </Badge>
                        </div>
                        <p className="text-gray-600 line-clamp-2 mb-4">
                          {problem.description}
                        </p>
                        <div className="flex items-center gap-6 text-sm text-gray-500">
                          {scope && (
                            <span>
                              {formatCurrency(scope.price_min)} - {formatCurrency(scope.price_max)}
                            </span>
                          )}
                          <span>Created {formatRelativeTime(problem.created_at)}</span>
                        </div>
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
              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">No problems yet</p>
              <Link href="/buyer/problems/new">
                <Button>Create your first problem</Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
