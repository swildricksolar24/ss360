import Box from '@mui/material/Box'
import { useState } from 'react'
import type { Resource, ResourceTab } from '../../api/types'
import { DataTable, PageHeader, PageTabs, SelectFilter, type Column } from '../../components/data'
import { formatDate } from '../../lib/format'

const columns: Column<Resource>[] = [
  { id: 'title', label: 'Title', render: (r) => r.title, sortValue: (r) => r.title },
  { id: 'format', label: 'File Format', render: (r) => r.fileFormat, sortValue: (r) => r.fileFormat },
  {
    id: 'uploaded',
    label: 'Upload Date',
    render: (r) => formatDate(r.uploadDate),
    sortValue: (r) => r.uploadDate,
  },
]

type FormatFilter = 'all' | Resource['fileFormat']
const formatOptions = [
  { value: 'all', label: 'All types' },
  ...(['PDF', 'Video', 'Spreadsheet', 'Document', 'Image'] as const).map((f) => ({ value: f, label: f })),
] as const

/** Guides, spec sheets and release notes for dealers. */
export function ResourcesView({ resources }: { resources: Resource[] }) {
  const [tab, setTab] = useState<ResourceTab>('Library')
  const [format, setFormat] = useState<FormatFilter>('all')
  const inTab = resources.filter((r) => r.tab === tab)
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader title="Resources" />
      <PageTabs
        label="Resource type"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'Library', label: 'Library' },
          { value: 'Software Updates', label: 'Software Updates' },
        ]}
      />
      <DataTable
        key={tab}
        label={tab}
        columns={columns}
        rows={inTab.filter((r) => format === 'all' || r.fileFormat === format)}
        getRowId={(r) => r.id}
        searchText={(r) => r.title}
        searchPlaceholder="Search titles"
        initialSort={{ columnId: 'uploaded', direction: 'desc' }}
        filters={<SelectFilter label="Type" value={format} options={formatOptions} onChange={setFormat} />}
        filtersActive={format !== 'all'}
        onClearFilters={() => setFormat('all')}
      />
    </Box>
  )
}
