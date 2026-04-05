export default function SectionLabel({ children, style = {} }) {
  return (
    <div className="farm-tag" style={{ marginBottom: 16, ...style }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#9DC88D', display: 'inline-block' }} />
      {children}
    </div>
  )
}
