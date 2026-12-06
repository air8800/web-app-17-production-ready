import React, { useState, useRef, useEffect, useCallback } from 'react'

/**
 * EcomEmbed — PRINTGET Storefront "Site-in-Site" Experience
 *
 * Placed right below the Progress Timeline card on StatusPage.
 * Handles bidirectional same-origin messaging for height sync, customer prefill,
 * smooth expansion, and top-level PhonePe checkout redirects.
 */
const EcomEmbed = ({ job = null, shop = null, ecomOrderId = null, ppOrderId = null }) => {
  const [isFull, setIsFull] = useState(false)
  const [animStyle, setAnimStyle] = useState(null)
  const [dragDownY, setDragDownY] = useState(0)
  const [isDraggingTopLine, setIsDraggingTopLine] = useState(false)
  const [embedHeight, setEmbedHeight] = useState(880)

  const wrapperRef = useRef(null)
  const containerRef = useRef(null)
  const iframeRef = useRef(null)
  const topLineTouchStartY = useRef(0)
  const isTransitioningRef = useRef(false)

  const MINI_HEIGHT = embedHeight

  const postToIframe = useCallback((msg) => {
    try {
      const targetWin = iframeRef.current?.contentWindow
      if (targetWin) {
        targetWin.postMessage(msg, window.location.origin)
      }
    } catch (_) {}
  }, [])

  const syncCustomerContext = useCallback(() => {
    if (!job && !shop && !ecomOrderId && !ppOrderId) return
    const addrParts = String(shop?.address || '').split(',').map((s) => s.trim()).filter(Boolean)
    const guessedCity = addrParts.length >= 2 ? addrParts[addrParts.length - 1].replace(/\d+/g, '').trim() : ''

    let savedEmail = ''
    try {
      savedEmail = localStorage.getItem('printget_user_email') || ''
    } catch (_) {}

    postToIframe({
      type: 'ECOM_PREFILL_CUSTOMER',
      customerName: job?.customer_name && job.customer_name !== 'Customer' ? job.customer_name : '',
      customerPhone: job?.customer_phone || '',
      customerEmail: job?.customer_email || savedEmail,
      city: guessedCity,
      printJobId: job?.id && job.id !== 'demo' && job.id !== 'test' ? job.id : null,
      ecomOrderId: ecomOrderId || null,
      ppOrderId: ppOrderId || null,
    })
  }, [job, shop, ecomOrderId, ppOrderId, postToIframe])

  // ── Direction-Aware Open Full Screen ──────────────────────────────────
  const openFull = useCallback((origin = 'middle') => {
    if (isFull || isTransitioningRef.current) return
    isTransitioningRef.current = true

    const container = containerRef.current
    if (!container) {
      isTransitioningRef.current = false
      return
    }

    const rect = container.getBoundingClientRect()
    const vh = window.innerHeight
    const visibleTop = Math.max(0, rect.top)
    const visibleBottom = Math.min(vh, rect.bottom)
    const visibleH = Math.max(220, visibleBottom - visibleTop)
    const bottomOffset = vh - visibleBottom

    if (origin === 'bottom-up') {
      setAnimStyle({
        position: 'fixed',
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        bottom: `${Math.max(0, bottomOffset)}px`,
        top: 'auto',
        height: `${visibleH}px`,
        borderRadius: '18px',
        zIndex: 9999,
        transition: 'none',
      })
    } else {
      setAnimStyle({
        position: 'fixed',
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        top: `${visibleTop}px`,
        bottom: 'auto',
        height: `${visibleH}px`,
        borderRadius: '18px',
        zIndex: 9999,
        transition: 'none',
      })
    }

    setIsFull(true)
    setDragDownY(0)
    document.body.style.overflow = 'hidden'

    postToIframe({ type: 'ECOM_SET_FULL', isFull: true, transitionDuration: 380 })

    try {
      window.history.pushState({ pgEcomModal: true }, '')
    } catch (_) {}

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (origin === 'bottom-up') {
          setAnimStyle({
            position: 'fixed',
            left: '0px',
            width: '100%',
            bottom: '0px',
            top: 'auto',
            height: '100dvh',
            borderRadius: '0px',
            zIndex: 9999,
            transition: 'height 0.38s cubic-bezier(0.22, 1, 0.36, 1), bottom 0.38s cubic-bezier(0.22, 1, 0.36, 1), left 0.3s ease, width 0.3s ease, border-radius 0.3s ease',
          })
        } else {
          setAnimStyle({
            position: 'fixed',
            left: '0px',
            width: '100%',
            top: '0px',
            bottom: 'auto',
            height: '100dvh',
            borderRadius: '0px',
            zIndex: 9999,
            transition: 'height 0.38s cubic-bezier(0.22, 1, 0.36, 1), top 0.38s cubic-bezier(0.22, 1, 0.36, 1), left 0.3s ease, width 0.3s ease, border-radius 0.3s ease',
          })
        }
      })
    })

    setTimeout(() => {
      isTransitioningRef.current = false
      setAnimStyle(null)
    }, 420)
  }, [isFull, postToIframe])

  // ── Return to Mini View ───────────────────────────────────────────────
  const closeToMini = useCallback((fromPopState = false) => {
    if (!isFull) return
    isTransitioningRef.current = true

    const wrapper = wrapperRef.current
    const rawRect = wrapper?.getBoundingClientRect() || {
      top: 140,
      left: 16,
      width: window.innerWidth - 32,
      height: MINI_HEIGHT,
    }
    const vh = window.innerHeight
    const targetTop = Math.max(0, Math.min(vh - 180, rawRect.top))
    const targetH = Math.min(MINI_HEIGHT, vh - targetTop)

    setAnimStyle({
      position: 'fixed',
      left: `${rawRect.left}px`,
      width: `${rawRect.width}px`,
      top: `${targetTop}px`,
      bottom: 'auto',
      height: `${targetH}px`,
      borderRadius: '18px',
      zIndex: 9999,
      transition: 'top 0.32s cubic-bezier(0.25, 1, 0.35, 1), height 0.32s cubic-bezier(0.25, 1, 0.35, 1), left 0.28s ease, width 0.28s ease, border-radius 0.28s ease',
    })

    document.body.style.overflow = ''
    postToIframe({ type: 'ECOM_SET_FULL', isFull: false, transitionDuration: 320 })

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
    }, 340)
  }, [isFull, MINI_HEIGHT, postToIframe])

  // ── Listen for Same-Origin Messages from Iframe ──────────────────────
  useEffect(() => {
    const handleMessage = (e) => {
      if (e.origin !== window.location.origin) return

      if (e.data?.type === 'ECOM_INTEREST_EXPAND') {
        openFull(e.data.origin || 'middle')
      } else if (e.data?.type === 'ECOM_CLOSE_TO_MINI') {
        closeToMini()
      } else if (e.data?.type === 'ECOM_EMBED_HEIGHT' && typeof e.data.height === 'number') {
        const nextH = Math.max(320, Math.round(e.data.height))
        setEmbedHeight(nextH)
      } else if (e.data?.type === 'ECOM_OPEN_PAYMENT' && typeof e.data.redirectUrl === 'string') {
        try {
          const target = new URL(e.data.redirectUrl)
          if (target.protocol === 'https:') {
            window.location.assign(target.toString())
          }
        } catch (_) {}
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [openFull, closeToMini])

  useEffect(() => {
    syncCustomerContext()
  }, [syncCustomerContext])

  const handleIframeLoad = () => {
    postToIframe({ type: 'ECOM_SET_FULL', isFull })
    syncCustomerContext()
  }

  useEffect(() => {
    const handlePopState = () => {
      if (isFull) {
        closeToMini(true)
      }
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [isFull, closeToMini])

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

  useEffect(() => {
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  return (
    <div
      ref={wrapperRef}
      className="relative w-full"
      style={{ minHeight: `${MINI_HEIGHT}px` }}
    >
      <div
        ref={containerRef}
        className={`flex flex-col ${
          animStyle
            ? 'bg-[#fafaf8] shadow-2xl overflow-hidden'
            : isFull
              ? 'fixed inset-0 z-[9999] w-full h-[100dvh] rounded-none bg-[#fafaf8] shadow-2xl overflow-hidden'
              : 'relative w-full bg-transparent overflow-visible'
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
        {isFull && (
          <div
            className="w-full flex items-center justify-center pt-2.5 pb-1.5 cursor-grab active:cursor-grabbing z-50 select-none touch-none bg-[#fafaf8]"
            onTouchStart={handleTopLineTouchStart}
            onTouchMove={handleTopLineTouchMove}
            onTouchEnd={handleTopLineTouchEnd}
            onMouseDown={handleTopLineMouseDown}
            title="Pull down to minimise"
          >
            <div
              className="rounded-full transition-all duration-200"
              style={{
                width: '48px',
                height: '4px',
                backgroundColor: 'rgba(0, 0, 0, 0.32)',
              }}
            />
          </div>
        )}

        <div className="flex-1 w-full h-full overflow-hidden">
          <iframe
            ref={iframeRef}
            onLoad={handleIframeLoad}
            src="/ecom/index.html?embed=1"
            title="PRINTGET Storefront"
            scrolling={isFull ? 'yes' : 'no'}
            className="w-full h-full border-0 select-none"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-top-navigation-by-user-activation"
            style={{
              display: 'block',
              width: '100%',
              height: '100%',
              background: isFull ? '#fafaf8' : 'transparent',
            }}
          />
        </div>
      </div>
    </div>
  )
}

export default EcomEmbed
