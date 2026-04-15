// App.jsx
import { useState, useEffect, useRef, useCallback } from 'react'
import BabylonViewer from './components/BabylonViewer.jsx'
import { LabeledSlider, LabeledSelect, SectionTitle, Divider } from './components/Controls.jsx'
import {
  buildRingSolid, flattenGeom, computeWeight,
  US_SIZES, METAL_COLORS, STONE_COLORS
} from './ringGeometry.js'
import styles from './App.module.css'

const RING_SIZE_OPTIONS = Object.keys(US_SIZES).map(k => ({ value: k, label: `US ${k}  (⌀ ${US_SIZES[k].toFixed(2)}mm)` }))
const METAL_OPTIONS = Object.entries(METAL_COLORS).map(([k, v]) => ({ value: k, label: v.name }))
const STONE_OPTIONS = Object.entries(STONE_COLORS).map(([k, v]) => ({ value: k, label: v ? v.name : 'No Stone' }))
const HEAD_OPTIONS = [
  { value: 'solitaire-4prong', label: 'Solitaire — 4 Prong' },
  { value: 'solitaire-6prong', label: 'Solitaire — 6 Prong' },
  { value: 'bezel',            label: 'Bezel Set' },
  { value: 'halo',             label: 'Halo' },
  { value: 'pave',             label: 'Pavé Band' },
]
const BAND_OPTIONS = [
  { value: 'comfort', label: 'Comfort Fit' },
  { value: 'flat',    label: 'Flat' },
]

const DEFAULT_PARAMS = {
  ringSize: '7',
  shankWidth: 4.0,
  shankThickness: 1.8,
  headStyle: 'solitaire-4prong',
  stoneDiameter: 6.5,
  stone: 'diamond',
  metal: 'yellow-gold-14k',
  bandProfile: 'comfort',
  paveDiameter: 1.5,
  paveCount: 8,
  haloStones: 18,
}

function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

