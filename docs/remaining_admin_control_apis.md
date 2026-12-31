# Remaining Admin Control APIs

**Project:** Sentinelr  
**Document status:** Proposed backend requirements  
**Last updated:** October 30, 2026  
**Current API reference:** `https://sentinelr-backend.onrender.com/api-docs/`

## 1. Purpose

This document defines the remaining backend APIs and contract improvements required for production-ready administration of the Sentinelr web and mobile applications.

The current API already provides basic administration for:

- Dashboard statistics and trends
- Users
- Devices
- Alerts
- Subscriptions
- Audit logs
- Maintenance commands
- Parent-managed parental controls
- Device pairing, heartbeat, push-token registration, and installed-app synchronization

The largest remaining gap is reliable confirmation that a parental-control change made on the web was delivered to the child device and successfully enforced by the native mobile application.

> All endpoints in this document are proposals unless explicitly identified as an existing endpoint. They must not be called by the frontend until they are implemented and added to the official API documentation.

---

## 2. Production-critical control flow

The required end-to-end flow is:

1. A parent changes app blocking or website filtering on the web.
2. The backend validates access and saves a new version of the controls.
3. The backend sends a safe push notification to the affected device.
4. The child device fetches the authoritative controls.
5. The child device applies the controls through the native enforcement module.
6. The child device reports whether the version was successfully applied.
7. The admin dashboard can inspect the delivery and enforcement result.

```mermaid
sequenceDiagram
    participant Parent as Parent Web
    participant API as Backend API
    participant Push as Push Provider
    participant Device as Child Device
    participant Admin as Admin Dashboard

    Parent->>API: Update parental controls
    API->>API: Save control version
    API->>Push: Send controls-updated notification
    Push->>Device: New control version available
    Device->>API: Fetch authoritative controls
    Device->>Device: Apply native restrictions
    Device->>API: Report application result
    Admin->>API: Request device control status
    API-->>Admin: Delivery and enforcement result
```

---

## 3. Priority 1: APIs required for reliable blocking

### 3.1 Device control acknowledgement

Records whether a child device received and applied a specific parental-control version.

```http
POST /api/device/control-acknowledgements
Security: x-device-token
```

#### Request

```json
{
  "controlVersion": 42,
  "receivedAt": "2026-10-30T10:00:00Z",
  "appliedAt": "2026-10-30T10:00:02Z",
  "status": "applied",
  "appBlockingApplied": true,
  "webFilteringApplied": true,
  "blockedAppsCount": 6,
  "blockedDomainsCount": 3,
  "errorCode": null,
  "errorMessage": null
}
```

#### Validation

- `controlVersion` must be a positive integer.
- `status` must be one of `received`, `applying`, `applied`, or `failed`.
- The device must only acknowledge its own controls.
- An acknowledgement for an older version must not overwrite a newer result.
- Repeating the same acknowledgement must be idempotent.
- `errorMessage` must be sanitized and must not contain secrets or stack traces.

#### Response

```json
{
  "success": true,
  "data": {
    "deviceId": "device-id",
    "controlVersion": 42,
    "status": "applied",
    "recordedAt": "2026-10-30T10:00:03Z"
  }
}
```

---

### 3.2 Admin device control status

Allows an administrator to determine whether the latest controls were delivered and enforced.

```http
GET /api/admin/devices/{deviceId}/control-status
Security: Admin or SuperAdmin bearer token
```

#### Response

```json
{
  "success": true,
  "data": {
    "deviceId": "device-id",
    "latestControlVersion": 42,
    "receivedControlVersion": 42,
    "appliedControlVersion": 42,
    "deliveryStatus": "delivered",
    "applicationStatus": "applied",
    "lastControlUpdatedAt": "2026-10-30T09:59:58Z",
    "lastControlReceivedAt": "2026-10-30T10:00:00Z",
    "lastControlAppliedAt": "2026-10-30T10:00:02Z",
    "appBlockingApplied": true,
    "webFilteringApplied": true,
    "lastErrorCode": null,
    "lastErrorMessage": null
  }
}
```

#### Requirements

- Return `404` when the device does not exist.
- Return explicit `null` values when a state has never been reported.
- Do not describe an unacknowledged configuration as applied.
- Record admin access in the audit log.

---

### 3.3 Device enforcement health report

Reports whether the device is technically capable of enforcing controls.

