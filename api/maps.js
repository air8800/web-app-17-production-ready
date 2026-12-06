/**
 * GET /api/maps?mode=forward&address=...  (also /api/geocode-address via rewrite)
 * GET /api/maps?mode=reverse&lat=...&lng=...  (also /api/reverse-geocode via rewrite)
 */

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

export default function handler(req, res) {
  const mode = String(req.query.mode || '').toLowerCase();
  if (mode === 'reverse' || (req.query.lat !== undefined && req.query.lng !== undefined && !req.query.address)) {
    return reverseGeocode(req, res);
  }
  return forwardGeocode(req, res);
}
