import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  ExternalLink,
  Footprints,
  LocateFixed,
  Navigation,
  Search,
  Star,
  TrainFront,
  Car,
} from 'lucide-react';
import { TRANSIT_HUB_PRESETS } from '../data/koreanCuisineCatalog';
import type {
  KoreanPlace,
  LatLngLiteral,
  RouteGuidanceResult,
  RouteStepGuidance,
} from '../types/gastronomy';

type TravelModeType = 'TRANSIT' | 'WALKING' | 'DRIVING';
type ComputeRoutesPromise = ReturnType<typeof google.maps.routes.Route.computeRoutes>;

interface RouteLayerProps {
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  travelMode: TravelModeType;
  enabled: boolean;
  onResult: (result: RouteGuidanceResult | null, loading: boolean, error: string | null) => void;
}

function formatDistance(meters?: number | null): string {
  if (!meters || meters <= 0) return '';
  if (meters < 1000) return `${Math.round(meters)} 公尺`;
  return `${(meters / 1000).toFixed(1)} 公里`;
}

function formatDuration(millis?: number | null): string {
  if (!millis || millis <= 0) return '';
  const mins = Math.max(1, Math.round(millis / 60000));
  if (mins < 60) return `約 ${mins} 分鐘`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `約 ${hrs} 小時 ${rem} 分` : `約 ${hrs} 小時`;
}

