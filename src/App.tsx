import { useCallback, useMemo, useState } from 'react'
import { AppHeader } from '@/components/layout/AppHeader'
import { SAMPLE_DOCUMENTS, type SalesDocument } from '@/domain/sampleDocuments'
import { createDefaultTemplate } from '@/domain/template'
import { DocumentsListPage } from '@/features/documents/DocumentsListPage'
import { EditorPage } from '@/features/editor/EditorPage'
import { PrintDialog } from '@/features/print/PrintDialog'
import { TemplatesListPage } from '@/features/templates/TemplatesListPage'
import { useHashRoute } from '@/state/useHashRoute'
import { useTemplates } from '@/state/useTemplates'

export default function App() {
  const { route, navigate } = useHashRoute()
  const { templates, save, duplicate, remove, makeDefault, resetAll } = useTemplates()
  const [printing, setPrinting] = useState<SalesDocument | null>(null)
  const closePrint = useCallback(() => setPrinting(null), [])

  // A new template exists only in the editor until it is saved.
  const newTemplate = useMemo(
    () => (route.name === 'new' ? createDefaultTemplate({ name: 'New template' }) : null),
    [route.name],
  )

  if (route.name === 'new' && newTemplate) {
    return (
      <EditorPage
        key="new"
        saved={newTemplate}
        isNew
        onBack={() => navigate({ name: 'templates' })}
        onSave={(t) => {
          const saved = save(t)
          navigate({ name: 'editor', templateId: saved.id }, { replace: true })
        }}
      />
    )
  }

  if (route.name === 'editor') {
    const template = templates.find((t) => t.id === route.templateId)
    if (template) {
      return (
        <EditorPage
          key={template.id}
          saved={template}
          isNew={false}
          backLabel={route.from === 'documents' ? 'Sales invoices' : 'Invoice templates'}
          onBack={() => navigate({ name: route.from === 'documents' ? 'documents' : 'templates' })}
          onSave={save}
        />
      )
    }
  }

  const section = route.name === 'templates' || route.name === 'editor' ? 'templates' : 'documents'

  return (
    <div className="app-shell min-h-full">
      <AppHeader section={section} onNavigate={(name) => navigate({ name })} />
      {section === 'documents' ? (
        <DocumentsListPage documents={SAMPLE_DOCUMENTS} onPrint={setPrinting} />
      ) : (
        <TemplatesListPage
          templates={templates}
          onOpen={(id) => navigate({ name: 'editor', templateId: id })}
          onCreate={() => navigate({ name: 'new' })}
          onDuplicate={(id) => duplicate(id)}
          onDelete={remove}
          onMakeDefault={makeDefault}
          onResetAll={resetAll}
          onBack={() => navigate({ name: 'documents' })}
        />
      )}
      <PrintDialog
        document={printing}
        templates={templates}
        onClose={closePrint}
        onMakeDefault={makeDefault}
        onEditTemplate={(id) => {
          setPrinting(null)
          navigate({ name: 'editor', templateId: id, from: 'documents' })
        }}
        onManageTemplates={() => {
          setPrinting(null)
          navigate({ name: 'templates' })
        }}
      />
    </div>
  )
}
