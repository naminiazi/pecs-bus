import { useRef, useState } from 'react'

// A bottom sheet like in map apps. On phones it has two resting heights,
// 'peek' and 'full'; drag or tap the handle to switch. On desktop, CSS turns
// it into a fixed side panel and hides the handle.
export default function Sheet({ size, onSizeChange, label, fab, children }) {
  const ref = useRef(null)
  const [drag, setDrag] = useState(null) // { startY, startHeight, height } while dragging

  function onPointerDown(e) {
    const height = ref.current.getBoundingClientRect().height
    setDrag({ startY: e.clientY, startHeight: height, height })
    e.currentTarget.setPointerCapture(e.pointerId) // keep getting moves even off the handle
  }

  function onPointerMove(e) {
    if (!drag) return
    const height = Math.min(window.innerHeight * 0.92, Math.max(96, drag.startHeight + drag.startY - e.clientY))
    setDrag({ ...drag, height })
  }

  function onPointerUp() {
    if (!drag) return
    const moved = Math.abs(drag.height - drag.startHeight)
    if (moved < 6) onSizeChange(size === 'full' ? 'peek' : 'full') // a tap toggles
    else onSizeChange(drag.height > window.innerHeight * 0.5 ? 'full' : 'peek') // a drag snaps
    setDrag(null)
  }

  return (
    <section
      ref={ref}
      className={`sheet sheet-${size}`}
      style={drag ? { height: drag.height, transition: 'none' } : undefined}
      aria-label={label}
    >
      {fab}
      <div
        className="sheet-handle"
        role="button"
        tabIndex={0}
        aria-label={label}
        aria-expanded={size === 'full'}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => setDrag(null)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onSizeChange(size === 'full' ? 'peek' : 'full')
        }}
      >
        <span />
      </div>
      <div className="sheet-body">{children}</div>
    </section>
  )
}
