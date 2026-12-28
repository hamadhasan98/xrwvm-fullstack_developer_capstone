import logging
import os
from urllib.parse import quote

import requests
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

backend_url = os.getenv(
    'backend_url', default="http://localhost:3030")
sentiment_analyzer_url = os.getenv(
    'sentiment_analyzer_url',
    default="http://localhost:5050/")

TIMEOUT = 10


def get_request(endpoint, **kwargs):
    # Return the JSON from the back end, or None if the call fails
    request_url = backend_url.rstrip('/') + endpoint
    try:
        response = requests.get(request_url, params=kwargs, timeout=TIMEOUT)
        response.raise_for_status()
        return response.json()
    except (requests.RequestException, ValueError) as error:
        logger.error("GET %s failed: %s", request_url, error)
        return None


def analyze_review_sentiments(text):
    # A slash would split the URL path of the analyzer, so replace it
    request_url = (sentiment_analyzer_url.rstrip('/') + "/analyze/"
                   + quote(text.replace('/', ' '), safe=''))
    try:
        response = requests.get(request_url, timeout=TIMEOUT)
        response.raise_for_status()
        return response.json()
    except (requests.RequestException, ValueError) as error:
        logger.error("Sentiment analysis failed: %s", error)
        return None


def post_review(data_dict):
    # Return the saved review, or None if the call fails
    request_url = backend_url.rstrip('/') + "/insert_review"
    try:
        response = requests.post(request_url, json=data_dict, timeout=TIMEOUT)
        response.raise_for_status()
        return response.json()
    except (requests.RequestException, ValueError) as error:
        logger.error("POST %s failed: %s", request_url, error)
        return None
