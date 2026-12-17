import { createClient } from '@supabase/supabase-js'
import * as tus from 'tus-js-client'
import { enrichShopWithCoordinates } from './location'
import { computePrintOrderCost } from './printPricing'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY')
}

const projectId = supabaseUrl.match(/https:\/\/([^.]+)/)?.[1]

export const supabaseStorageUrl = projectId
  ? `https://${projectId}.storage.supabase.co`
  : `${new URL(supabaseUrl).origin}/storage/v1`

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  },
  realtime: {
    params: {
      eventsPerSecond: 10
    }
  }
})

// ============================================================================
// FILENAME SANITIZATION
// ============================================================================

// Sanitize filename to avoid special characters that Supabase storage rejects
export const sanitizeFilename = (filename) => {
  // Extract extension
  const lastDotIndex = filename.lastIndexOf('.')
  const name = lastDotIndex > 0 ? filename.substring(0, lastDotIndex) : filename
  const ext = lastDotIndex > 0 ? filename.substring(lastDotIndex) : ''

  // Replace spaces with dashes, remove special characters, keep only alphanumeric, dash, underscore
  const sanitized = name
    .replace(/\s+/g, '-')  // Replace spaces with dashes
    .replace(/[^a-zA-Z0-9_-]/g, '')  // Remove special characters
    .replace(/_{2,}/g, '_')  // Replace multiple underscores with single
    .replace(/-{2,}/g, '-')  // Replace multiple dashes with single
    .substring(0, 100)  // Limit length

  return sanitized + ext
}

// ============================================================================
// CONNECTION TEST AND DIAGNOSTICS
// ============================================================================

export const testConnection = async () => {
  try {
    
    
    

    // Test 1: Basic connection
    const { data: healthCheck, error: healthError } = await supabase
      .from('shops')
      .select('count')
      .limit(1)

    if (healthError) {
      console.error('❌ Health check failed:', healthError)
      return {
        success: false,
        error: `Health check failed: ${healthError.message}`,
        details: healthError
      }
    }

    

    // Test 2: Check if shops table exists and has data
    const { data: shopsData, error: shopsError } = await supabase
      .from('shops')
      .select('id, name, is_active')
      .limit(5)

    if (shopsError) {
      console.error('❌ Shops query failed:', shopsError)
      return {
        success: false,
        error: `Shops table error: ${shopsError.message}`,
        details: shopsError
      }
    }

    
    

    if (shopsData) {
      shopsData.forEach(shop => {
        
      })
    }

    // Test 3: Check RLS policies
    const { data: activeShops, error: rlsError } = await supabase
      .from('shops')
      .select('*')
      .eq('is_active', true)

    if (rlsError) {
      console.error('❌ RLS policy test failed:', rlsError)
      return {
        success: false,
        error: `RLS policy error: ${rlsError.message}`,
        details: rlsError
      }
    }

    
    

    return {
      success: true,
      shopsCount: activeShops?.length || 0,
      shops: activeShops
    }

  } catch (error) {
    console.error('❌ Connection test failed:', error)
    return {
      success: false,
      error: `Connection failed: ${error.message}`,
      details: error
    }
  }
}

// ============================================================================
// SHOP FUNCTIONS WITH ENHANCED ERROR HANDLING
// ============================================================================

export const getShopInfo = async (shopId, { includeInactiveFallback = false } = {}) => {
  try {
    if (!shopId) {
      throw new Error('Shop ID is required')
    }

    const { data, error } = await supabase
      .from('shops')
      .select('*')
      .eq('id', shopId)
      .eq('is_active', true)
      .maybeSingle()

    if (error) {
      console.error('❌ Error fetching shop:', error)
      throw new Error(`Failed to fetch shop: ${error.message}`)
    }

    if (data) {
      return { data: enrichShopWithCoordinates(data), error: null }
    }

    if (includeInactiveFallback && typeof fetch === 'function') {
      try {
        const res = await fetch(`/api/maps?mode=shop&shopId=${encodeURIComponent(shopId)}`)
        if (res.ok) {
          const payload = await res.json()
          if (payload?.shop) {
            return { data: enrichShopWithCoordinates(payload.shop), error: null }
          }
        }
      } catch (fallbackErr) {
        console.warn('⚠️ Shop fallback lookup failed:', fallbackErr?.message || fallbackErr)
      }
    }

    console.warn('⚠️ Shop not found or inactive:', shopId)
    return { data: null, error: { message: 'Shop not found or inactive' } }

  } catch (error) {
    console.error('❌ Shop fetch error:', error)
    return { data: null, error: { message: error.message } }
  }
}

