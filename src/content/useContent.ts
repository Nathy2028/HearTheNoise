import { useContext } from 'react'
import { ContentCtx } from './ContentContext'

export function useContent() {
  return useContext(ContentCtx)
}
