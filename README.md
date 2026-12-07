# ProQcure: Procurement & Project Material Management System

ProQcure is a full-stack, multi-tenant procurement platform for construction and project-based businesses. It covers the whole buying cycle in one place: **BOQ → Material Requisition → Inquiry (RFQ) → Quotation → Purchase Order → Delivery Order → Invoice**. Customers and suppliers each get their own portal and dashboards.

> **Screenshots:** add images to [`docs/screenshots/`](docs/screenshots/) and link them here.

---

## Features

- **Multi-tenant organizations** with company onboarding, members, roles and role-based access to screens (artifacts).
- **Procurement workflow**
  - Bill of Quantities (BOQ) and Material Requisitions per project
  - Inquiries/RFQs sent to multiple suppliers
  - Supplier quotations with revisions, discounts, taxes and currency conversion
  - Purchase Orders with an approval flow
  - Delivery Orders and Invoices with attachments, notes and terms
- **Supplier management**: onboarding, custom suppliers and a product catalogue (ProQcure Mart).
- **Bulk product import** from Excel, processed in the background with Celery.
- **Customer dashboards**: spend by category and supplier, project cost, status and summary, plus PO, DO and invoice analytics.
- **Notifications**: templated emails and Firebase (FCM) push notifications sent from Celery tasks.
- **Admin panel** built on Django Admin with the Jazzmin theme.
- **Multi-language UI** (i18n) in the Angular frontend.

## Tech Stack

| Layer          | Technology |
|----------------|------------|
| Frontend       | Angular 17, TypeScript, Angular Material, ng-bootstrap, ngx-translate, CKEditor |
| Backend        | Python 3.9, Django 4.2, Django REST Framework, SimpleJWT authentication |
| Async / Jobs   | Celery, Celery Beat, Redis |
| Database       | MySQL |
| Storage        | Local media or AWS S3 (`django-storages` / boto3) |
| Notifications  | SMTP email, Firebase Cloud Messaging (`fcm-django`) |
| DevOps         | Docker, nginx + Gunicorn, docker-compose |

## Project Structure

```
proqcure/
├── backend/                 # Django REST API
│   ├── manage.py
│   ├── qpms/
│   │   ├── api/             # URL router (~60 REST endpoints) and viewsets
│   │   ├── models/          # Domain models (organization, quotation, purchase_order, invoice…)
│   │   ├── serializers/
│   │   ├── admin/           # Django admin configuration
│   │   ├── tasks/           # Celery tasks: email, push notifications, product import
│   │   ├── migrations/
│   │   └── project/         # settings, urls, celery, wsgi/asgi
│   ├── requirements/base.txt
│   ├── nginx/django_nginx.conf
│   ├── Dockerfile
│   ├── docker-entrypoint.sh
│   └── .env.example
├── frontend/                # Angular 17 single-page app
│   └── src/app/
│       ├── modules/         # Feature modules: boq, inquiry, purchase-orders, supplier-*, customer-*, …
│       ├── pages/           # Dashboard
│       └── proqcure/        # Layout, shared components, partials
├── docs/
│   ├── architecture.md
│   └── screenshots/
└── docker-compose.yml
```

See [docs/architecture.md](docs/architecture.md) for how the pieces connect.

## Getting Started

### Prerequisites
- Python 3.9+, Node.js 18+, MySQL 8, Redis
- Or just Docker and Docker Compose

### Option A: Docker (backend)

```bash
cp backend/.env.example backend/.env    # then edit values
docker compose up --build
```
The API runs at `http://localhost:8000/api` and the admin panel at `http://localhost:8000/admin`.

### Option B: Run locally

**Backend**
```bash
cd backend
python -m venv venv
venv\Scripts\activate            # Windows  (macOS/Linux: source venv/bin/activate)
pip install -r requirements/base.txt
cp .env.example .env              # set DB credentials etc., then load them into your shell
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Background workers, in separate terminals:
```bash
celery -A qpms.project.celery worker -l info
celery -A qpms.project.celery beat -l info
```

**Frontend**
```bash
cd frontend
npm install
npm start                          # http://localhost:4200
```
The API URL is set in `frontend/src/environments/environment*.ts` and defaults to `http://localhost:8000/api`.

## Environment Variables

All secrets are read from environment variables. See [`backend/.env.example`](backend/.env.example) for the full list (Django secret key, database, Redis, SMTP, AWS S3).

## My Role

<!-- Fill this in: what you personally built, e.g. modules, APIs, dashboards, integrations. -->

## License

This repository is shared for portfolio purposes.