export const getAllActiveShops = async () => {
  try {
    const { data, error } = await supabase
      .from('shops')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('❌ Error fetching shops:', error)
      throw new Error(`Failed to fetch shops: ${error.message}`)
    }

    return { data: (data || []).map(enrichShopWithCoordinates), error: null }

  } catch (error) {
    console.error('❌ Shops fetch error:', error)
    return { data: [], error: { message: error.message } }
  }
}

// ============================================================================
// PRICING FUNCTIONS
// ============================================================================

export const getShopPricing = async (shopId) => {
  try {
    if (!shopId) {
      throw new Error('Shop ID is required')
    }

    const { data, error } = await supabase
      .from('cost_configs')
      .select('*')
      .eq('shop_id', shopId)
      .eq('is_active', true)

    if (error) {
      console.error('❌ Error fetching pricing:', error)
      throw new Error(`Failed to fetch pricing: ${error.message}`)
    }

    return { data: data || [], error: null }

  } catch (error) {
    console.error('❌ Pricing fetch error:', error)
    return { data: [], error: { message: error.message } }
  }
}

export const calculateOrderCost = async (shopId, orderData) => {
  try {
    const { data: configs, error } = await getShopPricing(shopId)

    if (error || !configs || configs.length === 0) {
      console.warn('⚠️ No pricing configs found for shop:', shopId)
      return {
        cost: 0,
        shopCost: 0,
        platformBuffer: 0,
        error: 'No pricing available for this shop',
        pricePerPage: 0,
        appliedTier: null,
        savings: 0,
        effectivePages: 0,
        identificationSlipCost: 0
      }
    }

    return computePrintOrderCost(configs, orderData)
  } catch (error) {
    console.error('❌ Cost calculation error:', error)
    return {
      cost: 0,
      shopCost: 0,
      platformBuffer: 0,
      error: 'Error calculating cost',
      pricePerPage: 0,
      appliedTier: null,
      savings: 0,
      effectivePages: 0,
      identificationSlipCost: 0
    }
  }
}

// ============================================================================
// FILE UPLOAD FUNCTIONS
// ============================================================================

export const MAX_SUPABASE_FILE_SIZE = 50 * 1024 * 1024

