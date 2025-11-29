import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Zap,
  Shield,
  Clock,
  CheckCircle2,
  ArrowRight,
  Users,
  Sparkles,
  Target
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="text-xl font-bold text-primary-600">
              SolveIt
            </Link>
            <div className="flex items-center gap-4">
              <Link href="/login">
                <Button variant="ghost">Sign in</Button>
              </Link>
              <Link href="/signup">
                <Button>Get Started</Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="py-20 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl lg:text-6xl font-bold text-gray-900 mb-6">
              Business Problems,{' '}
              <span className="text-primary-600">Solved in Days</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8">
              Describe your challenge. Get a structured scope with fair pricing.
              Expert no-code builders bid to solve it. Pay only when it works.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/signup">
                <Button size="lg" className="w-full sm:w-auto">
                  Describe Your Problem
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/signup?role=builder">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  Join as Builder
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              How It Works
            </h2>
            <p className="text-lg text-gray-600">
              From problem to solution in four simple steps
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-xl font-bold text-primary-600">1</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Describe Your Problem
              </h3>
              <p className="text-gray-600">
                Tell us your challenge in plain language. No technical jargon needed.
              </p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-xl font-bold text-primary-600">2</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                AI Creates Your Scope
              </h3>
              <p className="text-gray-600">
                Our AI interprets your needs and creates a structured scope with fair pricing.
              </p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-xl font-bold text-primary-600">3</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Builders Bid
              </h3>
              <p className="text-gray-600">
                Qualified builders bid within your budget. Compare and choose the best fit.
              </p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-xl font-bold text-primary-600">4</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Pay When It Works
              </h3>
              <p className="text-gray-600">
                Your deposit is held in escrow. Released only when you approve the solution.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-6">
                For Business Owners
              </h2>
              <p className="text-lg text-gray-600 mb-8">
                Stop wasting time on software that doesn&apos;t fit. Get solutions built for your exact needs.
              </p>
              <ul className="space-y-4">
                <li className="flex items-start gap-3">
                  <Sparkles className="w-6 h-6 text-primary-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900">AI-Powered Scoping</p>
                    <p className="text-gray-600">
                      Describe your problem in plain language. Our AI creates a structured scope you can understand.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Target className="w-6 h-6 text-primary-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900">Fair, Transparent Pricing</p>
                    <p className="text-gray-600">
                      Know the budget range upfront. Builders bid within it. No surprises.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Shield className="w-6 h-6 text-primary-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900">Protected Payments</p>
                    <p className="text-gray-600">
                      Your money is held in escrow. Pay only when the solution passes your tests.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Clock className="w-6 h-6 text-primary-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900">Quick Results</p>
                    <p className="text-gray-600">
                      Solutions delivered in days, not months. Focus on quick wins that matter.
                    </p>
                  </div>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-6">
                For No-Code Builders
              </h2>
              <p className="text-lg text-gray-600 mb-8">
                Find qualified leads, build great solutions, and grow your business.
              </p>
              <ul className="space-y-4">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900">Pre-Scoped Projects</p>
                    <p className="text-gray-600">
                      Clear requirements and acceptance criteria. No scope creep.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900">Budget-Confirmed Clients</p>
                    <p className="text-gray-600">
                      Clients accept the price range before you bid. No tire-kickers.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900">Fair Competition</p>
                    <p className="text-gray-600">
                      Win on quality and fit, not just price. Standardized bid format levels the field.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900">Low Platform Fee</p>
                    <p className="text-gray-600">
                      Just 10% fee. Keep more of what you earn compared to other platforms.
                    </p>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Quick Wins We Solve
            </h2>
            <p className="text-lg text-gray-600">
              Problems that can be solved in days, not months
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-6 rounded-xl border border-gray-200">
              <Zap className="w-10 h-10 text-primary-600 mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Automation
              </h3>
              <ul className="text-gray-600 space-y-2">
                <li>Rent payment reminders</li>
                <li>Invoice processing</li>
                <li>Email follow-up sequences</li>
                <li>Data entry automation</li>
              </ul>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200">
              <Users className="w-10 h-10 text-primary-600 mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Portals & Dashboards
              </h3>
              <ul className="text-gray-600 space-y-2">
                <li>Maintenance request portals</li>
                <li>Client booking systems</li>
                <li>Team dashboards</li>
                <li>Customer status trackers</li>
              </ul>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200">
              <Target className="w-10 h-10 text-primary-600 mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Workflows
              </h3>
              <ul className="text-gray-600 space-y-2">
                <li>Lead capture & follow-up</li>
                <li>Onboarding checklists</li>
                <li>Approval workflows</li>
                <li>Document generation</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Ready to Solve Your Problem?
          </h2>
          <p className="text-lg text-gray-600 mb-8">
            Describe your challenge and get started in minutes. No commitment until you find the right builder.
          </p>
          <Link href="/signup">
            <Button size="lg">
              Get Started Free
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-gray-600">
              <span className="font-bold text-gray-900">SolveIt</span> - Business Problems, Solved in Days
            </div>
            <div className="flex items-center gap-6 text-sm text-gray-500">
              <Link href="/terms" className="hover:text-gray-900">Terms</Link>
              <Link href="/privacy" className="hover:text-gray-900">Privacy</Link>
              <Link href="/contact" className="hover:text-gray-900">Contact</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
