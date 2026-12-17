import { createClient } from '@supabase/supabase-js';
import { enforceRateLimit } from './lib/rateLimit.js';

/**
 * GET /api/maps?mode=forward&address=...  (also /api/geocode-address via rewrite)
 * GET /api/maps?mode=reverse&lat=...&lng=...  (also /api/reverse-geocode via rewrite)
 * GET /api/maps?mode=shop&shopId=<uuid>  (public pickup store info fallback for order status)
 */

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidLatLng(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

async function forwardGeocode(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const address = String(req.query.address || '').trim().slice(0, 300);
  if (!address) {
    return res.status(400).json({ error: 'address query parameter is required' });
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Google Maps API key is missing' });
  }

  try {
    const params = new URLSearchParams({ address, key: apiKey, region: 'in' });
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?${params.toString()}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!response.ok) {
      return res.status(502).json({ error: 'Geocoding provider unavailable' });
    }
    const data = await response.json();

    if (data.status === 'ZERO_RESULTS' || !data.results?.[0]?.geometry?.location) {
      return res.status(404).json({ error: 'Address could not be geocoded' });
    }
    if (data.status !== 'OK') {
      console.error('Google forward geocode status:', data.status);
      return res.status(502).json({ error: 'Geocoding service error' });
    }

    const { lat, lng } = data.results[0].geometry.location;
    res.setHeader('Cache-Control', 's-maxage=604800');
    return res.status(200).json({
      lat: Number(lat),
      lng: Number(lng),
      formattedAddress: data.results[0].formatted_address || null,
    });
  } catch (error) {
    console.error('Forward geocode error:', error.message);
    return res.status(502).json({ error: 'Could not geocode address' });
  }
}

async function reverseGeocode(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const lat = Number.parseFloat(req.query.lat);
  const lng = Number.parseFloat(req.query.lng);
  if (!isValidLatLng(lat, lng)) {
    return res.status(400).json({ error: 'Valid lat and lng query parameters are required' });
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Google Maps API key is missing' });
  }

  try {
    const params = new URLSearchParams({ latlng: `${lat},${lng}`, key: apiKey });
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?${params.toString()}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!response.ok) {
      return res.status(502).json({ error: 'Geocoding provider unavailable' });
    }
    const data = await response.json();

    if (data.status === 'ZERO_RESULTS' || !data.results?.length) {
      return res.status(404).json({ city: 'Unknown Location' });
    }
    if (data.status !== 'OK') {
      console.error('Google reverse geocode status:', data.status);
      return res.status(502).json({ error: 'Geocoding service error' });
    }

    let city = 'Unknown Location';
    for (const result of data.results) {
      for (const component of result.address_components || []) {
        if (component.types.includes('locality')) {
          city = component.long_name;
          break;
        }
      }
      if (city !== 'Unknown Location') break;
    }

    if (city === 'Unknown Location') {
      for (const result of data.results) {
        for (const component of result.address_components || []) {
          if (component.types.includes('administrative_area_level_2')) {
            city = component.long_name;
            break;
          }
        }
        if (city !== 'Unknown Location') break;
      }
    }

    res.setHeader('Cache-Control', 's-maxage=86400');
    return res.status(200).json({ city });
  } catch (error) {
    console.error('Reverse geocode error:', error.message);
    return res.status(502).json({ error: 'Could not fetch location data' });
  }
}

async function getPublicShopInfo(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawShopId = Array.isArray(req.query.shopId) ? req.query.shopId[0] : req.query.shopId;
  const shopId = String(rawShopId || '').trim();
  if (!UUID_REGEX.test(shopId)) {
    return res.status(400).json({ error: 'Valid shopId query parameter is required' });
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({ error: 'Server database configuration missing' });
  }

  try {
    const supabase = createClient(supabaseUrl, serviceKey);
    const { data, error } = await supabase
      .from('shops')
      .select('id, name, address, phone, latitude, longitude, google_maps_link')
      .eq('id', shopId)
      .maybeSingle();

    if (error) {
      console.error('Shop lookup error:', error.message);
      return res.status(500).json({ error: 'Failed to load shop info' });
    }
    if (!data) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    res.setHeader('Cache-Control', 's-maxage=300');
    return res.status(200).json({ shop: data });
  } catch (error) {
    console.error('Shop info fallback error:', error.message);
    return res.status(502).json({ error: 'Could not load shop info' });
  }
}

export default function handler(req, res) {
  const mode = String(req.query.mode || '').toLowerCase();
  if (mode === 'shop') {
    if (!enforceRateLimit(req, res, {
      scope: 'maps-shop',
      maxRequests: 60,
      windowMs: 60_000,
    })) {
      return;
    }
    return getPublicShopInfo(req, res);
  }
  if (!enforceRateLimit(req, res, {
    scope: 'maps-geocode',
    maxRequests: 30,
    windowMs: 60_000,
    message: 'Too many location requests. Please wait a minute.',
  })) {
    return;
  }
  if (mode === 'reverse' || (req.query.lat !== undefined && req.query.lng !== undefined && !req.query.address)) {
    return reverseGeocode(req, res);
  }
  return forwardGeocode(req, res);
}
