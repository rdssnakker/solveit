import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getStatusColor, getStatusLabel, formatRelativeTime, formatCurrency } from '@/lib/utils';
import { Plus, FileText, FolderKanban, Clock } from 'lucide-react';

export default async function BuyerDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Get problem counts
  const { data: problems } = await supabase
    .from('problems')
    .select('id, status')
    .eq('buyer_id', user?.id);

  // Get recent problems with scopes
  const { data: recentProblems } = await supabase
    .from('problems')
    .select(`
      *,
      scopes (*)
    `)
    .eq('buyer_id', user?.id)
    .order('created_at', { ascending: false })
    .limit(5);

  // Get active projects
  const { data: activeProjects } = await supabase
    .from('projects')
    .select(`
      *,
      problems (*),
      builder:users!projects_builder_id_fkey (full_name)
    `)
    .eq('buyer_id', user?.id)
    .in('status', ['in_progress', 'delivered', 'in_review', 'revision_requested'])
    .order('updated_at', { ascending: false })
    .limit(5);

  const stats = {
    total: problems?.length || 0,
    seeking: problems?.filter(p => p.status === 'seeking_bids' || p.status === 'bids_received').length || 0,
    active: problems?.filter(p => ['in_progress', 'delivered', 'in_review'].includes(p.status)).length || 0,
    completed: problems?.filter(p => p.status === 'completed').length || 0,
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500">Track your problems and projects</p>
        </div>
        <Link href="/buyer/problems/new">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            New Problem
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-gray-100 rounded-lg">
                <FileText className="w-6 h-6 text-gray-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-gray-500">Total Problems</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-100 rounded-lg">
                <Clock className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.seeking}</p>
                <p className="text-sm text-gray-500">Awaiting Bids</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-100 rounded-lg">
                <FolderKanban className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.active}</p>
                <p className="text-sm text-gray-500">Active Projects</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-100 rounded-lg">
                <FileText className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.completed}</p>
                <p className="text-sm text-gray-500">Completed</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Problems */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Problems</CardTitle>
            <Link href="/buyer/problems" className="text-sm text-primary-600 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {recentProblems && recentProblems.length > 0 ? (
              <div className="space-y-4">
                {recentProblems.map((problem) => (
                  <Link
                    key={problem.id}
                    href={`/buyer/problems/${problem.id}`}
                    className="block p-4 rounded-lg border border-gray-200 hover:border-primary-300 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {problem.scopes?.[0]?.title || problem.title || 'Untitled Problem'}
                        </p>
                        <p className="text-sm text-gray-500 line-clamp-1 mt-1">
                          {problem.description}
                        </p>
                        {problem.scopes?.[0] && (
                          <p className="text-sm text-gray-600 mt-2">
                            {formatCurrency(problem.scopes[0].price_min)} - {formatCurrency(problem.scopes[0].price_max)}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <Badge className={getStatusColor(problem.status)}>
                          {getStatusLabel(problem.status)}
                        </Badge>
                        <span className="text-xs text-gray-400">
                          {formatRelativeTime(problem.created_at)}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No problems yet</p>
                <Link href="/buyer/problems/new">
                  <Button variant="outline" className="mt-4">
                    Create your first problem
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Active Projects */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Active Projects</CardTitle>
            <Link href="/buyer/projects" className="text-sm text-primary-600 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {activeProjects && activeProjects.length > 0 ? (
              <div className="space-y-4">
                {activeProjects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/buyer/projects/${project.id}`}
                    className="block p-4 rounded-lg border border-gray-200 hover:border-primary-300 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {project.problems?.title || 'Project'}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                          Builder: {project.builder?.full_name}
                        </p>
                        <p className="text-sm text-gray-600 mt-1">
                          {formatCurrency(project.price)}
                        </p>
                      </div>
                      <Badge className={getStatusColor(project.status)}>
                        {getStatusLabel(project.status)}
                      </Badge>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <FolderKanban className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No active projects</p>
                <p className="text-sm text-gray-400 mt-1">
                  Projects will appear here once you select a builder
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
