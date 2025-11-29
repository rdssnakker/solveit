import OpenAI from 'openai';
import { ScopeGenerationResponse, AcceptanceTestTemplate } from '@/types/database';

// Lazy initialization to avoid build-time errors
let openaiClient: OpenAI | null = null;

function getOpenAI(): OpenAI {
  if (!openaiClient) {
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  return openaiClient;
}

const SCOPE_SYSTEM_PROMPT = `You are an expert business process analyst specializing in no-code solutions. Your job is to take a business problem described in plain language and convert it into a structured project scope.

You must output valid JSON with this exact structure:
{
  "title": "Short, descriptive title (5-8 words)",
  "summary": "2-3 sentence summary of what will be built",
  "deliverables": ["Array of specific deliverables"],
  "estimated_days_min": number (minimum days to complete, typically 1-3 for simple, 3-5 for medium),
  "estimated_days_max": number (maximum days, typically 2-5 for simple, 5-7 for medium),
  "price_min": number (minimum price in USD, based on complexity and value),
  "price_max": number (maximum price in USD),
  "acceptance_tests": [
    {
      "id": "test_1",
      "title": "Short test name",
      "instructions": "Step-by-step instructions a non-technical person can follow",
      "expected_result": "What they should see if it works",
      "tips": ["Helpful tips for testing"]
    }
  ]
}

Guidelines:
- Focus on quick-win solutions deliverable in 1-7 days
- Price range should reflect value delivered and complexity
- Simple automations: $500-1,500
- Medium complexity (portals, dashboards): $1,000-3,000
- Complex integrations: $2,000-5,000
- Create 3-5 acceptance tests that a non-technical person can perform
- Each acceptance test should be completable in under 2 minutes
- Instructions should be crystal clear with no jargon
- Always include a test for the core functionality
- Include a test with real/new data to ensure it works beyond demo data`;

export async function generateScope(
  problemDescription: string,
  industry?: string,
  currentTools?: string
): Promise<ScopeGenerationResponse> {
  const userPrompt = `
Problem Description: ${problemDescription}
${industry ? `Industry: ${industry}` : ''}
${currentTools ? `Current Tools: ${currentTools}` : ''}

Generate a structured scope for this business problem. Focus on a no-code solution that can be delivered in days, not weeks.
`;

  const openai = getOpenAI();
  const response = await openai.chat.completions.create({
    model: 'gpt-4-turbo-preview',
    messages: [
      { role: 'system', content: SCOPE_SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.7,
  });

  const content = response.choices[0].message.content;
  if (!content) {
    throw new Error('No response from OpenAI');
  }

  const parsed = JSON.parse(content) as ScopeGenerationResponse;

  // Validate and ensure acceptance tests have proper IDs
  parsed.acceptance_tests = parsed.acceptance_tests.map((test: AcceptanceTestTemplate, index: number) => ({
    ...test,
    id: test.id || `test_${index + 1}`,
  }));

  return parsed;
}

export async function refineScope(
  originalScope: ScopeGenerationResponse,
  feedback: string
): Promise<ScopeGenerationResponse> {
  const userPrompt = `
Original Scope:
${JSON.stringify(originalScope, null, 2)}

User Feedback: ${feedback}

Please refine the scope based on this feedback. Output the updated scope in the same JSON format.
`;

  const openai = getOpenAI();
  const response = await openai.chat.completions.create({
    model: 'gpt-4-turbo-preview',
    messages: [
      { role: 'system', content: SCOPE_SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.7,
  });

  const content = response.choices[0].message.content;
  if (!content) {
    throw new Error('No response from OpenAI');
  }

  return JSON.parse(content) as ScopeGenerationResponse;
}
