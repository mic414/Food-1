export interface LatLngLiteral {
  lat: number;
  lng: number;
}

export type KoreanCategoryKey =
  | 'all'
  | 'bbq'
  | 'samgyetang'
  | 'gejang'
  | 'chicken'
  | 'market'
  | 'noodles';

export interface DistrictPreset {
  id: string;
  name: string;
  koreanName: string;
  city: '首爾' | '釜山';
  center: LatLngLiteral;
  searchAnchor: string;
  summary: string;
}

export interface TransitHubPreset {
  id: string;
  label: string;
  koreanLabel: string;
  location: LatLngLiteral;
}

export interface DishSpecialty {
  id: string;
  category: Exclude<KoreanCategoryKey, 'all'>;
  name: string;
  koreanName: string;
  priceRangeKrw: string;
  spiceLevel: '不辣' | '微辣' | '中辣' | '大辣';
  description: string;
  pairingTip: string;
  image?: string;
}

export interface PlaceReviewSnippet {
  authorName: string;
  rating: number;
  text: string;
  relativePublishTimeDescription?: string;
}

export interface KoreanPlace {
  id: string;
  displayName: string;
  formattedAddress: string;
  location: LatLngLiteral;
  rating: number | null;
  userRatingCount: number | null;
  primaryTypeDisplayName: string;
  isOpenNow: boolean | null;
  weekdayDescriptions: string[];
  photoUrls: string[];
  editorialSummary?: string;
  nationalPhoneNumber?: string;
  googleMapsURI?: string;
  websiteURI?: string;
  googleReviews?: PlaceReviewSnippet[];
  matchedCategory: Exclude<KoreanCategoryKey, 'all'>;
}

export interface RouteStepGuidance {
  instruction: string;
  distanceText: string;
  durationText: string;
  transitLine?: string;
  transitHeadsign?: string;
  departureStop?: string;
  arrivalStop?: string;
  numStops?: number;
}

export interface RouteGuidanceResult {
  distanceMeters: number;
  durationMillis: number;
  travelMode: 'TRANSIT' | 'WALKING' | 'DRIVING';
  steps: RouteStepGuidance[];
}

export interface ReviewRecord {
  id: string;
  placeId: string;
  restaurantName: string;
  authorId: string;
  authorName: string;
  authorPhotoUrl: string;
  rating: number;
  recommendedDish: string;
  comment: string;
  visitPeriod: string;
  visibility: 'public';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SharedPhotoRecord {
  id: string;
  placeId: string;
  restaurantName: string;
  dishName: string;
  caption: string;
  photoUrl: string;
  authorId: string;
  authorName: string;
  likesCount: number;
  visibility: 'public';
  createdAtMs: number;
}

export interface MenuHighlightRecord {
  id: string;
  placeId: string;
  restaurantName: string;
  dishName: string;
  koreanName: string;
  priceKrw: string;
  description: string;
  spiceLevel: '不辣' | '微辣' | '中辣' | '大辣';
  authorId: string;
  authorName: string;
  visibility: 'public';
  createdAtMs: number;
}
