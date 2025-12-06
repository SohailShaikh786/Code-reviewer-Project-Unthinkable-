export interface CodeReview {
  id: string;
  file_name: string;
  file_path: string;
  language: string | null;
  file_size: number | null;
  analysis_status: 'pending' | 'processing' | 'completed' | 'failed';
  readability_score: number | null;
  modularity_score: number | null;
  overall_score: number | null;
  issues_found: number;
  analysis_result: AnalysisResult | null;
  created_at: string;
  updated_at: string;
}

export interface AnalysisResult {
  readability: {
    score: number;
    issues: Issue[];
    suggestions: string[];
  };
  modularity: {
    score: number;
    issues: Issue[];
    suggestions: string[];
  };
  bugs: {
    count: number;
    issues: Issue[];
  };
  improvements: {
    suggestions: Suggestion[];
  };
  summary: string;
}

export interface Issue {
  severity: 'low' | 'medium' | 'high' | 'critical';
  line?: number;
  description: string;
  code?: string;
}

export interface Suggestion {
  title: string;
  description: string;
  example?: string;
  bestPractice?: string;
}
