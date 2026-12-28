import DownloadIcon from '@mui/icons-material/FileDownloadOutlined'
import ViewIcon from '@mui/icons-material/VisibilityOutlined'
import Box from '@mui/material/Box'
import Snackbar from '@mui/material/Snackbar'
import { useState } from 'react'
import type { Resource, ResourceTab } from '../../api/types'
import {
  DataTable,
  PageHeader,
  PageTabs,
  RowButton,
  SelectFilter,
  TableButton,
  type Column,
} from '../../components/data'
import { formatDate } from '../../lib/format'
import { ResourcePreviewDialog } from './ResourcePreviewDialog'
import { canDownload, canView, downloadResource } from './resourceFiles'

/** Laid out like Accounts, with the title first. The title opens the file, or saves one that can't be viewed. */
const columnsFor = (open: (resource: Resource) => void): Column<Resource>[] => [
  {
    id: 'title',
    label: 'Title',
    width: 283,
    render: (r) => <TableButton onClick={() => open(r)}>{r.title}</TableButton>,
    sortValue: (r) => r.title,
    defaultFrozen: true,
  },
  {
    id: 'format',
    label: 'File Format',
    width: 130,
    render: (r) => r.fileFormat,
    sortValue: (r) => r.fileFormat,
  },
  {
    id: 'uploaded',
    label: 'Upload Date',
    width: 136,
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
  // The file stays set while its window closes, so the window doesn't go blank.
  const [viewed, setViewed] = useState<Resource | null>(null)
  const [viewing, setViewing] = useState(false)
  const [downloaded, setDownloaded] = useState<string | null>(null)
  const inTab = (t: ResourceTab) => resources.filter((r) => r.tab === t)

  function view(resource: Resource) {
    setViewed(resource)
    setViewing(true)
  }
  const download = (resource: Resource) => setDownloaded(`${downloadResource(resource)} downloaded`)

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader title="Resources" count={resources.length} />
      <PageTabs
        label="Resource type"
        value={tab}
        onChange={setTab}
        tabs={(['Library', 'Software Updates'] as const).map((t) => ({
          value: t,
          label: t,
          count: inTab(t).length,
        }))}
      />
      <DataTable
        key={tab}
        tableId="resources"
        label={tab}
        columns={columnsFor((r) => (canView(r) ? view(r) : download(r)))}
        rows={inTab(tab).filter((r) => format === 'all' || r.fileFormat === format)}
        allRows={inTab(tab)}
        getRowId={(r) => r.id}
        rowLabel={(r) => r.title}
        searchText={(r) => r.title}
        searchPlaceholder="Search titles"
        shortSearch
        rowLines={2}
        initialSort={{ columnId: 'uploaded', direction: 'desc' }}
        filters={<SelectFilter label="Type" value={format} options={formatOptions} onChange={setFormat} />}
        filtersActive={format !== 'all'}
        onClearFilters={() => setFormat('all')}
        rowActions={{
          width: 100,
          render: (r) => (
            <>
              <RowButton
                label={`View ${r.title}`}
                tip={canView(r) ? 'View' : 'Download this file to open it'}
                disabled={!canView(r)}
                onClick={() => view(r)}
              >
                <ViewIcon fontSize="small" />
              </RowButton>
              <RowButton
                label={`Download ${r.title}`}
                tip={canDownload(r) ? 'Download' : "Videos can't be downloaded"}
                disabled={!canDownload(r)}
                onClick={() => download(r)}
              >
                <DownloadIcon fontSize="small" />
              </RowButton>
            </>
          ),
        }}
      />
      {viewed && (
        <ResourcePreviewDialog
          resource={viewed}
          open={viewing}
          onClose={() => setViewing(false)}
          onDownload={() => download(viewed)}
        />
      )}
      <Snackbar
        open={downloaded !== null}
        autoHideDuration={4000}
        onClose={() => setDownloaded(null)}
        message={downloaded}
      />
    </Box>
  )
}
