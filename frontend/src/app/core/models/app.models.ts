export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface HealthResponse {
  status: string;
  groups?: string[];
}

export interface PermissionResponse {
  code: string;
  name: string;
}

export interface RoleResponse {
  id: string;
  code: string;
  name: string;
  description: string | null;
  permissions: PermissionResponse[];
  createdAt: string;
}

export interface UserProfileResponse {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
  roles: string[];
  permissions: string[];
  createdAt: string;
  updatedAt: string;
}

export interface UserSummaryResponse {
  id: string;
  fullName: string;
  email: string;
  status: string;
  roles: string[];
}

export interface AdminUserResponse {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
  roles: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface TokenPairResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  refreshTokenExpiresAt: string;
}

export interface AuthSessionResponse {
  tokens: TokenPairResponse;
  user: UserProfileResponse;
}

export interface OtpDispatchResponse {
  email: string;
  purpose: string;
  expiresAt: string;
  debugOtp: string | null;
}

export interface OtpVerificationResponse {
  email: string;
  type: string;
  valid: boolean;
  expiresAt: string;
}

export interface UserCallAdminResponse {
  callId: string;
  queuedAt: string;
  notifiedAdminCount: number;
}

export interface AdminCallResponse {
  id: string;
  callerUserId: string;
  callerName: string;
  callerEmail: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface AdminCallReplyResponse {
  callId: string;
  eventId: string;
  queuedAt: string;
}

export interface CustomerOwnerResponse {
  userId: string;
  fullName: string;
  email: string;
}

export interface CustomerContactResponse {
  id: string;
  type: string;
  value: string;
  isPrimary: boolean;
}

export interface IdentityDocumentResponse {
  id: string;
  docType: string;
  docNo: string;
  issueDate: string | null;
  issuePlace: string | null;
  expiryDate: string | null;
  imageUrl: string | null;
  verifiedStatus: string;
}

export interface PassengerProfileResponse {
  id: string;
  fullName: string;
  dob: string | null;
  gender: string | null;
  note: string | null;
}

export interface ActivityResponse {
  id: string;
  action: string;
  actorEmail: string | null;
  ipAddress: string | null;
  deviceInfo: string | null;
  createdAt: string;
}

export interface CustomerSummaryResponse {
  id: string;
  owner: CustomerOwnerResponse | null;
  dob: string | null;
  gender: string | null;
  address: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerResponse extends CustomerSummaryResponse {
  contacts: CustomerContactResponse[];
  documents: IdentityDocumentResponse[];
  passengers: PassengerProfileResponse[];
  activities: ActivityResponse[];
}

export interface ProviderEndpointResponse {
  id: string;
  endpointType: string;
  baseUrl: string;
  authConfig: string | null;
  status: string;
}

export interface ProviderResponse {
  id: string;
  name: string;
  taxCode: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  status: string;
  endpoints: ProviderEndpointResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface LocationCodeResponse {
  id: string;
  codeType: string;
  codeValue: string;
}

export interface LocationResponse {
  id: string;
  name: string;
  locationType: string;
  country: string | null;
  city: string | null;
  status: string;
  codes: LocationCodeResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface TripProviderResponse {
  id: string;
  name: string;
  status: string;
}

export interface TripLocationResponse {
  id: string;
  name: string;
  city: string | null;
  country: string | null;
  locationType: string;
}

export interface TripResponse {
  id: string;
  provider: TripProviderResponse;
  tripType: string;
  fromLocation: TripLocationResponse;
  toLocation: TripLocationResponse;
  departureTime: string;
  arrivalTime: string;
  price: number;
  status: string;
  images: TripImageResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface TripImageResponse {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  displayOrder: number;
  contentUrl: string;
  createdAt: string;
}

export interface TripRealtimeEvent {
  action: string;
  trip: TripResponse | null;
  emittedAt: string;
}

export interface BookedTripResponse {
  tripId: string;
  providerName: string;
  fromLocationName: string;
  toLocationName: string;
  departureTime: string;
  arrivalTime: string;
  price: number;
  status: string;
  bookedAt: string;
}

export interface NotificationRealtimeEvent {
  eventId: string;
  category: string;
  recipientEmail: string | null;
  title: string;
  message: string;
  actorName: string | null;
  actorEmail: string | null;
  emittedAt: string;
}
