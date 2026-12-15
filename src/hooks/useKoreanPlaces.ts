import { useCallback, useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { inferCategoryFromPlace } from '../data/koreanCuisineCatalog';
import type { KoreanCategoryKey, KoreanPlace, PlaceReviewSnippet } from '../types/gastronomy';

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('429') ||
    msg.includes('Quota')
  );
}

function mapPlaceInstance(
  p: google.maps.places.Place,
  activeCategory: KoreanCategoryKey,
): KoreanPlace | null {
  if (!p.id || !p.location) return null;
  const lat = p.location.lat();
  const lng = p.location.lng();
  const displayName = p.displayName ?? '韓國餐廳';
  const primaryType = p.primaryTypeDisplayName ?? '韓國料理';

  const photoUrls: string[] = [];
  if (p.photos && p.photos.length > 0) {
    for (let i = 0; i < Math.min(4, p.photos.length); i++) {
      try {
        const uri = p.photos[i].getURI({ maxWidth: 800, maxHeight: 600 });
        if (uri) photoUrls.push(uri);
      } catch {
        // Ignore single photo URI failure
      }
    }
  }

  let isOpenNow: boolean | null = null;
  const weekdayDescriptions: string[] = p.regularOpeningHours?.weekdayDescriptions ?? [];
  if (p.regularOpeningHours?.periods && p.regularOpeningHours.periods.length > 0) {
    // Opening hours presence available; exact open state fetched via isOpen() if needed
    isOpenNow = null;
  }

  const googleReviews: PlaceReviewSnippet[] = (p.reviews ?? []).slice(0, 4).map((r) => ({
    authorName: r.authorAttribution?.displayName ?? 'Google 用戶',
    rating: r.rating ?? 5,
    text: r.text ?? '',
    relativePublishTimeDescription: r.relativePublishTimeDescription ?? '',
  }));

  return {
    id: p.id,
    displayName,
    formattedAddress: p.formattedAddress ?? '',
    location: { lat, lng },
    rating: typeof p.rating === 'number' ? p.rating : null,
    userRatingCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : null,
    primaryTypeDisplayName: primaryType,
    isOpenNow,
    weekdayDescriptions,
    photoUrls,
    editorialSummary: p.editorialSummary ?? undefined,
    nationalPhoneNumber: p.nationalPhoneNumber ?? undefined,
    googleMapsURI: p.googleMapsURI ?? undefined,
    websiteURI: p.websiteURI ?? undefined,
    googleReviews,
    matchedCategory: inferCategoryFromPlace(displayName, primaryType, activeCategory),
  };
}

export function useKoreanPlaces(params: {
  districtId: string;
  centerLat: number;
  centerLng: number;
  searchAnchor: string;
  category: KoreanCategoryKey;
  queryKeyword: string;
  customSearch: string;
}) {
  const placesLib = useMapsLibrary('places');
  const [places, setPlaces] = useState<KoreanPlace[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: Promise<{ places: google.maps.places.Place[] }>;
  } | null>(null);
  const detailsCacheRef = useRef<Record<string, Partial<KoreanPlace>>>({});

  const {
    districtId,
    centerLat,
    centerLng,
    searchAnchor,
    category,
    queryKeyword,
    customSearch,
  } = params;

  const trimmedCustom = customSearch.trim();
  const requestKey = `${districtId}|${category}|${trimmedCustom}`;

  useEffect(() => {
    if (!placesLib) return;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    const textQuery = trimmedCustom
      ? `${trimmedCustom} ${searchAnchor}`
      : `${queryKeyword} in ${searchAnchor}`;

    const reusesInFlight = inFlightRef.current?.key === requestKey;
    let activePromise: Promise<{ places: google.maps.places.Place[] }>;

    if (reusesInFlight && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      const request: google.maps.places.SearchByTextRequest = {
        textQuery,
        fields: [
          'id',
          'displayName',
          'formattedAddress',
          'location',
          'rating',
          'userRatingCount',
          'primaryTypeDisplayName',
          'regularOpeningHours',
          'photos',
          'googleMapsURI',
        ],
        includedType: 'restaurant',
        useStrictTypeFiltering: false,
        locationBias: {
          center: { lat: centerLat, lng: centerLng },
          radius: 4500,
        },
        language: 'zh-TW',
        region: 'kr',
        maxResultCount: 12,
      };

      activePromise = placesLib.Place.searchByText(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    setLoading(true);
    setError(null);

    activePromise
      .then(({ places: rawPlaces }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        const mapped = (rawPlaces ?? [])
          .map((p) => mapPlaceInstance(p, category))
          .filter((p): p is KoreanPlace => p !== null);
        setPlaces(mapped);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        setLoading(false);
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        console.error('Places search error:', err);
        setError('目前無法載入 Google 餐廳資料，請稍後再試或檢查網路連線。');
      });

    return () => {
      cancelled = true;
    };
  }, [
    placesLib,
    requestKey,
    districtId,
    centerLat,
    centerLng,
    searchAnchor,
    category,
    queryKeyword,
    trimmedCustom,
  ]);

  const retry = useCallback(() => {
    lastFetchedKeyRef.current = null;
    setError(null);
    setPlaces((prev) => [...prev]);
  }, []);

  const fetchRichPlaceDetails = useCallback(
    async (placeId: string): Promise<Partial<KoreanPlace> | null> => {
      if (!placesLib || !placeId) return null;
      if (detailsCacheRef.current[placeId]) {
        return detailsCacheRef.current[placeId];
      }
      try {
        const place = new placesLib.Place({ id: placeId });
        await place.fetchFields({
          fields: [
            'editorialSummary',
            'reviews',
            'nationalPhoneNumber',
            'websiteURI',
            'regularOpeningHours',
            'photos',
          ],
        });

        let openNowValue: boolean | null = null;
        try {
          const openRes = await place.isOpen();
          if (typeof openRes === 'boolean') openNowValue = openRes;
        } catch {
          // isOpen may return undefined if hours are missing
        }

        const extraPhotos: string[] = [];
        if (place.photos && place.photos.length > 0) {
          for (let i = 0; i < Math.min(5, place.photos.length); i++) {
            try {
              const uri = place.photos[i].getURI({ maxWidth: 900, maxHeight: 650 });
              if (uri) extraPhotos.push(uri);
            } catch {
              // ignore
            }
          }
        }

        const googleReviews: PlaceReviewSnippet[] = (place.reviews ?? []).slice(0, 5).map((r) => ({
          authorName: r.authorAttribution?.displayName ?? 'Google 用戶',
          rating: r.rating ?? 5,
          text: r.text ?? '',
          relativePublishTimeDescription: r.relativePublishTimeDescription ?? '',
        }));

        const rich: Partial<KoreanPlace> = {
          editorialSummary: place.editorialSummary ?? undefined,
          nationalPhoneNumber: place.nationalPhoneNumber ?? undefined,
          websiteURI: place.websiteURI ?? undefined,
          weekdayDescriptions: place.regularOpeningHours?.weekdayDescriptions ?? [],
          isOpenNow: openNowValue,
          ...(extraPhotos.length > 0 ? { photoUrls: extraPhotos } : {}),
          googleReviews,
        };
        detailsCacheRef.current[placeId] = rich;
        setPlaces((prev) =>
          prev.map((item) => (item.id === placeId ? { ...item, ...rich } : item)),
        );
        return rich;
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        console.error('fetchFields error:', err);
        return null;
      }
    },
    [placesLib],
  );

  return {
    places,
    loading,
    error,
    retry,
    fetchRichPlaceDetails,
  };
}
