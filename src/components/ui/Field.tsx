import React from 'react'

export interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement | HTMLSelectElement> {
  label?: string
  helperText?: string
  errorText?: string
  as?: 'input' | 'select'
  options?: { label: string; value: string | number }[]
}

export const Field: React.FC<FieldProps> = ({
  label,
  helperText,
  errorText,
  as = 'input',
  options,
  className = '',
  id,
  disabled,
  ...props
}) => {
  const fieldId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)
  const isDisabled = Boolean(disabled)

  const commonStyles = `w-full h-12 px-4 rounded-field border ${
    errorText ? 'border-status-nofit' : 'border-line-default'
  } placeholder:text-text-secondary focus:outline-none focus:ring-2 ${
    errorText ? 'focus:ring-status-nofit' : 'focus:ring-accent-orange'
  } transition-all duration-200 text-base ${
    isDisabled
      ? 'bg-surface-paper text-text-secondary cursor-not-allowed'
      : 'bg-surface-white text-ink-navy'
  }`

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label htmlFor={fieldId} className={`text-sm font-medium ${isDisabled ? 'text-text-secondary' : 'text-ink-navy'}`}>
          {label}
        </label>
      )}

      {as === 'select' ? (
        <select
          id={fieldId}
          className={`${commonStyles} appearance-none ${isDisabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
          disabled={isDisabled}
          {...(props as React.SelectHTMLAttributes<HTMLSelectElement>)}
        >
          {options?.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={fieldId}
          className={`${commonStyles} ${className}`}
          disabled={isDisabled}
          {...(props as React.InputHTMLAttributes<HTMLInputElement>)}
        />
      )}

      {errorText ? (
        <span className="text-xs text-status-nofit">{errorText}</span>
      ) : helperText ? (
        <span className="text-xs text-text-secondary">{helperText}</span>
      ) : null}
    </div>
  )
}
