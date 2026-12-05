export type ColorwayId = string

export interface Colorway {
  id: ColorwayId
  name: string
  /** Flat colour for the picker thumbnail. */
  swatch: string
  shell: string
  cap: string
  cushion: string
  cushionSheen: string
  metal: string
  /** Tone-on-tone wordmark printed on the outer caps. */
  logo: string
}

export const colorways: Colorway[] = [
  {
    id: 'teal',
    name: 'Teal',
    swatch: '#2f7f76',
    shell: '#2b7a71',
    cap: '#256a62',
    cushion: '#141c1b',
    cushionSheen: '#3c5a56',
    metal: '#9aa6a4',
    logo: '#6fb3a8',
  },
  {
    id: 'midnight',
    name: 'Midnight',
    swatch: '#171b1f',
    shell: '#1a1e22',
    cap: '#131619',
    cushion: '#0c0e0f',
    cushionSheen: '#2a3236',
    metal: '#5f676b',
    logo: '#3a4247',
  },
  {
    id: 'bone',
    name: 'Bone',
    swatch: '#e8e4d8',
    shell: '#e4dfd1',
    cap: '#d9d3c3',
    cushion: '#cbc4b2',
    cushionSheen: '#ffffff',
    metal: '#c8c5bc',
    logo: '#a9a291',
  },
]

