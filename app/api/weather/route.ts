import { NextResponse } from 'next/server'
import { getWeatherForCity } from '@/lib/weather'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const city = searchParams.get('city')?.trim()

  if (!city) {
    return NextResponse.json({ error: 'Missing city parameter' }, { status: 400 })
  }

  try {
    const data = await getWeatherForCity(city)
    if (!data) {
      return NextResponse.json(
        { error: `No results found for "${city}". Try another city.` },
        { status: 404 },
      )
    }
    return NextResponse.json(data)
  } catch (err) {
    console.log('[v0] weather route error:', err)
    return NextResponse.json(
      { error: 'Failed to fetch weather data. Please try again.' },
      { status: 500 },
    )
  }
}
