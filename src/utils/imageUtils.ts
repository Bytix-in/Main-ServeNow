// Utility functions for image validation and Supabase Storage integration
import { createClient } from '@supabase/supabase-js'

export const validateImageFile = (file: File): { isValid: boolean; error?: string } => {
  // Check file type
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    return {
      isValid: false,
      error: 'Please select a valid image file (JPEG, PNG, GIF, or WebP)'
    };
  }
  
  // Check file size (limit to 5MB)
  const maxSize = 5 * 1024 * 1024; // 5MB in bytes
  if (file.size > maxSize) {
    return {
      isValid: false,
      error: 'Image size must be less than 5MB'
    };
  }
  
  return { isValid: true };
};

export interface SupabaseUploadResult {
  secure_url: string;
  public_id: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

// For backward compatibility
export interface CloudinaryUploadResult extends SupabaseUploadResult {}

export const uploadToSupabase = async (file: File, folder: string = 'menu-items'): Promise<SupabaseUploadResult> => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Supabase configuration is missing. Please check your environment variables.');
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  // Generate unique filename
  const fileExt = file.name.split('.').pop();
  const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

  try {
    // Upload to Supabase Storage bucket
    const { data, error } = await supabase.storage
      .from('Servenow-Images')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) {
      throw new Error(error.message || 'Upload failed');
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('Servenow-Images')
      .getPublicUrl(fileName);

    // Get image dimensions
    const dimensions = await getImageDimensions(URL.createObjectURL(file));
    
    return {
      secure_url: publicUrl,
      public_id: fileName,
      width: dimensions.width,
      height: dimensions.height,
      format: fileExt || 'unknown',
      bytes: file.size
    };
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Failed to upload image');
  }
};

// Alias for backward compatibility
export const uploadToCloudinary = uploadToSupabase;

// Upload PDF invoices to Supabase Storage
export const uploadInvoiceToSupabase = async (invoiceData: string, orderId: string, format: 'pdf' | 'html' = 'pdf'): Promise<SupabaseUploadResult> => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Supabase configuration is missing. Please check your environment variables.');
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  // Generate filename
  const fileName = `invoices/invoice_${orderId}_${Date.now()}.${format}`;
  
  let fileBlob: Blob;
  let contentType: string;

  // Handle different formats
  if (format === 'pdf') {
    // Convert base64 PDF to blob
    const base64Data = invoiceData.replace(/^data:application\/pdf;base64,/, '');
    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    fileBlob = new Blob([bytes], { type: 'application/pdf' });
    contentType = 'application/pdf';
  } else {
    // For HTML files
    fileBlob = new Blob([invoiceData], { type: 'text/html' });
    contentType = 'text/html';
  }

  try {
    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from('Servenow-Images')
      .upload(fileName, fileBlob, {
        cacheControl: '3600',
        upsert: false,
        contentType: contentType
      });

    if (error) {
      throw new Error(error.message || 'Invoice upload failed');
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('Servenow-Images')
      .getPublicUrl(fileName);
    
    return {
      secure_url: publicUrl,
      public_id: fileName,
      width: 0, // Raw files don't have width/height
      height: 0,
      format: format,
      bytes: fileBlob.size
    };
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Failed to upload invoice');
  }
};

// Alias for backward compatibility
export const uploadInvoiceToCloudinary = uploadInvoiceToSupabase;

export const getImageDimensions = (imageUrl: string): Promise<{ width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    
    img.onload = () => {
      resolve({
        width: img.naturalWidth,
        height: img.naturalHeight
      });
    };
    
    img.onerror = () => {
      reject(new Error('Failed to get image dimensions'));
    };
    
    img.src = imageUrl;
  });
};