export const uploadFileChunked = async (file, shopId, onProgress = null, getUploadRef = null, customFileName = null) => {
  return new Promise((resolve, reject) => {
    try {
      
      
      if (!file) return reject(new Error('No file provided'))
      if (!shopId) return reject(new Error('Shop ID is required'))
      if (Number(file.size) > MAX_SUPABASE_FILE_SIZE) {
        return reject(new Error('File size exceeds the 50 MB upload limit. Please keep it under 50 MB or send via WhatsApp.'))
      }

      // Ensure we have a valid string for sanitization
      const nameToSanitize = file.name || 'document.pdf'
      const sanitizedName = sanitizeFilename(String(nameToSanitize))
      
      // Use the provided name (for resuming) or generate a new one
      const fileName = customFileName || `${shopId}/${Date.now()}_${sanitizedName}`
      const bucketName = 'print-files'

      

      const upload = new tus.Upload(file, {
        endpoint: `${supabaseStorageUrl}/storage/v1/upload/resumable`,
        retryDelays: [0, 1000, 3000, 5000, 10000],
        fingerprint: (uploadFile, options) => Promise.resolve([
          'printget',
          options.endpoint,
          options.metadata?.bucketName,
          options.metadata?.objectName,
          uploadFile.name || 'blob',
          uploadFile.type || 'application/octet-stream',
          uploadFile.size || 0,
        ].join('-')),
        headers: {
          authorization: `Bearer ${supabaseKey}`,
          'x-upsert': 'false',
        },
        // IMPORTANT for resumption:
        // - uploadDataDuringCreation:false → server returns upload URL first,
        //   tus-js-client saves it to localStorage BEFORE any bytes are sent.
        //   If the user closes the tab mid-upload, the URL is already stored
        //   and findPreviousUploads() can resume from the last completed chunk.
        // - 2 MB chunks → checkpoints every 2 MB. Supabase accepts any size.
        uploadDataDuringCreation: false,
        removeFingerprintOnSuccess: true,
        storeFingerprintForResuming: true,
        metadata: {
          bucketName: bucketName,
          objectName: fileName,
          contentType: file.type || 'application/pdf',
          cacheControl: '3600',
        },
        chunkSize: 2 * 1024 * 1024,
        onError: (error) => {
          console.error('❌ [TUS] Upload failed:', error)
          reject(error)
        },
        onProgress: (bytesUploaded, bytesTotal) => {
          const percentage = ((bytesUploaded / bytesTotal) * 100).toFixed(1)
          
          if (onProgress) onProgress(bytesUploaded, bytesTotal, percentage)
        },
        onSuccess: () => {
          
          const { data: { publicUrl } } = supabase.storage
            .from(bucketName)
            .getPublicUrl(fileName)

          resolve({ data: { path: fileName, publicUrl }, error: null })
        }
      })

      if (getUploadRef) getUploadRef(upload)

      // Debug: dump every tus:: key + sweep stale entries (>24h old)
      try {
        const STALE_MS = 24 * 60 * 60 * 1000 // 24 hours
        const now = Date.now()
        const tusKeys = []
        const staleKeys = []
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i)
          if (!k || !k.startsWith('tus::')) continue
          tusKeys.push(k)
          try {
            const entry = JSON.parse(localStorage.getItem(k))
            const created = entry?.creationTime ? new Date(entry.creationTime).getTime() : 0
            if (created && now - created > STALE_MS) staleKeys.push(k)
          } catch (_) {
            // Malformed entry — treat as stale
            staleKeys.push(k)
          }
        }
        
        staleKeys.forEach((k) => {
          
          localStorage.removeItem(k)
        })
      } catch (_) {}

      upload.findPreviousUploads()
        .then((previousUploads) => {
          
          if (previousUploads.length > 0) {
            
            // Pick the most recent one (last in array)
            upload.resumeFromPreviousUpload(previousUploads[previousUploads.length - 1])
          } else {
            
          }
          upload.start()
        })
        .catch((error) => {
          console.warn('⚠️ [TUS] Could not check previous uploads, starting fresh:', error)
          upload.start()
        })

    } catch (error) {
      console.error('❌ [TUS] Critical setup error:', error)
      reject(error)
    }
  })
}

export const uploadFile = async (file, shopId) => {
  try {
    if (!file) {
      throw new Error('No file provided')
    }

    if (!shopId) {
      throw new Error('Shop ID is required')
    }

    if (Number(file.size) > MAX_SUPABASE_FILE_SIZE) {
      throw new Error('File size exceeds the 50 MB upload limit. Please keep it under 50 MB or send via WhatsApp.')
    }

    const sanitizedName = sanitizeFilename(file.name)
    const fileName = `${shopId}/${Date.now()}_${sanitizedName}`

    

    const { data, error } = await supabase.storage
      .from('print-files')
      .upload(fileName, file)

    if (error) {
      console.error('❌ File upload error:', error)
      throw new Error(`File upload failed: ${error.message}`)
    }

    const { data: { publicUrl } } = supabase.storage
      .from('print-files')
      .getPublicUrl(fileName)

    
    return { data: { path: data.path, publicUrl }, error: null }

  } catch (error) {
    console.error('❌ Upload error:', error)
    return { data: null, error: { message: error.message } }
  }
}

