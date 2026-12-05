import { createContext, useEffect, useState, type ReactNode } from 'react'
import { checkContent, datasets, datasetFromUrl, type Content, type DatasetId } from './content'

export interface ContentValue {
  content: Content
  dataset: DatasetId
  setDataset: (id: DatasetId) => void
}

export const ContentCtx = createContext<ContentValue>({
  content: datasets.demo,
  dataset: 'demo',
  setDataset: () => {},
})

export function ContentProvider({ children }: { children: ReactNode }) {
  const [dataset, setDatasetState] = useState<DatasetId>(datasetFromUrl)
  useEffect(() => checkContent(datasets[dataset], dataset), [dataset])
  const setDataset = (id: DatasetId) => {
    setDatasetState(id)
    // break-ui: the selection lives in the URL so a reload keeps it.
    const url = new URL(window.location.href)
    if (id === 'demo') url.searchParams.delete('data')
    else url.searchParams.set('data', id)
    window.history.replaceState(null, '', url)
  }
  return <ContentCtx.Provider value={{ content: datasets[dataset], dataset, setDataset }}>{children}</ContentCtx.Provider>
}
