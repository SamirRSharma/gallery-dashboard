'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Image from 'next/image'

interface ImageData {
  id: string
  url: string
  name: string
  created_at: string
}

export default function GalleryPage() {
  const [images, setImages] = useState<ImageData[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedImage, setSelectedImage] = useState<ImageData | null>(null)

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
    } finally {
      setLoading(false)
    }
  }

  // Assign random sizes to images for a dynamic layout
  const getImageSize = (index: number): string => {
    const sizes = ['small', 'medium', 'large']
    // Use index to create a pattern, but make it look random
    const pattern = [0, 1, 0, 2, 0, 1, 0, 2, 1, 0, 2, 1]
    return `gallery-item-${sizes[pattern[index % pattern.length]]}`
  }

  if (loading) {
    return (
      <div className="gallery-container">
        <div className="loading">Loading gallery...</div>
      </div>
    )
  }

  if (images.length === 0) {
    return (
      <div className="gallery-container">
        <div className="gallery-header">
          <h1 className="gallery-title">Edison Tang Gallery</h1>
          <p className="gallery-subtitle">Photo Gallery</p>
        </div>
        <div className="empty-state">
          <h2>No images yet</h2>
          <p>Check back soon for amazing photos!</p>
        </div>
      </div>
    )
  }

  return (
    <div className="gallery-container">
      <div className="gallery-header">
        <h1 className="gallery-title">Edison Tang Gallery</h1>
        <p className="gallery-subtitle">Photo Gallery</p>
      </div>

      <div className="gallery-grid">
        {images.map((image, index) => (
          <div
            key={image.id}
            className={`gallery-item ${getImageSize(index)}`}
            onClick={() => setSelectedImage(image)}
          >
            <Image
              src={image.url}
              alt={image.name}
              fill
              sizes="(max-width: 768px) 150px, 280px"
              style={{ objectFit: 'cover' }}
              unoptimized
            />
          </div>
        ))}
      </div>

      {selectedImage && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedImage(null)}
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close"
              onClick={() => setSelectedImage(null)}
            >
              ×
            </button>
            <Image
              src={selectedImage.url}
              alt={selectedImage.name}
              width={1200}
              height={800}
              style={{ objectFit: 'contain' }}
              unoptimized
            />
          </div>
        </div>
      )}
    </div>
  )
}

