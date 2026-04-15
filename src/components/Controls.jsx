// Controls.jsx — UI controls panel

import styles from './Controls.module.css'

export function LabeledSlider({ label, value, min, max, step = 0.1, unit = '', onChange, format }) {
  const display = format ? format(value) : `${value}${unit}`
  return (
    <div className={styles.control}>
      <div className={styles.controlHeader}>
        <span className={styles.controlLabel}>{label}</span>
        <span className={styles.controlValue}>{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
      />
      <div className={styles.sliderTrack}>
        <span>{min}{unit}</span>
        <span>{max}{unit}</span>
      </div>
    </div>
  )
}

export function LabeledSelect({ label, value, options, onChange }) {
  return (
    <div className={styles.control}>
      <div className={styles.controlHeader}>
        <span className={styles.controlLabel}>{label}</span>
      </div>
      <select value={value} onChange={e => onChange(e.target.value)}>
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  )
}

export function SectionTitle({ children }) {
  return <div className={styles.sectionTitle}>{children}</div>
}

export function Divider() {
  return <div className={styles.divider} />
}