```http
POST /api/device/enforcement-status
Security: x-device-token
```

#### Request

```json
{
  "platform": "android",
  "nativeModuleAvailable": true,
  "enforcementPermissionGranted": true,
  "monitoringEnabled": true,
  "appBlockingAvailable": true,
  "webFilteringAvailable": true,
  "lastControlSyncAt": "2026-10-30T10:00:00Z",
  "lastAppliedControlVersion": 42,
  "lastErrorCode": null,
  "appVersion": "1.5.0"
}
```

#### Platform notes

- Android should report whether the required accessibility service is enabled.
- iOS should report Family Controls entitlement and authorization state when iOS enforcement is available.
- The server must not infer enforcement permission from an ordinary heartbeat.

---

### 3.4 Admin enforcement health

```http
GET /api/admin/devices/{deviceId}/enforcement-status
Security: Admin or SuperAdmin bearer token
```

#### Response

```json
{
  "success": true,
  "data": {
    "deviceId": "device-id",
    "platform": "android",
    "nativeModuleAvailable": true,
    "enforcementPermissionGranted": true,
    "appBlockingAvailable": true,
    "webFilteringAvailable": true,
    "lastControlSyncAt": "2026-10-30T10:00:00Z",
    "lastAppliedControlVersion": 42,
    "lastReportedAt": "2026-10-30T10:00:05Z",
    "lastErrorCode": null
  }
}
```

---

### 3.5 Control resynchronization command

Requests that a child device fetch and reapply its existing controls without modifying the parent’s settings.

```http
POST /api/admin/devices/{deviceId}/resync-controls
Security: Admin or SuperAdmin bearer token
```

#### Request

```json
{
  "reason": "Parent reported that the latest app block was not applied"
}
```

#### Response

```json
{
  "success": true,
  "data": {
    "commandId": "command-id",
    "deviceId": "device-id",
    "status": "queued",
    "queuedAt": "2026-10-30T10:05:00Z"
  }
}
```

#### Requirements

- A reason is mandatory.
- The action must not alter the stored parental-control configuration.
- The backend should notify the device through push delivery.
- Commands must have unique IDs and be idempotent.
- The action and its result must be audited.
- Rate-limit repeated resynchronization requests.

---

## 4. Push control-delivery requirements

No public admin endpoint is required for ordinary push delivery. The backend should automatically send a push notification whenever an effective device control changes.

Use the existing device push-token registration endpoint:

```http
PATCH /api/device/push-token
```

The push payload should contain no sensitive parental-control data:

```json
{
  "type": "PARENTAL_CONTROLS_UPDATED",
  "controlVersion": 42
}
```

The mobile device must then fetch the source of truth using the existing endpoint:

```http
GET /api/parental-controls/device/my-controls
Security: x-device-token
```

Backend delivery requirements:

- Store each delivery attempt.
- Retry transient provider failures with bounded exponential backoff.
- Remove or disable invalid push tokens.
- Deduplicate repeated control-version notifications.
- Fall back to periodic mobile polling.
- Never treat “push accepted by provider” as “control applied by device.”

---

## 5. Priority 2: Admin support and diagnostics APIs

### 5.1 Admin installed-app inventory

Provides a support-focused, paginated view of a device’s application inventory.

```http
GET /api/admin/devices/{deviceId}/installed-apps?page=1&limit=50&search=chrome
Security: Admin or SuperAdmin bearer token
```

#### Optional query parameters

| Parameter | Type | Description |
|---|---:|---|
| `page` | integer | Page number, starting at 1 |
| `limit` | integer | Page size with an enforced maximum |
| `search` | string | Search by app or package name |
| `category` | string | Filter by normalized category |
| `blocked` | boolean | Filter by effective block state |

#### Response

```json
{
  "success": true,
  "data": {
    "deviceId": "device-id",
    "lastSyncedAt": "2026-10-30T09:45:00Z",
    "inventoryVersion": 17,
    "apps": [
      {
        "packageName": "com.example.application",
        "appName": "Example",
        "category": "Entertainment",
        "isSystemApp": false,
        "isBlocked": true,
        "blockApplied": true
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 143,
      "totalPages": 3
    }
  }
}
```

#### Privacy requirements

- Restrict access to authorized support roles.
- Record access in audit logs.
- Return only fields needed for device support.
- Apply a documented retention period to old inventory records.

---

### 5.2 Installed-app inventory status

