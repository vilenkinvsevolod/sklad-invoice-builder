import { ImagePlus, Image as ImageIcon, Trash2, Upload } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { SectionShell } from '../SectionShell'
import type { SectionProps } from './types'

const ACCEPT = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp']
/** Logos are kept as data URLs in localStorage, so the file must stay small. */
const MAX_BYTES = 1024 * 1024

/** Requirement 6: show or hide the logo. */
export function LogoSection({ template, dispatch, expanded, onExpandedChange }: SectionProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const { src, visible } = template.logo

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!ACCEPT.includes(file.type)) return setError('Use a PNG, JPG, SVG or WEBP file.')
    if (file.size > MAX_BYTES) return setError('The file is larger than 1 MB.')
    setError(null)
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' && dispatch({ type: 'setLogo', src: reader.result })
    reader.onerror = () => setError('Could not read the file. Try another one.')
    reader.readAsDataURL(file)
  }

  return (
    <SectionShell
      icon={ImageIcon}
      title="Logo"
      summary={src ? 'Uploaded' : 'Not uploaded — the slot stays empty on paper'}
      expanded={expanded}
      onExpandedChange={onExpandedChange}
      visible={visible}
      onVisibleChange={(v) => dispatch({ type: 'toggleBlock', block: 'logo', visible: v })}
    >
      <input ref={fileRef} type="file" accept={ACCEPT.join(',')} className="hidden" onChange={onFile} />
      {src ? (
        <div className="flex flex-col gap-2">
          {/* The logo is shown wide, the way it sits on the sheet; actions go underneath. */}
          <div className="flex h-24 items-center justify-center rounded-[var(--radius-control)] border border-border bg-background p-3">
            <img src={src} alt="Uploaded logo" className="max-h-full max-w-full object-contain" />
          </div>
          <div className="flex gap-2">
            <Button className="flex-1" onClick={() => fileRef.current?.click()}>
              <Upload />
              Replace
            </Button>
            <Button variant="destructive-outline" className="flex-1" onClick={() => dispatch({ type: 'setLogo', src: null })}>
              <Trash2 />
              Remove
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">PNG, JPG, SVG or WEBP, horizontal, up to 1 MB</p>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex h-24 flex-col items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-dashed border-primary/50 bg-background px-4 text-center transition-colors duration-150 ease-snappy hover:bg-accent active:scale-[0.99]"
        >
          <span className="flex items-center gap-2 font-medium text-primary">
            <ImagePlus className="size-4" />
            Upload logo
          </span>
          <span className="text-xs text-muted-foreground">PNG, JPG, SVG or WEBP, horizontal, up to 1 MB</span>
        </button>
      )}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </SectionShell>
  )
}
