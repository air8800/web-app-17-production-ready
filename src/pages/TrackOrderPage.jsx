import React, { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Package, Truck, CheckCircle2, Clock, Copy, Check, ExternalLink, Search, XCircle, Mail } from 'lucide-react'
import { usePageTitle } from '../hooks/usePageTitle'
import PrintGetLogo from '../components/PrintGetLogo'

const STEPS = [
  { key: 'confirmed', label: 'Order Confirmed' },
  { key: 'packed', label: 'Packed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
]

function getStepIndex(orderStatus) {
  switch (orderStatus) {
    case 'awaiting_payment':
    case 'pending_verification':
    case 'confirmed':
      return 0
    case 'packed':
      return 1
    case 'shipped':
      return 2
    case 'out_for_delivery':
      return 3
    case 'delivered':
      return 4
    default:
      return 0
  }
}

function getStatusHeadline(order) {
  if (!order) return ''
  switch (order.orderStatus) {
    case 'awaiting_payment':
      return 'Waiting for UPI Payment Confirmation'
    case 'pending_verification':
      return 'Order Received (Cash on Delivery)'
    case 'confirmed':
      return 'Order Confirmed & Preparing Dispatch'
    case 'packed':
      return 'Packed & Ready for Courier Pickup'
    case 'shipped':
      return 'Shipped & In Transit'
    case 'out_for_delivery':
      return 'Out for Delivery Today'
    case 'delivered':
      return 'Delivered'
    case 'cancelled':
      return 'Order Cancelled'
    default:
      return 'Order Received'
  }
}

const TrackOrderPage = () => {
  const [searchParams] = useSearchParams()
  const initialCode = (searchParams.get('code') || '').trim().toUpperCase()

  const [orderCode, setOrderCode] = useState(initialCode)
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [order, setOrder] = useState(null)
  const [copiedAwb, setCopiedAwb] = useState(false)

  usePageTitle({
    title: 'Track Stationery Order - PrintGet',
    description: 'Track your PrintGet Stationery Store order using your Order Number or Tracking Number.',
    path: '/track',
  })

  useEffect(() => {
    if (initialCode) setOrderCode(initialCode)
  }, [initialCode])

  const handleLookup = async (e) => {
    e.preventDefault()
    setError('')
    setOrder(null)

    const cleanCode = orderCode.trim().toUpperCase()
    let digits = phone.replace(/\D/g, '')
    if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2)
    else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1)

    if (!/^[A-Z0-9-]{4,40}$/.test(cleanCode)) {
      setError('Please enter your Order Number (e.g. PG-8F2A1C) or Courier Tracking Number.')
      return
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError('Please enter the 10-digit mobile number used while placing this order.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch(
        `/api/ecom-order?orderCode=${encodeURIComponent(cleanCode)}&phone=${encodeURIComponent(digits)}`
      )
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success || !data.order) {
        setError(data.error || 'Could not find a matching stationery order.')
        return
      }
      setOrder(data.order)
    } catch {
      setError('Network error while checking order status. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleCopyAwb = () => {
    if (!order?.trackingNumber) return
    navigator.clipboard?.writeText(order.trackingNumber).then(() => {
      setCopiedAwb(true)
      setTimeout(() => setCopiedAwb(false), 1800)
    }).catch(() => {})
  }

  const activeStep = order ? getStepIndex(order.orderStatus) : 0
  const isCancelled = order?.orderStatus === 'cancelled'

  return (
    <div className="min-h-screen bg-[#fafaf8] text-[#161513]">
      <div className="bg-white/90 backdrop-blur-sm border-b border-stone-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-stone-500 hover:text-stone-900 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm font-medium">PrintGet</span>
          </Link>
          <PrintGetLogo to="/" size="sm" />
          <a href="/ecom/index.html" className="text-xs font-semibold text-stone-600 hover:text-stone-900">
            Stationery Store
          </a>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8 sm:py-12">
        <div className="mb-6">
          <span className="text-[11px] font-mono uppercase tracking-widest text-amber-800 font-semibold">
            PrintGet Stationery Dispatch
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1">Track Your Stationery Order</h1>
          <p className="text-sm text-stone-500 mt-1">
            Enter your Order Number (or Tracking Number) and checkout mobile number for live delivery updates.
          </p>
        </div>

        <form onSubmit={handleLookup} className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1" htmlFor="trackOrderCode">
                Order Number / Tracking Number
              </label>
              <input
                id="trackOrderCode"
                type="text"
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
                placeholder="e.g. PG-8F2A1C or Tracking ID"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm font-mono uppercase focus:outline-none focus:border-stone-900"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1" htmlFor="trackPhone">
                Checkout Mobile Number
              </label>
              <input
                id="trackPhone"
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-stone-900"
                required
              />
            </div>
          </div>

          {error && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#161513] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-stone-800 disabled:opacity-60 transition-colors"
          >
            <Search className="w-4 h-4" />
            {loading ? 'Checking Order...' : 'Track Order'}
          </button>
        </form>

        {order && (
          <div className="mt-6 space-y-4">
            <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2 pb-4 border-b border-stone-100">
                <div>
                  <span className="text-xs font-mono text-stone-500">ORDER #{order.orderCode}</span>
                  <h2 className="text-lg font-bold text-stone-900 mt-0.5 flex items-center gap-2">
                    {isCancelled ? (
                      <XCircle className="w-5 h-5 text-red-600 shrink-0" />
                    ) : order.orderStatus === 'delivered' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                    ) : (
                      <Truck className="w-5 h-5 text-amber-700 shrink-0" />
                    )}
                    {getStatusHeadline(order)}
                  </h2>
                </div>
                <div className="text-right text-xs text-stone-500">
                  <div>{order.city} — {order.pincode}</div>
                  <div className="font-semibold text-stone-800 mt-0.5">
                    ₹{order.totalAmount} ({order.paymentMethod === 'COD' ? 'Cash on Delivery' : (order.paymentStatus === 'paid' ? 'Paid via UPI' : 'UPI Pending')})
                  </div>
                </div>
              </div>

              {!isCancelled && (
                <div className="py-5">
                  <div className="space-y-3">
                    {STEPS.map((step, idx) => {
                      const done = idx <= activeStep
                      const isCurrent = idx === activeStep
                      return (
                        <div key={step.key} className="flex items-center gap-3">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                              done
                                ? 'bg-emerald-700 text-white'
                                : 'bg-stone-100 text-stone-400 border border-stone-200'
                            }`}
                          >
                            {done ? '✓' : idx + 1}
                          </div>
                          <div className="flex-1">
                            <div className={`text-sm ${isCurrent ? 'font-bold text-stone-900' : done ? 'font-medium text-stone-700' : 'text-stone-400'}`}>
                              {step.label}
                            </div>
                          </div>
                          {isCurrent && (
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                              Current
                            </span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {(order.courier || order.trackingNumber || order.trackingUrl) && (
                <div className="mt-2 bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-stone-500">
                      Courier Partner:{' '}
                      <strong className="text-stone-900">{order.courier || 'PrintGet Express Courier'}</strong>
                    </div>
                    {order.trackingNumber && (
                      <button
                        type="button"
                        onClick={handleCopyAwb}
                        className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-white border border-stone-300 text-stone-800 hover:bg-stone-100"
                      >
                        {copiedAwb ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                        {order.trackingNumber}
                      </button>
                    )}
                  </div>
                  {order.trackingUrl && (
                    <a
                      href={order.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#161513] px-3.5 py-2 rounded-lg hover:bg-stone-800"
                    >
                      View Live Courier Scan Updates
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}

              <div className="mt-4 pt-4 border-t border-stone-100">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5" /> Items in this Parcel
                </h3>
                <ul className="space-y-1.5 text-sm">
                  {(order.items || []).map((it, idx) => (
                    <li key={idx} className="flex justify-between gap-2 text-stone-700">
                      <span>{it.qty}× {it.title}</span>
                      <span className="font-semibold shrink-0">₹{it.lineTotal}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 text-xs text-stone-500 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Questions about this parcel? PrintGet Support handles all stationery deliveries directly.
              </span>
              <a href="mailto:support@printget.in" className="inline-flex items-center gap-1 font-semibold text-stone-800 hover:underline">
                <Mail className="w-3.5 h-3.5" /> support@printget.in
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default TrackOrderPage
