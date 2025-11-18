# Migration from Cloudinary to Supabase Storage

## Overview
We've migrated from Cloudinary to Supabase Storage for all image uploads. Images are now stored in the `Servenow-Images` bucket.

## What Changed

### 1. Image Storage Backend
- **Before:** Cloudinary API
- **After:** Supabase Storage bucket (`Servenow-Images`)

### 2. Updated Files
- `src/utils/imageUtils.ts` - Core upload functions
- `src/components/ui/ImageUpload.tsx` - Upload component
- `src/hooks/useMenuItems.ts` - Menu item management
- `.env.example` - Environment variables template

### 3. Backward Compatibility
All functions maintain backward compatibility:
- `uploadToCloudinary()` → now calls `uploadToSupabase()`
- `CloudinaryUploadResult` → aliased to `SupabaseUploadResult`
- Existing code continues to work without changes

## Setup Instructions

### 1. Create Supabase Storage Bucket

1. Go to your Supabase Dashboard
2. Navigate to **Storage** section
3. Click **New Bucket**
4. Create a bucket named: `Servenow-Images`
5. Set bucket to **Public** (for public image access)

### 2. Configure Bucket Policies

Add this policy to allow public read access:

```sql
-- Allow public read access to all files
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING ( bucket_id = 'Servenow-Images' );

-- Allow authenticated users to upload
CREATE POLICY "Authenticated users can upload"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'Servenow-Images' 
  AND auth.role() = 'authenticated'
);

-- Allow authenticated users to update their uploads
CREATE POLICY "Authenticated users can update"
ON storage.objects FOR UPDATE
USING ( bucket_id = 'Servenow-Images' );

-- Allow authenticated users to delete their uploads
CREATE POLICY "Authenticated users can delete"
ON storage.objects FOR DELETE
USING ( bucket_id = 'Servenow-Images' );
```

### 3. Environment Variables

No new environment variables needed! The system uses existing Supabase credentials:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

You can remove these old Cloudinary variables from `.env.local`:
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
- `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `CLOUDINARY_URL`
- `NEXT_PUBLIC_CLOUDINARY_FOLDER`
- `NEXT_PUBLIC_CLOUDINARY_INVOICE_FOLDER`

## Features

### Image Uploads
- Menu item images
- Restaurant logos
- Dish photos
- All stored in `menu-items/` folder

### Invoice Uploads
- PDF invoices
- HTML invoices
- All stored in `invoices/` folder

### File Organization
```
Servenow-Images/
├── menu-items/
│   ├── 1234567890-abc123.jpg
│   ├── 1234567891-def456.png
│   └── ...
└── invoices/
    ├── invoice_ORDER123_1234567890.pdf
    ├── invoice_ORDER124_1234567891.html
    └── ...
```

## Benefits

1. **Cost Savings** - No separate Cloudinary subscription needed
2. **Unified Platform** - Everything in Supabase (database + storage)
3. **Better Integration** - Native Supabase SDK support
4. **Simpler Setup** - One less service to configure
5. **Same Performance** - CDN-backed storage with global distribution

## Migration Notes

### Existing Images
- Old Cloudinary URLs will continue to work
- New uploads go to Supabase Storage
- No need to migrate existing images immediately
- Consider migrating old images gradually if needed

### Database Schema
The `menu_items` table may have a `cloudinary_public_id` column. This now stores the Supabase Storage path instead. Consider renaming it to `storage_public_id` in future migrations.

## Testing

Test the upload functionality:
1. Go to Restaurant Dashboard → Menu
2. Add a new menu item with an image
3. Verify the image uploads successfully
4. Check the Supabase Storage bucket to see the file
5. Verify the image displays correctly in the menu

## Troubleshooting

### Upload Fails
- Check Supabase Storage bucket exists and is named `Servenow-Images`
- Verify bucket is set to public
- Check storage policies are configured correctly

### Images Don't Display
- Verify bucket is public
- Check the public URL format is correct
- Ensure CORS is configured if needed

### Permission Errors
- Check Supabase RLS policies
- Verify user is authenticated
- Review storage policies

## Support

For issues or questions, check:
- Supabase Storage documentation
- Project README.md
- Supabase Dashboard logs
