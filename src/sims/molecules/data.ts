/** Static molecule data shared by the core, the manifest and the viewer. */

export interface Element {
  symbol: string
  name: string
  /** Ball-and-stick radius in scene units. */
  radius: number
  color: string
}

export interface Atom {
  id: number
  element: string
  x: number
  y: number
  z: number
  /** Lone pairs drawn as small lobes (oxygen, nitrogen). */
  lonePairs: number
}

export interface Bond {
  a: number
  b: number
  order: number
}
export const ELEMENTS: Record<string, Element> = {
  H: { symbol: 'H', name: 'hydrogen', radius: 0.32, color: '#dfe6ee' },
  C: { symbol: 'C', name: 'carbon', radius: 0.44, color: '#8d97a3' },
  N: { symbol: 'N', name: 'nitrogen', radius: 0.42, color: '#5b8fd6' },
  O: { symbol: 'O', name: 'oxygen', radius: 0.40, color: '#e0704f' },
  F: { symbol: 'F', name: 'fluorine', radius: 0.38, color: '#3fc39b' },
  P: { symbol: 'P', name: 'phosphorus', radius: 0.52, color: '#f0a63c' },
  S: { symbol: 'S', name: 'sulfur', radius: 0.52, color: '#d8b24a' },
  Cl: { symbol: 'Cl', name: 'chlorine', radius: 0.46, color: '#3fc39b' },
}

export interface Atom {
  id: number
  element: string
  x: number
  y: number
  z: number
  /** Lone pairs drawn as small lobes (oxygen, nitrogen). */
  lonePairs: number
}

export interface Bond {
  a: number
  b: number
  order: number
}

export interface MoleculeTemplate {
  id: string
  name: string
  formula: string
  atoms: Array<Omit<Atom, 'id'>>
  bonds: Array<{ a: number; b: number; order: number }>
  /** Angles worth checking, in degrees, measured at the central atom. */
  referenceAngles: Array<{ label: string; center: number; a: number; b: number; value: number }>
}

const at = (element: string, x: number, y: number, z: number, lonePairs = 0) => ({ element, x, y, z, lonePairs })

export const TEMPLATES: MoleculeTemplate[] = [
  {
    id: 'water',
    name: 'Water',
    formula: 'H₂O',
    atoms: [at('O', 0, 0, 0, 2), at('H', 0.7579, 0.5872, 0), at('H', -0.7579, 0.5872, 0)],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 0, b: 2, order: 1 },
    ],
    referenceAngles: [{ label: 'H–O–H', center: 0, a: 1, b: 2, value: 104.5 }],
  },
  {
    id: 'ammonia',
    name: 'Ammonia',
    formula: 'NH₃',
    atoms: [
      at('N', 0, 0, 0, 1),
      at('H', 0.9375, 0.3757, 0),
      at('H', -0.4688, 0.3757, 0.8119),
      at('H', -0.4688, 0.3757, -0.8119),
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 0, b: 2, order: 1 },
      { a: 0, b: 3, order: 1 },
    ],
    referenceAngles: [{ label: 'H–N–H', center: 0, a: 1, b: 2, value: 107 }],
  },
  {
    id: 'methane',
    name: 'Methane',
    formula: 'CH₄',
    atoms: [
      at('C', 0, 0, 0),
      at('H', 0.628, 0.628, 0.628),
      at('H', 0.628, -0.628, -0.628),
      at('H', -0.628, 0.628, -0.628),
      at('H', -0.628, -0.628, 0.628),
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 0, b: 2, order: 1 },
      { a: 0, b: 3, order: 1 },
      { a: 0, b: 4, order: 1 },
    ],
    referenceAngles: [{ label: 'H–C–H', center: 0, a: 1, b: 2, value: 109.5 }],
  },
  {
    id: 'co2',
    name: 'Carbon dioxide',
    formula: 'CO₂',
    atoms: [at('C', 0, 0, 0), at('O', 1.16, 0, 0, 2), at('O', -1.16, 0, 0, 2)],
    bonds: [
      { a: 0, b: 1, order: 2 },
      { a: 0, b: 2, order: 2 },
    ],
    referenceAngles: [{ label: 'O–C–O', center: 0, a: 1, b: 2, value: 180 }],
  },
  {
    id: 'benzene',
    name: 'Benzene',
    formula: 'C₆H₆',
    atoms: [
      at('C', 1.39, 0, 0),
      at('C', 0.695, 1.203, 0),
      at('C', -0.695, 1.203, 0),
      at('C', -1.39, 0, 0),
      at('C', -0.695, -1.203, 0),
      at('C', 0.695, -1.203, 0),
      at('H', 2.48, 0, 0),
      at('H', 1.24, 2.147, 0),
      at('H', -1.24, 2.147, 0),
      at('H', -2.48, 0, 0),
      at('H', -1.24, -2.147, 0),
      at('H', 1.24, -2.147, 0),
    ],
    bonds: [
      { a: 0, b: 1, order: 2 },
      { a: 1, b: 2, order: 1 },
      { a: 2, b: 3, order: 2 },
      { a: 3, b: 4, order: 1 },
      { a: 4, b: 5, order: 2 },
      { a: 5, b: 0, order: 1 },
      { a: 0, b: 6, order: 1 },
      { a: 1, b: 7, order: 1 },
      { a: 2, b: 8, order: 1 },
      { a: 3, b: 9, order: 1 },
      { a: 4, b: 10, order: 1 },
      { a: 5, b: 11, order: 1 },
    ],
    referenceAngles: [{ label: 'C–C–C', center: 0, a: 1, b: 5, value: 120 }],
  },
  {
    id: 'ethanol',
    name: 'Ethanol',
    formula: 'C₂H₆O',
    atoms: [
      at('C', -1.26, 0, 0),
      at('C', 0.26, 0, 0),
      at('O', 0.702, 1.36, 0, 2),
      at('H', -1.621, 0.514, 1.028),
      at('H', -1.621, 0.514, -1.028),
      at('H', -1.621, -0.943, 0),
      at('H', 0.63, -0.51, 0.89),
      at('H', 0.63, -0.51, -0.89),
      at('H', 1.66, 1.301, 0),
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 1, b: 2, order: 1 },
      { a: 0, b: 3, order: 1 },
      { a: 0, b: 4, order: 1 },
      { a: 0, b: 5, order: 1 },
      { a: 1, b: 6, order: 1 },
      { a: 1, b: 7, order: 1 },
      { a: 2, b: 8, order: 1 },
    ],
    referenceAngles: [{ label: 'C–C–O', center: 1, a: 0, b: 2, value: 108 }],
  },
  {
    id: 'hydrogen-peroxide',
    name: 'Hydrogen peroxide',
    formula: 'H₂O₂',
    atoms: [
      at('O', 0, 0, 0, 2),
      at('O', 1.45, 0.45, 0, 2),
      at('H', -0.362, 0.889, 0),
      at('H', 1.4026, 1.4088, 0),
    ],
    bonds: [
      { a: 0, b: 1, order: 1 },
      { a: 0, b: 2, order: 1 },
      { a: 1, b: 3, order: 1 },
    ],
    referenceAngles: [{ label: 'H–O–O', center: 0, a: 2, b: 1, value: 95 }],
  },
]

export interface MoleculeParams {
  [key: string]: number
  template: number
  bondScale: number
  showLonePairs: number
  spaceFilling: number
}
