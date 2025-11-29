import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getStatusColor, getStatusLabel, formatRelativeTime, formatCurrency } from '@/lib/utils';
import { Search, FolderKanban, DollarSign, Star } from 'lucide-react';

export default async function BuilderDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Get builder stats
  const { data: stats } = await supabase
    .from('builder_stats')
    .select('*')
    .eq('user_id', user?.id)
    .single();

  // Get active bids
  const { data: activeBids } = await supabase
    .from('bids')
    .select(`
      *,
      problem:problems (
        id,
        description,
        status,
        scopes (title, price_min, price_max)
      )
    `)
    .eq('builder_id', user?.id)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(5);

  // Get active projects
  const { data: activeProjects } = await supabase
    .from('projects')
    .select(`
      *,
      problems (title, description),
      buyer:users!projects_buyer_id_fkey (full_name)
    `)
    .eq('builder_id', user?.id)
    .in('status', ['in_progress', 'delivered', 'in_review', 'revision_requested'])
    .order('updated_at', { ascending: false })
    .limit(5);

  // Get available opportunities count
  const { count: opportunitiesCount } = await supabase
    .from('problems')
    .select('*', { count: 'exact', head: true })
    .in('status', ['seeking_bids', 'bids_received']);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Builder Dashboard</h1>
          <p className="text-gray-500">Find work and manage your projects</p>
        </div>
        <Link href="/builder/opportunities">
          <Button>
            <Search className="w-4 h-4 mr-2" />
            Find Work
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-100 rounded-lg">
                <Search className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{opportunitiesCount || 0}</p>
                <p className="text-sm text-gray-500">Open Opportunities</p>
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
                <p className="text-2xl font-bold">{stats?.completed_projects || 0}</p>
                <p className="text-sm text-gray-500">Completed Projects</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-yellow-100 rounded-lg">
                <Star className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {stats?.average_rating ? stats.average_rating.toFixed(1) : 'N/A'}
                </p>
                <p className="text-sm text-gray-500">Average Rating</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-100 rounded-lg">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {stats?.on_time_delivery_rate ? `${stats.on_time_delivery_rate}%` : '100%'}
                </p>
                <p className="text-sm text-gray-500">On-Time Delivery</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Active Bids */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Pending Bids</CardTitle>
            <Link href="/builder/bids" className="text-sm text-primary-600 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {activeBids && activeBids.length > 0 ? (
              <div className="space-y-4">
                {activeBids.map((bid) => (
                  <Link
                    key={bid.id}
                    href={`/builder/opportunities/${bid.problem_id}`}
                    className="block p-4 rounded-lg border border-gray-200 hover:border-primary-300 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {bid.problem?.scopes?.[0]?.title || 'Opportunity'}
                        </p>
                        <p className="text-sm text-gray-500 line-clamp-1 mt-1">
                          {bid.problem?.description}
                        </p>
                        <p className="text-sm text-gray-600 mt-2">
                          Your bid: {formatCurrency(bid.price)}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <Badge className="bg-yellow-100 text-yellow-800">
                          Pending
                        </Badge>
                        <span className="text-xs text-gray-400">
                          {formatRelativeTime(bid.created_at)}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Search className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No pending bids</p>
                <Link href="/builder/opportunities">
                  <Button variant="outline" className="mt-4">
                    Find opportunities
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
            <Link href="/builder/projects" className="text-sm text-primary-600 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {activeProjects && activeProjects.length > 0 ? (
              <div className="space-y-4">
                {activeProjects.map((project) => (
                  <Link
                    key={project.id}
                    href={`/builder/projects/${project.id}`}
                    className="block p-4 rounded-lg border border-gray-200 hover:border-primary-300 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {project.problems?.title || 'Project'}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                          Client: {project.buyer?.full_name}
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
                  Win a bid to start a project
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
