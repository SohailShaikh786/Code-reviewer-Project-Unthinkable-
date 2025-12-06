import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface AnalyzeRequest {
  reviewId: string;
  code: string;
  language: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { reviewId, code, language }: AnalyzeRequest = await req.json();

    if (!reviewId || !code) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: reviewId and code" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const openaiApiKey = Deno.env.get("OPENAI_API_KEY");

    if (!openaiApiKey) {
      return new Response(
        JSON.stringify({ error: "OpenAI API key not configured" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    await supabase
      .from("code_reviews")
      .update({ analysis_status: "processing" })
      .eq("id", reviewId);

    const prompt = `You are an expert code reviewer. Analyze the following ${language || "code"} for:
1. Readability (naming conventions, comments, structure clarity)
2. Modularity (code organization, function decomposition, reusability)
3. Potential bugs (logic errors, security vulnerabilities, performance issues)
4. Improvement suggestions (with specific examples and best practices)

Provide your analysis in the following JSON format:
{
  "readability": {
    "score": <0-100>,
    "issues": [{"severity": "low|medium|high|critical", "line": <number>, "description": "<text>", "code": "<snippet>"}],
    "suggestions": ["<suggestion1>", "<suggestion2>"]
  },
  "modularity": {
    "score": <0-100>,
    "issues": [{"severity": "low|medium|high|critical", "description": "<text>"}],
    "suggestions": ["<suggestion1>", "<suggestion2>"]
  },
  "bugs": {
    "count": <number>,
    "issues": [{"severity": "low|medium|high|critical", "line": <number>, "description": "<text>", "code": "<snippet>"}]
  },
  "improvements": {
    "suggestions": [{"title": "<title>", "description": "<desc>", "example": "<code>", "bestPractice": "<practice>"}]
  },
  "summary": "<overall summary of code quality>"
}

Code to analyze:
\`\`\`${language || ""}
${code}
\`\`\`

Respond ONLY with valid JSON, no additional text.`;

    const openaiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${openaiApiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a code review expert. Always respond with valid JSON only.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.3,
        max_tokens: 2000,
      }),
    });

    if (!openaiResponse.ok) {
      const errorText = await openaiResponse.text();
      console.error("OpenAI API error:", errorText);
      
      await supabase
        .from("code_reviews")
        .update({ analysis_status: "failed" })
        .eq("id", reviewId);

      return new Response(
        JSON.stringify({ error: "Failed to analyze code with OpenAI" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const openaiData = await openaiResponse.json();
    const analysisText = openaiData.choices[0]?.message?.content || "{}";
    
    let analysisResult;
    try {
      analysisResult = JSON.parse(analysisText);
    } catch (e) {
      console.error("Failed to parse OpenAI response:", analysisText);
      analysisResult = {
        readability: { score: 50, issues: [], suggestions: [] },
        modularity: { score: 50, issues: [], suggestions: [] },
        bugs: { count: 0, issues: [] },
        improvements: { suggestions: [] },
        summary: "Analysis completed but response format was invalid.",
      };
    }

    const readabilityScore = analysisResult.readability?.score || 0;
    const modularityScore = analysisResult.modularity?.score || 0;
    const overallScore = Math.round((readabilityScore + modularityScore) / 2);
    const issuesFound = (analysisResult.bugs?.count || 0) +
      (analysisResult.readability?.issues?.length || 0) +
      (analysisResult.modularity?.issues?.length || 0);

    await supabase
      .from("code_reviews")
      .update({
        analysis_status: "completed",
        readability_score: readabilityScore,
        modularity_score: modularityScore,
        overall_score: overallScore,
        issues_found: issuesFound,
        analysis_result: analysisResult,
        updated_at: new Date().toISOString(),
      })
      .eq("id", reviewId);

    return new Response(
      JSON.stringify({ success: true, reviewId }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in analyze-code function:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
