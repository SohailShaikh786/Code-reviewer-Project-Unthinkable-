import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, FileCode, AlertTriangle, CheckCircle2, Lightbulb, Bug, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { toast } from '@/hooks/use-toast';
import { codeReviewApi } from '@/db/api';
import type { CodeReview, Issue, Suggestion } from '@/types/types';
import { formatDistanceToNow } from 'date-fns';

const SeverityBadge = ({ severity }: { severity: Issue['severity'] }) => {
  const colors: Record<Issue['severity'], string> = {
    low: 'bg-muted text-foreground',
    medium: 'bg-accent text-accent-foreground',
    high: 'bg-warning text-warning-foreground',
    critical: 'bg-destructive text-destructive-foreground',
  };

  return (
    <Badge className={`${colors[severity]} capitalize`}>
      {severity}
    </Badge>
  );
};

const ScoreCircle = ({ score, label }: { score: number; label: string }) => {
  let color = 'text-muted-foreground';
  if (score >= 80) color = 'text-secondary';
  else if (score >= 60) color = 'text-accent';
  else color = 'text-destructive';

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-24 h-24 xl:w-32 xl:h-32">
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="50%"
            cy="50%"
            r="40%"
            stroke="currentColor"
            strokeWidth="8"
            fill="none"
            className="text-muted"
          />
          <circle
            cx="50%"
            cy="50%"
            r="40%"
            stroke="currentColor"
            strokeWidth="8"
            fill="none"
            strokeDasharray={`${score * 2.51} 251`}
            className={color}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`text-2xl xl:text-3xl font-bold ${color}`}>{score}</span>
        </div>
      </div>
      <span className="text-sm text-muted-foreground mt-2">{label}</span>
    </div>
  );
};

