# Architecture

```
┌──────────────────────┐        HTTPS / JSON (JWT)        ┌───────────────────────────────┐
│  Angular 17 SPA      │ ───────────────────────────────▶ │  nginx  →  Gunicorn  →  Django │
│  (customer/supplier  │ ◀─────────────────────────────── │  REST Framework API            │
│   portals, dashboards)│                                  └──────────────┬────────────────┘
└──────────────────────┘                                                 │
                                                                         │ ORM
                            ┌──────────────┐     enqueue tasks    ┌──────▼──────┐
                            │ Celery worker│ ◀─────── Redis ───── │   MySQL     │
                            │ + Celery beat│                       └─────────────┘
                            └──────┬───────┘
                                   │
                ┌──────────────────┼───────────────────┐
                ▼                  ▼                   ▼
          SMTP email        Firebase (FCM) push    Excel product import
                                                   (openpyxl, batched)

                     Media / static files: local disk or AWS S3
```

## Request flow

1. The user signs in from the Angular app. The API returns a **JWT access/refresh pair** (SimpleJWT).
2. Each request sends `Authorization: Bearer <token>`. DRF permission classes and role-to-artifact mappings decide what an organization member can see or do.
3. Viewsets in `qpms/api/views/` handle CRUD and workflow actions such as converting an inquiry into a quotation, a quotation into a PO, or a PO into a DO and invoice.
4. Slow work is sent to **Celery** through Redis: transactional emails, FCM push notifications, and large Excel product imports split into chunks.
5. **Celery Beat** (database scheduler) runs periodic jobs such as the email queue.

## Procurement domain model (simplified)

```
Organization ─┬─ Company (customer / supplier) ── Members (roles)
              └─ Project ── BOQ ── Material Requisition
                                         │
                                         ▼
                              Inquiry (RFQ) ──▶ Quotation (revisions)
                                                     │
                                                     ▼
                                     Purchase Order (approval)
                                                     │
                                                     ▼
                                     Delivery Order ──▶ Invoice
```

## Backend layout

| Path | Purpose |
|------|---------|
| `qpms/models/` | One module per domain area |
| `qpms/serializers/` | DRF serializers matching the models |
| `qpms/api/views/` | ViewSets, plus `customer_dashboard/` analytics endpoints |
| `qpms/api/urls.py` | DRF `DefaultRouter` registrations |
| `qpms/tasks/` | Celery tasks |
| `qpms/permissions.py`, `middleware.py` | Access control |
| `qpms/project/settings/` | Settings, configured through environment variables |
