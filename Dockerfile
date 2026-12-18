# AML Intelligence — web version image.
# Stage 1 builds the browser interface (React → static HTML/CSS/JS); stage 2 runs the Python web API that serves it.
FROM node:22-alpine AS ui
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build            # writes to /src/backend/aml_intel/web

FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 \
    AML_MODE=web AML_HOST=0.0.0.0 AML_PORT=8080 AML_DATA_DIR=/data
# Tesseract OCR for scanned screening reports (English + Greek); everything else is pure Python wheels.
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-eng tesseract-ocr-ell \
    && rm -rf /var/lib/apt/lists/* && useradd --uid 10001 --create-home --shell /usr/sbin/nologin aml && mkdir -p /data && chown aml:aml /data
WORKDIR /app
COPY requirements.txt requirements.lock ./
RUN pip install --no-cache-dir -r requirements.lock
COPY backend/ backend/
COPY --from=ui /src/backend/aml_intel/web backend/aml_intel/web
USER aml
WORKDIR /app/backend
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/api/health', timeout=4)"
CMD ["python", "web_server.py"]
