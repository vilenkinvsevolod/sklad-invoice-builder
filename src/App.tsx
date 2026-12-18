import { useMemo } from 'react'
import { createDefaultTemplate } from '@/domain/template'
import { EditorPage } from '@/features/editor/EditorPage'
import { TemplatesListPage } from '@/features/templates/TemplatesListPage'
import { useHashRoute } from '@/state/useHashRoute'
import { useTemplates } from '@/state/useTemplates'

export default function App() {
  const { route, navigate } = useHashRoute()
  const { templates, save, duplicate, remove, makeDefault, resetAll } = useTemplates()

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
        onBack={() => navigate({ name: 'list' })}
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
          onBack={() => navigate({ name: 'list' })}
          onSave={save}
        />
      )
    }
  }

  return (
    <TemplatesListPage
      templates={templates}
      onOpen={(id) => navigate({ name: 'editor', templateId: id })}
      onCreate={() => navigate({ name: 'new' })}
      onDuplicate={(id) => duplicate(id)}
      onDelete={remove}
      onMakeDefault={makeDefault}
      onResetAll={resetAll}
    />
  )
}
