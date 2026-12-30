#!/bin/bash
# Run in the Skills Network lab, with a Code Engine project already active.
# Usage: bash lab_deploy.sh <dealer-api-url>
# <dealer-api-url> is the lab's public URL for port 3030.
set -euo pipefail

BACKEND_URL="${1:?Usage: bash lab_deploy.sh <dealer-api-url>}"
: "${SN_ICR_NAMESPACE:?SN_ICR_NAMESPACE is not set}"
REGISTRY="us.icr.io/$SN_ICR_NAMESPACE"
cd "$(dirname "$0")"

echo "== 1. Dealer API and MongoDB in Docker"
(cd database && docker build -t nodeapp . && docker compose up -d)

echo "== 2. Sentiment analyzer on Code Engine"
(cd djangoapp/microservices \
  && docker build -t "$REGISTRY/senti_analyzer" . \
  && docker push "$REGISTRY/senti_analyzer")
ACTION=create
if ibmcloud ce application get --name sentianalyzer >/dev/null 2>&1; then
  ACTION=update
fi
ibmcloud ce application "$ACTION" --name sentianalyzer \
  --image "$REGISTRY/senti_analyzer" --registry-secret icr-secret --port 5000
SENTIMENT_URL="$(ibmcloud ce application get --name sentianalyzer --output url)/"
curl -fsS "${SENTIMENT_URL}analyze/great"; echo

echo "== 3. Front end and database"
(cd frontend && npm install && npm run build)
python3 -m pip install -r requirements.txt
python3 manage.py migrate --noinput
echo "Create the account you will log in with:"
python3 manage.py createsuperuser

echo "== 4. Build the image and test it locally"
docker build -t "$REGISTRY/dealership" .
docker rm -f dealership-test >/dev/null 2>&1 || true
docker run -d --name dealership-test -p 8001:8000 \
  -e backend_url="$BACKEND_URL" \
  -e sentiment_analyzer_url="$SENTIMENT_URL" "$REGISTRY/dealership"
curl -fsS --retry 15 --retry-delay 2 --retry-all-errors \
  -o /dev/null http://localhost:8001/djangoapp/get_dealers
echo "Local test passed"
docker rm -f dealership-test

echo "== 5. Push and deploy to Kubernetes"
docker push "$REGISTRY/dealership"
sed -e "s|us.icr.io/your-name-space|$REGISTRY|" \
    -e "s|https://your-dealer-api-url|$BACKEND_URL|" \
    -e "s|https://your-sentiment-analyzer-url/|$SENTIMENT_URL|" \
    deployment.yaml | kubectl apply -f -
kubectl rollout restart deployment/dealership
kubectl rollout status deployment/dealership --timeout=180s

echo "== Done. Keep this running and open port 8000 in the lab:"
kubectl port-forward deployment.apps/dealership 8000:8000
