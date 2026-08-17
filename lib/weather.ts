import type {
  DailyPoint,
  HourlyPoint,
  TravelIntelligence,
  TravelLevel,
  WeatherData,
} from './types'

// WMO weather interpretation codes -> human labels
export const WEATHER_CODES: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Rime fog',
  51: 'Light drizzle',
  53: 'Drizzle',
  55: 'Dense drizzle',
  56: 'Freezing drizzle',
  57: 'Freezing drizzle',
  61: 'Light rain',
  63: 'Rain',
  65: 'Heavy rain',
  66: 'Freezing rain',
  67: 'Freezing rain',
  71: 'Light snow',
  73: 'Snow',
  75: 'Heavy snow',
  77: 'Snow grains',
  80: 'Rain showers',
  81: 'Rain showers',
  82: 'Violent rain showers',
  85: 'Snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm w/ hail',
  99: 'Severe thunderstorm',
}

export function conditionFromCode(code: number): string {
  return WEATHER_CODES[code] ?? 'Unknown'
}

function aqiCategory(aqi: number): string {
  if (aqi <= 50) return 'Good'
  if (aqi <= 100) return 'Moderate'
  if (aqi <= 150) return 'Unhealthy (Sensitive)'
  if (aqi <= 200) return 'Unhealthy'
  if (aqi <= 300) return 'Very Unhealthy'
  return 'Hazardous'
}

function fmtTime(iso: string, tz: string): string {
  try {
    return new Date(iso).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: tz,
    })
  } catch {
    return iso.slice(11, 16)
  }
}

/**
 * Compute a 0-100 travel score plus positive reasons and warnings
 * from the current + near-term forecast conditions.
 */
export function computeTravelScore(input: {
  temp: number
  code: number
  wind: number
  visibility: number
  humidity: number
  rainProbability: number
  uvIndex: number
  aqi: number
}): TravelIntelligence {
  const { temp, code, wind, visibility, humidity, rainProbability, uvIndex, aqi } = input
  let score = 100
  const reasons: string[] = []
  const warnings: string[] = []

  // Temperature comfort (ideal 18-26C)
  if (temp >= 18 && temp <= 26) {
    reasons.push('Pleasant temperature')
  } else if (temp >= 10 && temp < 18) {
    score -= 8
    reasons.push('Cool but comfortable')
  } else if (temp > 26 && temp <= 32) {
    score -= 10
    warnings.push('Warm conditions')
  } else if (temp < 10) {
    score -= 18
    warnings.push('Cold conditions')
  } else {
    score -= 24
    warnings.push('Extreme heat')
  }

  // Precipitation probability
  if (rainProbability <= 20) {
    reasons.push('Low rainfall')
  } else if (rainProbability <= 45) {
    score -= 10
  } else if (rainProbability <= 70) {
    score -= 22
    warnings.push('Rain likely')
  } else {
    score -= 32
    warnings.push('Heavy rain expected')
  }

  // Weather code severity
  if ([0, 1].includes(code)) {
    reasons.push('Clear skies')
  } else if ([2].includes(code)) {
    reasons.push('Mostly clear')
  } else if ([61, 63, 65, 80, 81, 82].includes(code)) {
    score -= 16
    if (!warnings.includes('Heavy rain expected')) warnings.push('Rainy weather')
  } else if ([95, 96, 99].includes(code)) {
    score -= 40
    warnings.push('Thunderstorm')
  } else if ([71, 73, 75, 77, 85, 86].includes(code)) {
    score -= 20
    warnings.push('Snowfall')
  } else if ([45, 48].includes(code)) {
    score -= 14
    warnings.push('Foggy conditions')
  }

  // Wind (km/h)
  if (wind < 20) {
    // fine, no note
  } else if (wind < 35) {
    score -= 8
  } else {
    score -= 20
    warnings.push('Strong winds')
  }

  // Visibility (meters)
  if (visibility >= 10000) {
    reasons.push('Good visibility')
  } else if (visibility >= 5000) {
    score -= 8
  } else {
    score -= 18
    warnings.push('Low visibility')
  }

  // Humidity
  if (humidity >= 30 && humidity <= 65) {
    reasons.push('Comfortable humidity')
  } else if (humidity > 80) {
    score -= 8
    warnings.push('High humidity')
  }

  // UV
  if (uvIndex >= 8) {
    score -= 6
    warnings.push('Very high UV')
  }

  // Air quality
  if (aqi <= 50) {
    reasons.push('Clean air quality')
  } else if (aqi <= 100) {
    score -= 6
  } else {
    score -= 16
    warnings.push('Poor air quality')
  }

  score = Math.max(2, Math.min(100, Math.round(score)))

  let level: TravelLevel
  let badge: string
  if (score >= 85) {
    level = 'excellent'
    badge = 'Excellent to Travel'
  } else if (score >= 68) {
    level = 'good'
    badge = 'Good to Travel'
  } else if (score >= 50) {
    level = 'fair'
    badge = 'Travel with Caution'
  } else {
    level = 'poor'
    badge = 'Consider Postponing'
  }

  return {
    score,
    level,
    badge,
    reasons: reasons.slice(0, 5),
    warnings: warnings.slice(0, 5),
  }
}