function RouteGuidanceLayer({
  originLat,
  originLng,
  destLat,
  destLng,
  travelMode,
  enabled,
  onResult,
}: RouteLayerProps) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ComputeRoutesPromise;
  } | null>(null);
  const onResultRef = useRef(onResult);

  useEffect(() => {
    onResultRef.current = onResult;
  });

  useEffect(() => {
    if (!enabled) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onResultRef.current(null, false, null);
      return;
    }

    if (!routesLib || !map) {
      return;
    }

    const requestKey = `${originLat.toFixed(5)},${originLng.toFixed(5)}->${destLat.toFixed(5)},${destLng.toFixed(5)}:${travelMode}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    const reusesInFlight = inFlightRef.current?.key === requestKey;
    let activePromise: ComputeRoutesPromise;

    if (reusesInFlight && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destLat, lng: destLng },
        travelMode,
        language: 'zh-TW',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onResultRef.current(null, true, null);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;

        if (!routes || routes.length === 0) {
          onResultRef.current(
            null,
            false,
            '此交通模式暫無回傳路徑，建議切換「大眾運輸」或點擊下方開啟 Google 地圖外部導航。',
          );
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#C83228',
            strokeOpacity: 0.92,
            strokeWeight: 5,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 60);
        }

        const steps: RouteStepGuidance[] = [];
        const firstLeg = primaryRoute.legs?.[0];
        if (firstLeg?.steps) {
          for (const step of firstLeg.steps) {
            const rawStep = step as unknown as {
              instructions?: string;
              navigationInstruction?: { instructions?: string };
              distanceMeters?: number;
              durationMillis?: number;
              localizedValues?: {
                distance?: string;
                staticDuration?: string;
              };
              transitDetails?: {
                transitLine?: { nameShort?: string; name?: string };
                headsign?: string;
                stopDetails?: {
                  departureStop?: { name?: string };
                  arrivalStop?: { name?: string };
                };
                stopCount?: number;
              };
            };
            const instruction =
              rawStep.instructions ||
              rawStep.navigationInstruction?.instructions ||
              '依路線指引前進';
            const transit = rawStep.transitDetails;
            steps.push({
              instruction,
              distanceText:
                rawStep.localizedValues?.distance ||
                formatDistance(rawStep.distanceMeters),
              durationText:
                rawStep.localizedValues?.staticDuration ||
                formatDuration(rawStep.durationMillis),
              transitLine:
                transit?.transitLine?.nameShort || transit?.transitLine?.name,
              transitHeadsign: transit?.headsign,
              departureStop: transit?.stopDetails?.departureStop?.name,
              arrivalStop: transit?.stopDetails?.arrivalStop?.name,
              numStops: transit?.stopCount,
            });
          }
        }

        onResultRef.current(
          {
            distanceMeters: primaryRoute.distanceMeters ?? 0,
            durationMillis: primaryRoute.durationMillis ?? 0,
            travelMode,
            steps,
          },
          false,
          null,
        );
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        console.error('Route computation error:', err);
        onResultRef.current(
          null,
          false,
          '韓國境內部分路段受當地圖資限制，建議切換「大眾運輸」或直接開啟 Google 地圖進行即時導航。',
        );
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originLat, originLng, destLat, destLng, travelMode, enabled]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function MapCameraSync({
  centerLat,
  centerLng,
  zoom,
  hasActiveRoute,
}: {
  centerLat: number;
  centerLng: number;
  zoom: number;
  hasActiveRoute: boolean;
}) {
  const map = useMap();
  const prevKeyRef = useRef<string>('');

  useEffect(() => {
    if (!map || hasActiveRoute) return;
    const key = `${centerLat.toFixed(4)},${centerLng.toFixed(4)},${zoom}`;
    if (prevKeyRef.current === key) return;
    prevKeyRef.current = key;
    map.panTo({ lat: centerLat, lng: centerLng });
    map.setZoom(zoom);
  }, [map, centerLat, centerLng, zoom, hasActiveRoute]);

  return null;
}

interface KoreaFoodMapProps {
  center: LatLngLiteral;
  places: KoreanPlace[];
  selectedPlace: KoreanPlace | null;
  onSelectPlace: (place: KoreanPlace) => void;
  communityStatsByPlace: Record<string, { avg: number; count: number }>;
}

export const KoreaFoodMap: React.FC<KoreaFoodMapProps> = ({
  center,
  places,
  selectedPlace,
  onSelectPlace,
  communityStatsByPlace,
}) => {
  const placesLib = useMapsLibrary('places');
  const [infoPlaceId, setInfoPlaceId] = useState<string | null>(null);
  const markerInstancesRef = useRef<Record<string, google.maps.marker.AdvancedMarkerElement | null>>({});
  const [activeAnchor, setActiveAnchor] = useState<google.maps.marker.AdvancedMarkerElement | null>(null);

  // Route Guidance State
  const [originLabel, setOriginLabel] = useState<string>(TRANSIT_HUB_PRESETS[0].label);
  const [originLocation, setOriginLocation] = useState<LatLngLiteral>(TRANSIT_HUB_PRESETS[0].location);
  const [travelMode, setTravelMode] = useState<TravelModeType>('TRANSIT');
  const [routeEnabled, setRouteEnabled] = useState(false);
  const [routeResult, setRouteResult] = useState<RouteGuidanceResult | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Origin Autocomplete State
  const [originQuery, setOriginQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Array<{ placeId: string; text: string; mainText: string }>>([]);
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);

  // Debounced AutocompleteSuggestion
  useEffect(() => {
    const trimmed = originQuery.trim();
    if (!placesLib || trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        const { suggestions: raw } =
          await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: trimmed,
            sessionToken: sessionTokenRef.current,
            includedRegionCodes: ['kr'],
            language: 'zh-TW',
          });
        if (cancelled) return;
        const parsed = (raw ?? [])
          .filter((s) => s.placePrediction?.placeId)
          .slice(0, 5)
          .map((s) => ({
            placeId: s.placePrediction!.placeId,
            text: s.placePrediction!.text.text,
            mainText: s.placePrediction!.mainText?.text || s.placePrediction!.text.text,
          }));
        setSuggestions(parsed);
      } catch (err) {
        if (!cancelled) {
          console.error('Autocomplete error:', err);
          setSuggestions([]);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, originQuery]);

  const handleSelectAutocompleteOrigin = async (item: { placeId: string; text: string; mainText: string }) => {
    if (!placesLib) return;
    try {
      const place = new placesLib.Place({ id: item.placeId });
      await place.fetchFields({ fields: ['location', 'displayName'] });
      sessionTokenRef.current = null;
      if (place.location) {
        setOriginLocation({ lat: place.location.lat(), lng: place.location.lng() });
        setOriginLabel(place.displayName || item.mainText);
        setOriginQuery('');
        setSuggestions([]);
        setGpsError(null);
        if (selectedPlace) setRouteEnabled(true);
      }
    } catch (err) {
      console.error('Origin fetchFields error:', err);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGpsError('此瀏覽器不支援定位功能');
      return;
    }
    setLocatingGps(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOriginLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setOriginLabel('我的目前位置 (GPS)');
        setLocatingGps(false);
        if (selectedPlace) setRouteEnabled(true);
      },
      () => {
        setLocatingGps(false);
        setGpsError('無法取得定位權限，請改選地鐵站或輸入出發地');
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const handleRouteResult = useCallback(
    (result: RouteGuidanceResult | null, loading: boolean, err: string | null) => {
      setRouteResult(result);
      setRouteLoading(loading);
      setRouteError(err);
    },
    [],
  );

  const infoPlace = places.find((p) => p.id === infoPlaceId) || null;
  const mapFocusCenter = selectedPlace ? selectedPlace.location : center;
  const mapZoom = selectedPlace ? 15 : 13;

  const googleMapsDirUrl = selectedPlace
    ? `https://www.google.com/maps/dir/?api=1&origin=${originLocation.lat},${originLocation.lng}&destination=${encodeURIComponent(selectedPlace.displayName)}&destination_place_id=${encodeURIComponent(selectedPlace.id)}&travelmode=${travelMode.toLowerCase()}`
    : '#';

  return (
    <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Interactive Google Map Canvas */}
        <div className="lg:col-span-8 relative h-[440px] lg:h-[620px] w-full bg-zinc-100">
          <GoogleMap
            defaultCenter={center}
            defaultZoom={13}
            mapId="DEMO_MAP_ID"
            gestureHandling="greedy"
            disableDefaultUI={false}
            mapTypeControl={false}
            streetViewControl={true}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            className="w-full h-full"
          >
            <MapCameraSync
              centerLat={mapFocusCenter.lat}
              centerLng={mapFocusCenter.lng}
              zoom={mapZoom}
              hasActiveRoute={routeEnabled && Boolean(selectedPlace)}
            />

            {routeEnabled && selectedPlace && (
              <AdvancedMarker position={originLocation} title={`出發地：${originLabel}`}>
                <Pin background="#18181B" borderColor="#FFFFFF" glyphColor="#FFFFFF" scale={1.05}>
                  <span className="text-[11px] font-bold">起</span>
                </Pin>
              </AdvancedMarker>
            )}

            {places.map((place, idx) => {
              const isSelected = selectedPlace?.id === place.id;
              return (
                <AdvancedMarker
                  key={place.id}
                  ref={(el) => {
                    markerInstancesRef.current[place.id] = el;
                  }}
                  position={place.location}
                  title={place.displayName}
                  zIndex={isSelected ? 50 : 10}
                  onClick={() => {
                    onSelectPlace(place);
                    setInfoPlaceId(place.id);
                    setActiveAnchor(markerInstancesRef.current[place.id] ?? null);
                  }}
                >
                  <Pin
                    background={isSelected ? '#C83228' : '#27272A'}
                    borderColor={isSelected ? '#7F1D1D' : '#18181B'}
                    glyphColor="#FFFFFF"
                    scale={isSelected ? 1.25 : 1.0}
                  >
                    <span className="text-[11px] font-semibold tabular-nums">{idx + 1}</span>
                  </Pin>
                </AdvancedMarker>
              );
            })}

            {infoPlace && activeAnchor && (
              <InfoWindow
                anchor={activeAnchor}
                maxWidth={270}
                onCloseClick={() => setInfoPlaceId(null)}
              >
                <div className="p-1 text-zinc-900">
                  <p className="text-sm font-semibold leading-snug mb-1">
                    {infoPlace.displayName}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-zinc-600 mb-2 tabular-nums">
                    {infoPlace.rating !== null && (
                      <span className="inline-flex items-center gap-1 font-medium text-zinc-900">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        {infoPlace.rating.toFixed(1)}
                      </span>
                    )}
                    {communityStatsByPlace[infoPlace.id] && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#C83228] font-medium">
                          食客評分 {communityStatsByPlace[infoPlace.id].avg.toFixed(1)}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 line-clamp-2 mb-2.5">
                    {infoPlace.formattedAddress}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setRouteEnabled(true);
                      setInfoPlaceId(null);
                    }}
                    className="w-full py-1.5 px-3 text-xs font-medium bg-[#C83228] text-white rounded-md hover:bg-[#A8271F] transition-colors"
                  >
                    規劃前往此餐廳路線
                  </button>
                </div>
              </InfoWindow>
            )}

            {selectedPlace && (
              <RouteGuidanceLayer
                originLat={originLocation.lat}
                originLng={originLocation.lng}
                destLat={selectedPlace.location.lat}
                destLng={selectedPlace.location.lng}
                travelMode={travelMode}
                enabled={routeEnabled}
                onResult={handleRouteResult}
              />
            )}
          </GoogleMap>
        </div>

        {/* Detailed Route & Transit Guidance Sidebar */}
        <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-zinc-200 flex flex-col bg-white max-h-[620px]">
          <div className="p-5 border-b border-zinc-200">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-base font-semibold text-zinc-900">地圖路線指引</h3>
              {selectedPlace && (
                <button
                  type="button"
                  onClick={() => setRouteEnabled((v) => !v)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    routeEnabled
                      ? 'bg-zinc-900 text-white hover:bg-zinc-800'
                      : 'bg-[#C83228] text-white hover:bg-[#A8271F]'
                  }`}
                >
                  {routeEnabled ? '隱藏路線' : '立即規劃路線'}
                </button>
              )}
            </div>

            {/* Origin Selection */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <span>目前出發地：{originLabel}</span>
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  disabled={locatingGps}
                  className="inline-flex items-center gap-1 text-zinc-800 hover:text-[#C83228] font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  {locatingGps ? '定位中...' : '目前位置'}
                </button>
              </div>
              {gpsError && <p className="text-xs text-amber-700">{gpsError}</p>}

              {/* Quick Transit Hub Presets */}
              <div className="flex flex-wrap gap-1.5">
                {TRANSIT_HUB_PRESETS.map((hub) => {
                  const active = originLabel === hub.label;
                  return (
                    <button
                      key={hub.id}
                      type="button"
                      onClick={() => {
                        setOriginLocation(hub.location);
                        setOriginLabel(hub.label);
                        setGpsError(null);
                        if (selectedPlace) setRouteEnabled(true);
                      }}
                      className={`px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-zinc-900 text-white border-zinc-900'
                          : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      {hub.label}
                    </button>
                  );
                })}
              </div>

              {/* Autocomplete Origin Input */}
              <div className="relative">
                <div className="relative flex items-center">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 pointer-events-none" />
                  <input
                    type="text"
                    value={originQuery}
                    onChange={(e) => setOriginQuery(e.target.value)}
                    placeholder="搜尋韓國出發地或飯店名稱..."
                    className="w-full pl-8 pr-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
                  />
                </div>
                {suggestions.length > 0 && (
                  <ul className="absolute z-30 left-0 right-0 mt-1 bg-white border border-zinc-200 rounded-lg shadow-lg divide-y divide-zinc-100 max-h-48 overflow-y-auto">
                    {suggestions.map((item) => (
                      <li key={item.placeId}>
                        <button
                          type="button"
                          onClick={() => void handleSelectAutocompleteOrigin(item)}
                          className="w-full text-left px-3 py-2 text-xs text-zinc-700 hover:bg-zinc-50 transition-colors"
                        >
                          {item.text}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Travel Mode Segmented Control */}
              <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-lg">
                {(
                  [
                    { id: 'TRANSIT', label: '地鐵公車', Icon: TrainFront },
                    { id: 'WALKING', label: '步行散步', Icon: Footprints },
                    { id: 'DRIVING', label: '計程車', Icon: Car },
                  ] as const
                ).map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setTravelMode(id);
                      if (selectedPlace) setRouteEnabled(true);
                    }}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      travelMode === id
                        ? 'bg-white text-zinc-900 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Route Steps & Destination Info */}
          <div className="flex-1 overflow-y-auto p-5">
            {!selectedPlace ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-8">
                <Navigation className="w-7 h-7 text-zinc-300 mb-3" />
                <p className="text-sm font-medium text-zinc-800 mb-1">尚未選擇目的地餐廳</p>
                <p className="text-xs text-zinc-500 max-w-[24ch] leading-relaxed">
                  點擊地圖標記或下方餐廳列表，即可查看交通耗時、轉乘站點與詳細步行指引。
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="pb-3 border-b border-zinc-100">
                  <p className="text-xs text-zinc-500 mb-1">目的地餐廳</p>
                  <p className="text-sm font-semibold text-zinc-900">{selectedPlace.displayName}</p>
                  <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">
                    {selectedPlace.formattedAddress}
                  </p>
                </div>

                {!routeEnabled ? (
                  <div className="py-4 text-xs text-zinc-600 leading-relaxed space-y-3">
                    <p>
                      出發地已設為 <strong className="text-zinc-900">{originLabel}</strong>。點擊上方「立即規劃路線」即可於地圖上繪製路線與步驟。
                    </p>
                    <button
                      type="button"
                      onClick={() => setRouteEnabled(true)}
                      className="w-full py-2 px-4 text-xs font-medium bg-[#C83228] text-white rounded-lg hover:bg-[#A8271F] transition-colors"
                    >
                      顯示前往路線與步行指引
                    </button>
                  </div>
                ) : routeLoading ? (
                  <div className="py-6 text-xs text-zinc-500 text-center">
                    正在計算最佳路線與地鐵轉乘指引...
                  </div>
                ) : routeError ? (
                  <div className="p-3.5 bg-zinc-50 border border-zinc-200 rounded-lg space-y-2.5">
                    <p className="text-xs text-zinc-700 leading-relaxed">{routeError}</p>
                    <a
                      href={googleMapsDirUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C83228] hover:underline"
                    >
                      <span>開啟 Google Maps 導航</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ) : routeResult ? (
                  <div className="space-y-4">
                    <div className="flex items-baseline justify-between bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-3">
                      <div>
                        <span className="text-xs text-zinc-500 block">預估時間</span>
                        <span className="text-base font-semibold text-zinc-900 tabular-nums">
                          {formatDuration(routeResult.durationMillis) || '—'}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-zinc-500 block">總距離</span>
                        <span className="text-sm font-medium text-zinc-700 font-mono tabular-nums">
                          {formatDistance(routeResult.distanceMeters) || '—'}
                        </span>
                      </div>
                    </div>

                    {routeResult.steps.length > 0 ? (
                      <ol className="space-y-3">
                        {routeResult.steps.map((step, i) => (
                          <li
                            key={i}
                            className="flex gap-3 text-xs pb-3 border-b border-zinc-100 last:border-b-0"
                          >
                            <span className="w-5 h-5 rounded-full bg-zinc-100 text-zinc-700 font-mono text-[11px] flex items-center justify-center shrink-0 tabular-nums">
                              {i + 1}
                            </span>
                            <div className="space-y-1 min-w-0">
                              <p className="text-zinc-800 leading-relaxed">
                                {step.instruction}
                              </p>
                              {step.transitLine && (
                                <p className="text-[11px] font-medium text-[#C83228]">
                                  搭乘 {step.transitLine}
                                  {step.transitHeadsign ? `（往 ${step.transitHeadsign}）` : ''}
                                  {step.numStops ? ` · ${step.numStops} 站` : ''}
                                </p>
                              )}
                              {step.departureStop && step.arrivalStop && (
                                <p className="text-[11px] text-zinc-500">
                                  {step.departureStop} → {step.arrivalStop}
                                </p>
                              )}
                              {(step.distanceText || step.durationText) && (
                                <p className="text-[11px] text-zinc-400 tabular-nums">
                                  {[step.distanceText, step.durationText].filter(Boolean).join(' · ')}
                                </p>
                              )}
                            </div>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="text-xs text-zinc-500">
                        已於地圖繪製路線，總距離約 {formatDistance(routeResult.distanceMeters)}。
                      </p>
                    )}

                    <a
                      href={googleMapsDirUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 hover:text-[#C83228] transition-colors"
                    >
                      <span>在 Google 地圖 App 開啟即時語音導航</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
