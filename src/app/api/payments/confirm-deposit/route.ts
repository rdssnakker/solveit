import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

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

    // Update project status
    const { error: updateError } = await supabase
      .from('projects')
      .update({
        deposit_paid: true,
        status: 'in_progress',
        started_at: new Date().toISOString(),
      })
      .eq('id', projectId)
      .eq('buyer_id', user.id);

    if (updateError) {
      throw updateError;
    }

    // Update problem status
    const { data: project } = await supabase
      .from('projects')
      .select('problem_id')
      .eq('id', projectId)
      .single();

    if (project) {
      await supabase
        .from('problems')
        .update({ status: 'in_progress' })
        .eq('id', project.problem_id);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error confirming deposit:', error);
    return NextResponse.json(
      { error: 'Failed to confirm deposit' },
      { status: 500 }
    );
  }
}
