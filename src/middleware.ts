import { HttpTypes } from "@medusajs/types"
import { NextRequest, NextResponse } from "next/server"

const BACKEND_URL = process.env.MEDUSA_BACKEND_URL
const PUBLISHABLE_API_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
const DEFAULT_REGION = process.env.NEXT_PUBLIC_DEFAULT_REGION || "us"

const regionMapCache = {
  regionMap: new Map<string, HttpTypes.StoreRegion>(),
  regionMapUpdated: Date.now(),
}

async function getRegionMap(cacheId: string) {
  const { regionMap, regionMapUpdated } = regionMapCache

  if (!BACKEND_URL) {
    console.error(
      "⚠️  Middleware.ts: MEDUSA_BACKEND_URL is not set. Please set it in your .env file."
    )
    // Return empty map if no backend URL is configured
    return new Map<string, HttpTypes.StoreRegion>()
  }

  if (
    !regionMap.keys().next().value ||
    regionMapUpdated < Date.now() - 3600 * 1000
  ) {
    // Fetch regions from Medusa. We can't use the JS client here because middleware is running on Edge and the client needs a Node environment.
    // Validate that the backend URL includes a protocol (http/https) to avoid ambiguous fetch failures.
    if (!/^https?:\/\//.test(BACKEND_URL)) {
      console.error(
        "⚠️  Middleware.ts: MEDUSA_BACKEND_URL must include the protocol (http:// or https://)."
      )
      return new Map<string, HttpTypes.StoreRegion>()
    }

    let regions: HttpTypes.StoreRegion[] = []
    let timeoutId: NodeJS.Timeout | null = null

    try {
      // Create AbortController for timeout (more compatible than AbortSignal.timeout)
      const controller = new AbortController()
      timeoutId = setTimeout(() => controller.abort(), 5000) // 5 second timeout

      const res = await fetch(`${BACKEND_URL}/store/regions`, {
        headers: {
          // Use an empty string if the publishable key is not set to avoid undefined header values
          "x-publishable-api-key": PUBLISHABLE_API_KEY ?? "",
        },
        next: {
          revalidate: 3600,
          tags: [`regions-${cacheId}`],
        },
        cache: "force-cache",
        signal: controller.signal,
      })

      if (timeoutId) clearTimeout(timeoutId)

      const json = (await res.json().catch(() => null)) as any

      if (!res.ok) {
        console.error(
          `⚠️  Middleware.ts: Failed to fetch regions. Status ${res.status} ${res.statusText}. ${json?.message ?? ""}`
        )
        // Return cached map if available, otherwise empty
        return regionMap.size > 0 ? regionMap : new Map<string, HttpTypes.StoreRegion>()
      }

      regions = json?.regions ?? []
    } catch (err) {
      // Clear timeout if fetch completed before timeout
      if (timeoutId) clearTimeout(timeoutId)
      
      // Log error but don't throw - allow the app to continue with cached or empty regions
      const errorMessage = err instanceof Error ? err.message : String(err)
      const isTimeout = err instanceof Error && err.name === "AbortError"
      
      if (isTimeout) {
        console.error(
          `⚠️  Middleware.ts: Connection to Medusa backend at ${BACKEND_URL} timed out (5s)`
        )
      } else {
        console.error(
          `⚠️  Middleware.ts: Cannot connect to Medusa backend at ${BACKEND_URL}/store/regions`
        )
        console.error(
          `   Error: ${errorMessage}`
        )
      }
      console.error(
        `   💡 Make sure your Medusa backend is running. Start it with: cd ../my-medusa-store && npm run dev`
      )
      
      // Return cached map if available, otherwise empty map
      // This allows the app to continue working even if backend is temporarily unavailable
      if (regionMap.size > 0) {
        console.warn("   Using cached region map")
        return regionMap
      }
      
      return new Map<string, HttpTypes.StoreRegion>()
    }

    if (!regions?.length) {
      console.warn(
        "⚠️  Middleware.ts: No regions found. Please set up regions in your Medusa Admin."
      )
      // Return cached map if available
      return regionMap.size > 0 ? regionMap : new Map<string, HttpTypes.StoreRegion>()
    }

    // Create a map of country codes to regions.
    regions.forEach((region: HttpTypes.StoreRegion) => {
      region.countries?.forEach((c) => {
        regionMapCache.regionMap.set(c.iso_2 ?? "", region)
      })
    })

    regionMapCache.regionMapUpdated = Date.now()
  }

  return regionMapCache.regionMap
}