```http
GET /api/admin/devices/{deviceId}/inventory-status
Security: Admin or SuperAdmin bearer token
```

#### Response

```json
{
  "success": true,
  "data": {
    "deviceId": "device-id",
    "lastSyncedAt": "2026-10-30T09:45:00Z",
    "appCount": 143,
    "inventoryVersion": 17,
    "status": "current",
    "lastErrorCode": null
  }
}
```

Recommended `status` values:

- `current`
- `stale`
- `never_synced`
- `failed`

The server must define the stale threshold.

---

### 5.3 Request installed-app synchronization

```http
POST /api/admin/devices/{deviceId}/request-inventory-sync
Security: Admin or SuperAdmin bearer token
```

#### Request

```json
{
  "reason": "Installed application list is out of date"
}
```

#### Requirements

- Queue a push command asking the device to upload its current inventory.
- Do not manufacture inventory data if the device is unreachable.
- Require a reason and audit the request.
- Rate-limit repeated requests.

---

### 5.4 Device control-delivery history

```http
GET /api/admin/devices/{deviceId}/control-history?page=1&limit=25
Security: Admin or SuperAdmin bearer token
```

#### Response fields

Each entry should include:

- Control version
- Change source: parent, admin override, or system
- Actor ID
- Change timestamp
- Delivery attempts
- Received timestamp
- Applied timestamp
- Application status
- Sanitized error code
- Audit correlation ID

Sensitive control values should be redacted unless the administrator has an explicit permission to view them.

---

## 6. Optional admin intervention APIs

These endpoints are required only if Sentinelr intentionally allows administrators to view or override a family’s parental-control settings. Normal administrators should not silently change a parent’s controls.

### 6.1 Read effective parental controls

```http
GET /api/admin/devices/{deviceId}/parental-controls
Security: Restricted Admin permission or SuperAdmin
```

The response should include:

- Effective control version
- App blocking configuration
- Website filtering configuration
- Last update source and timestamp
- Delivery state
- Application state

Every access must be audited because this information is sensitive.

---

### 6.2 Emergency parental-control override

```http
PATCH /api/admin/devices/{deviceId}/parental-controls
Security: SuperAdmin or explicit emergency-support permission
```

#### Request

```json
{
  "appBlocking": {
    "enabled": true,
    "blockedApps": ["com.example.application"]
  },
  "webFiltering": {
    "enabled": true,
    "blockedSites": ["example.com"]
  },
  "reason": "Support intervention approved by the account owner",
  "expectedControlVersion": 42
}
```

#### Requirements

- Require a non-empty reason.
- Use optimistic concurrency through `expectedControlVersion`.
- Reject overwriting a newer parent change with `409 Conflict`.
- Create a new control version.
- Notify the parent.
- Notify the child device.
- Record the complete action in the audit log.
- Provide a rollback path.
- Restrict access at the backend; frontend role checks are not sufficient.

The safer default is to implement `resync-controls` without implementing admin override.

---

## 7. Device presence contract improvements

The existing endpoints are:

```http
GET /api/admin/devices
GET /api/admin/devices/stats
GET /api/admin/devices/{deviceId}
POST /api/device/heartbeat
```

The backend must define one authoritative presence contract used by all three admin reads.

### Required device fields

```json
{
  "deviceId": "device-id",
  "connectionStatus": "online",
  "lastHeartbeatAt": "2026-10-30T10:00:00Z",
  "offlineAfterSeconds": 1200
}
```

Requirements:

- Only the backend determines online/offline state.
- Do not interpret lifecycle values such as `active`, `paired`, or `revoked` as presence.
- Do not use general `updatedAt` timestamps as heartbeat timestamps.
- Device list and device statistics must use the same presence calculation.
- A scheduled process or query rule must mark stale heartbeats offline.
- The threshold must be documented and covered by tests.

---

## 8. Immediate session and device-token revocation

The current admin endpoints include:

```http
PATCH /api/admin/users/{userId}/block
PATCH /api/admin/users/{userId}/suspend
PATCH /api/admin/devices/{deviceId}/revoke
```

These actions must immediately:

- Invalidate active access and refresh tokens as applicable.
- Invalidate revoked device tokens.
- Reject future device heartbeat and control requests.
- Prevent blocked users from logging in.
- Notify active web/mobile clients to end their sessions when possible.
- Write an audit entry with actor, target, reason, and correlation ID.

