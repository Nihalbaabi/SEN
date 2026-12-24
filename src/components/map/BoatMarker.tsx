import { useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'
import type { BoatStatus } from '@/types/navigation'
import { formatCoords, formatHeading, formatSpeed } from '@/utils/formatters'

interface BoatMarkerProps {
  map: maplibregl.Map | null
  boat: BoatStatus
  visible: boolean
}

export function BoatMarker({ map, boat, visible }: BoatMarkerProps) {
  const markerRef = useRef<maplibregl.Marker | null>(null)
  const elRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!map) return

    const hasCoords = boat.latitude !== null && boat.longitude !== null
    if (!visible || !hasCoords) {
      markerRef.current?.remove()
      markerRef.current = null
      return
    }

    const heading = boat.heading_deg ?? 0
    const isOnline = boat.connection_status === 'ONLINE'
    const fillColor = isOnline ? '#0284C7' : '#64748B'
    const ringColor = isOnline ? 'rgba(14, 165, 233, 0.35)' : 'rgba(100, 116, 139, 0.35)'

    if (!elRef.current) {
      const container = document.createElement('div')
      container.className = 'naviq-boat-marker'
      container.style.cursor = 'pointer'
      elRef.current = container
    }

    elRef.current.innerHTML = `
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;">
        <div style="
          width:46px;height:46px;border-radius:9999px;
          background:${ringColor};
          border:2.5px solid #FFFFFF;
          box-shadow:0 4px 12px rgba(6,16,31,0.45);
          display:flex;align-items:center;justify-content:center;
        ">
          <div style="transform:rotate(${heading}deg);transition:transform 0.4s ease;">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-label="Boat SEN-07">
              <path d="M14 2L22 22L14 18.5L6 22L14 2Z" fill="${fillColor}" stroke="#FFFFFF" stroke-width="2.2" stroke-linejoin="round"/>
            </svg>
          </div>
        </div>
        <span style="
          margin-top:3px;
          background:#0A192F;
          color:#FFFFFF;
          font-size:10px;
          font-weight:800;
          padding:2px 6px;
          border-radius:9999px;
          border:1.5px solid #FFFFFF;
          white-space:nowrap;
          box-shadow:0 2px 6px rgba(0,0,0,0.3);
        ">${boat.name}${isOnline ? '' : ' (OFFLINE)'}</span>
      </div>
    `

    const popupHtml = `
      <div style="font-family:system-ui,sans-serif;font-size:12px;line-height:1.4;min-width:190px;color:#0F172A;">
        <div style="font-weight:800;font-size:14px;color:#0A192F;margin-bottom:4px;">
          Boat ${boat.name} ${boat.is_simulated ? '(DEMO)' : ''}
        </div>
        <div><strong>Status:</strong> ${boat.connection_status}</div>
        <div><strong>Position:</strong> ${formatCoords(boat.latitude, boat.longitude)}</div>
        <div><strong>Speed:</strong> ${isOnline ? formatSpeed(boat.speed_mps) : 'Unavailable'}</div>
        <div><strong>Heading:</strong> ${isOnline ? formatHeading(boat.heading_deg) : 'Unavailable'}</div>
        <div style="margin-top:6px;padding:4px 6px;background:#FEF3C7;border-radius:6px;font-size:10px;font-weight:700;color:#78350F;">
          DEMO DATA — Simulated GPS position
        </div>
      </div>
    `

    if (!markerRef.current) {
      markerRef.current = new maplibregl.Marker({ element: elRef.current, anchor: 'center' })
        .setLngLat([boat.longitude!, boat.latitude!])
        .setPopup(new maplibregl.Popup({ offset: 28 }).setHTML(popupHtml))
        .addTo(map)
    } else {
      markerRef.current.setLngLat([boat.longitude!, boat.latitude!])
      markerRef.current.getPopup()?.setHTML(popupHtml)
    }
  }, [map, boat, visible])

  useEffect(() => {
    return () => {
      markerRef.current?.remove()
      markerRef.current = null
    }
  }, [])

  return null
}
