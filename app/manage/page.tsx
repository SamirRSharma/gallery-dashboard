'use client'

import { useEffect, useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { useDropzone } from 'react-dropzone'
import Image from 'next/image'
import Link from 'next/link'

interface ImageData {
  id: string
  url: string
  name: string
  created_at: string
  storage_path?: string
}

export default function ManagePage() {
  const [images, setImages] = useState<ImageData[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    fetchImages()
  }, [])

  const fetchImages = async () => {
    try {
      const { data, error } = await supabase
        .from('images')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setImages(data || [])
    } catch (error) {
      console.error('Error fetching images:', error)
      alert('Error loading images. Please check your Supabase configuration.')
    } finally {
      setLoading(false)
    }
  }

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return

    setUploading(true)

    try {
      for (const file of acceptedFiles) {
        // Validate file type
        if (!file.type.startsWith('image/')) {
          alert(`${file.name} is not an image file`)
          continue
        }

        // Validate file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
          alert(`${file.name} is too large. Maximum size is 10MB`)
          continue
        }

        // Generate unique filename
        const fileExt = file.name.split('.').pop()
        const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`
        const filePath = `gallery/${fileName}`

        // Upload to Supabase Storage
        const { error: uploadError } = await supabase.storage
          .from('images')
          .upload(filePath, file)

        if (uploadError) {
          console.error('Upload error:', uploadError)
          alert(`Error uploading ${file.name}: ${uploadError.message}`)
          continue
        }

        // Get public URL
        const { data: urlData } = supabase.storage
          .from('images')
          .getPublicUrl(filePath)

        // Insert metadata into database
        const { error: dbError } = await supabase
          .from('images')
          .insert([
            {
              name: file.name,
              url: urlData.publicUrl,
              storage_path: filePath,
            },
          ])

        if (dbError) {
          console.error('Database error:', dbError)
          // Try to delete the uploaded file if database insert fails
          await supabase.storage.from('images').remove([filePath])
          alert(`Error saving ${file.name} to database`)
        }
      }

      // Refresh images list
      await fetchImages()
      alert('Images uploaded successfully!')
    } catch (error) {
      console.error('Error uploading images:', error)
      alert('Error uploading images. Please try again.')
    } finally {
      setUploading(false)
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp'],
    },
    multiple: true,
    disabled: uploading,
  })

  const handleDelete = async (image: ImageData) => {
    if (!confirm(`Are you sure you want to delete ${image.name}?`)) {
      return
    }

    try {
      // Delete from storage
      const storagePath = image.storage_path
      if (storagePath) {
        const { error: storageError } = await supabase.storage
          .from('images')
          .remove([storagePath])

        if (storageError) {
          console.error('Storage delete error:', storageError)
        }
      }

      // Delete from database
      const { error: dbError } = await supabase
        .from('images')
        .delete()
        .eq('id', image.id)

      if (dbError) {
        throw dbError
      }

      // Refresh images list
      await fetchImages()
      alert('Image deleted successfully!')
    } catch (error) {
      console.error('Error deleting image:', error)
      alert('Error deleting image. Please try again.')
    }
  }

  if (loading) {
    return (
      <div className="manage-container">
        <div className="loading">Loading...</div>
      </div>
    )
  }

  return (
    <div className="manage-container">
      <Link href="/" className="back-link">
        ← Back to Gallery
      </Link>

      <div className="manage-header">
        <h1 className="manage-title">Manage Gallery</h1>
        <p className="manage-subtitle">Upload and delete photos</p>
      </div>

      <div className={`upload-section ${uploading ? 'uploading' : ''}`}>
        <div {...getRootProps()} className="upload-area">
          <input {...getInputProps()} />
          <div className="upload-icon">📸</div>
          {isDragActive ? (
            <p className="upload-text">Drop images here...</p>
          ) : (
            <>
              <p className="upload-text">Drag & drop images here</p>
              <p className="upload-hint">or click to select files</p>
              <p className="upload-hint">Supports: JPEG, PNG, GIF, WebP (max 10MB each)</p>
            </>
          )}
          {uploading && <p className="upload-text">Uploading...</p>}
        </div>
      </div>

      <div className="images-grid">
        {images.map((image) => (
          <div key={image.id} className="manage-item">
            <Image
              src={image.url}
              alt={image.name}
              fill
              sizes="200px"
              style={{ objectFit: 'cover' }}
              unoptimized
            />
            <button
              className="delete-button"
              onClick={() => handleDelete(image)}
              title="Delete image"
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {images.length === 0 && (
        <div className="empty-state">
          <h2>No images yet</h2>
          <p>Upload your first image to get started!</p>
        </div>
      )}
    </div>
  )
}

