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
    const hfApiUrl = Deno.env.get("HF_API_URL");
    const hfApiToken = Deno.env.get("HF_API_TOKEN");

    if (!hfApiUrl || !hfApiToken) {
      return new Response(
        JSON.stringify({
          error: "Hugging Face inference endpoint or token not configured",
        }),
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

    const hfResponse = await fetch(hfApiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${hfApiToken}`,
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: {
          max_new_tokens: 1200,
          temperature: 0.3,
          return_full_text: false,
        },
        options: { wait_for_model: true },
      }),
    });

    if (!hfResponse.ok) {
      const errorText = await hfResponse.text();
      console.error("Hugging Face API error:", errorText);
      
      await supabase
        .from("code_reviews")
        .update({ analysis_status: "failed" })
        .eq("id", reviewId);

      return new Response(
        JSON.stringify({ error: "Failed to analyze code via Hugging Face" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const hfData = await hfResponse.json();
    const analysisText = hfData.generated_text ?? hfData[0]?.generated_text ?? "{}";
    
    let analysisResult;
    try {
      analysisResult = JSON.parse(analysisText);
    } catch (e) {
      console.error("Failed to parse Hugging Face response:", analysisText);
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
