import { supabase } from './supabase';
import type { CodeReview } from '@/types/types';

export const codeReviewApi = {
  async getAllReviews(): Promise<CodeReview[]> {
    const { data, error } = await supabase
      .from('code_reviews')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching reviews:', error);
      throw error;
    }

    return Array.isArray(data) ? data : [];
  },

  async getReviewById(id: string): Promise<CodeReview | null> {
    const { data, error } = await supabase
      .from('code_reviews')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching review:', error);
      throw error;
    }

    return data;
  },

  async createReview(review: Partial<CodeReview>): Promise<CodeReview> {
    const { data, error } = await supabase
      .from('code_reviews')
      .insert({
        file_name: review.file_name || '',
        file_path: review.file_path || '',
        language: review.language || null,
        file_size: review.file_size || null,
        analysis_status: review.analysis_status || 'pending',
        issues_found: review.issues_found || 0
      })
      .select()
      .maybeSingle();

    if (error) {
      console.error('Error creating review:', error);
      throw error;
    }

    if (!data) {
      throw new Error('Failed to create review');
    }

    return data;
  },

  async updateReview(id: string, updates: Partial<CodeReview>): Promise<CodeReview> {
    const { data, error } = await supabase
      .from('code_reviews')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) {
      console.error('Error updating review:', error);
      throw error;
    }

    if (!data) {
      throw new Error('Failed to update review');
    }

    return data;
  },

  async deleteReview(id: string): Promise<void> {
    const { error } = await supabase
      .from('code_reviews')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting review:', error);
      throw error;
    }
  },

  async uploadCodeFile(file: File): Promise<string> {
    const fileName = `${Date.now()}-${file.name}`;
    const { data, error } = await supabase.storage
      .from('ahfdaevrgtawuwpuhycn_code_files')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) {
      console.error('Error uploading file:', error);
      throw error;
    }

    return data.path;
  },

  async getFileUrl(filePath: string): Promise<string> {
    const { data } = supabase.storage
      .from('ahfdaevrgtawuwpuhycn_code_files')
      .getPublicUrl(filePath);

    return data.publicUrl;
  },

  async analyzeCode(reviewId: string, code: string, language: string): Promise<void> {
    const { data, error } = await supabase.functions.invoke('analyze-code', {
      body: {
        reviewId,
        code,
        language
      }
    });

    if (error) {
      const errorMsg = await error?.context?.text();
      console.error('Edge function error in analyze-code:', errorMsg);
      throw new Error(errorMsg || 'Failed to analyze code');
    }

    return data;
  }
};
