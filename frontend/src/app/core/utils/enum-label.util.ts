import { TranslateService } from '@ngx-translate/core';

type EnumDomain = 'role' | 'permission' | 'status' | 'tripType' | 'locationType' | 'endpointType' | 'docType' | 'gender' | 'activity';

const enumKeyMaps: Record<EnumDomain, Record<string, string>> = {
  role: {
    ROLE_ADMIN: 'enum.role.role_admin',
    ROLE_USER: 'enum.role.role_user',
    ROLE_SUPPORT: 'enum.role.role_support'
  },
  permission: {
    USER_PROFILE_READ: 'enum.permission.user_profile_read',
    USER_PROFILE_UPDATE: 'enum.permission.user_profile_update',
    CUSTOMER_MANAGE: 'enum.permission.customer_manage',
    CUSTOMER_ACTIVITY_READ: 'enum.permission.customer_activity_read',
    PROVIDER_MANAGE: 'enum.permission.provider_manage',
    LOCATION_MANAGE: 'enum.permission.location_manage',
    TRIP_READ: 'enum.permission.trip_read',
    TRIP_MANAGE: 'enum.permission.trip_manage',
    ROLE_MANAGE: 'enum.permission.role_manage',
    AUDIT_READ: 'enum.permission.audit_read'
  },
  status: {
    ACTIVE: 'enum.status.active',
    INACTIVE: 'enum.status.inactive',
    SUSPENDED: 'enum.status.suspended',
    SCHEDULED: 'enum.status.scheduled',
    DELAYED: 'enum.status.delayed',
    COMPLETED: 'enum.status.completed',
    CANCELLED: 'enum.status.cancelled',
    PENDING: 'enum.status.pending',
    VERIFIED: 'enum.status.verified',
    REJECTED: 'enum.status.rejected',
    UP: 'enum.status.up',
    DOWN: 'enum.status.down',
    CHECKING: 'enum.status.checking'
  },
  tripType: {
    ONE_WAY: 'enum.trip_type.one_way',
    ROUND_TRIP: 'enum.trip_type.round_trip',
    MULTI_CITY: 'enum.trip_type.multi_city'
  },
  locationType: {
    AIRPORT: 'enum.location_type.airport',
    CITY: 'enum.location_type.city',
    STATION: 'enum.location_type.station',
    BUS_STATION: 'enum.location_type.bus_station',
    PORT: 'enum.location_type.port'
  },
  endpointType: {
    SEARCH_API: 'enum.endpoint_type.search_api',
    BOOKING_API: 'enum.endpoint_type.booking_api',
    TICKETING_API: 'enum.endpoint_type.ticketing_api',
    CANCEL_API: 'enum.endpoint_type.cancel_api'
  },
  docType: {
    PASSPORT: 'enum.doc_type.passport',
    ID_CARD: 'enum.doc_type.id_card',
    DRIVER_LICENSE: 'enum.doc_type.driver_license',
    VISA: 'enum.doc_type.visa'
  },
  gender: {
    MALE: 'enum.gender.male',
    FEMALE: 'enum.gender.female',
    OTHER: 'enum.gender.other'
  },
  activity: {
    CREATED: 'enum.activity.created',
    UPDATED: 'enum.activity.updated',
    DELETED: 'enum.activity.deleted',
    VERIFIED: 'enum.activity.verified',
    CONNECTED: 'enum.activity.connected'
  }
};

const permissionGroupKeyMap: Record<string, string> = {
  USER_PROFILE_READ: 'permission_group.user',
  USER_PROFILE_UPDATE: 'permission_group.user',
  CUSTOMER_MANAGE: 'permission_group.customer',
  CUSTOMER_ACTIVITY_READ: 'permission_group.customer',
  PROVIDER_MANAGE: 'permission_group.provider',
  LOCATION_MANAGE: 'permission_group.location',
  TRIP_READ: 'permission_group.trip',
  TRIP_MANAGE: 'permission_group.trip',
  ROLE_MANAGE: 'permission_group.role',
  AUDIT_READ: 'permission_group.audit'
};

export function translateEnumValue(
  translate: TranslateService,
  domain: EnumDomain,
  value: string | null | undefined,
  fallback = '-'
): string {
  if (!value) {
    return fallback;
  }

  const key = enumKeyMaps[domain][value];
  if (key) {
    const translated = translate.instant(key);
    if (translated !== key) {
      return translated;
    }
  }

  return humanizeEnum(value);
}

export function translatePermissionGroup(translate: TranslateService, permissionCode: string): string {
  const key = permissionGroupKeyMap[permissionCode];
  if (key) {
    const translated = translate.instant(key);
    if (translated !== key) {
      return translated;
    }
  }

  return translate.instant('permission_group.other');
}

export function humanizeEnum(value: string): string {
  return value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}