If this behavior cannot be included atomically in the existing actions, add:

```http
POST /api/admin/users/{userId}/revoke-sessions
POST /api/admin/devices/{deviceId}/revoke-token
```

Both endpoints must be idempotent.

---

## 9. Web and mobile operational-control APIs

### 9.1 Read maintenance state

The existing API only documents a maintenance update command:

```http
PATCH /api/admin/settings/maintenance
```

Add:

```http
GET /api/admin/settings/maintenance
Security: Admin or SuperAdmin bearer token
```

#### Response

```json
{
  "success": true,
  "data": {
    "enabled": false,
    "reason": null,
    "enabledAt": null,
    "enabledBy": null,
    "updatedAt": "2026-10-30T10:00:00Z"
  }
}
```

The PATCH response should return the same complete state.

---

### 9.2 Client configuration

Allows web and mobile clients to obtain maintenance and version requirements.

```http
GET /api/client/config
Security: Public or authenticated, with no sensitive values
```

#### Response

```json
{
  "success": true,
  "data": {
    "maintenance": {
      "enabled": false,
      "message": null
    },
    "minimumSupportedVersions": {
      "android": "1.4.0",
      "ios": "1.4.0",
      "web": "2026.10.30"
    },
    "latestVersions": {
      "android": "1.5.0",
      "ios": "1.5.0"
    }
  }
}
```

Do not expose internal feature configuration, secrets, or infrastructure data.

---

### 9.3 Client-version administration

```http
GET   /api/admin/settings/client-versions
PATCH /api/admin/settings/client-versions
Security: SuperAdmin
```

Supported values should include:

- Minimum supported Android version
- Minimum supported iOS version
- Latest Android version
- Latest iOS version
- Store URLs
- Update message
- Mandatory-update flag

All changes must be validated and audited.

---

### 9.4 Feature-flag administration

Optional for controlled releases:

```http
GET   /api/admin/settings/features
PATCH /api/admin/settings/features/{featureKey}
Security: SuperAdmin
```

Possible features:

- Android app blocking
- Android website filtering
- Installed-app inventory
- Background control synchronization
- iOS Family Controls when available

Feature flags must not replace authorization or server-side security controls.

---

## 10. Administrator management APIs

The current API manages users but does not document a dedicated administrator-management lifecycle.

Recommended endpoints:

```http
GET    /api/admin/administrators
POST   /api/admin/administrators/invitations
PATCH  /api/admin/administrators/{adminId}/role
PATCH  /api/admin/administrators/{adminId}/status
DELETE /api/admin/administrators/{adminId}
```

Security requirements:

- Only SuperAdmin can manage administrators.
- An administrator cannot elevate their own role.
- The last active SuperAdmin cannot be removed or demoted.
- Sensitive changes should require recent authentication.
- Invitations must expire and be single-use.
- Every role and status change must be audited.

---

## 11. Existing API security corrections

### 11.1 Authenticate device-generated alerts

The current documentation does not declare authentication for:

```http
POST /api/alerts/sos/trigger
POST /api/alerts/intruder/report
```

Both should require `x-device-token` and derive the device/user identity from the token rather than trusting client-provided ownership fields.

---

### 11.2 Secure device pairing

The existing endpoint is:

```http
POST /api/device/pair
```

A pairing code may serve as the temporary credential, but the backend must enforce:

- Cryptographically secure codes
- Short expiration
- Single use
- Attempt limits
- Per-IP and per-device rate limits
- Generic failure responses
- Audit logging
- Token rotation after successful pairing

---

### 11.3 Correct the device flag method

The current documentation defines a state-changing GET:

```http
GET /api/admin/devices/{deviceId}/flag
```

Replace it with one of:

```http
PATCH /api/admin/devices/{deviceId}/flag
```

or:

```http
POST /api/admin/devices/{deviceId}/flags
```

GET requests must not mutate server state.

---

### 11.4 Resolve duplicate admin alert routes

The API documentation reports duplicate controller declarations for:

```http
PATCH /api/admin/alerts/{id}/resolve
PATCH /api/admin/alerts/{id}/reopen
```

Each route must resolve to one deterministic controller and one documented request/response contract.

---

### 11.5 Enforce roles on the backend

Every `/api/admin/*` endpoint must:

- Validate the bearer token.
- Require the canonical `Admin` or `SuperAdmin` role.
- Apply action-specific permissions.
- Restrict high-impact actions to SuperAdmin where appropriate.
- Create an audit record for mutations.
- Never rely on hidden frontend buttons as the security boundary.

---

## 12. API contract improvements

### 12.1 Concrete OpenAPI schemas

The current documentation frequently states that response fields depend on the endpoint. Every production endpoint should define:

- Exact request schema
- Exact response schema
- Required and optional fields
- Nullability
- Enum values
- Pagination structure
- Date format
- Error codes
- Success and failure examples

Recommended success envelope:

```json
{
  "success": true,
  "data": {},
  "message": "Optional user-safe message",
  "requestId": "request-id"
}
```

Recommended error envelope:

```json
{
  "success": false,
  "error": {
    "code": "CONTROL_VERSION_CONFLICT",
    "message": "The device controls changed before this request was completed."
  },
  "requestId": "request-id"
}
```

Do not return stack traces, database errors, tokens, or provider secrets.

---

### 12.2 Pagination and filtering

Add documented pagination to large admin collections, especially:

```http
GET /api/admin/devices
GET /api/admin/alerts
```

Recommended common parameters:

| Parameter | Type |
|---|---:|
| `page` | integer |
| `limit` | integer |
| `search` | string |
| `status` | string |
| `sortBy` | documented enum |
| `sortOrder` | `asc` or `desc` |

Recommended response pagination:

```json
{
  "page": 1,
  "limit": 25,
  "total": 100,
  "totalPages": 4
}
```

The frontend must only send query parameters documented by the backend.

---

### 12.3 Control versioning and concurrency

Every effective control configuration should include:

```json
{
  "controlVersion": 42,
  "updatedAt": "2026-10-30T10:00:00Z"
}
```

Requirements:

- Increment the version atomically whenever effective controls change.
- Devices must ignore older control versions.
- Update endpoints should support an expected version or `If-Match` header.
- Return `409 Conflict` when a caller attempts to overwrite a newer version.

---

### 12.4 Idempotency

Sensitive write operations should accept:

```http
Idempotency-Key: unique-request-id
```

Apply idempotency to:

- Control resynchronization
- Inventory synchronization requests
- Emergency control overrides
- Subscription adjustments
- Device revocation
- Session revocation

---

## 13. Observability requirements

All new production APIs should provide:

- A correlation/request ID in responses.
- Structured server logs.
- Safe error codes.
- Metrics for latency, failures, retries, and queue depth.
- Alerting for repeated control-delivery failures.
- No tokens, passwords, complete private payloads, or payment credentials in logs.

Recommended operational metrics:

- Percentage of control versions acknowledged
- Median control delivery time
- Median control application time
- Devices with enforcement permission disabled
- Devices with stale control versions
- Push provider failure rate
- Inventory synchronization failure rate

---

## 14. Recommended implementation order

### Phase 1 — blocking reliability

1. Add control versioning to parental-control records and responses.
2. Send a push notification whenever effective controls change.
3. Add `POST /api/device/control-acknowledgements`.
4. Add device enforcement-health reporting.
5. Add `GET /api/admin/devices/{deviceId}/control-status`.
6. Add `GET /api/admin/devices/{deviceId}/enforcement-status`.
7. Define one server-side heartbeat presence calculation.
8. Guarantee immediate user-session and device-token revocation.
9. Authenticate SOS and intruder reports.
10. Add concrete OpenAPI schemas and error codes.

### Phase 2 — admin support

1. Add `POST /api/admin/devices/{deviceId}/resync-controls`.
2. Add paginated installed-app diagnostics.
3. Add inventory status and inventory resynchronization.
4. Add control-delivery history.
5. Add `GET /api/admin/settings/maintenance`.

### Phase 3 — operations

1. Add client configuration and version management.
2. Add optional feature flags.
3. Add administrator invitation and role management.
4. Add pagination and filtering to device and alert collections.
5. Add monitoring dashboards and delivery-failure alerts.

### Phase 4 — optional intervention

1. Add restricted effective-control inspection.
2. Add emergency SuperAdmin override only if required by product policy.
3. Add parent notification and rollback for every override.

---

## 15. Production acceptance criteria

The control system is ready for production only when all critical scenarios pass:

### App blocking