// ============================================================================
// ORDER FUNCTIONS
// ============================================================================

const buildPrintOrderFields = (jobData) => ({
  shop_id: jobData.shop_id,
  filename: jobData.filename,
  file_url: jobData.file_url,
  copies: jobData.copies,
  paper_size: jobData.paper_size,
  color_mode: jobData.color_mode,
  print_type: jobData.print_type,
  pages_per_sheet: jobData.pages_per_sheet,
  customer_name: jobData.customer_name || 'Customer',
  customer_email: jobData.customer_email || null,
  customer_phone: jobData.customer_phone || null,
  total_cost: jobData.total_cost,
  ...(jobData.shop_cost != null ? { shop_cost: jobData.shop_cost } : {}),
  ...(jobData.platform_fee != null ? { platform_fee: jobData.platform_fee } : {}),
  payment_status: jobData.payment_status || 'pending',
  payment_method: jobData.payment_method || 'PhonePe',
  recipe: jobData.recipe || null,
  total_pages: jobData.total_pages || null,
  selected_pages: jobData.selected_pages || null,
  order_identification: jobData.order_identification || 'ON_PAGE',
  has_edits: jobData.has_edits || false
})

export const submitPrintJob = async (jobData) => {
  try {
    if (!jobData.shop_id) {
      throw new Error('Shop ID is required')
    }

    if (!jobData.filename) {
      throw new Error('Filename is required')
    }

    const insertData = {
      ...buildPrintOrderFields(jobData),
      job_status: 'pending'
    }

    let { data, error } = await supabase
      .from('print_jobs')
      .insert(insertData)
      .select()
      .single()

    if (error && /shop_cost|platform_fee/i.test(error.message || '')) {
      const { shop_cost: _sc, platform_fee: _pf, ...legacyInsert } = insertData
      const retry = await supabase.from('print_jobs').insert(legacyInsert).select().single()
      data = retry.data
      error = retry.error
    }

    if (error) {
      console.error('❌ Job submission error:', error)
      throw new Error(`Failed to submit job: ${error.message}`)
    }

    return { data, error: null }

  } catch (error) {
    console.error('❌ Submit error:', error)
    return { data: null, error: { message: error.message } }
  }
}

export const submitPrintCheckout = async (jobData) => {
  try {
    if (!jobData.shop_id) {
      throw new Error('Shop ID is required')
    }
    if (!jobData.filename) {
      throw new Error('Filename is required')
    }

    const insertData = {
      ...buildPrintOrderFields(jobData),
      payment_status: 'pending'
    }

    const { data, error } = await supabase
      .from('print_checkouts')
      .insert(insertData)
      .select()
      .single()

    if (error) {
      console.error('❌ Checkout staging error:', error)
      throw new Error(`Failed to create checkout: ${error.message}`)
    }

    return { data, error: null }
  } catch (error) {
    console.error('❌ Submit checkout error:', error)
    return { data: null, error: { message: error.message } }
  }
}

