-- SolveIt Database Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- User roles enum
CREATE TYPE user_role AS ENUM ('buyer', 'builder', 'admin');

-- Problem status enum
CREATE TYPE problem_status AS ENUM (
  'draft',
  'scoping',
  'pending_acceptance',
  'seeking_bids',
  'bids_received',
  'builder_selected',
  'in_progress',
  'delivered',
  'in_review',
  'revision_requested',
  'completed',
  'disputed',
  'cancelled'
);

-- Bid status enum
CREATE TYPE bid_status AS ENUM (
  'pending',
  'selected',
  'rejected',
  'withdrawn'
);

-- Acceptance test status enum
CREATE TYPE acceptance_test_status AS ENUM (
  'pending',
  'passed',
  'failed'
);

-- Delivery status enum
CREATE TYPE delivery_status AS ENUM (
  'pending',
  'submitted',
  'under_review',
  'approved',
  'revision_needed'
);

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'buyer',
  company_name TEXT,
  avatar_url TEXT,
  stripe_customer_id TEXT,
  stripe_connect_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Users can read their own data
CREATE POLICY "Users can read own data" ON users
  FOR SELECT USING (auth.uid() = id);

-- Users can update their own data
CREATE POLICY "Users can update own data" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Allow reading builder profiles publicly (for bid display)
CREATE POLICY "Anyone can read builder profiles" ON users
  FOR SELECT USING (role = 'builder');

-- ============================================
-- PROBLEMS TABLE
-- ============================================
CREATE TABLE problems (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  buyer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT,
  description TEXT NOT NULL,
  industry TEXT,
  current_tools TEXT,
  status problem_status NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE problems ENABLE ROW LEVEL SECURITY;

-- Buyers can CRUD their own problems
CREATE POLICY "Buyers can manage own problems" ON problems
  FOR ALL USING (auth.uid() = buyer_id);

-- Builders can read problems seeking bids
CREATE POLICY "Builders can read open problems" ON problems
  FOR SELECT USING (
    status IN ('seeking_bids', 'bids_received')
    AND EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'builder')
  );

-- ============================================
-- SCOPES TABLE
-- ============================================
CREATE TABLE scopes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  deliverables JSONB NOT NULL DEFAULT '[]',
  estimated_days_min INTEGER NOT NULL,
  estimated_days_max INTEGER NOT NULL,
  price_min INTEGER NOT NULL,
  price_max INTEGER NOT NULL,
  acceptance_tests JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(problem_id)
);

-- Enable RLS
ALTER TABLE scopes ENABLE ROW LEVEL SECURITY;

-- Buyers can read scopes for their problems
CREATE POLICY "Buyers can read own scopes" ON scopes
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM problems WHERE problems.id = scopes.problem_id AND problems.buyer_id = auth.uid())
  );

-- Builders can read scopes for open problems
CREATE POLICY "Builders can read open scopes" ON scopes
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM problems
      WHERE problems.id = scopes.problem_id
      AND problems.status IN ('seeking_bids', 'bids_received')
      AND EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'builder')
    )
  );

-- ============================================
-- BIDS TABLE
-- ============================================
CREATE TABLE bids (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  builder_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  price INTEGER NOT NULL,
  estimated_days INTEGER NOT NULL,
  message TEXT NOT NULL,
  similar_projects_count INTEGER DEFAULT 0,
  status bid_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(problem_id, builder_id)
);

-- Enable RLS
ALTER TABLE bids ENABLE ROW LEVEL SECURITY;

-- Builders can manage their own bids
CREATE POLICY "Builders can manage own bids" ON bids
  FOR ALL USING (auth.uid() = builder_id);

-- Buyers can read bids on their problems
CREATE POLICY "Buyers can read bids on own problems" ON bids
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM problems WHERE problems.id = bids.problem_id AND problems.buyer_id = auth.uid())
  );

-- Buyers can update bid status (to select/reject)
CREATE POLICY "Buyers can update bid status" ON bids
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM problems WHERE problems.id = bids.problem_id AND problems.buyer_id = auth.uid())
  );

-- ============================================
-- PROJECTS TABLE
-- ============================================
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  problem_id UUID NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  bid_id UUID NOT NULL REFERENCES bids(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  builder_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  price INTEGER NOT NULL,
  deposit_amount INTEGER NOT NULL,
  deposit_paid BOOLEAN DEFAULT FALSE,
  stripe_payment_intent_id TEXT,
  status problem_status NOT NULL DEFAULT 'builder_selected',
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(problem_id)
);