export default function App() {
  const [params, setParams] = useState(DEFAULT_PARAMS)
  const [meshData, setMeshData] = useState(null)
  const [building, setBuilding] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [weight, setWeight] = useState(null)
  const [tab, setTab] = useState('band') // 'band' | 'setting' | 'stone'
  const geomRef = useRef(null) // store raw JSCAD geom for export

  const debouncedParams = useDebounce(params, 120)

  const set = useCallback((key, val) => setParams(p => ({ ...p, [key]: val })), [])

  // Rebuild geometry when params change
  useEffect(() => {
    let cancelled = false
    setBuilding(true)

    // Run in a microtask to not block UI
    setTimeout(() => {
      try {
        const geom = buildRingSolid(debouncedParams)
        if (cancelled) return
        geomRef.current = geom
        const data = flattenGeom(geom)
        const w = computeWeight(debouncedParams)
        setMeshData(data)
        setWeight(w)
      } catch (err) {
        console.error('Geometry build error:', err)
      } finally {
        if (!cancelled) setBuilding(false)
      }
    }, 0)

    return () => { cancelled = true }
  }, [debouncedParams])

  const handleExportSTL = useCallback(async () => {
    if (!geomRef.current || exporting) return
    setExporting(true)
    try {
      const { serialize } = await import('@jscad/stl-serializer')
      const rawData = serialize({ binary: true }, geomRef.current)
      // rawData is an array of ArrayBuffer
      const blob = new Blob(rawData, { type: 'application/octet-stream' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const metalName = METAL_COLORS[params.metal]?.name.replace(/\s+/g, '-') ?? 'ring'
      const size = params.ringSize
      a.download = `ring-US${size}-${metalName}.stl`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('STL export error:', err)
    } finally {
      setExporting(false)
    }
  }, [params, exporting])

  const metalColor = METAL_COLORS[params.metal]
  const stoneColor = STONE_COLORS[params.stone]
  const stoneVisible = params.stone !== 'none' && (
    params.headStyle === 'solitaire-4prong' ||
    params.headStyle === 'solitaire-6prong' ||
    params.headStyle === 'bezel' ||
    params.headStyle === 'halo'
  )

  const diameter = US_SIZES[params.ringSize]

  return (
    <div className={styles.app}>
      {/* ─── Header ─── */}
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.logo}>◈</span>
          <span className={`${styles.logoText} serif`}>ATELIER</span>
        </div>
        <div className={styles.headerCenter}>
          <span className={`${styles.title} serif`}>Ring Builder</span>
        </div>
        <div className={styles.headerRight}>
          {weight && (
            <span className={styles.weight}>
              {METAL_COLORS[params.metal]?.name} · {weight.toFixed(2)}g
            </span>
          )}
        </div>
      </header>

      <div className={styles.body}>
        {/* ─── 3D Viewer ─── */}
        <div className={styles.viewer}>
          <div className={styles.viewerInner}>
            {meshData && (
              <BabylonViewer
                meshData={meshData}
                metalColor={metalColor}
                stoneColor={stoneColor}
                stoneVisible={stoneVisible}
              />
            )}
            {building && (
              <div className={styles.buildingOverlay}>
                <span className={styles.buildingDot} />
                <span className={styles.buildingText}>Generating model…</span>
              </div>
            )}
          </div>

          {/* Viewer footer info */}
          <div className={styles.viewerFooter}>
            <span>⌀ {diameter?.toFixed(2)} mm inner</span>
            <span>·</span>
            <span>{params.shankWidth.toFixed(1)} mm wide</span>
            <span>·</span>
            <span>{params.shankThickness.toFixed(1)} mm thick</span>
            <span>·</span>
            <span>US {params.ringSize}</span>
          </div>
        </div>

        {/* ─── Controls Panel ─── */}
        <aside className={styles.panel}>
          {/* Tabs */}
          <div className={styles.tabs}>
            {[['band', 'Band'], ['setting', 'Setting'], ['stone', 'Stone']].map(([id, label]) => (
              <button
                key={id}
                className={`${styles.tab} ${tab === id ? styles.tabActive : ''}`}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className={styles.panelScroll}>
            {/* ── Band Tab ── */}
            {tab === 'band' && (
              <>
                <SectionTitle>Ring Size</SectionTitle>
                <LabeledSelect
                  label="US Ring Size"
                  value={params.ringSize}
                  options={RING_SIZE_OPTIONS}
                  onChange={v => set('ringSize', v)}
                />

                <Divider />
                <SectionTitle>Band Dimensions</SectionTitle>
                <LabeledSlider
                  label="Width"
                  value={params.shankWidth}
                  min={2.0} max={10.0} step={0.1} unit="mm"
                  onChange={v => set('shankWidth', v)}
                />
                <LabeledSlider
                  label="Thickness"
                  value={params.shankThickness}
                  min={0.8} max={3.5} step={0.1} unit="mm"
                  onChange={v => set('shankThickness', v)}
                />

                <Divider />
                <SectionTitle>Profile</SectionTitle>
                <LabeledSelect
                  label="Band Profile"
                  value={params.bandProfile}
                  options={BAND_OPTIONS}
                  onChange={v => set('bandProfile', v)}
                />

                <Divider />
                <SectionTitle>Metal</SectionTitle>
                <LabeledSelect
                  label="Metal Type"
                  value={params.metal}
                  options={METAL_OPTIONS}
                  onChange={v => set('metal', v)}
                />
              </>
            )}

            {/* ── Setting Tab ── */}
            {tab === 'setting' && (
              <>
                <SectionTitle>Head Style</SectionTitle>
                <LabeledSelect
                  label="Setting Type"
                  value={params.headStyle}
                  options={HEAD_OPTIONS}
                  onChange={v => set('headStyle', v)}
                />

                <Divider />
                <SectionTitle>Stone Seat</SectionTitle>
                <LabeledSlider
                  label="Stone Diameter"
                  value={params.stoneDiameter}
                  min={3.0} max={12.0} step={0.25} unit="mm"
                  onChange={v => set('stoneDiameter', v)}
                />

                {params.headStyle === 'pave' && (
                  <>
                    <Divider />
                    <SectionTitle>Pavé Details</SectionTitle>
                    <LabeledSlider
                      label="Stone Size"
                      value={params.paveDiameter}
                      min={0.8} max={2.5} step={0.1} unit="mm"
                      onChange={v => set('paveDiameter', v)}
                    />
                    <LabeledSlider
                      label="Stone Count (per side)"
                      value={params.paveCount}
                      min={2} max={16} step={1}
                      format={v => `${v}`}
                      onChange={v => set('paveCount', v)}
                    />
                  </>
                )}

                {params.headStyle === 'halo' && (
                  <>
                    <Divider />
                    <SectionTitle>Halo Details</SectionTitle>
                    <LabeledSlider
                      label="Halo Stone Count"
                      value={params.haloStones}
                      min={8} max={30} step={1}
                      format={v => `${v}`}
                      onChange={v => set('haloStones', v)}
                    />
                  </>
                )}
              </>
            )}

            {/* ── Stone Tab ── */}
            {tab === 'stone' && (
              <>
                <SectionTitle>Gemstone</SectionTitle>
                <LabeledSelect
                  label="Stone Type"
                  value={params.stone}
                  options={STONE_OPTIONS}
                  onChange={v => set('stone', v)}
                />

                {params.stone !== 'none' && (
                  <div className={styles.stonePreview}>
                    <div
                      className={styles.stoneColor}
                      style={{
                        background: stoneColor
                          ? `rgba(${Math.round(stoneColor.r*255)}, ${Math.round(stoneColor.g*255)}, ${Math.round(stoneColor.b*255)}, 0.85)`
                          : 'transparent'
                      }}
                    />
                    <div>
                      <div className={styles.stoneName}>{STONE_COLORS[params.stone]?.name}</div>
                      <div className={styles.stoneNote}>⌀ {params.stoneDiameter.toFixed(2)} mm</div>
                    </div>
                  </div>
                )}

                <Divider />
                <div className={styles.infoBox}>
                  <p>Stone colors are approximate renderings for visualization. Actual gemstone appearance varies by cut, clarity, and treatment.</p>
                </div>
              </>
            )}
          </div>

          {/* ─── Export ─── */}
          <div className={styles.exportArea}>
            <div className={styles.specLine}>
              <span>Weight</span>
              <span>{weight ? `${weight.toFixed(2)}g` : '—'}</span>
            </div>
            <div className={styles.specLine}>
              <span>Inner dia.</span>
              <span>{diameter?.toFixed(2)} mm</span>
            </div>
            <button
              className={styles.exportBtn}
              onClick={handleExportSTL}
              disabled={exporting || building || !meshData}
            >
              {exporting ? (
                <><span className={styles.exportSpinner} /> Generating STL…</>
              ) : (
                <><span className={styles.dlIcon}>↓</span> Download STL</>
              )}
            </button>
            <p className={styles.exportNote}>
              Production-ready watertight STL · suitable for 3D printing &amp; casting
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
