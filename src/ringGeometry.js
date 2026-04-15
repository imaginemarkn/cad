// ringGeometry.js
// Parametric ring geometry via @jscad/modeling CSG

import { primitives, booleans, transforms } from '@jscad/modeling'

const { cylinder } = primitives
const { subtract, union } = booleans

export const US_SIZES = {
  '4':  14.86, '4.5': 15.27, '5':  15.70, '5.5': 16.10,
  '6':  16.51, '6.5': 16.92, '7':  17.35, '7.5': 17.75,
  '8':  18.19, '8.5': 18.53, '9':  18.95, '9.5': 19.35,
  '10': 19.76, '10.5':20.20, '11': 20.60, '11.5':21.00,
  '12': 21.49
}

export const METAL_COLORS = {
  'yellow-gold-14k': { r: 0.85, g: 0.72, b: 0.25, roughness: 0.15, metallic: 1.0, name: '14k Yellow Gold' },
  'white-gold-14k':  { r: 0.85, g: 0.85, b: 0.88, roughness: 0.12, metallic: 1.0, name: '14k White Gold' },
  'rose-gold-14k':   { r: 0.92, g: 0.62, b: 0.52, roughness: 0.15, metallic: 1.0, name: '14k Rose Gold' },
  'yellow-gold-18k': { r: 0.92, g: 0.80, b: 0.20, roughness: 0.10, metallic: 1.0, name: '18k Yellow Gold' },
  'platinum':        { r: 0.90, g: 0.90, b: 0.92, roughness: 0.08, metallic: 1.0, name: 'Platinum' },
  'silver':          { r: 0.95, g: 0.95, b: 0.97, roughness: 0.20, metallic: 1.0, name: 'Sterling Silver' },
}

export const STONE_COLORS = {
  'diamond':  { r: 0.95, g: 0.98, b: 1.00, name: 'Diamond' },
  'ruby':     { r: 0.85, g: 0.08, b: 0.12, name: 'Ruby' },
  'sapphire': { r: 0.08, g: 0.18, b: 0.75, name: 'Blue Sapphire' },
  'emerald':  { r: 0.08, g: 0.65, b: 0.22, name: 'Emerald' },
  'amethyst': { r: 0.60, g: 0.20, b: 0.80, name: 'Amethyst' },
  'none':     null,
}

const DENSITIES = {
  'yellow-gold-14k': 13.07,
  'white-gold-14k':  14.64,
  'rose-gold-14k':   13.07,
  'yellow-gold-18k': 15.58,
  'platinum':        21.45,
  'silver':          10.36,
}

function computeNormal(verts) {
  const [a, b, c] = verts
  const ab = [b[0]-a[0], b[1]-a[1], b[2]-a[2]]
  const ac = [c[0]-a[0], c[1]-a[1], c[2]-a[2]]
  const nx = ab[1]*ac[2] - ab[2]*ac[1]
  const ny = ab[2]*ac[0] - ab[0]*ac[2]
  const nz = ab[0]*ac[1] - ab[1]*ac[0]
  const len = Math.sqrt(nx*nx+ny*ny+nz*nz) || 1
  return [nx/len, ny/len, nz/len]
}

