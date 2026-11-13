FROM python:3.11-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

COPY services/llm_engine/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

COPY services/llm_engine/ /app/services/llm_engine/
COPY prompts/ /app/prompts/

ENV PYTHONPATH=/app
EXPOSE 8001

CMD ["python", "-m", "uvicorn", "services.llm_engine.worker:app", "--host", "0.0.0.0", "--port", "8001"]