type GeoResult = {
  name: string
  country: string
  admin1?: string
  latitude: number
  longitude: number
  timezone: string
}

export async function geocodeCity(query: string): Promise<GeoResult | null> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    query,
  )}&count=1&language=en&format=json`
  const res = await fetch(url, { next: { revalidate: 0 } })
  if (!res.ok) return null
  const data = await res.json()
  const first = data?.results?.[0]
  if (!first) return null
  return {
    name: first.name,
    country: first.country ?? '',
    admin1: first.admin1,
    latitude: first.latitude,
    longitude: first.longitude,
    timezone: first.timezone ?? 'auto',
  }
}

export async function getWeatherForCity(query: string): Promise<WeatherData | null> {
  const geo = await geocodeCity(query)
  if (!geo) return null

  const { latitude: lat, longitude: lng, timezone } = geo

  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,` +
    `wind_speed_10m,wind_direction_10m,surface_pressure,is_day,visibility` +
    `&hourly=temperature_2m,precipitation_probability` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max` +
    `&timezone=auto&forecast_days=7&wind_speed_unit=kmh`

  const aqiUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}` +
    `&current=us_aqi,pm2_5,uv_index&timezone=auto`

  const [fRes, aRes] = await Promise.all([
    fetch(forecastUrl, { next: { revalidate: 0 } }),
    fetch(aqiUrl, { next: { revalidate: 0 } }).catch(() => null),
  ])

  if (!fRes.ok) return null
  const f = await fRes.json()
  const a = aRes && aRes.ok ? await aRes.json() : null

  const tz = f.timezone ?? timezone

  // Build 24h hourly from the current hour forward
  const now = Date.now()
  const hourly: HourlyPoint[] = []
  const times: string[] = f.hourly?.time ?? []
  const temps: number[] = f.hourly?.temperature_2m ?? []
  let startIdx = times.findIndex((t) => new Date(t).getTime() >= now - 3600_000)
  if (startIdx < 0) startIdx = 0
  for (let i = startIdx; i < Math.min(startIdx + 24, times.length); i++) {
    hourly.push({
      time: times[i],
      hour: new Date(times[i]).toLocaleTimeString('en-US', {
        hour: 'numeric',
        timeZone: tz,
      }),
      temp: Math.round(temps[i]),
    })
  }

  const daily: DailyPoint[] = (f.daily?.time ?? []).map((d: string, i: number) => ({
    date: d,
    label: new Date(d).toLocaleDateString('en-US', { weekday: 'short', timeZone: tz }),
    min: Math.round(f.daily.temperature_2m_min[i]),
    max: Math.round(f.daily.temperature_2m_max[i]),
    code: f.daily.weather_code[i],
    precipProb: f.daily.precipitation_probability_max?.[i] ?? 0,
  }))

  const uvIndex = Math.round((a?.current?.uv_index ?? f.daily?.uv_index_max?.[0] ?? 0) * 10) / 10
  const aqi = Math.round(a?.current?.us_aqi ?? 0)
  const pm25 = Math.round((a?.current?.pm2_5 ?? 0) * 10) / 10
  const rainProbability = f.daily?.precipitation_probability_max?.[0] ?? 0
  const visibility = f.current?.visibility ?? 10000
  const humidity = Math.round(f.current?.relative_humidity_2m ?? 0)
  const wind = Math.round(f.current?.wind_speed_10m ?? 0)
  const code = f.current?.weather_code ?? 0

  const travel = computeTravelScore({
    temp: f.current?.temperature_2m ?? 0,
    code,
    wind,
    visibility,
    humidity,
    rainProbability,
    uvIndex,
    aqi,
  })

  return {
    location: {
      name: geo.name,
      country: geo.country,
      admin: geo.admin1,
      lat,
      lng,
      timezone: tz,
    },
    current: {
      temp: Math.round(f.current?.temperature_2m ?? 0),
      feelsLike: Math.round(f.current?.apparent_temperature ?? 0),
      code,
      condition: conditionFromCode(code),
      humidity,
      wind,
      windDir: Math.round(f.current?.wind_direction_10m ?? 0),
      pressure: Math.round(f.current?.surface_pressure ?? 0),
      uvIndex,
      visibility,
      isDay: (f.current?.is_day ?? 1) === 1,
    },
    airQuality: {
      usAqi: aqi,
      category: aqiCategory(aqi),
      pm25,
    },
    sun: {
      sunrise: fmtTime(f.daily?.sunrise?.[0] ?? '', tz),
      sunset: fmtTime(f.daily?.sunset?.[0] ?? '', tz),
    },
    rainProbability,
    hourly,
    daily,
    travel,
  }
}
