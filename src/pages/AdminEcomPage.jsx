import React, { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Lock, RefreshCw, Copy, Check, Send, Package, ArrowLeft } from 'lucide-react'
import { usePageTitle } from '../hooks/usePageTitle'

const PASSCODE_SESSION_KEY = 'pg_ecom_admin_secret_v1'

const STATUS_OPTIONS = [
  { value: 'awaiting_payment', label: 'Awaiting Payment' },
  { value: 'pending_verification', label: 'COD Pending Verification' },
  { value: 'confirmed', label: 'Confirmed (Ready to Fulfill)' },
  { value: 'packed', label: 'Packed' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
]

const COURIER_SUGGESTIONS = [
  'Delhivery',
  'Xpressbees',
  'Shadowfax',
  'BlueDart',
  'Ecom Express',
  'DTDC',
  'India Post',
  'PrintGet Express Courier',
]

const AdminEcomPage = () => {
  usePageTitle({
    title: 'Stationery Orders Panel - PrintGet',
    description: 'Private owner dispatch panel for PrintGet Stationery orders.',
    path: '/admin/stationery',
  })

  const [passcode, setPasscode] = useState(() => sessionStorage.getItem(PASSCODE_SESSION_KEY) || '')
  const [unlocked, setUnlocked] = useState(false)
  const [authError, setAuthError] = useState('')
  const [loading, setLoading] = useState(false)
  const [orders, setOrders] = useState([])
  const [filterTab, setFilterTab] = useState('all')
  const [drafts, setDrafts] = useState({})
  const [savingId, setSavingId] = useState(null)
  const [toastMsg, setToastMsg] = useState('')
  const [copiedId, setCopiedId] = useState('')

  const showToast = (msg) => {
    setToastMsg(msg)
    setTimeout(() => setToastMsg(''), 2600)
  }

  const fetchOrders = useCallback(async (secret) => {
    setLoading(true)
    setAuthError('')
    try {
      const res = await fetch('/api/ecom-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-secret': secret,
        },
        body: JSON.stringify({ action: 'admin-list' }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        setAuthError(data.error || 'Could not unlock panel.')
        setUnlocked(false)
        return
      }
      sessionStorage.setItem(PASSCODE_SESSION_KEY, secret)
      setUnlocked(true)
      const list = data.orders || []
      setOrders(list)
      const initDrafts = {}
      list.forEach((o) => {
        initDrafts[o.id] = {
          orderStatus: o.order_status || 'confirmed',
          courier: o.courier || '',
          trackingNumber: o.tracking_number || '',
          trackingUrl: o.tracking_url || '',
        }
      })
      setDrafts(initDrafts)
    } catch {
      setAuthError('Network error while connecting to server.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (passcode) {
      fetchOrders(passcode)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleLogin = (e) => {
    e.preventDefault()
    if (!passcode.trim()) return
    fetchOrders(passcode.trim())
  }

  const updateDraft = (id, field, val) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), [field]: val },
    }))
  }

  const handleSaveOrder = async (order, notifyCustomer) => {
    const d = drafts[order.id] || {}
    setSavingId(order.id)
    try {
      const res = await fetch('/api/ecom-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-secret': passcode,
        },
        body: JSON.stringify({
          action: 'admin-update',
          ecomOrderId: order.id,
          orderStatus: d.orderStatus,
          courier: d.courier,
          trackingNumber: d.trackingNumber,
          trackingUrl: d.trackingUrl,
          notifyCustomer,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        showToast(data.error || 'Failed to update order')
        return
      }
      setOrders((prev) => prev.map((o) => (o.id === order.id ? data.order : o)))
      showToast(
        notifyCustomer
          ? (data.emailed ? `Updated ${order.order_code} & emailed customer` : `Updated ${order.order_code} (no customer email on file)`)
          : `Updated ${order.order_code}`
      )
    } catch {
      showToast('Network error saving order')
    } finally {
      setSavingId(null)
    }
  }

  const copyText = (key, text) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedId(key)
      setTimeout(() => setCopiedId(''), 1600)
    }).catch(() => {})
  }

  const filteredOrders = orders.filter((o) => {
    if (filterTab === 'to_ship') {
      return ['confirmed', 'packed', 'pending_verification'].includes(o.order_status)
    }
    if (filterTab === 'shipped') {
      return ['shipped', 'out_for_delivery'].includes(o.order_status)
    }
    if (filterTab === 'delivered') return o.order_status === 'delivered'
    if (filterTab === 'cod') return o.payment_method === 'COD'
    return true
  })

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[#fafaf8] flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="w-full max-w-sm bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-stone-900">
            <Lock className="w-5 h-5" />
            <h1 className="text-lg font-bold">Stationery Dispatch Panel</h1>
          </div>
          <p className="text-xs text-stone-500">
            Private PrintGet owner panel. Print shops have zero access or role in stationery orders.
          </p>
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Enter Owner Passcode"
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-stone-900"
            required
          />
          {authError && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{authError}</div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#161513] text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-60"
          >
            {loading ? 'Unlocking...' : 'Unlock Orders'}
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#fafaf8] text-[#161513]">
      <div className="bg-white border-b border-stone-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <Link to="/" className="text-stone-500 hover:text-stone-900">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-base font-bold flex items-center gap-1.5">
                <Package className="w-4 h-4" /> PrintGet Stationery Orders ({orders.length})
              </h1>
              <p className="text-[11px] text-stone-500">Managed directly by PrintGet (no xerox shop involvement)</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchOrders(passcode)}
              className="px-3 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-stone-100"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button
              type="button"
              onClick={() => {
                sessionStorage.removeItem(PASSCODE_SESSION_KEY)
                setUnlocked(false)
                setPasscode('')
              }}
              className="px-3 py-1.5 rounded-lg text-xs text-stone-500 hover:text-stone-900"
            >
              Lock
            </button>
          </div>
        </div>
      </div>

      {toastMsg && (
        <div className="fixed bottom-4 right-4 z-50 bg-[#161513] text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg">
          {toastMsg}
        </div>
      )}

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: `All (${orders.length})` },
            { id: 'to_ship', label: 'To Ship' },
            { id: 'shipped', label: 'Shipped' },
            { id: 'delivered', label: 'Delivered' },
            { id: 'cod', label: 'COD' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                filterTab === tab.id
                  ? 'bg-[#161513] text-white border-[#161513]'
                  : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const d = drafts[order.id] || {}
            const trackLink = `${window.location.origin}/track?code=${encodeURIComponent(order.order_code)}`
            const fullAddressBlock = `${order.customer_name}\n${order.customer_phone}\n${order.address}, ${order.city} - ${order.pincode}`
            const grossProfit = Number(order.total_amount || 0) - Number(order.total_meesho_cost || 0) - Number(order.shipping_cost || 0)

            return (
              <div key={order.id} className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-stone-100">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-sm">{order.order_code}</span>
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        order.payment_status === 'paid'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}>
                        {order.payment_method} • {order.payment_status}
                      </span>
                      <span className="text-[11px] text-stone-400">
                        {new Date(order.created_at).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-stone-900 mt-1">
                      {order.customer_name} • {order.customer_phone}
                      {order.customer_email ? ` • ${order.customer_email}` : ''}
                    </div>
                    <div className="text-xs text-stone-600 mt-0.5">
                      {order.address}, {order.city} - <strong>{order.pincode}</strong>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-bold">₹{order.total_amount}</div>
                    <div className="text-[11px] text-stone-500">
                      Supplier: ₹{order.total_meesho_cost} • Est. Margin: <strong className="text-emerald-700">₹{Math.round(grossProfit)}</strong>
                    </div>
                  </div>
                </div>

                <div className="text-xs text-stone-700 space-y-1">
                  {(order.items || []).map((it, idx) => (
                    <div key={idx}>• {it.qty}× <strong>{it.title}</strong> (₹{it.lineTotal})</div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => copyText(`addr-${order.id}`, fullAddressBlock)}
                    className="px-2.5 py-1.5 rounded-lg border border-stone-300 text-xs font-medium flex items-center gap-1.5 hover:bg-stone-50"
                  >
                    {copiedId === `addr-${order.id}` ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                    Copy Address
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(`trk-${order.id}`, trackLink)}
                    className="px-2.5 py-1.5 rounded-lg border border-stone-300 text-xs font-medium flex items-center gap-1.5 hover:bg-stone-50"
                  >
                    {copiedId === `trk-${order.id}` ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                    Copy PrintGet Track Link
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2 border-t border-stone-100">
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">Status</label>
                    <select
                      value={d.orderStatus || 'confirmed'}
                      onChange={(e) => updateDraft(order.id, 'orderStatus', e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-stone-300 text-xs bg-white"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">Courier (Masked)</label>
                    <input
                      list="courierSuggestions"
                      value={d.courier || ''}
                      onChange={(e) => updateDraft(order.id, 'courier', e.target.value)}
                      placeholder="e.g. Delhivery"
                      className="w-full px-2.5 py-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">AWB / Tracking ID</label>
                    <input
                      type="text"
                      value={d.trackingNumber || ''}
                      onChange={(e) => updateDraft(order.id, 'trackingNumber', e.target.value)}
                      placeholder="Tracking number"
                      className="w-full px-2.5 py-2 rounded-lg border border-stone-300 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-stone-500 mb-1">Courier URL (Optional)</label>
                    <input
                      type="url"
                      value={d.trackingUrl || ''}
                      onChange={(e) => updateDraft(order.id, 'trackingUrl', e.target.value)}
                      placeholder="Auto-masked if Meesho"
                      className="w-full px-2.5 py-2 rounded-lg border border-stone-300 text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    disabled={savingId === order.id}
                    onClick={() => handleSaveOrder(order, false)}
                    className="px-3.5 py-2 rounded-lg border border-stone-300 text-xs font-semibold hover:bg-stone-50 disabled:opacity-60"
                  >
                    Save Only
                  </button>
                  <button
                    type="button"
                    disabled={savingId === order.id}
                    onClick={() => handleSaveOrder(order, true)}
                    className="px-3.5 py-2 rounded-lg bg-[#161513] text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-stone-800 disabled:opacity-60"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {savingId === order.id ? 'Saving...' : 'Save & Email Customer'}
                  </button>
                </div>
              </div>
            )
          })}

          {filteredOrders.length === 0 && (
            <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm text-stone-500">
              No stationery orders in this tab yet.
            </div>
          )}
        </div>

        <datalist id="courierSuggestions">
          {COURIER_SUGGESTIONS.map((c) => <option key={c} value={c} />)}
        </datalist>
      </div>
    </div>
  )
}

export default AdminEcomPage
