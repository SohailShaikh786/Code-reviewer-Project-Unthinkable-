# Code Review Assistant - Setup Guide

## Overview

The Code Review Assistant is an automated code review platform that analyzes source code files for readability, modularity, best practices, and potential bugs using AI-powered analysis.

## Features

✅ **Code Upload** - Drag-and-drop interface for uploading code files (max 1MB)
✅ **Automated Analysis** - AI-powered code review using Hugging Face LLM
✅ **Comprehensive Reports** - Detailed analysis of readability, modularity, and bugs
✅ **Review History** - View all previous code reviews
✅ **Score Metrics** - Visual score indicators for code quality
✅ **Improvement Suggestions** - Actionable recommendations with examples

## Technology Stack

- **Frontend**: React + TypeScript + Tailwind CSS + shadcn/ui
- **Backend**: Supabase (Database + Storage + Edge Functions)
- **AI**: Hugging Face inference API
- **File Upload**: React Dropzone
- **Routing**: React Router

## Configuration Required

### 1. Hugging Face inference key

The application requires a Hugging Face token and inference endpoint to perform code analysis. Add/update the Supabase secret with:

```
HF_API_TOKEN=hf_<your-token>
HF_API_URL=https://api-inference.huggingface.co/models/meta-llama/Llama-2-7b-chat-hf
```

To obtain them:
1. Visit https://huggingface.co/ (register if needed).
2. Create an access token under **Settings → Access Tokens** (scope `read`).
3. Use the model card’s “Use in Inference API” section to copy the endpoint URL.
4. Paste both values into your `.env` (or `.env.local`) and Supabase secrets.

### 2. Database & Storage

The application uses Supabase for:
- **Database**: Stores code review records and analysis results
- **Storage**: Stores uploaded code files (max 1MB per file)
- **Edge Functions**: Securely calls Hugging Face inference endpoint

All database tables and storage buckets are already configured.

## Supported Languages

The application supports code review for:
- JavaScript (.js, .jsx)
- TypeScript (.ts, .tsx)
- Python (.py)
- Java (.java)
- C++ (.cpp, .cc, .cxx, .c++)
- C (.c, .h)
- C# (.cs)
- Go (.go)
- Rust (.rs)
- PHP (.php)
- Ruby (.rb)
- Swift (.swift)
- Kotlin (.kt)
- HTML (.html, .htm)
- CSS (.css, .scss, .sass)
- JSON (.json)
- SQL (.sql)

## How to Use

### 1. Upload Code

1. Navigate to the home page
2. Drag and drop your code file or click to browse
3. File must be under 1MB and have a supported extension
4. Filename must not contain Chinese characters

### 2. Analysis Process

1. File is uploaded to Supabase Storage
2. A review record is created in the database
3. The code is sent to Hugging Face for analysis via Edge Function
4. Analysis results are stored in the database
5. You're redirected to the review detail page

### 3. View Results

The review detail page shows:
- **Overall Score**: Combined quality metric (0-100)
- **Readability Score**: Code clarity and documentation
- **Modularity Score**: Code organization and structure
- **Bug Detection**: Potential issues and vulnerabilities
- **Improvement Suggestions**: Best practices and examples

### 4. Review History

- View all previous code reviews
- Click any review to see detailed results
- Delete reviews you no longer need
- Filter by status (pending, processing, completed, failed)

## Design System

The application uses a professional color scheme:
- **Primary**: Deep Blue (#2C3E50) - Professional and technical
- **Secondary**: Bright Green (#27AE60) - Success and positive feedback
- **Accent**: Orange (#E67E22) - Warnings and attention areas
- **Background**: Light Gray (#F8F9FA) - Clean and modern

## Notes

- **PDF Export**: Currently uses browser print functionality (Ctrl+P)
- **File Size Limit**: Maximum 1MB per file
- **Analysis Time**: Typically 10-30 seconds depending on code complexity
- **Polling**: The app automatically refreshes while analysis is in progress
- **Public Access**: No authentication required - anyone can upload and review

## Troubleshooting

- Check that your Hugging Face token is valid
- Ensure the code file is valid and not corrupted
- Try uploading a smaller file

### Upload Failed
- Verify file size is under 1MB
- Check that filename doesn't contain Chinese characters
- Ensure file extension is supported

- Large files take longer to analyze
- Hugging Face inference latency depends on model/queue
- Check your internet connection

- Hugging Face token is stored securely in Supabase secrets
- Hugging Face token is stored securely in Supabase secrets
- API calls are made server-side via Edge Functions
- No API keys are exposed to the frontend
- File uploads are validated for size and type