-- Enable RLS
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- Buyers and builders can read their own projects
CREATE POLICY "Users can read own projects" ON projects
  FOR SELECT USING (auth.uid() = buyer_id OR auth.uid() = builder_id);

-- Allow updates for project participants
CREATE POLICY "Participants can update projects" ON projects
  FOR UPDATE USING (auth.uid() = buyer_id OR auth.uid() = builder_id);

-- ============================================
-- DELIVERIES TABLE
-- ============================================
CREATE TABLE deliveries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  builder_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  version INTEGER NOT NULL DEFAULT 1,
  access_url TEXT,
  access_credentials TEXT,
  demo_video_url TEXT,
  notes TEXT,
  status delivery_status NOT NULL DEFAULT 'submitted',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;

-- Builders can manage their deliveries
CREATE POLICY "Builders can manage own deliveries" ON deliveries
  FOR ALL USING (auth.uid() = builder_id);

-- Buyers can read deliveries on their projects
CREATE POLICY "Buyers can read project deliveries" ON deliveries
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM projects WHERE projects.id = deliveries.project_id AND projects.buyer_id = auth.uid())
  );

-- Buyers can update delivery status
CREATE POLICY "Buyers can update delivery status" ON deliveries
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM projects WHERE projects.id = deliveries.project_id AND projects.buyer_id = auth.uid())
  );

-- ============================================
-- ACCEPTANCE TESTS TABLE
-- ============================================
CREATE TABLE acceptance_tests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  delivery_id UUID NOT NULL REFERENCES deliveries(id) ON DELETE CASCADE,
  template_id TEXT NOT NULL,
  title TEXT NOT NULL,
  instructions TEXT NOT NULL,
  expected_result TEXT NOT NULL,
  tips JSONB DEFAULT '[]',
  status acceptance_test_status NOT NULL DEFAULT 'pending',
  buyer_response JSONB,
  tested_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE acceptance_tests ENABLE ROW LEVEL SECURITY;

-- Project participants can read tests
CREATE POLICY "Participants can read tests" ON acceptance_tests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = acceptance_tests.project_id
      AND (projects.buyer_id = auth.uid() OR projects.builder_id = auth.uid())
    )
  );

-- Buyers can update test results
CREATE POLICY "Buyers can update test results" ON acceptance_tests
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM projects
      WHERE projects.id = acceptance_tests.project_id
      AND projects.buyer_id = auth.uid()
    )
  );

-- ============================================
-- BUILDER STATS TABLE
-- ============================================
CREATE TABLE builder_stats (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  total_projects INTEGER DEFAULT 0,
  completed_projects INTEGER DEFAULT 0,
  average_rating DECIMAL(3,2) DEFAULT 0,
  total_ratings INTEGER DEFAULT 0,
  on_time_delivery_rate DECIMAL(5,2) DEFAULT 100,
  first_time_acceptance_rate DECIMAL(5,2) DEFAULT 100,
  categories JSONB DEFAULT '[]',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE builder_stats ENABLE ROW LEVEL SECURITY;

-- Anyone can read builder stats
CREATE POLICY "Anyone can read builder stats" ON builder_stats
  FOR SELECT USING (true);

-- ============================================
-- FUNCTIONS AND TRIGGERS
-- ============================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to tables
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_problems_updated_at
  BEFORE UPDATE ON problems
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_bids_updated_at
  BEFORE UPDATE ON bids
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_projects_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Function to create user profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO users (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'buyer')
  );

  -- If builder, create stats record
  IF (NEW.raw_user_meta_data->>'role') = 'builder' THEN
    INSERT INTO builder_stats (user_id) VALUES (NEW.id);
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX idx_problems_buyer_id ON problems(buyer_id);
CREATE INDEX idx_problems_status ON problems(status);
CREATE INDEX idx_bids_problem_id ON bids(problem_id);
CREATE INDEX idx_bids_builder_id ON bids(builder_id);
CREATE INDEX idx_projects_buyer_id ON projects(buyer_id);
CREATE INDEX idx_projects_builder_id ON projects(builder_id);
CREATE INDEX idx_deliveries_project_id ON deliveries(project_id);
CREATE INDEX idx_acceptance_tests_project_id ON acceptance_tests(project_id);
CREATE INDEX idx_acceptance_tests_delivery_id ON acceptance_tests(delivery_id);