/**
 * Fetches regions from Medusa and sets the region cookie.
 * @param request
 * @param response
 */
async function getCountryCode(
  request: NextRequest,
  regionMap: Map<string, HttpTypes.StoreRegion | number>
) {
  try {
    let countryCode

    const vercelCountryCode = request.headers
      .get("x-vercel-ip-country")
      ?.toLowerCase()

    const urlCountryCode = request.nextUrl.pathname.split("/")[1]?.toLowerCase()

    if (urlCountryCode && regionMap.has(urlCountryCode)) {
      countryCode = urlCountryCode
    } else if (vercelCountryCode && regionMap.has(vercelCountryCode)) {
      countryCode = vercelCountryCode
    } else if (regionMap.has(DEFAULT_REGION)) {
      countryCode = DEFAULT_REGION
    } else if (regionMap.keys().next().value) {
      countryCode = regionMap.keys().next().value
    }

    return countryCode
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.error(
        "Middleware.ts: Error getting the country code. Did you set up regions in your Medusa Admin and define a MEDUSA_BACKEND_URL environment variable? Note that the variable is no longer named NEXT_PUBLIC_MEDUSA_BACKEND_URL."
      )
    }
  }
}

/**
 * Middleware to handle region selection and onboarding status.
 */
export async function middleware(request: NextRequest) {
  let redirectUrl = request.nextUrl.href

  let response = NextResponse.redirect(redirectUrl, 307)

  let cacheIdCookie = request.cookies.get("_medusa_cache_id")

  let cacheId = cacheIdCookie?.value || crypto.randomUUID()

  // Try to get region map, but don't fail if backend is unavailable
  let regionMap: Map<string, HttpTypes.StoreRegion> | null = null
  try {
    regionMap = await getRegionMap(cacheId)
  } catch (err) {
    console.error("Error in getRegionMap:", err)
    regionMap = new Map<string, HttpTypes.StoreRegion>()
  }

  const countryCode = regionMap && regionMap.size > 0 && (await getCountryCode(request, regionMap))

  const urlHasCountryCode =
    countryCode && request.nextUrl.pathname.split("/")[1].includes(countryCode)

  // if one of the country codes is in the url and the cache id is set, return next
  if (urlHasCountryCode && cacheIdCookie) {
    return NextResponse.next()
  }

  // if one of the country codes is in the url and the cache id is not set, set the cache id and redirect
  if (urlHasCountryCode && !cacheIdCookie) {
    response.cookies.set("_medusa_cache_id", cacheId, {
      maxAge: 60 * 60 * 24,
    })

    return response
  }

  // check if the url is a static asset
  if (request.nextUrl.pathname.includes(".")) {
    return NextResponse.next()
  }

  const redirectPath =
    request.nextUrl.pathname === "/" ? "" : request.nextUrl.pathname

  const queryString = request.nextUrl.search ? request.nextUrl.search : ""

  // If no country code is set, we redirect to the relevant region.
  if (!urlHasCountryCode && countryCode) {
    redirectUrl = `${request.nextUrl.origin}/${countryCode}${redirectPath}${queryString}`
    response = NextResponse.redirect(`${redirectUrl}`, 307)
  } else if (!urlHasCountryCode && !countryCode) {
    // Handle case where no valid country code exists (empty regions)
    // If backend is not available, use a default fallback
    if (!BACKEND_URL || regionMap?.size === 0) {
      // Use default region or allow access without region code
      const fallbackRegion = DEFAULT_REGION || "us"
      redirectUrl = `${request.nextUrl.origin}/${fallbackRegion}${redirectPath}${queryString}`
      response = NextResponse.redirect(`${redirectUrl}`, 307)
      response.cookies.set("_medusa_cache_id", cacheId, {
        maxAge: 60 * 60 * 24,
      })
      return response
    }
    
    // If backend is available but no regions, show error
    return new NextResponse(
      "No valid regions configured. Please set up regions with countries in your Medusa Admin.",
      { status: 500 }
    )
  }

  return response
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|images|assets|png|svg|jpg|jpeg|gif|webp).*)",
  ],
}
