import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Merges class names and resolves conflicting Tailwind utilities (shadcn/ui convention). */
export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs))
