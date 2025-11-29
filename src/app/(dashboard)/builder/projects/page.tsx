import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getStatusColor, getStatusLabel, formatCurrency, formatRelativeTime } from '@/lib/utils';
import { FolderKanban, User } from 'lucide-react';

export default async function BuilderProjectsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: projects } = await supabase
    .from('projects')
    .select(`
      *,
      problems (title, description),
      buyer:users!projects_buyer_id_fkey (full_name, company_name)
    `)
    .eq('builder_id', user?.id)
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Projects</h1>
        <p className="text-gray-500">Manage your active and completed projects</p>
      </div>

      {/* Projects List */}
      <div className="space-y-4">
        {projects && projects.length > 0 ? (
          projects.map((project) => (
            <Link key={project.id} href={`/builder/projects/${project.id}`}>
              <Card className="hover:border-primary-300 hover:shadow-md transition-all cursor-pointer">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-6">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 truncate">
                          {project.problems?.title || 'Project'}
                        </h3>
                        <Badge className={getStatusColor(project.status)}>
                          {getStatusLabel(project.status)}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600 mb-4">
                        <User className="w-4 h-4" />
                        <span>Client: {project.buyer?.full_name}</span>
                      </div>
                      <div className="flex items-center gap-6 text-sm text-gray-500">
                        <span className="font-medium text-gray-900">
                          Earnings: {formatCurrency(project.price * 0.9)}
                        </span>
                        <span>Started {formatRelativeTime(project.created_at)}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))
        ) : (
          <Card>
            <CardContent className="py-16 text-center">
              <FolderKanban className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 mb-2">No projects yet</p>
              <p className="text-sm text-gray-400">
                Win a bid to get your first project
              </p>
              <Link href="/builder/opportunities" className="mt-4 inline-block">
                <Badge className="bg-primary-100 text-primary-800 hover:bg-primary-200 cursor-pointer">
                  Find opportunities
                </Badge>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
