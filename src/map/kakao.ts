interface LatLng {
  getLat(): number
  getLng(): number
}

interface LatLngBounds {
  extend(position: LatLng): void
  getSouthWest(): LatLng
  getNorthEast(): LatLng
}

export interface KakaoMap {
  relayout(): void
  setCenter(position: LatLng): void
  getCenter(): LatLng
  getBounds(): LatLngBounds
  getLevel(): number
  setLevel(level: number): void
  setBounds(bounds: LatLngBounds, top: number, right: number, bottom: number, left: number): void
}

export interface MapOverlay {
  setMap(map: KakaoMap | null): void
}

interface CustomOverlay extends MapOverlay {
  setPosition(position: LatLng): void
  setZIndex(index: number): void
}

export interface KakaoMaps {
  load(callback: () => void): void
  LatLng: new (latitude: number, longitude: number) => LatLng
  LatLngBounds: new () => LatLngBounds
  Map: new (container: HTMLElement, options: { center: LatLng; level: number }) => KakaoMap
  CustomOverlay: new (options: {
    map: KakaoMap
    position: LatLng
    content: HTMLElement
    clickable: boolean
    xAnchor: number
    yAnchor: number
  }) => CustomOverlay
  Polyline: new (options: {
    map: KakaoMap
    path: LatLng[]
    strokeColor: string
    strokeWeight: number
    strokeOpacity: number
    strokeStyle: 'shortdash'
  }) => MapOverlay
}

declare global {
  interface Window {
    kakao?: { maps?: KakaoMaps }
  }
}

let loadPromise: Promise<KakaoMaps> | undefined

export function loadKakaoMaps(appKey: string): Promise<KakaoMaps> {
  if (loadPromise) return loadPromise

  loadPromise = new Promise<KakaoMaps>((resolve, reject) => {
    const script = document.createElement('script')
    const url = new URL('https://dapi.kakao.com/v2/maps/sdk.js')
    url.searchParams.set('appkey', appKey)
    url.searchParams.set('autoload', 'false')
    script.src = url.href
    script.async = true

    const fail = () => {
      window.clearTimeout(timeout)
      script.remove()
      reject(new Error('카카오맵을 불러오지 못했어요.'))
    }
    const timeout = window.setTimeout(fail, 10_000)

    script.onerror = fail
    script.onload = () => {
      const maps = window.kakao?.maps
      if (!maps) {
        fail()
        return
      }
      maps.load(() => {
        window.clearTimeout(timeout)
        if (typeof maps.Map !== 'function') {
          fail()
          return
        }
        resolve(maps)
      })
    }

    document.head.append(script)
  }).catch((error: unknown) => {
    loadPromise = undefined
    throw error
  })

  return loadPromise
}
