import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { Upload, FileCode, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { toast } from '@/hooks/use-toast';
import { codeReviewApi } from '@/db/api';

const MAX_FILE_SIZE = 1024 * 1024;

const SUPPORTED_LANGUAGES: Record<string, string[]> = {
  javascript: ['.js', '.jsx'],
  typescript: ['.ts', '.tsx'],
  python: ['.py'],
  java: ['.java'],
  cpp: ['.cpp', '.cc', '.cxx', '.c++'],
  c: ['.c', '.h'],
  csharp: ['.cs'],
  go: ['.go'],
  rust: ['.rs'],
  php: ['.php'],
  ruby: ['.rb'],
  swift: ['.swift'],
  kotlin: ['.kt'],
  html: ['.html', '.htm'],
  css: ['.css', '.scss', '.sass'],
  json: ['.json'],
  sql: ['.sql'],
};

const detectLanguage = (fileName: string): string => {
  const ext = fileName.substring(fileName.lastIndexOf('.')).toLowerCase();
  for (const [lang, extensions] of Object.entries(SUPPORTED_LANGUAGES)) {
    if (extensions.includes(ext)) {
      return lang;
    }
  }
  return 'text';
};

export default function UploadPage() {
  const navigate = useNavigate();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    setError(null);
    
    if (acceptedFiles.length === 0) {
      setError('No files selected or file type not supported');
      return;
    }

    const file = acceptedFiles[0];

    if (file.size > MAX_FILE_SIZE) {
      setError(`File size exceeds 1MB limit. Your file is ${(file.size / 1024 / 1024).toFixed(2)}MB`);
      return;
    }

    if (file.name.includes('中') || file.name.includes('文') || /[\u4e00-\u9fa5]/.test(file.name)) {
      setError('Filename must not contain Chinese characters');
      return;
    }

    setUploading(true);
    setProgress(10);

    try {
      setProgress(20);
      const filePath = await codeReviewApi.uploadCodeFile(file);
      
      setProgress(40);
      const language = detectLanguage(file.name);
      
      const review = await codeReviewApi.createReview({
        file_name: file.name,
        file_path: filePath,
        language,
        file_size: file.size,
        analysis_status: 'pending'
      });

      setProgress(60);
      const fileContent = await file.text();
      
      setProgress(80);
      await codeReviewApi.analyzeCode(review.id, fileContent, language);

      setProgress(100);
      
      toast({
        title: 'Success',
        description: 'Code analysis started successfully',
      });

      setTimeout(() => {
        navigate(`/review/${review.id}`);
      }, 500);

    } catch (err) {
      console.error('Upload error:', err);
      setError(err instanceof Error ? err.message : 'Failed to upload and analyze code');
      toast({
        title: 'Error',
        description: 'Failed to process your code file',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }, [navigate]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/*': [],
      'application/javascript': [],
      'application/json': [],
      'application/typescript': [],
    },
    maxFiles: 1,
    disabled: uploading,
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 xl:py-12 max-w-4xl">
        <div className="text-center mb-8 xl:mb-12">
          <h1 className="text-3xl xl:text-4xl font-bold text-primary mb-3 xl:mb-4">
            Code Review Assistant
          </h1>
          <p className="text-base xl:text-lg text-muted-foreground max-w-2xl mx-auto">
            Upload your source code files for automated analysis. Get insights on readability, 
            modularity, potential bugs, and improvement suggestions powered by AI.
          </p>
        </div>

        <Card className="shadow-card mb-6 xl:mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileCode className="w-5 h-5" />
              Upload Code File
            </CardTitle>
            <CardDescription>
              Drag and drop your code file or click to browse. Maximum file size: 1MB
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              {...getRootProps()}
              className={`
                border-2 border-dashed rounded-lg p-8 xl:p-12 text-center cursor-pointer
                transition-all duration-200
                ${isDragActive ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}
                ${uploading ? 'opacity-50 cursor-not-allowed' : ''}
              `}
            >
              <input {...getInputProps()} />
              <Upload className="w-12 h-12 xl:w-16 xl:h-16 mx-auto mb-4 text-muted-foreground" />
              {isDragActive ? (
                <p className="text-base xl:text-lg text-primary font-medium">Drop your file here...</p>
              ) : (
                <>
                  <p className="text-base xl:text-lg font-medium mb-2">
                    {uploading ? 'Processing...' : 'Drag & drop your code file here'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    or click to select a file from your computer
                  </p>
                </>
              )}
            </div>

            {uploading && (
              <div className="mt-6">
                <Progress value={progress} className="mb-2" />
                <p className="text-sm text-center text-muted-foreground">
                  Uploading and analyzing... {progress}%
                </p>
              </div>
            )}

            {error && (
              <Alert variant="destructive" className="mt-6">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-lg">Supported Languages</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              {Object.keys(SUPPORTED_LANGUAGES).map((lang) => (
                <div
                  key={lang}
                  className="px-3 py-2 bg-muted rounded-md text-sm font-medium capitalize text-center"
                >
                  {lang}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="mt-8 text-center">
          <Button
            variant="outline"
            onClick={() => navigate('/history')}
            className="gap-2"
          >
            View Review History
          </Button>
        </div>
      </div>
    </div>
  );
}
