export type Coords = { lat: number; lng: number }

export type HourlyPoint = { time: string; hour: string; temp: number }

export type DailyPoint = {
  date: string
  label: string
  min: number
  max: number
  code: number
  precipProb: number
}

export type TravelLevel = 'excellent' | 'good' | 'fair' | 'poor'

export type TravelIntelligence = {
  score: number
  level: TravelLevel
  badge: string
  reasons: string[]
  warnings: string[]
}

export type WeatherData = {
  location: {
    name: string
    country: string
    admin?: string
    lat: number
    lng: number
    timezone: string
  }
  current: {
    temp: number
    feelsLike: number
    code: number
    condition: string
    humidity: number
    wind: number
    windDir: number
    pressure: number
    uvIndex: number
    visibility: number
    isDay: boolean
  }
  airQuality: {
    usAqi: number
    category: string
    pm25: number
  }
  sun: {
    sunrise: string
    sunset: string
  }
  rainProbability: number
  hourly: HourlyPoint[]
  daily: DailyPoint[]
  travel: TravelIntelligence
}