// ============================================================================
// INSTANT JOB CREATION (before file upload completes)
// Creates the job record immediately with job_status='uploading' and file_url=null.
// Call updatePrintJob(id, { file_url, job_status: 'pending' }) when upload finishes.
// ============================================================================
export const submitPrintJobImmediate = async (jobData) => {
  try {
    if (!jobData.shop_id) throw new Error('Shop ID is required')
    if (!jobData.filename) throw new Error('Filename is required')

    const insertData = {
      shop_id: jobData.shop_id,
      filename: jobData.filename,
      file_url: '__uploading__',  // Placeholder — replaced with real URL after upload
      copies: jobData.copies,
      paper_size: jobData.paper_size,
      color_mode: jobData.color_mode,
      print_type: jobData.print_type,
      pages_per_sheet: jobData.pages_per_sheet,
      customer_name: jobData.customer_name || 'Customer',
      customer_email: jobData.customer_email || null,
      customer_phone: jobData.customer_phone || null,
      total_cost: jobData.total_cost,
      payment_status: jobData.payment_status || 'pending',
      payment_method: jobData.payment_method || 'PhonePe',
      job_status: 'pending',    // Reverted from 'uploading' because of DB constraint. We will filter on the desktop app instead.
      recipe: jobData.recipe || null,
      total_pages: jobData.total_pages || null,
      selected_pages: jobData.selected_pages || null,
      order_identification: jobData.order_identification || 'ON_PAGE',
      has_edits: jobData.has_edits || false
    }

    const { data, error } = await supabase
      .from('print_jobs')
      .insert(insertData)
      .select()
      .single()

    if (error) throw new Error(`Failed to create job: ${error.message}`)

    return { data, error: null }
  } catch (error) {
    console.error('❌ Immediate submit error:', error)
    return { data: null, error: { message: error.message } }
  }
}

export const getJobStatus = async (jobId) => {
  try {
    if (!jobId) {
      throw new Error('Job ID is required')
    }

    if (typeof fetch === 'function') {
      try {
        const res = await fetch(`/api/phonepe-status?mode=order&jobId=${encodeURIComponent(jobId)}`, {
          method: 'GET',
          headers: { Accept: 'application/json' }
        })
        const contentType = res.headers.get('content-type') || ''
        if (contentType.includes('application/json')) {
          const payload = await res.json()
          if (res.ok && payload?.success && payload?.order) {
            return { data: payload.order, error: null }
          }
          if (res.status === 404) {
            return { data: null, error: null }
          }
        }
      } catch (_) {
        // Local Vite dev without serverless API falls through to Supabase client below
      }
    }

    const { data, error } = await supabase
      .from('print_jobs')
      .select('*')
      .eq('id', jobId)
      .maybeSingle()

    if (error) {
      console.error('❌ Job status error:', error)
      throw new Error(`Failed to get job status: ${error.message}`)
    }

    if (data) {
      return { data, error: null }
    }

    const { data: checkoutData, error: checkoutError } = await supabase
      .from('print_checkouts')
      .select('*')
      .eq('id', jobId)
      .maybeSingle()

    if (checkoutError) {
      console.error('❌ Checkout status error:', checkoutError)
      throw new Error(`Failed to get job status: ${checkoutError.message}`)
    }

    if (checkoutData) {
      return {
        data: { ...checkoutData, job_status: 'awaiting_payment', is_checkout_draft: true },
        error: null
      }
    }

    return { data: null, error: null }

  } catch (error) {
    console.error('❌ Job status error:', error)
    return { data: null, error: { message: error.message } }
  }
}

