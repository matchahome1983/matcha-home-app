import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  const { text } = await req.json()

  const prompt = `
You are a parser for a home-help marketplace. 
Extract structured filters from the user's request.
Only return valid JSON with these keys (use null if unknown):
- service: one of "Childcare", "Parent Support", "Household", "Errands", or null
- people: number or null
- location: string or null
- timePreference: "morning" | "afternoon" | "evening" | null
- keywords: string[]

User request: "${text}"
`

  // Call your preferred LLM here (OpenAI, Anthropic, xAI Grok, etc.)
  // Example with a generic fetch:
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
    }),
  })

  const data = await response.json()
  const parsed = JSON.parse(data.choices[0].message.content)

  return NextResponse.json(parsed)
}