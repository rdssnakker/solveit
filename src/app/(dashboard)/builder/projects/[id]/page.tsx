import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getStatusColor, getStatusLabel, formatCurrency, formatDate } from '@/lib/utils';
import { ArrowLeft, User, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { DeliveryForm } from './delivery-form';

export default async function BuilderProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  // Get project with all related data
  const { data: project, error } = await supabase
    .from('projects')
    .select(`
      *,
      problems (*),
      buyer:users!projects_buyer_id_fkey (
        id,
        full_name,
        company_name
      )
    `)
    .eq('id', id)
    .eq('builder_id', user.id)
    .single();

  if (error || !project) notFound();

  // Get scope
  const { data: scope } = await supabase
    .from('scopes')
    .select('*')
    .eq('problem_id', project.problem_id)
    .single();

  // Get deliveries
  const { data: deliveries } = await supabase
    .from('deliveries')
    .select('*')
    .eq('project_id', id)
    .order('version', { ascending: false });

  const latestDelivery = deliveries?.[0];
  const canSubmitDelivery = ['in_progress', 'revision_requested'].includes(project.status);
  const nextVersion = (latestDelivery?.version || 0) + 1;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/builder/projects"
          className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Projects
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {scope?.title || project.problems?.title || 'Project Details'}
            </h1>
            <p className="text-gray-500 mt-1">
              Started {project.started_at ? formatDate(project.started_at) : 'Pending'}
            </p>
          </div>
          <Badge className={getStatusColor(project.status)}>
            {getStatusLabel(project.status)}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Status Alert */}
          {project.status === 'revision_requested' && (
            <Card className="border-orange-200 bg-orange-50">
              <CardContent className="py-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-orange-800">Revision Requested</p>
                    <p className="text-sm text-orange-700">
                      The client has requested changes. Please review the failed tests and submit a new delivery.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Delivery Form */}
          {canSubmitDelivery && scope && (
            <DeliveryForm
              projectId={project.id}
              version={nextVersion}
              acceptanceTests={scope.acceptance_tests}
            />
          )}

          {/* Previous Deliveries */}
          {deliveries && deliveries.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Delivery History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {deliveries.map((delivery) => (
                    <div
                      key={delivery.id}
                      className="p-4 border border-gray-200 rounded-lg"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium">Version {delivery.version}</span>
                        <Badge className={getStatusColor(delivery.status)}>
                          {getStatusLabel(delivery.status)}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-500">
                        Submitted {formatDate(delivery.created_at)}
                      </p>
                      {delivery.notes && (
                        <p className="text-sm text-gray-600 mt-2">{delivery.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Scope Details */}
          {scope && (
            <Card>
              <CardHeader>
                <CardTitle>Scope & Deliverables</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-600">{scope.summary}</p>
                <ul className="space-y-2">
                  {scope.deliverables.map((deliverable: string, index: number) => (
                    <li key={index} className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700">{deliverable}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Acceptance Criteria */}
          {scope && (
            <Card>
              <CardHeader>
                <CardTitle>Acceptance Criteria</CardTitle>
                <CardDescription>
                  The client will use these tests to verify your work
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

          {/* Completed */}
          {project.status === 'completed' && (
            <Card>
              <CardContent className="py-12 text-center">
                <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Project Completed!
                </h3>
                <p className="text-gray-500 max-w-md mx-auto">
                  Great work! The client has approved your delivery and payment has been released.
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Client Info */}
          <Card>
            <CardHeader>
              <CardTitle>Client</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
                  <User className="w-6 h-6 text-gray-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">
                    {project.buyer?.full_name}
                  </p>
                  {project.buyer?.company_name && (
                    <p className="text-sm text-gray-500">
                      {project.buyer.company_name}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Project Details */}
          <Card>
            <CardHeader>
              <CardTitle>Project Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-gray-500">Your Earnings</p>
                <p className="text-xl font-bold text-gray-900">
                  {formatCurrency(project.price * 0.9)}
                </p>
                <p className="text-xs text-gray-500">
                  After 10% platform fee
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Project Value</p>
                <p className="text-lg font-semibold text-gray-900">
                  {formatCurrency(project.price)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Deposit Status</p>
                <Badge className={project.deposit_paid ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                  {project.deposit_paid ? 'Paid' : 'Pending'}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Timeline */}
          <Card>
            <CardHeader>
              <CardTitle>Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Project Created</p>
                    <p className="text-xs text-gray-500">
                      {formatDate(project.created_at)}
                    </p>
                  </div>
                </div>
                {project.started_at && (
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">Work Started</p>
                      <p className="text-xs text-gray-500">
                        {formatDate(project.started_at)}
                      </p>
                    </div>
                  </div>
                )}
                {deliveries && deliveries.length > 0 && (
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-blue-500" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {deliveries.length} Delivery(s) Submitted
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