export const saveJobNotificationEmail = async (jobId, email) => {
  try {
    if (!jobId) throw new Error('Job ID is required')
    const cleaned = String(email || '').trim().toLowerCase()
    if (!cleaned) throw new Error('Email is required')

    if (typeof fetch === 'function') {
      try {
        const res = await fetch(`/api/phonepe-status?mode=set-email&jobId=${encodeURIComponent(jobId)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jobId, email: cleaned })
        })
        const contentType = res.headers.get('content-type') || ''
        if (contentType.includes('application/json')) {
          const payload = await res.json()
          if (res.ok && payload?.success) {
            return { data: { id: jobId, customer_email: cleaned, has_customer_email: true }, error: null }
          }
          if (res.status === 400 || res.status === 404 || res.status === 429) {
            return { data: null, error: { message: payload?.error || 'Could not save email' } }
          }
        }
      } catch (_) {
        // Local Vite dev fallback below
      }
    }

    return await updatePrintJob(jobId, { customer_email: cleaned })
  } catch (error) {
    return { data: null, error: { message: error.message } }
  }
}

export const getJobsByIds = async (jobIds) => {
  try {
    if (!jobIds || !Array.isArray(jobIds) || jobIds.length === 0) {
      return { data: [], error: null }
    }

    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    const validIds = [...new Set(jobIds.filter((id) => typeof id === 'string' && uuidRe.test(id.trim())))]
    if (validIds.length === 0) {
      return { data: [], error: null }
    }

    const [jobsRes, checkoutsRes] = await Promise.all([
      supabase
        .from('print_jobs')
        .select('*, shops:shop_id(name, address)')
        .in('id', validIds),
      supabase
        .from('print_checkouts')
        .select('*, shops:shop_id(name, address)')
        .in('id', validIds)
    ])

    if (jobsRes.error) {
      console.error('❌ Jobs history error:', jobsRes.error)
      throw new Error(`Failed to get jobs history: ${jobsRes.error.message}`)
    }

    const jobsById = new Map()
    for (const row of checkoutsRes.data || []) {
      jobsById.set(row.id, { ...row, job_status: 'awaiting_payment', is_checkout_draft: true })
    }
    for (const row of jobsRes.data || []) {
      jobsById.set(row.id, row)
    }

    const merged = Array.from(jobsById.values()).sort(
      (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    )

    return { data: merged, error: null }

  } catch (error) {
    console.error('❌ Jobs history error:', error)
    return { data: [], error: { message: error.message } }
  }
}

export const updatePrintJob = async (jobId, updates) => {
  try {
    if (!jobId) {
      throw new Error('Job ID is required')
    }

    const nowIso = new Date().toISOString()
    let { data, error } = await supabase
      .from('print_jobs')
      .update({
        ...updates,
        updated_at: nowIso
      })
      .eq('id', jobId)
      .select()
      .maybeSingle()

    if (error && /shop_cost|platform_fee/i.test(error.message || '')) {
      const { shop_cost: _sc, platform_fee: _pf, ...legacyUpdates } = updates
      const retry = await supabase
        .from('print_jobs')
        .update({ ...legacyUpdates, updated_at: nowIso })
        .eq('id', jobId)
        .select()
        .maybeSingle()
      data = retry.data
      error = retry.error
    }

    if (error) {
      console.error('❌ Job update error:', error)
      throw new Error(`Failed to update job: ${error.message}`)
    }

    if (data) {
      return { data, error: null }
    }

    // If order is still staged in print_checkouts (pre-payment), update it there instead
    const { job_status: _js, ...checkoutUpdates } = updates
    const { data: checkoutData, error: checkoutError } = await supabase
      .from('print_checkouts')
      .update({ ...checkoutUpdates, updated_at: nowIso })
      .eq('id', jobId)
      .select()
      .maybeSingle()

    if (checkoutError) {
      console.error('❌ Checkout update error:', checkoutError)
      throw new Error(`Failed to update checkout: ${checkoutError.message}`)
    }

    return {
      data: checkoutData ? { ...checkoutData, job_status: 'awaiting_payment', is_checkout_draft: true } : null,
      error: null
    }

  } catch (error) {
    console.error('❌ Job update error:', error)
    return { data: null, error: { message: error.message } }
  }
}

export const updatePaymentStatus = async (jobId, status) => {
  try {
    if (!jobId) {
      throw new Error('Job ID is required')
    }

    const { data, error } = await supabase
      .from('print_jobs')
      .update({
        payment_status: status,
        updated_at: new Date().toISOString()
      })
      .eq('id', jobId)
      .select()
      .single()

    if (error) {
      console.error('❌ Payment update error:', error)
      throw new Error(`Failed to update payment: ${error.message}`)
    }

    return { data, error: null }

  } catch (error) {
    console.error('❌ Payment update error:', error)
    return { data: null, error: { message: error.message } }
  }
}

// ============================================================================
// JOB STATUS UPDATE FUNCTIONS (For Desktop App Integration)
// ============================================================================

export const updateJobStatus = async (jobId, status, estimatedCompletion = null) => {
  try {
    

    if (!jobId) {
      throw new Error('Job ID is required')
    }

    const updateData = {
      job_status: status,
      updated_at: new Date().toISOString()
    }

    if (estimatedCompletion) {
      updateData.estimated_completion = estimatedCompletion
    }

    const { data, error } = await supabase
      .from('print_jobs')
      .update(updateData)
      .eq('id', jobId)
      .select()
      .single()

    if (error) {
      console.error('❌ Job status update error:', error)
      throw new Error(`Failed to update job status: ${error.message}`)
    }

    
    return { data, error: null }

  } catch (error) {
    console.error('❌ Status update error:', error)
    return { data: null, error: { message: error.message } }
  }
}

export const markJobAsCompleted = async (jobId) => {
  return await updateJobStatus(jobId, 'completed')
}

export const markJobAsPrinting = async (jobId, estimatedCompletion = null) => {
  return await updateJobStatus(jobId, 'printing', estimatedCompletion)
}

export const markJobAsCancelled = async (jobId) => {
  return await updateJobStatus(jobId, 'cancelled')
}

// ============================================================================
// REAL-TIME SUBSCRIPTIONS
// ============================================================================

export const subscribeToJobUpdates = (jobId, callback) => {
  

  return supabase
    .channel(`job_updates_${jobId}`)
    .on('postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'print_jobs',
        filter: `id=eq.${jobId}`
      },
      (payload) => {
        
        callback(payload.new)
      }
    )
    .subscribe((status) => {
      
    })
}

export const subscribeToAllJobUpdates = (shopId, callback) => {
  

  return supabase
    .channel(`shop_jobs_${shopId}`)
    .on('postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'print_jobs',
        filter: `shop_id=eq.${shopId}`
      },
      (payload) => {
        
        callback(payload)
      }
    )
    .subscribe()
}

// ============================================================================
// POLLING FUNCTIONS (Backup for real-time)
// ============================================================================

export const startJobStatusPolling = (jobId, callback, intervalMs = 30000) => {
  

  const pollInterval = setInterval(async () => {
    try {
      const { data, error } = await getJobStatus(jobId)
      if (!error && data) {
        callback(data)
      }
    } catch (error) {
      console.error('❌ Polling error:', error)
    }
  }, intervalMs)

  // Return cleanup function
  return () => {
    
    clearInterval(pollInterval)
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR'
  }).format(amount)
}

export const getFileExtension = (filename) => {
  return filename.split('.').pop().toLowerCase()
}

export const isValidFileType = (filename) => {
  const validTypes = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'txt']
  return validTypes.includes(getFileExtension(filename))
}

// ============================================================================
// DATABASE DIAGNOSTICS
// ============================================================================

export const runDatabaseDiagnostics = async () => {
  

  const results = {
    connection: null,
    shops: null,
    costConfigs: null,
    printJobs: null,
    storage: null
  }

  try {
    // Test 1: Basic connection
    results.connection = await testConnection()

    // Test 2: Shops table
    try {
      const { data: shops, error } = await supabase.from('shops').select('count')
      results.shops = { success: !error, data: shops, error }
    } catch (error) {
      results.shops = { success: false, error: error.message }
    }

    // Test 3: Cost configs table
    try {
      const { data: configs, error } = await supabase.from('cost_configs').select('count')
      results.costConfigs = { success: !error, data: configs, error }
    } catch (error) {
      results.costConfigs = { success: false, error: error.message }
    }

    // Test 4: Print jobs table
    try {
      const { data: jobs, error } = await supabase.from('print_jobs').select('count')
      results.printJobs = { success: !error, data: jobs, error }
    } catch (error) {
      results.printJobs = { success: false, error: error.message }
    }

    // Test 5: Storage bucket
    try {
      const { data: buckets, error } = await supabase.storage.listBuckets()
      results.storage = { success: !error, data: buckets, error }
    } catch (error) {
      results.storage = { success: false, error: error.message }
    }

    
    return results

  } catch (error) {
    console.error('❌ Diagnostics failed:', error)
    return { error: error.message, results }
  }
}
