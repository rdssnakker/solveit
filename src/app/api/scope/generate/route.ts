import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { generateScope } from '@/lib/openai';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { problemId, description, industry, currentTools } = body;

    if (!description) {
      return NextResponse.json(
        { error: 'Problem description is required' },
        { status: 400 }
      );
    }

    // Generate scope using AI
    const scope = await generateScope(description, industry, currentTools);

    // If problemId provided, save to database
    if (problemId) {
      // Update problem status
      await supabase
        .from('problems')
        .update({ status: 'pending_acceptance' })
        .eq('id', problemId)
        .eq('buyer_id', user.id);

      // Insert scope
      const { error: scopeError } = await supabase.from('scopes').upsert({
        problem_id: problemId,
        title: scope.title,
        summary: scope.summary,
        deliverables: scope.deliverables,
        estimated_days_min: scope.estimated_days_min,
        estimated_days_max: scope.estimated_days_max,
        price_min: scope.price_min,
        price_max: scope.price_max,
        acceptance_tests: scope.acceptance_tests,
      });

      if (scopeError) {
        console.error('Error saving scope:', scopeError);
        return NextResponse.json(
          { error: 'Failed to save scope' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ scope });
  } catch (error) {
    console.error('Error generating scope:', error);
    return NextResponse.json(
      { error: 'Failed to generate scope' },
      { status: 500 }
    );
  }
}
