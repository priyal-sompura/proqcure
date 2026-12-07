# ProQcure — Procurement & Project Material Management System (QPMS)

**ProQcure** is a full-stack, multi-tenant B2B procurement and project material management platform built with **Django REST Framework** and **Angular 17**. It unifies the end-to-end construction and project purchasing lifecycle in a single workspace with dedicated portals for **Customers**, **Suppliers**, **ProQcure Mart** (supplier marketplace/catalog), and **System Administrators**.

> **Screenshots:** Add UI screenshots under [`docs/screenshots/`](docs/screenshots/) and embed them here.

---

## Table of Contents

- [End-to-End Procurement Workflow](#end-to-end-procurement-workflow)
- [Core Features](#core-features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [System Architecture](#system-architecture)
- [API Overview](#api-overview)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Frontend Configuration & Build](#frontend-configuration--build)

---

## End-to-End Procurement Workflow

ProQcure tracks every stage from project estimation to final invoicing:

```
Project & BOQ
   │
   ▼
Material Requisition (MR)
   │
   ▼
Inquiry / RFQ (sent to selected or custom-onboarded suppliers)
   │
   ▼
Supplier Quotation (with revisions, discounts, taxes, UOM & currency conversion)
   │
   ▼
Price Comparison & Quotation Analyzer
   │
   ▼
Purchase Order (PO) + Approval Workflow
   │
   ▼
Delivery Order (DO) + Dispatch & Receiving Status
   │
   ▼
Invoice (tax breakdown, discounts, notes, terms & attachments)
```

---

## Core Features

### 1. Multi-Tenant Organizations & Access Control
- **Organization & Company Setup:** Separate company onboarding for customer and supplier organizations, including company documents, work addresses, departments, designations, member types, and social media links.
- **Role-Based Access Control (RBAC):** Custom roles mapped to UI **Artifacts** (`RoleArtifactMapping`) and API endpoints, enforced via Angular route guards (`AuthGuard`, `OrganizationGuard`, `ArtifactGuard`) on the frontend and JWT authentication + organization/role middleware on the backend.

### 2. Customer Procurement Portal
- **Project Management:** Create and track projects with status, timelines, and attachments.
- **Bill of Quantities (BOQ):** Manage BOQ headers, line items, specifications, and required due dates.
- **Material Requisitions (MR):** Raise material requisitions linked to project BOQs and track item-level fulfillment status.
- **Inquiries (RFQ) & Supplier Groups:** Organize favourite suppliers into groups, send RFQs to multiple suppliers (or onboard custom suppliers directly during inquiry), and track item-supplier mappings.
- **Price Comparison & Currency/UOM Conversion:** Compare supplier quotations side by side with bulk currency conversion and supplier UOM conversion support (`SupplierQuotationAnalyserAPIView`).
- **Purchase Orders (PO):** Convert approved quotations into Purchase Orders with an approval status workflow.
- **Delivery Orders (DO) & Invoices:** Review incoming supplier Delivery Orders and Invoices against Purchase Orders.

### 3. Supplier Portal & ProQcure Mart
- **Product Catalog & Specifications:** Manage categories, products, SKUs, variations/specifications, media, tax classes, and discount rules.
- **Bulk Excel Import:** Upload spreadsheets to import/update products and categories asynchronously via Celery (`openpyxl` batched processing in chunks of 100 rows).
- **Supplier Fulfillment:** Respond to customer RFQs, submit and revise Quotations, dispatch Delivery Orders, and issue Invoices.
- **ProQcure Mart:** Public/shared catalog discovery with saved products, product/company reviews, product inquiries, and reporting.

### 4. Customer Analytics Dashboards
Dedicated dashboard endpoints (`qpms/api/views/customer_dashboard/`) and ApexCharts visualizations covering:
- Project Summary, Project Status, and Project Cost
- BOQ, Material Requisition, Inquiry, Purchase Order, Delivery Order, and Invoice metrics
- Category Spend and Category Spend by Supplier

### 5. Background Jobs, Notifications & Localization
- **Async Task Processing:** Celery + Redis with `django-celery-beat` (`DatabaseScheduler`) and `django-celery-results`.
- **Notifications:** HTML email templates (`django-mail-admin` + SMTP/SES) for registration, email verification, and password resets, plus Firebase Cloud Messaging (`fcm-django`) push notifications.
- **Admin Console:** Django Admin enhanced with `django-jazzmin`.
- **Internationalization (i18n):** Angular frontend translations (`ngx-translate`) with localization bundles for English (`en`), German (`de`), Spanish (`es`), French (`fr`), Japanese (`jp`), and Chinese (`ch`).

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Angular 17 (`17.0.8`), TypeScript `5.2`, Bootstrap `5.3`, Angular Material `17`, `ng-bootstrap`, `ngx-translate`, ApexCharts (`ng-apexcharts`), CKEditor 5, DataTables, SweetAlert2, `xlsx` |
| **Backend** | Python `3.9`, Django `4.2.9`, Django REST Framework `3.14.0`, SimpleJWT `5.3.1`, `django-filter`, `django-cors-headers` |
| **Async / Queue** | Celery `5.3.6`, `django-celery-beat` `2.5.0`, `django-celery-results` `2.5.1`, Redis `5.0.1` |
| **Database** | MySQL `8.0` (`mysqlclient`) |
| **Storage** | Local media/static or AWS S3 (`boto3` + custom storage backends in `qpms/storage_backends.py`) |
| **Notifications** | SMTP / `django-mail-admin` / `django-ses`, Firebase Cloud Messaging (`fcm-django`) |
| **Admin & Security** | `django-jazzmin`, `django-bot-crawler-blocker`, optional Slack error reporting handler |
| **DevOps / Deploy** | Docker, Docker Compose, Gunicorn, nginx, `wkhtmltopdf` |

---

## Project Structure

```text
proqcure/
├── .gitattributes                         # Line-ending normalization (LF for .sh and Dockerfile)
├── .gitignore                             # Excludes .env, venv, node_modules, build artifacts, dumps
├── docker-compose.yml                     # Local stack: MySQL 8.0 + Redis 7 + Django/nginx container
├── README.md                              # Project documentation (this file)
├── docs/
│   ├── architecture.md                    # System architecture, request flow & domain model
│   └── screenshots/                       # UI screenshots folder
│
├── backend/                               # Django 4.2 + DRF REST API
│   ├── .dockerignore
│   ├── .env.example                       # Environment variable template
│   ├── Dockerfile                         # Python 3.9 + MySQL client + wkhtmltopdf + nginx
│   ├── docker-entrypoint.sh               # Runs migrations, collectstatic, Celery, Gunicorn & nginx
│   ├── manage.py
│   ├── nginx/
│   │   └── django_nginx.conf              # nginx reverse proxy to Gunicorn Unix socket
│   ├── requirements/
│   │   └── base.txt                       # Python dependencies
│   └── qpms/                              # Core Django application
│       ├── __init__.py
│       ├── handler.py                     # SlackHandler for error notifications
│       ├── middleware.py                  # ProcessRequestMiddleware (RBAC) & crawler blocker
│       ├── pagination.py                  # CustomPageNumberPagination
│       ├── permissions.py                 # DRF custom permission classes (IsSuperUser)
│       ├── storage_backends.py            # AWS S3 storage classes per media domain
│       ├── admin/                         # Django Admin + Jazzmin registrations (15 modules)
│       ├── api/
│       │   ├── urls.py                    # DRF DefaultRouter (~60 resource routes)
│       │   └── views/                     # ViewSets & APIViews + customer_dashboard/ analytics
│       ├── base/
│       │   └── mixins.py                  # Shared queryset/viewset mixins
│       ├── migrations/                    # Django schema & data migrations (0001–0104)
│       ├── models/                        # Modular domain models (18 modules)
│       ├── project/                       # Django settings/, urls.py, celery.py, wsgi.py, asgi.py
│       ├── serializers/                   # DRF serializers matching domain models (18 modules)
│       ├── tasks/                         # Celery tasks: email.py, fcm.py, import_products.py
│       ├── templates/
│       │   └── email/                     # HTML templates (registration, forgot/change password)
│       └── utils/                         # Helpers (email, category tree) & constants/
│
└── frontend/                              # Angular 17 SPA
    ├── .browserslistrc
    ├── .editorconfig
    ├── .eslintrc.json
    ├── .gitignore
    ├── angular.json
    ├── karma.conf.js
    ├── ngcc.config.js
    ├── package.json
    ├── package-lock.json
    ├── README.md                          # Frontend CLI & environment reference
    ├── rtl.config.js                      # Webpack RTL CSS build configuration
    ├── tsconfig.json
    ├── tsconfig.app.json
    ├── tsconfig.spec.json
    └── src/
        ├── index.html
        ├── main.ts
        ├── polyfills.ts
        ├── styles.scss
        ├── environments/                  # environment.ts, environment.dev.ts, environment.prod.ts
        ├── assets/                        # Media, SASS theme styles, splash-screen.css
        └── app/
            ├── app.module.ts
            ├── app-routing.module.ts
            ├── pages/                     # Dashboard & layout builder pages
            ├── proqcure/                  # App shell layout, shared UI components, partials & kt theme
            ├── _fake/                     # Optional in-memory mock API helpers (when isMockEnabled=true)
            └── modules/                   # Lazy-loaded business feature modules
                ├── account/               # User account settings
                ├── add-supplier/          # Custom supplier onboarding
                ├── auth/                  # Login, registration, JWT & route/artifact guards
                ├── boq/                   # Bill of Quantities
                ├── catlog/                # Supplier product catalog
                ├── common/                # Shared module utilities
                ├── crud/                  # Reusable CRUD helpers
                ├── customer-invoice/      # Customer invoice views
                ├── customer-quotation/    # Customer quotation review & comparison
                ├── delivery-invoice/      # Delivery & invoice approval
                ├── errors/                # 404 / error pages
                ├── home/                  # Landing / ProQcure Mart home
                ├── i18n/                  # Localization bundles (en, de, es, fr, jp, ch)
                ├── inquiry/               # Customer RFQ management
                ├── materialrequisition/   # Material Requisitions
                ├── organization/          # Org setup, members, roles & access management
                ├── projects/              # Project management
                ├── purchase-orders/       # Customer Purchase Orders
                ├── reset-password/        # Password reset flow
                ├── set-up/                # Initial organization/workspace setup
                ├── suggestions/           # User suggestions
                ├── supplier-do/           # Supplier Delivery Orders
                ├── supplier-inquiry/      # Supplier incoming RFQs
                ├── supplier-invoice/      # Supplier Invoices
                ├── supplier-purchase-order/ # Supplier incoming POs
                └── wizards/               # Multi-step onboarding/workflow wizards
```

---

## System Architecture

See [`docs/architecture.md`](docs/architecture.md) for the architecture diagram, JWT request lifecycle, simplified domain relationships, and backend module summary.

---

## API Overview

All API endpoints are served under `/api/` (configured in [`backend/qpms/project/urls.py`](backend/qpms/project/urls.py) and [`backend/qpms/api/urls.py`](backend/qpms/api/urls.py)):

- **Authentication & User:** `/api/token/`, `/api/token/refresh/`, `/api/token/verify/`, `/api/user/`, `/api/me/`, `/api/verify-email/<key>/`, `/api/forgot-password/`, `/api/change-password/...`, `/api/password-change/`, `/api/user-profile/`
- **Organization & RBAC:** `/api/company/`, `/api/company/documents/`, `/api/organizations/members/`, `/api/organizations/member-types/`, `/api/organizations/departments/`, `/api/organizations/designations/`, `/api/organizations/work-address/`, `/api/organizations/role/`, `/api/artifacts/`, `/api/role-artifact-mapping/`
- **Customer Procurement:** `/api/projects/`, `/api/boq/`, `/api/boq-items/`, `/api/material-requisition/`, `/api/material-requisition-items/`, `/api/fav-supplier-group/`, `/api/fav-supplier/`, `/api/inquiry/`, `/api/inquiry-item/`, `/api/inquiry-item-supplier/`, `/api/inquiry/price/comparison/...`, `/api/supplier/quotation-analyser/`, `/api/customer/quotation/`, `/api/purchase-order/`, `/api/customer/delivery-order/`, `/api/customer/invoice/`
- **Supplier & Catalog:** `/api/supplier-onboarding/`, `/api/categories/`, `/api/products/`, `/api/product-specification/`, `/api/import-product/`, `/api/import-category/`, `/api/quotation/`, `/api/supplier/purchase-order/`, `/api/delivery-order/`, `/api/invoice/`
- **ProQcure Mart:** `/api/proqcure-mart/products/`, `/api/proqcure-mart/products/review/`, `/api/proqcure-mart/products/inquiry/`, `/api/proqcure-mart/saves-products/`, `/api/proqcure-mart/report-products/`, `/api/proqcure-mart/organization/details/`, `/api/proqcure-mart/organization/review/`
- **Analytics Dashboards:** `/api/customer/dashboard/{boq,mr,inquiry,project-cost,project-summary,project-status,purchase-order,delivery-order,invoice,category-spend,category-spend-supplier}/`
- **Admin:** `/admin/` (Django Admin with Jazzmin)

---

## Getting Started

### Prerequisites

- **Docker & Docker Compose** (recommended for backend stack), **or**
- **Python 3.9+**, **Node.js 18+**, **MySQL 8.0**, and **Redis**

---

### Option A: Run Backend Stack with Docker Compose

1. Create `backend/.env` from the template:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Update `backend/.env` with your `DJANGO_SECRET_KEY` and any optional SMTP/S3 credentials.
3. Build and start MySQL, Redis, and the Django/Celery/nginx container:
   ```bash
   docker compose up --build
   ```
   - **API:** `http://localhost:8000/api`
   - **Django Admin:** `http://localhost:8000/admin`

---

### Option B: Run Locally (Without Docker)

#### 1. Backend (Django API)

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS / Linux:
# source venv/bin/activate

pip install -r requirements/base.txt
cp .env.example .env
```

Set the environment variables from `.env` in your shell (updating `RDS_HOSTNAME=localhost` and `CELERY_BROKER=redis://localhost:6379/0` for local non-Docker services), then run:

```bash
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Start Celery worker and Celery Beat in separate terminals (with the virtual environment activated):

```bash
celery -A qpms.project.celery worker -l info
celery -A qpms.project.celery beat -l info
```

#### 2. Frontend (Angular 17)

```bash
cd frontend
npm install
npm start
```

The Angular development server runs at `http://localhost:4200`.

---

## Environment Variables

All backend secrets and service connections are loaded from environment variables (see [`backend/.env.example`](backend/.env.example)):

| Variable | Description | Default / Example |
|---|---|---|
| `DJANGO_SECRET_KEY` | Django cryptographic signing key | `replace-with-a-long-random-string` |
| `DJANGO_DEBUG` | Enable debug mode (`True`/`False`) | `True` |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated allowed hostnames | `localhost,127.0.0.1` |
| `DJANGO_CSRF_TRUSTED_ORIGINS` | Comma-separated trusted origins | `http://localhost:4200,http://localhost:8000` |
| `DEFAULT_SITE_DOMAIN` | Frontend base URL used in email links | `http://localhost:4200` |
| `RDS_DB_NAME` | MySQL database name | `proqcure` |
| `RDS_USERNAME` | MySQL username | `proqcure` |
| `RDS_PASSWORD` | MySQL password | `proqcure` |
| `RDS_HOSTNAME` | MySQL host (`db` in Docker, `localhost` locally) | `db` |
| `RDS_PORT` | MySQL port | `3306` |
| `CELERY_BROKER` | Redis URL for Celery broker & backend | `redis://redis:6379/0` |
| `EMAIL_HOST` | SMTP host | `smtp.gmail.com` |
| `EMAIL_PORT` | SMTP port | `587` |
| `EMAIL_HOST_USER` | SMTP username | *(empty)* |
| `EMAIL_HOST_PASSWORD` | SMTP password / app password | *(empty)* |
| `DEFAULT_FROM_EMAIL` | Sender address for outgoing emails | *(empty)* |
| `USE_S3` | Enable AWS S3 media/static storage (`True`/`False`) | `False` |
| `AWS_ACCESS_KEY_ID` | AWS access key (if `USE_S3=True`) | *(empty)* |
| `AWS_SECRET_ACCESS_KEY` | AWS secret key (if `USE_S3=True`) | *(empty)* |
| `AWS_STORAGE_BUCKET_NAME` | S3 bucket name (if `USE_S3=True`) | *(empty)* |
| `SLACK_WEBHOOK_URL` | Optional Slack webhook for error alerts | *(empty)* |

---

## Frontend Configuration & Build

- API base URL and app settings are defined in:
  - [`frontend/src/environments/environment.ts`](frontend/src/environments/environment.ts) (`http://localhost:8000/api`)
  - [`frontend/src/environments/environment.dev.ts`](frontend/src/environments/environment.dev.ts)
  - [`frontend/src/environments/environment.prod.ts`](frontend/src/environments/environment.prod.ts)
- Production build:
  ```bash
  cd frontend
  npm run build:prod
  ```
  Compiled assets are output to `frontend/dist/`.

---

## License

This repository is shared for portfolio and demonstration purposes.
