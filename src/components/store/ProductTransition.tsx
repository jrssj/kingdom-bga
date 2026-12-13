import { ViewTransition, useSyncExternalStore, type ReactNode } from 'react'
import { useLocation, useNavigationType, useParams } from 'react-router-dom'
import type { ImageRef } from '../../types/domain'
import { Skeleton } from '../ui/Spinner'
import { Container } from './Section'
import './product-editorial.css'

export interface ProductPhotoPreview {
  productPhoto: { name: string; slug: string; image: ImageRef }
}

const motionQuery = '(prefers-reduced-motion: reduce)'

function subscribeToReducedMotion(onChange: () => void) {
  const media = window.matchMedia(motionQuery)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function reducedMotion() {
  return window.matchMedia(motionQuery).matches
}

export function SharedProductPhoto({ name, children }: { name: string; children: ReactNode }) {
  return <ViewTransition name={name} default="none" share="kingdom-product-photo">{children}</ViewTransition>
}

export function ProductRouteSkeleton() {
  const { slug } = useParams()
  const { state } = useLocation()
  const navigation = useNavigationType()
  const preview = (state as ProductPhotoPreview | null)?.productPhoto
  const reduce = useSyncExternalStore(subscribeToReducedMotion, reducedMotion, () => true)
  const photo = navigation === 'PUSH' && !reduce && preview?.slug === slug ? preview : undefined

  return (
    <Container className="product-sheet">
      <div className="product-breadcrumb product-breadcrumb-loading" aria-hidden="true">
        <Skeleton className="h-3 w-36" />
      </div>
      <p className="sr-only" role="status">Cargando producto</p>
      <div className="product-layout" aria-busy="true">
        {photo ? (
          <div className="product-photo-stage" aria-hidden="true">
            <SharedProductPhoto name={photo.name}>
              <img src={photo.image.url} alt="" className="product-photo-image" width={800} height={1000} />
            </SharedProductPhoto>
          </div>
        ) : (
          <Skeleton className="product-photo-stage rounded-none" />
        )}
        <div className="space-y-4">
          <Skeleton className="h-14 w-3/4" />
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="mt-8 h-10 w-2/3" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    </Container>
  )
}
