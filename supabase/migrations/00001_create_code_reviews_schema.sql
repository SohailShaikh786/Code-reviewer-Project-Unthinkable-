/*
# Create Code Reviews Schema

## 1. New Tables

### `code_reviews` table
- `id` (uuid, primary key, default: gen_random_uuid())
- `file_name` (text, not null) - Original filename of uploaded code
- `file_path` (text, not null) - Storage path in Supabase bucket
- `language` (text) - Programming language detected
- `file_size` (integer) - File size in bytes
- `analysis_status` (text, default: 'pending') - Status: pending, processing, completed, failed
- `readability_score` (integer) - Score 0-100
- `modularity_score` (integer) - Score 0-100
- `overall_score` (integer) - Overall quality score 0-100
- `issues_found` (integer, default: 0) - Number of issues detected
- `analysis_result` (jsonb) - Full analysis result from LLM
- `created_at` (timestamptz, default: now())
- `updated_at` (timestamptz, default: now())

## 2. Storage

### `code_files` bucket
- Public bucket for storing uploaded code files
- Max file size: 1MB
- Allowed MIME types: text/*, application/javascript, application/json, etc.

## 3. Security
- No RLS enabled - public application where anyone can upload and view reviews
- All users can read and create reviews
- Storage bucket is public for easy access

## 4. Indexes
- Index on `created_at` for efficient sorting
- Index on `analysis_status` for filtering

## 5. Notes
- Using JSONB for flexible storage of LLM analysis results
- Scores are integers 0-100 for easy display
- Status tracking allows for async processing
*/

-- Create code_reviews table
CREATE TABLE IF NOT EXISTS code_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name text NOT NULL,
  file_path text NOT NULL,
  language text,
  file_size integer,
  analysis_status text DEFAULT 'pending' NOT NULL,
  readability_score integer,
  modularity_score integer,
  overall_score integer,
  issues_found integer DEFAULT 0,
  analysis_result jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX idx_code_reviews_created_at ON code_reviews(created_at DESC);
CREATE INDEX idx_code_reviews_status ON code_reviews(analysis_status);

-- Create storage bucket for code files
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'ahfdaevrgtawuwpuhycn_code_files',
  'ahfdaevrgtawuwpuhycn_code_files',
  true,
  1048576,
  ARRAY['text/plain', 'text/javascript', 'text/x-python', 'text/x-java', 'text/x-c', 'text/x-c++', 'text/html', 'text/css', 'application/javascript', 'application/json', 'application/typescript', 'text/typescript', 'text/x-typescript']
)
ON CONFLICT (id) DO NOTHING;

-- Create storage policy for public access
CREATE POLICY "Public Access" ON storage.objects
  FOR ALL
  USING (bucket_id = 'ahfdaevrgtawuwpuhycn_code_files');