export default function ReviewDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [review, setReview] = useState<CodeReview | null>(null);
  const [loading, setLoading] = useState(true);
  const [polling, setPolling] = useState(false);

  const loadReview = async () => {
    if (!id) return;

    try {
      const data = await codeReviewApi.getReviewById(id);
      setReview(data);

      if (data?.analysis_status === 'pending' || data?.analysis_status === 'processing') {
        setPolling(true);
      } else {
        setPolling(false);
      }
    } catch (error) {
      console.error('Failed to load review:', error);
      toast({
        title: 'Error',
        description: 'Failed to load review details',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReview();
  }, [id]);

  useEffect(() => {
    if (!polling) return;

    const interval = setInterval(() => {
      loadReview();
    }, 3000);

    return () => clearInterval(interval);
  }, [polling, id]);

  const exportToPDF = () => {
    toast({
      title: 'Export Feature',
      description: 'PDF export will be available soon. For now, you can print this page (Ctrl+P) and save as PDF.',
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8 xl:py-12 max-w-6xl">
          <Skeleton className="h-12 w-64 mb-8 bg-muted" />
          <div className="space-y-4">
            <Skeleton className="h-48 w-full bg-muted" />
            <Skeleton className="h-96 w-full bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (!review) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-12 text-center">
            <AlertTriangle className="w-16 h-16 mx-auto mb-4 text-destructive" />
            <h3 className="text-xl font-semibold mb-2">Review Not Found</h3>
            <p className="text-muted-foreground mb-6">
              The review you're looking for doesn't exist or has been deleted.
            </p>
            <Button onClick={() => navigate('/history')}>Back to History</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const result = review.analysis_result;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 xl:py-12 max-w-6xl">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl xl:text-3xl font-bold text-primary mb-2 flex items-center gap-3">
              <FileCode className="w-7 h-7" />
              {review.file_name}
            </h1>
            <p className="text-muted-foreground">
              {formatDistanceToNow(new Date(review.created_at), { addSuffix: true })} • {review.language || 'Unknown'}
            </p>
          </div>
          <div className="flex gap-3">
            <Button onClick={() => navigate('/history')} variant="outline" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>
            {review.analysis_status === 'completed' && (
              <Button onClick={exportToPDF} className="gap-2">
                <Download className="w-4 h-4" />
                Export PDF
              </Button>
            )}
          </div>
        </div>

        {(review.analysis_status === 'pending' || review.analysis_status === 'processing') && (
          <Card className="shadow-card mb-6">
            <CardContent className="p-8 text-center">
              <Loader2 className="w-12 h-12 mx-auto mb-4 text-primary animate-spin" />
              <h3 className="text-xl font-semibold mb-2">
                {review.analysis_status === 'pending' ? 'Analysis Pending' : 'Analyzing Code...'}
              </h3>
              <p className="text-muted-foreground mb-4">
                Your code is being analyzed by our AI. This may take a minute.
              </p>
              <Progress value={review.analysis_status === 'pending' ? 30 : 70} className="max-w-md mx-auto" />
            </CardContent>
          </Card>
        )}

        {review.analysis_status === 'failed' && (
          <Card className="shadow-card mb-6 border-destructive">
            <CardContent className="p-8 text-center">
              <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-destructive" />
              <h3 className="text-xl font-semibold mb-2">Analysis Failed</h3>
              <p className="text-muted-foreground">
                We encountered an error while analyzing your code. Please try uploading again.
              </p>
            </CardContent>
          </Card>
        )}

        {review.analysis_status === 'completed' && result && (
          <>
            <Card className="shadow-card mb-6">
              <CardHeader>
                <CardTitle>Overall Score</CardTitle>
                <CardDescription>Code quality metrics and analysis summary</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap justify-around gap-8 mb-6">
                  <ScoreCircle score={review.overall_score || 0} label="Overall" />
                  <ScoreCircle score={review.readability_score || 0} label="Readability" />
                  <ScoreCircle score={review.modularity_score || 0} label="Modularity" />
                </div>
                <Separator className="my-6" />
                <div className="bg-muted p-4 rounded-lg">
                  <p className="text-sm leading-relaxed">{result.summary}</p>
                </div>
              </CardContent>
            </Card>

            {result.bugs && result.bugs.issues && result.bugs.issues.length > 0 && (
              <Card className="shadow-card mb-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bug className="w-5 h-5 text-destructive" />
                    Potential Bugs ({result.bugs.count})
                  </CardTitle>
                  <CardDescription>Issues that may cause errors or unexpected behavior</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {result.bugs.issues.map((issue, idx) => (
                      <div key={idx} className="border border-border rounded-lg p-4">
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <SeverityBadge severity={issue.severity} />
                          {issue.line && (
                            <span className="text-sm text-muted-foreground">Line {issue.line}</span>
                          )}
                        </div>
                        <p className="text-sm mb-2">{issue.description}</p>
                        {issue.code && (
                          <pre className="code-block text-xs">{issue.code}</pre>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="shadow-card mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-secondary" />
                  Readability Analysis
                </CardTitle>
                <CardDescription>Code clarity, naming conventions, and documentation</CardDescription>
              </CardHeader>
              <CardContent>
                {result.readability.issues && result.readability.issues.length > 0 && (
                  <div className="mb-6">
                    <h4 className="font-semibold mb-3">Issues</h4>
                    <div className="space-y-3">
                      {result.readability.issues.map((issue, idx) => (
                        <div key={idx} className="border border-border rounded-lg p-3">
                          <div className="flex items-start justify-between gap-3 mb-2">
                            <SeverityBadge severity={issue.severity} />
                            {issue.line && (
                              <span className="text-sm text-muted-foreground">Line {issue.line}</span>
                            )}
                          </div>
                          <p className="text-sm">{issue.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {result.readability.suggestions && result.readability.suggestions.length > 0 && (
                  <div>
                    <h4 className="font-semibold mb-3">Suggestions</h4>
                    <ul className="space-y-2">
                      {result.readability.suggestions.map((suggestion, idx) => (
                        <li key={idx} className="flex gap-2 text-sm">
                          <span className="text-secondary">•</span>
                          <span>{suggestion}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-card mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-secondary" />
                  Modularity Analysis
                </CardTitle>
                <CardDescription>Code organization and structure</CardDescription>
              </CardHeader>
              <CardContent>
                {result.modularity.issues && result.modularity.issues.length > 0 && (
                  <div className="mb-6">
                    <h4 className="font-semibold mb-3">Issues</h4>
                    <div className="space-y-3">
                      {result.modularity.issues.map((issue, idx) => (
                        <div key={idx} className="border border-border rounded-lg p-3">
                          <SeverityBadge severity={issue.severity} />
                          <p className="text-sm mt-2">{issue.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {result.modularity.suggestions && result.modularity.suggestions.length > 0 && (
                  <div>
                    <h4 className="font-semibold mb-3">Suggestions</h4>
                    <ul className="space-y-2">
                      {result.modularity.suggestions.map((suggestion, idx) => (
                        <li key={idx} className="flex gap-2 text-sm">
                          <span className="text-secondary">•</span>
                          <span>{suggestion}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>

            {result.improvements && result.improvements.suggestions && result.improvements.suggestions.length > 0 && (
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lightbulb className="w-5 h-5 text-accent" />
                    Improvement Suggestions
                  </CardTitle>
                  <CardDescription>Best practices and optimization recommendations</CardDescription>
                </CardHeader>
                <CardContent>
                  <Accordion type="single" collapsible className="w-full">
                    {result.improvements.suggestions.map((suggestion: Suggestion, idx: number) => (
                      <AccordionItem key={idx} value={`item-${idx}`}>
                        <AccordionTrigger className="text-left">
                          {suggestion.title}
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="space-y-4">
                            <p className="text-sm">{suggestion.description}</p>
                            {suggestion.example && (
                              <div>
                                <h5 className="text-sm font-semibold mb-2">Example:</h5>
                                <pre className="code-block text-xs">{suggestion.example}</pre>
                              </div>
                            )}
                            {suggestion.bestPractice && (
                              <div>
                                <h5 className="text-sm font-semibold mb-2">Best Practice:</h5>
                                <p className="text-sm text-muted-foreground">{suggestion.bestPractice}</p>
                              </div>
                            )}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