export function buildRingSolid(params) {
  const {
    ringSize = '7',
    shankWidth = 4.0,
    shankThickness = 1.6,
    headStyle = 'solitaire-4prong',
    stoneDiameter = 6.5,
    bandProfile = 'comfort',
    paveDiameter = 1.5,
    paveCount = 8,
    haloStones = 18,
  } = params

  const innerR = (US_SIZES[ringSize] || 17.35) / 2
  const outerR = innerR + shankThickness
  const stoneR = stoneDiameter / 2
  const headZ = shankWidth / 2
  const baseHeadH = 3.0
  const headR = stoneR + 1.2

  // Shank
  let shank = subtract(
    cylinder({ radius: outerR, height: shankWidth, segments: 96 }),
    cylinder({ radius: innerR, height: shankWidth + 0.2, segments: 96 })
  )

  if (bandProfile === 'comfort') {
    const boreR = innerR + shankThickness * 0.18
    const boreH = shankWidth * 0.55
    const topBore = subtract(
      cylinder({ radius: boreR,         height: boreH,       segments: 96, center: [0, 0,  (shankWidth / 2 - boreH / 2)] }),
      cylinder({ radius: innerR - 0.1,  height: boreH + 0.2, segments: 96, center: [0, 0,  (shankWidth / 2 - boreH / 2)] })
    )
    const botBore = subtract(
      cylinder({ radius: boreR,         height: boreH,       segments: 96, center: [0, 0, -(shankWidth / 2 - boreH / 2)] }),
      cylinder({ radius: innerR - 0.1,  height: boreH + 0.2, segments: 96, center: [0, 0, -(shankWidth / 2 - boreH / 2)] })
    )
    shank = subtract(shank, topBore, botBore)
  }

  let head = null

  if (headStyle === 'solitaire-4prong' || headStyle === 'solitaire-6prong') {
    const prongCount = headStyle === 'solitaire-6prong' ? 6 : 4
    const basket = subtract(
      cylinder({ radius: headR,       height: baseHeadH, segments: 64, center: [0, 0, headZ + baseHeadH / 2] }),
      cylinder({ radius: headR - 0.9, height: baseHeadH + 0.2, segments: 64, center: [0, 0, headZ + baseHeadH / 2] })
    )
    const prongH = stoneR * 0.55 + 1.4
    const prongParts = []
    for (let i = 0; i < prongCount; i++) {
      const angle = (i / prongCount) * Math.PI * 2
      prongParts.push(
        cylinder({
          radius: 0.55, height: prongH, segments: 12,
          center: [Math.cos(angle) * (stoneR + 0.15), Math.sin(angle) * (stoneR + 0.15), headZ + baseHeadH + prongH / 2]
        })
      )
    }
    head = union(basket, ...prongParts)

  } else if (headStyle === 'bezel') {
    const bezelH = stoneR * 0.6 + 1.8
    head = subtract(
      cylinder({ radius: headR + 0.5, height: bezelH, segments: 64, center: [0, 0, headZ + bezelH / 2] }),
      cylinder({ radius: stoneR,      height: bezelH + 0.2, segments: 64, center: [0, 0, headZ + bezelH / 2] })
    )

  } else if (headStyle === 'halo') {
    const basket = subtract(
      cylinder({ radius: headR,       height: baseHeadH, segments: 64, center: [0, 0, headZ + baseHeadH / 2] }),
      cylinder({ radius: headR - 0.9, height: baseHeadH + 0.2, segments: 64, center: [0, 0, headZ + baseHeadH / 2] })
    )
    const prongH = stoneR * 0.55 + 1.4
    const centerProngs = []
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2
      centerProngs.push(
        cylinder({
          radius: 0.5, height: prongH, segments: 10,
          center: [Math.cos(angle) * (stoneR + 0.1), Math.sin(angle) * (stoneR + 0.1), headZ + baseHeadH + prongH / 2]
        })
      )
    }
    const haloRad = stoneR + 2.4
    const haloItems = []
    for (let i = 0; i < haloStones; i++) {
      const angle = (i / haloStones) * Math.PI * 2
      haloItems.push(
        cylinder({
          radius: 0.72, height: 1.5, segments: 10,
          center: [Math.cos(angle) * haloRad, Math.sin(angle) * haloRad, headZ + 0.75]
        })
      )
    }
    head = union(basket, ...centerProngs, ...haloItems)

  } else if (headStyle === 'pave') {
    const basket = subtract(
      cylinder({ radius: headR - 0.3, height: baseHeadH - 0.5, segments: 64, center: [0, 0, headZ + (baseHeadH - 0.5) / 2] }),
      cylinder({ radius: stoneR,      height: baseHeadH,        segments: 64, center: [0, 0, headZ + (baseHeadH - 0.5) / 2] })
    )
    const paveParts = []
    const paveSpacing = paveDiameter * 1.7
    for (let i = 0; i < paveCount; i++) {
      const zOff = (i + 1) * paveSpacing
      if (zOff > shankWidth / 2 - paveDiameter * 0.8) break
      for (const side of [-1, 1]) {
        for (const dir of [-1, 1]) {
          paveParts.push(
            cylinder({ radius: paveDiameter / 2, height: 1.1, segments: 10, center: [0, side * (outerR - 0.3), dir * zOff] })
          )
        }
      }
    }
    head = paveParts.length > 0 ? union(basket, ...paveParts) : basket
  }

  return head ? union(shank, head) : shank
}

export function flattenGeom(geom) {
  const positions = []
  const normals = []
  const indices = []
  let idx = 0

  for (const poly of geom.polygons) {
    const verts = poly.vertices
    const n = computeNormal(verts)
    for (let i = 1; i < verts.length - 1; i++) {
      const v0 = verts[0], vi = verts[i], vi1 = verts[i + 1]
      positions.push(v0[0], v0[1], v0[2], vi[0], vi[1], vi[2], vi1[0], vi1[1], vi1[2])
      normals.push(n[0], n[1], n[2], n[0], n[1], n[2], n[0], n[1], n[2])
      indices.push(idx, idx + 1, idx + 2)
      idx += 3
    }
  }

  return {
    positions: new Float32Array(positions),
    normals:   new Float32Array(normals),
    indices:   new Uint32Array(indices),
  }
}

export function computeWeight(params) {
  const innerR = (US_SIZES[params.ringSize] || 17.35) / 2
  const outerR = innerR + (params.shankThickness || 1.6)
  const shankVol = Math.PI * (outerR ** 2 - innerR ** 2) * (params.shankWidth || 4.0)
  const headR = (params.stoneDiameter || 6.5) / 2 + 1.2
  const headVol = Math.PI * headR ** 2 * 3.0 * 0.38
  const density = DENSITIES[params.metal] || 13.07
  return ((shankVol + headVol) / 1000) * density
}
