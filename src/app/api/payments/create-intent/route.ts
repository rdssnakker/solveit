import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createPaymentIntent, createCustomer } from '@/lib/stripe';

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

    // Get project details
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select(`
        *,
        builder:users!projects_builder_id_fkey (
          id,
          stripe_connect_id
        )
      `)
      .eq('id', projectId)
      .eq('buyer_id', user.id)
      .single();

    if (projectError || !project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    if (project.deposit_paid) {
      return NextResponse.json(
        { error: 'Deposit already paid' },
        { status: 400 }
      );
    }

    // Get or create customer
    let { data: userData } = await supabase
      .from('users')
      .select('stripe_customer_id, email, full_name')
      .eq('id', user.id)
      .single();

    let customerId = userData?.stripe_customer_id;

    if (!customerId && userData) {
      customerId = await createCustomer(
        userData.email,
        userData.full_name,
        user.id
      );

      await supabase
        .from('users')
        .update({ stripe_customer_id: customerId })
        .eq('id', user.id);
    }

    // Check if builder has connect account
    const builderConnectId = project.builder?.stripe_connect_id;

    if (!builderConnectId) {
      return NextResponse.json(
        { error: 'Builder has not set up payments yet' },
        { status: 400 }
      );
    }

    // Create payment intent (amount in cents)
    const amountInCents = project.deposit_amount * 100;

    const paymentIntent = await createPaymentIntent(
      amountInCents,
      customerId,
      builderConnectId,
      {
        projectId: project.id,
        buyerId: user.id,
        builderId: project.builder_id,
      }
    );

    // Save payment intent ID
    await supabase
      .from('projects')
      .update({ stripe_payment_intent_id: paymentIntent.id })
      .eq('id', projectId);

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
    });
  } catch (error) {
    console.error('Error creating payment intent:', error);
    return NextResponse.json(
      { error: 'Failed to create payment' },
      { status: 500 }
    );
  }
}
