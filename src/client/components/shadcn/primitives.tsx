// Adapted from shadcn/ui's New York Button, Input, Textarea and Card registry items.
import type { ComponentProps } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cx } from '../../domain/novel'

const buttonVariants = cva('fic-btn', {
  variants: {
    variant: { default: 'fic-btn-primary', outline: 'fic-btn-line', ghost: 'fic-btn-ghost' },
    size: { default: 'fic-btn-md', sm: 'fic-btn-sm', icon: 'fic-iconbtn' },
  },
  defaultVariants: { variant: 'default', size: 'default' },
})

export function Button({
  className,
  variant = 'default',
  size = 'default',
  type = 'button',
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants>) {
  return (
    <button
      data-slot="button"
      data-variant={variant ?? undefined}
      data-size={size ?? undefined}
      className={buttonVariants({ variant, size, className })}
      type={type}
      {...props}
    />
  )
}

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input data-slot="input" className={cx('fic-input', className)} {...props} />
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea data-slot="textarea" className={cx('fic-area', className)} {...props} />
}

export function Card({
  className,
  as: Element = 'div',
  ...props
}: ComponentProps<'div'> & {
  as?: 'div' | 'section' | 'article'
}) {
  return <Element data-slot="card" className={cx('fic-card', className)} {...props} />
}
