import React, { useState, useRef, useEffect, useCallback } from 'react'

/**
 * EcomEmbed — PRINTGET Storefront "Site-in-Site" Experience
 *
 * Placed right downside the Progress Timeline card on the Status Page.
 *
 * DIRECTION-AWARE FLIP EXPANSION ENGINE:
 *   - 'bottom-up': Expands from the bottom upward (used when user scrolls down to bottom).
 *   - 'personalize' / 'bag': Smooth upward expansion synchronized with sheet slide-up (no downward drop).
 *   - 'middle': Expands symmetrically from the card's center to both top and bottom.
 *
 * ZERO-JUMP ARCHITECTURE:
 *   - Outer wrapper holds a fixed 380px slot so the StatusPage below NEVER shifts or collapses.
 *   - Animated container starts at the EXACT same on-screen pixels (Frame 0) before gliding open.
 */
const EcomEmbed = () => {
  const [isFull, setIsFull] = useState(false)
  const [animStyle, setAnimStyle] = useState(null)
  const [dragDownY, setDragDownY] = useState(0)
  const [isDraggingTopLine, setIsDraggingTopLine] = useState(false)

  const wrapperRef = useRef(null)
  const containerRef = useRef(null)
  const iframeRef = useRef(null)
  const topLineTouchStartY = useRef(0)
  const isTransitioningRef = useRef(false)

  const MINI_HEIGHT = 460 // px

  // ── Direction-Aware Open Full Screen ──────────────────────────────────
  const openFull = useCallback((origin = 'middle') => {
    if (isFull || isTransitioningRef.current) return
    isTransitioningRef.current = true

    const container = containerRef.current
    if (!container) return

    const rect = container.getBoundingClientRect()
    const vh = window.innerHeight
    const bottomOffset = vh - rect.bottom

    // FRAME 0: Freeze at exact current screen coordinates with transition: none
    if (origin === 'bottom-up') {
      // Anchored at bottom edge, will expand UPWARDS to top
      setAnimStyle({
        position: 'fixed',
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        bottom: `${Math.max(0, bottomOffset)}px`,
        top: 'auto',
        height: `${rect.height}px`,
        borderRadius: '24px',
        zIndex: 9999,
        transition: 'none',
      })
    } else {
      // Anchored at current top & left
      setAnimStyle({
        position: 'fixed',
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        top: `${rect.top}px`,
        bottom: 'auto',
        height: `${rect.height}px`,
        borderRadius: '24px',
        zIndex: 9999,
        transition: 'none',
      })
    }

    setIsFull(true)
    setDragDownY(0)
    document.body.style.overflow = 'hidden'

    // Notify iframe that it is now full screen (reveals in-header back button)
    try {
      iframeRef.current?.contentWindow?.postMessage({ type: 'ECOM_SET_FULL', isFull: true }, '*')
    } catch (_) {}

    // Push history state for native mobile back gesture
    try {
      window.history.pushState({ pgEcomModal: true }, '')
    } catch (_) {}

    // FRAME 1: Trigger the smooth, direction-aware expansion
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (origin === 'bottom-up') {
          // Bottom stays locked/glides to 0 while top expands UP to top of screen
          setAnimStyle({
            position: 'fixed',
            left: '0px',
            width: '100%',
            bottom: '0px',
            top: 'auto',
            height: '100dvh',
            borderRadius: '0px',
            zIndex: 9999,
            transition: 'height 1.35s cubic-bezier(0.22, 1, 0.36, 1), bottom 1.35s cubic-bezier(0.22, 1, 0.36, 1), left 1.1s ease, width 1.1s ease, border-radius 1.1s ease',
          })
        } else {
          // Top glides smoothly to 0 while height expands down to 100dvh
          setAnimStyle({
            position: 'fixed',
            left: '0px',
            width: '100%',
            top: '0px',
            bottom: 'auto',
            height: '100dvh',
            borderRadius: '0px',
            zIndex: 9999,
            transition: 'height 1.35s cubic-bezier(0.22, 1, 0.36, 1), top 1.35s cubic-bezier(0.22, 1, 0.36, 1), left 1.1s ease, width 1.1s ease, border-radius 1.1s ease',
          })
        }
      })
    })

    setTimeout(() => {
      isTransitioningRef.current = false
      setAnimStyle(null) // Switch to standard fixed inset-0
    }, 1400)
  }, [isFull])

  // ── Return to Mini View ───────────────────────────────────────────────
  const closeToMini = useCallback((fromPopState = false) => {
    if (!isFull || isTransitioningRef.current) return
    isTransitioningRef.current = true

    // Target rectangle from wrapper placeholder
    const wrapper = wrapperRef.current
    const targetRect = wrapper?.getBoundingClientRect() || {
      top: 140,
      left: 16,
      width: window.innerWidth - 32,
      height: MINI_HEIGHT,
    }

    // Animate smoothly back from fixed inset-0 to the wrapper's exact coordinates
    setAnimStyle({
      position: 'fixed',
      left: `${targetRect.left}px`,
      width: `${targetRect.width}px`,
      top: `${targetRect.top}px`,
      bottom: 'auto',
      height: `${MINI_HEIGHT}px`,
      borderRadius: '24px',
      zIndex: 9999,
      transition: 'top 0.65s cubic-bezier(0.25, 1, 0.35, 1), height 0.65s cubic-bezier(0.25, 1, 0.35, 1), left 0.5s ease, width 0.5s ease, border-radius 0.5s ease',
    })

    document.body.style.overflow = ''

    // Notify iframe that it is back to mini view
    try {
      iframeRef.current?.contentWindow?.postMessage({ type: 'ECOM_SET_FULL', isFull: false }, '*')
    } catch (_) {}

    if (!fromPopState) {
      try {
        if (window.history.state?.pgEcomModal) {
          window.history.back()
        }
      } catch (_) {}
    }

    setTimeout(() => {
      setIsFull(false)
      setAnimStyle(null)
      setDragDownY(0)
      isTransitioningRef.current = false
      wrapperRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, 650)
  }, [isFull])

  // ── Listen for Messages from Iframe (Directional Expand & Back) ──────
  useEffect(() => {
    const handleMessage = (e) => {
      if (e.data?.type === 'ECOM_INTEREST_EXPAND') {
        openFull(e.data.origin || 'middle')
      } else if (e.data?.type === 'ECOM_CLOSE_TO_MINI') {
        closeToMini()
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [openFull, closeToMini])

  // ── Sync Full State to Iframe on Load ─────────────────────────────────
  const handleIframeLoad = () => {
    try {
      iframeRef.current?.contentWindow?.postMessage({ type: 'ECOM_SET_FULL', isFull }, '*')
    } catch (_) {}
  }

  // ── Listen for Android/iOS Native Back Gesture (popstate) ─────────────
  useEffect(() => {
    const handlePopState = () => {
      if (isFull) {
        closeToMini(true)
      }
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [isFull, closeToMini])

  // ── Pull Down on Top Handle Line to Minimise ──────────────────────────
  const handleTopLineTouchStart = (e) => {
    if (!isFull) return
    setIsDraggingTopLine(true)
    topLineTouchStartY.current = e.touches[0].clientY
  }

  const handleTopLineTouchMove = (e) => {
    if (!isDraggingTopLine || !isFull) return
    const diff = e.touches[0].clientY - topLineTouchStartY.current
    if (diff > 0) {
      setDragDownY(diff)
    }
  }

  const handleTopLineTouchEnd = () => {
    if (!isDraggingTopLine || !isFull) return
    setIsDraggingTopLine(false)
    if (dragDownY > 55) {
      closeToMini()
    }
    setDragDownY(0)
  }

  // Mouse drag support for desktop testing
  const handleTopLineMouseDown = (e) => {
    if (!isFull) return
    setIsDraggingTopLine(true)
    topLineTouchStartY.current = e.clientY

    const onMouseMove = (moveEvt) => {
      const diff = moveEvt.clientY - topLineTouchStartY.current
      if (diff > 0) setDragDownY(diff)
    }

    const onMouseUp = () => {
      setIsDraggingTopLine(false)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      setDragDownY((prev) => {
        if (prev > 55) closeToMini()
        return 0
      })
    }

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  return (
    /* Outer wrapper holds permanent in-flow slot so StatusPage never shifts */
    <div
      ref={wrapperRef}
      className="relative w-full"
      style={{ minHeight: `${MINI_HEIGHT}px` }}
    >
      <div
        ref={containerRef}
        className={`flex flex-col bg-[#fafaf8] ${
          animStyle
            ? 'shadow-2xl overflow-hidden'
            : isFull
              ? 'fixed inset-0 z-[9999] w-full h-[100dvh] rounded-none shadow-2xl overflow-hidden'
              : 'relative w-full rounded-3xl overflow-hidden border border-gray-200/80 shadow-sm'
        }`}
        style={
          animStyle ||
          (isFull
            ? {
                height: '100dvh',
                transform: dragDownY > 0 ? `translateY(${dragDownY * 0.72}px)` : 'none',
                transition: isDraggingTopLine ? 'none' : 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
              }
            : {
                height: `${MINI_HEIGHT}px`,
              })
        }
      >
        {/* ── Top Line Handle Bar (PULL DOWN TO MINIMISE) ── */}
        <div
          className="w-full flex items-center justify-center pt-2.5 pb-1.5 cursor-grab active:cursor-grabbing z-50 select-none touch-none bg-[#fafaf8]"
          onTouchStart={handleTopLineTouchStart}
          onTouchMove={handleTopLineTouchMove}
          onTouchEnd={handleTopLineTouchEnd}
          onMouseDown={handleTopLineMouseDown}
          title={isFull ? 'Pull down to minimise' : 'PRINTGET Store'}
        >
          <div
            className="rounded-full transition-all duration-200"
            style={{
              width: isFull ? '48px' : '40px',
              height: '4px',
              backgroundColor: isFull ? 'rgba(0, 0, 0, 0.32)' : 'rgba(0, 0, 0, 0.18)',
            }}
          />
        </div>

        {/* ── The Live Ecom Store Iframe ── */}
        <div className="flex-1 w-full h-full overflow-hidden">
          <iframe
            ref={iframeRef}
            onLoad={handleIframeLoad}
            src="/ecom/index.html?embed=1"
            title="PRINTGET Storefront"
            className="w-full h-full border-0 select-none"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            style={{
              display: 'block',
              width: '100%',
              height: '100%',
              background: '#fafaf8',
            }}
          />
        </div>
      </div>
    </div>
  )
}

export default EcomEmbed
