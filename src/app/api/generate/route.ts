import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";

const client = new OpenAI({
  baseURL: "https://api.deepseek.com/v1",
  apiKey: process.env.DEEPSEEK_API_KEY || "",
});

export async function POST(req: NextRequest) {
  try {
    const { query, schema } = await req.json();
    if (!query?.trim()) {
      return NextResponse.json({ error: "Query is required." }, { status: 400 });
    }

    const completion = await client.chat.completions.create({
      model: "deepseek-chat",
      messages: [
        {
          role: "system",
          content: `You are an expert SQL developer. Generate clean, correct, optimized SQL queries based on natural language descriptions. Always explain your query clearly.`,
        },
        {
          role: "user",
          content: `Generate SQL for the following request:

QUERY: "${query}"
${schema ? `DATABASE SCHEMA:\n${schema}` : "(No schema provided — generate a general query based on common table conventions)"}

Provide your response in this exact format:

## QUERY (Simple version)
[Clean, simple SQL query that accomplishes the task]

## QUERY (Optimized version)
[Optimized SQL with indexes, best practices, etc.]

## EXPLANATION
[Line-by-line explanation of what each part of the query does]

## OPTIMIZATION NOTES
[Any performance tips, index recommendations, or caveats]

## COMMON PITFALLS
[List common mistakes developers make with this type of query and how to avoid them]

Use standard SQL (PostgreSQL/MySQL compatible). Be specific and correct.`,
        },
      ],
      max_tokens: 1200,
      temperature: 0.4,
    });

    const result = completion.choices[0]?.message?.content || "";
    return NextResponse.json({ result });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Query generation failed." }, { status: 500 });
  }
}
