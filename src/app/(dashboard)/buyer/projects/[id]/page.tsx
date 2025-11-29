import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getStatusColor, getStatusLabel, formatCurrency, formatDate } from '@/lib/utils';
import { ArrowLeft, User, CheckCircle2, Clock } from 'lucide-react';
import { PaymentSection } from './payment-section';
import { AcceptanceTestSection } from './acceptance-test-section';

export default async function ProjectDetailPage({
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
      bids (*),
      builder:users!projects_builder_id_fkey (
        id,
        full_name,
        company_name,
        avatar_url
      )
    `)
    .eq('id', id)
    .eq('buyer_id', user.id)
    .single();

  if (error || !project) notFound();

  // Get scope
  const { data: scope } = await supabase
    .from('scopes')
    .select('*')
    .eq('problem_id', project.problem_id)
    .single();

  // Get latest delivery
  const { data: delivery } = await supabase
    .from('deliveries')
    .select('*')
    .eq('project_id', id)
    .order('version', { ascending: false })
    .limit(1)
    .single();

  // Get acceptance tests for latest delivery
  const { data: acceptanceTests } = delivery
    ? await supabase
        .from('acceptance_tests')
        .select('*')
        .eq('delivery_id', delivery.id)
        .order('created_at', { ascending: true })
    : { data: [] };

  const needsPayment = project.status === 'builder_selected' && !project.deposit_paid;
  const hasDelivery = !!delivery;
  const showAcceptanceTests = hasDelivery && ['delivered', 'in_review', 'revision_requested'].includes(project.status);

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/buyer/projects"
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
              Started {project.started_at ? formatDate(project.started_at) : 'Awaiting deposit'}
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
          {/* Payment Section */}
          {needsPayment && (
            <PaymentSection
              projectId={project.id}
              depositAmount={project.deposit_amount}
              totalPrice={project.price}
            />
          )}

          {/* Acceptance Tests */}
          {showAcceptanceTests && delivery && acceptanceTests && (
            <AcceptanceTestSection
              projectId={project.id}
              deliveryId={delivery.id}
              demoVideoUrl={delivery.demo_video_url}
              accessUrl={delivery.access_url}
              accessCredentials={delivery.access_credentials}
              notes={delivery.notes}
              tests={acceptanceTests}
              deliveryVersion={delivery.version}
            />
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

          {/* In Progress Status */}
          {project.status === 'in_progress' && !hasDelivery && (
            <Card>
              <CardContent className="py-12 text-center">
                <Clock className="w-12 h-12 text-blue-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Work in Progress
                </h3>
                <p className="text-gray-500 max-w-md mx-auto">
                  Your builder is working on your solution. You&apos;ll be notified when they submit their delivery for your review.
                </p>
              </CardContent>
            </Card>
          )}

          {/* Completed Status */}
          {project.status === 'completed' && (
            <Card>
              <CardContent className="py-12 text-center">
                <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Project Completed
                </h3>
                <p className="text-gray-500 max-w-md mx-auto">
                  This project has been successfully completed and payment has been released to the builder.
                </p>
                {project.completed_at && (
                  <p className="text-sm text-gray-400 mt-2">
                    Completed on {formatDate(project.completed_at)}
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Builder Info */}
          <Card>
            <CardHeader>
              <CardTitle>Your Builder</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center">
                  {project.builder?.avatar_url ? (
                    <img
                      src={project.builder.avatar_url}
                      alt={project.builder.full_name}
                      className="w-12 h-12 rounded-full"
                    />
                  ) : (
                    <User className="w-6 h-6 text-primary-600" />
                  )}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">
                    {project.builder?.full_name}
                  </p>
                  {project.builder?.company_name && (
                    <p className="text-sm text-gray-500">
                      {project.builder.company_name}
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
                <p className="text-sm text-gray-500">Total Price</p>
                <p className="text-xl font-bold text-gray-900">
                  {formatCurrency(project.price)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Deposit (50%)</p>
                <p className="text-lg font-semibold text-gray-900">
                  {formatCurrency(project.deposit_amount)}
                  {project.deposit_paid && (
                    <Badge className="ml-2 bg-green-100 text-green-800">Paid</Badge>
                  )}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Estimated Delivery</p>
                <p className="text-lg font-semibold text-gray-900">
                  {project.bids?.estimated_days} days
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Help */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Need Help?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                If you have any issues with this project, please contact support.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
