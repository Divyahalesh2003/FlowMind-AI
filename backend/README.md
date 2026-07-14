# FlowMind AI Python Backend

This backend is now implemented with Python and FastAPI.

## Setup

```bash
python -m pip install -r requirements.txt
```

## Run

```bash
python -m uvicorn main:app --reload --host 0.0.0.0 --port 5000
```

## API

The Python backend keeps the same frontend-facing routes:

- `GET /api/ping`
- `POST /api/execute`
- `POST /api/explain`
- `POST /api/iterate`
- `GET /api/settings`
- `POST /api/settings`
- `POST /api/test-connection`
- `POST /api/diagrams/save`
- `GET /api/diagrams`
- `GET /api/diagrams/{id}`
- `DELETE /api/diagrams/{id}`
