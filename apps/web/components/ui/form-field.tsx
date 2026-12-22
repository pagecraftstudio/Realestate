import * as React from 'react'
import { Label } from './label'
import { cn } from '@/lib/utils'

export interface FormFieldProps {
  id?:          string
  label?:       string
  description?: string
  error?:       string
  required?:    boolean
  className?:   string
  children:     React.ReactNode
}

export function FormField({
  id,
  label,
  description,
  error,
  required = false,
  className,
  children,
}: FormFieldProps) {
  const generatedId = React.useId()
  const fieldId = id ?? generatedId
  const descId = description ? `${fieldId}-description` : undefined
  const errorId = error ? `${fieldId}-error` : undefined
  const describedBy = [descId, errorId].filter(Boolean).join(' ') || undefined

  const control = React.isValidElement<Record<string, unknown>>(children)
    ? React.cloneElement(children, {
        id:               children.props.id ?? fieldId,
        'aria-invalid':   error ? true : children.props['aria-invalid'],
        'aria-describedby': describedBy ?? children.props['aria-describedby'],
      })
    : children

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <Label htmlFor={fieldId} className="inline-flex items-center gap-1">
          <span>{label}</span>
          {required && (
            <span className="text-destructive" aria-hidden="true">*</span>
          )}
        </Label>
      )}
      {control}
      {description && !error && (
        <p id={descId} className="text-xs leading-[1.4] text-muted-foreground">
          {description}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium leading-[1.4] text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
