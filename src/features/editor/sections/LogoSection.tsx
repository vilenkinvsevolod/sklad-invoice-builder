import { Image as ImageIcon } from 'lucide-react'
import { SectionShell } from '../SectionShell'
import type { SectionProps } from './types'

/** Requirement 6: show or hide the logo. The image itself is set in the organization settings. */
export function LogoSection({ template, dispatch, expanded, onExpandedChange }: SectionProps) {
  return (
    <SectionShell
      icon={ImageIcon}
      title="Logo"
      summary="From the organization settings"
      expanded={expanded}
      onExpandedChange={onExpandedChange}
      visible={template.logo.visible}
      onVisibleChange={(v) => dispatch({ type: 'toggleBlock', block: 'logo', visible: v })}
    />
  )
}
