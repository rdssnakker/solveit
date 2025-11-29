import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { capturePayment } from '@/lib/stripe';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { projectId } = body;

    if (!projectId) {
      return NextResponse.json(
        { error: 'Project ID is required' },
        { status: 400 }
      );
    }

    // Get project
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .eq('buyer_id', user.id)
      .single();

    if (projectError || !project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    if (!project.stripe_payment_intent_id) {
      return NextResponse.json(
        { error: 'No payment to release' },
        { status: 400 }
      );
    }

    // Capture the payment (release from escrow to builder)
    await capturePayment(project.stripe_payment_intent_id);

    // Update project status
    await supabase
      .from('projects')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
      })
      .eq('id', projectId);

    // Update problem status
    await supabase
      .from('problems')
      .update({ status: 'completed' })
      .eq('id', project.problem_id);

    // Update builder stats
    const { data: stats } = await supabase
      .from('builder_stats')
      .select('*')
      .eq('user_id', project.builder_id)
      .single();

    if (stats) {
      await supabase
        .from('builder_stats')
        .update({
          total_projects: stats.total_projects + 1,
          completed_projects: stats.completed_projects + 1,
        })
        .eq('user_id', project.builder_id);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error releasing payment:', error);
    return NextResponse.json(
      { error: 'Failed to release payment' },
      { status: 500 }
    );
  }
}