- Parent blocks an installed Android application.
- Backend creates a new control version.
- Device receives or polls for the update.
- Native enforcement applies the blocked package.
- Device acknowledges the same version as applied.
- The blocked application cannot be opened.
- Parent can unblock it.
- A new version is applied and acknowledged.
- The application becomes accessible again.

### Website blocking

- Parent adds a normalized domain.
- Backend creates a new version.
- Device applies the blocked domain.
- Subdomains and URL normalization follow a documented policy.
- The device acknowledges successful application.
- Removing the domain reverses the restriction.

### Offline device

- A control change is saved while the child device is offline.
- The backend reports the change as pending, not applied.
- The device retrieves the latest version after reconnecting.
- Only the newest version is applied.
- The application result becomes visible to support.

### Permission disabled

- Android accessibility permission is disabled.
- The device reports enforcement as unavailable.
- The backend does not claim controls are applied.
- The child app provides a clear remediation path.
- Admin diagnostics show the missing permission without exposing unnecessary private data.

### Revocation

- Admin revokes a device.
- Its device token immediately stops working.
- Heartbeat, controls, inventory, and acknowledgement endpoints reject it.
- The event appears in the audit log.

### Authorization

- Parent cannot access another family’s devices or controls.
- Admin endpoints reject non-admin users.
- Admin-only actions reject ordinary users and devices.
- SuperAdmin-only actions reject normal Admin users.
- Every sensitive mutation includes actor, target, reason, time, and request ID in audit logs.

---

## 16. Summary of proposed endpoints

| Priority | Method | Endpoint | Purpose |
|---|---|---|---|
| Critical | POST | `/api/device/control-acknowledgements` | Confirm control receipt and enforcement |
| Critical | POST | `/api/device/enforcement-status` | Report native enforcement health |
| Critical | GET | `/api/admin/devices/{deviceId}/control-status` | Inspect latest control delivery/application |
| Critical | GET | `/api/admin/devices/{deviceId}/enforcement-status` | Inspect device enforcement capability |
| Support | POST | `/api/admin/devices/{deviceId}/resync-controls` | Ask device to fetch and reapply controls |
| Support | GET | `/api/admin/devices/{deviceId}/installed-apps` | Inspect paginated installed apps |
| Support | GET | `/api/admin/devices/{deviceId}/inventory-status` | Inspect inventory freshness |
| Support | POST | `/api/admin/devices/{deviceId}/request-inventory-sync` | Request a fresh app inventory |
| Support | GET | `/api/admin/devices/{deviceId}/control-history` | Inspect control delivery history |
| Optional | GET | `/api/admin/devices/{deviceId}/parental-controls` | Inspect effective controls |
| Optional | PATCH | `/api/admin/devices/{deviceId}/parental-controls` | Emergency audited override |
| Operations | GET | `/api/admin/settings/maintenance` | Read current maintenance state |
| Operations | GET | `/api/client/config` | Provide safe operational config to clients |
| Operations | GET | `/api/admin/settings/client-versions` | Read supported client versions |
| Operations | PATCH | `/api/admin/settings/client-versions` | Update supported client versions |
| Optional | GET | `/api/admin/settings/features` | Read feature flags |
| Optional | PATCH | `/api/admin/settings/features/{featureKey}` | Update one feature flag |
| Security | POST | `/api/admin/users/{userId}/revoke-sessions` | Explicitly revoke user sessions if needed |
| Security | POST | `/api/admin/devices/{deviceId}/revoke-token` | Explicitly revoke device token if needed |
| Administration | GET | `/api/admin/administrators` | List administrators |
| Administration | POST | `/api/admin/administrators/invitations` | Invite administrator |
| Administration | PATCH | `/api/admin/administrators/{adminId}/role` | Change administrator role |
| Administration | PATCH | `/api/admin/administrators/{adminId}/status` | Activate or disable administrator |
| Administration | DELETE | `/api/admin/administrators/{adminId}` | Remove administrator |

---

## 17. Definition of done for each endpoint

An endpoint is not complete until it has:

- Authentication and backend authorization
- Input validation
- A concrete OpenAPI request schema
- A concrete OpenAPI response schema
- Documented error codes
- Unit and integration tests
- Audit logging for sensitive access or mutations
- Rate limiting where abuse is possible
- Idempotency where retries are possible
- Structured logs and request IDs
- No sensitive values in logs or errors
- Frontend/mobile integration only after the endpoint is deployed and documented
