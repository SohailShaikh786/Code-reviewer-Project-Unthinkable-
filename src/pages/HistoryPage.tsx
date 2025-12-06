import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { History, FileCode, Clock, CheckCircle, XCircle, Loader2, ArrowLeft, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { toast } from '@/hooks/use-toast';
import { codeReviewApi } from '@/db/api';
import type { CodeReview } from '@/types/types';
import { formatDistanceToNow } from 'date-fns';

const StatusBadge = ({ status }: { status: CodeReview['analysis_status'] }) => {
  const variants: Record<CodeReview['analysis_status'], { variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ReactNode }> = {
    pending: { variant: 'outline', icon: <Clock className="w-3 h-3" /> },
    processing: { variant: 'secondary', icon: <Loader2 className="w-3 h-3 animate-spin" /> },
    completed: { variant: 'default', icon: <CheckCircle className="w-3 h-3" /> },
    failed: { variant: 'destructive', icon: <XCircle className="w-3 h-3" /> },
  };

  const { variant, icon } = variants[status];

  return (
    <Badge variant={variant} className="gap-1 capitalize">
      {icon}
      {status}
    </Badge>
  );
};

const ScoreBadge = ({ score }: { score: number | null }) => {
  if (score === null) return null;

  let bgColor = 'bg-muted';
  if (score >= 80) bgColor = 'bg-secondary';
  else if (score >= 60) bgColor = 'bg-accent';
  else if (score < 60) bgColor = 'bg-destructive';

  return (
    <div className={`${bgColor} text-white px-3 py-1 rounded-full text-sm font-bold`}>
      {score}
    </div>
  );
};

export default function HistoryPage() {
  const navigate = useNavigate();
  const [reviews, setReviews] = useState<CodeReview[]>([]);
  const [loading, setLoading] = useState(true);

  const loadReviews = async () => {
    try {
      setLoading(true);
      const data = await codeReviewApi.getAllReviews();
      setReviews(data);
    } catch (error) {
      console.error('Failed to load reviews:', error);
      toast({
        title: 'Error',
        description: 'Failed to load review history',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await codeReviewApi.deleteReview(id);
      toast({
        title: 'Success',
        description: 'Review deleted successfully',
      });
      loadReviews();
    } catch (error) {
      console.error('Failed to delete review:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete review',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 xl:py-12 max-w-6xl">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl xl:text-4xl font-bold text-primary mb-2 flex items-center gap-3">
              <History className="w-8 h-8" />
              Review History
            </h1>
            <p className="text-muted-foreground">
              View all your previous code reviews and analysis results
            </p>
          </div>
          <Button onClick={() => navigate('/')} variant="outline" className="gap-2 w-full xl:w-auto">
            <ArrowLeft className="w-4 h-4" />
            Back to Upload
          </Button>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="shadow-card">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <Skeleton className="h-6 w-48 mb-2 bg-muted" />
                      <Skeleton className="h-4 w-32 bg-muted" />
                    </div>
                    <Skeleton className="h-8 w-24 bg-muted" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <Card className="shadow-card">
            <CardContent className="p-12 text-center">
              <FileCode className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2">No Reviews Yet</h3>
              <p className="text-muted-foreground mb-6">
                Upload your first code file to get started with automated code review
              </p>
              <Button onClick={() => navigate('/')}>Upload Code</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <Card
                key={review.id}
                className="shadow-card hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => navigate(`/review/${review.id}`)}
              >
                <CardHeader>
                  <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-4">
                    <div className="flex-1">
                      <CardTitle className="flex items-center gap-2 mb-2">
                        <FileCode className="w-5 h-5" />
                        {review.file_name}
                      </CardTitle>
                      <CardDescription className="flex flex-wrap items-center gap-3">
                        <span className="capitalize">{review.language || 'Unknown'}</span>
                        <span>•</span>
                        <span>{review.file_size ? `${(review.file_size / 1024).toFixed(1)} KB` : 'N/A'}</span>
                        <span>•</span>
                        <span>{formatDistanceToNow(new Date(review.created_at), { addSuffix: true })}</span>
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={review.analysis_status} />
                      <ScoreBadge score={review.overall_score} />
                    </div>
                  </div>
                </CardHeader>
                {review.analysis_status === 'completed' && (
                  <CardContent>
                    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-2xl font-bold text-primary">
                          {review.readability_score || 0}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">Readability</div>
                      </div>
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-2xl font-bold text-primary">
                          {review.modularity_score || 0}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">Modularity</div>
                      </div>
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-2xl font-bold text-accent">
                          {review.issues_found}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">Issues Found</div>
                      </div>
                      <div className="flex items-center justify-center">
                        <AlertDialog>
                          <AlertDialogTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <Button variant="outline" size="sm" className="gap-2">
                              <Trash2 className="w-4 h-4" />
                              Delete
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Review</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete this review? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(review.id)}>
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
