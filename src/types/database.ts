export type UserRole = 'buyer' | 'builder' | 'admin';

export type ProblemStatus =
  | 'draft'           // Buyer started but not submitted
  | 'scoping'         // AI is generating scope
  | 'pending_acceptance' // Scope ready, waiting for buyer to accept
  | 'seeking_bids'    // Buyer accepted, looking for builders
  | 'bids_received'   // Has bids, buyer reviewing
  | 'builder_selected' // Buyer selected builder, awaiting deposit
  | 'in_progress'     // Deposit paid, work started
  | 'delivered'       // Builder submitted deliverable
  | 'in_review'       // Buyer reviewing/testing
  | 'revision_requested' // Buyer requested changes
  | 'completed'       // All tests passed, funds released
  | 'disputed'        // In dispute resolution
  | 'cancelled';      // Cancelled

export type BidStatus =
  | 'pending'         // Submitted, awaiting buyer review
  | 'selected'        // Buyer selected this bid
  | 'rejected'        // Buyer selected another bid
  | 'withdrawn';      // Builder withdrew bid

export type AcceptanceTestStatus =
  | 'pending'         // Not yet tested
  | 'passed'          // Test passed
  | 'failed';         // Test failed

export type DeliveryStatus =
  | 'pending'         // Awaiting delivery
  | 'submitted'       // Builder submitted
  | 'under_review'    // Buyer reviewing
  | 'approved'        // All tests passed
  | 'revision_needed'; // Some tests failed

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  company_name?: string;
  avatar_url?: string;
  stripe_customer_id?: string;
  stripe_connect_id?: string; // For builders
  created_at: string;
  updated_at: string;
}

export interface Problem {
  id: string;
  buyer_id: string;
  title?: string;
  description: string;
  industry?: string;
  current_tools?: string;
  status: ProblemStatus;
  created_at: string;
  updated_at: string;
}

export interface Scope {
  id: string;
  problem_id: string;
  title: string;
  summary: string;
  deliverables: string[];
  estimated_days_min: number;
  estimated_days_max: number;
  price_min: number;
  price_max: number;
  acceptance_tests: AcceptanceTestTemplate[];
  created_at: string;
}

export interface AcceptanceTestTemplate {
  id: string;
  title: string;
  instructions: string;
  expected_result: string;
  tips?: string[];
}

export interface Bid {
  id: string;
  problem_id: string;
  builder_id: string;
  price: number;
  estimated_days: number;
  message: string;
  similar_projects_count: number;
  status: BidStatus;
  created_at: string;
  updated_at: string;
  // Joined data
  builder?: User;
}

export interface Project {
  id: string;
  problem_id: string;
  bid_id: string;
  buyer_id: string;
  builder_id: string;
  price: number;
  deposit_amount: number;
  deposit_paid: boolean;
  stripe_payment_intent_id?: string;
  status: ProblemStatus;
  started_at?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
  // Joined data
  problem?: Problem;
  scope?: Scope;
  buyer?: User;
  builder?: User;
}

export interface Delivery {
  id: string;
  project_id: string;
  builder_id: string;
  version: number;
  access_url?: string;
  access_credentials?: string;
  demo_video_url?: string;
  notes?: string;
  status: DeliveryStatus;
  created_at: string;
}

export interface AcceptanceTest {
  id: string;
  project_id: string;
  delivery_id: string;
  template_id: string;
  title: string;
  instructions: string;
  expected_result: string;
  tips?: string[];
  status: AcceptanceTestStatus;
  buyer_response?: {
    passed: boolean;
    issue_type?: string;
    description?: string;
    screenshot_url?: string;
  };
  tested_at?: string;
  created_at: string;
}

export interface BuilderStats {
  user_id: string;
  total_projects: number;
  completed_projects: number;
  average_rating: number;
  total_ratings: number;
  on_time_delivery_rate: number;
  first_time_acceptance_rate: number;
  categories: string[];
}

// API Response types
export interface ScopeGenerationResponse {
  title: string;
  summary: string;
  deliverables: string[];
  estimated_days_min: number;
  estimated_days_max: number;
  price_min: number;
  price_max: number;
  acceptance_tests: AcceptanceTestTemplate[];
}
