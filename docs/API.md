# CloudWise REST API Documentation

## 1. `GET /health`
Returns deployment verification metadata.

**Response `200 OK`:**
```json
{
  "roll_no": "YOUR_ROLL_NUMBER",
  "problem": 2,
  "commit": "a1b2c3d"
}
```

## 2. `POST /api/estimate`
Computes cloud recommendations, monthly ABES Cloud Rate Card cost comparison, optimal Mixed IaaS plan, Break-Even timeline, and 24-hour Elasticity simulation.

**Request Body (`application/json`):**
```json
{
  "name": "College ERP Portal",
  "description": "Campus attendance and exam portal",
  "users": 1200,
  "storageGb": 300,
  "dataTransferOutGb": 250,
  "needsOsControl": false,
  "dataOnCampus": true,
  "workloadType": "erp_portal",
  "preferredVmSize": "medium",
  "hourlyTraffic": [
    15, 10, 8, 8, 10, 18, 35, 70, 140, 260, 340, 380,
    320, 290, 350, 310, 220, 150, 95, 75, 65, 50, 35, 22
  ]
}
```

**Response `200 OK`:** Returns `{ workload, recommendation, costComparison, elasticity, generatedAt }`.
**Response `400 Bad Request`:** Returned with field-level `details` array if validation fails (e.g., fewer than 24 traffic hours, negative storage, 0 users).

## 3. Scenario Persistence Endpoints
- `GET /api/scenarios` → `200 OK` `{ scenarios: SavedScenarioSummary[] }`
- `POST /api/scenarios` → `201 Created` `{ scenario: SavedScenarioDetail }`
- `GET /api/scenarios/:id` → `200 OK` `{ scenario: SavedScenarioDetail }` (`400` invalid UUID, `404` not found)
- `PUT /api/scenarios/:id` → `200 OK` `{ scenario: SavedScenarioDetail }`
- `DELETE /api/scenarios/:id` → `200 OK` `{ deleted: true, id }`
- `GET /api/scenarios/compare?a=<uuid1>&b=<uuid2>` → `200 OK` `{ scenarioA, scenarioB, comparison }`
