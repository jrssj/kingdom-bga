import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 ${className}`}>{children}</div>
}

export function SectionHeading({
  title,
  description,
  link,
  id,
}: {
  title: string
  description?: string
  link?: { to: string; label: string }
  id?: string
}) {
  return (
    <div className="mb-7 flex items-end justify-between gap-6 border-b border-ink pb-3">
      <div>
        <h2 id={id} className="display-tight text-4xl sm:text-5xl lg:text-6xl">
          {title}
        </h2>
        {description && <p className="mt-2 max-w-xl text-sm text-graphite">{description}</p>}
      </div>
      {link && (
        <Link to={link.to} className="shrink-0 pb-1 text-sm font-semibold underline decoration-1 underline-offset-4 hover:text-royal">
          {link.label}
        </Link>
      )}
    </div>
  )
}
