# Uncomment the required imports before adding the code

# from django.shortcuts import render
# from django.http import HttpResponseRedirect, HttpResponse
# from django.shortcuts import get_object_or_404, render, redirect
# from django.contrib import messages
# from datetime import datetime

from django.http import JsonResponse
from django.contrib.auth import login, logout, authenticate
from django.contrib.auth.models import User
import logging
import json
from urllib.parse import quote
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST
from .models import CarModel
from .populate import initiate
from .restapis import get_request, analyze_review_sentiments, post_review


# Get an instance of a logger
logger = logging.getLogger(__name__)


# Create your views here.

# Create a `login_request` view to handle sign in request
@csrf_exempt
def login_user(request):
    # Get username and password from request.POST dictionary
    data = json.loads(request.body)
    username = data['userName']
    password = data['password']
    # Try to check if provide credential can be authenticated
    user = authenticate(username=username, password=password)
    data = {"userName": username}
    if user is not None:
        # If user is valid, call login method to login current user
        login(request, user)
        data = {"userName": username, "status": "Authenticated"}
    return JsonResponse(data)


# Create a `logout_request` view to handle sign out request
def logout_request(request):
    # End the current session and return an empty username
    logout(request)
    return JsonResponse({"userName": ""})


# Create a `registration` view to handle sign up request
@csrf_exempt
def registration(request):
    data = json.loads(request.body)
    username = data.get('userName')
    password = data.get('password')
    if not username or not password:
        return JsonResponse(
            {"error": "Username and password are required"}, status=400)

    if User.objects.filter(username=username).exists():
        return JsonResponse(
            {"userName": username, "error": "Already Registered"})

    # Create the user and log them in
    user = User.objects.create_user(
        username=username,
        password=password,
        first_name=data.get('firstName', ''),
        last_name=data.get('lastName', ''),
        email=data.get('email', ''),
    )
    logger.info("Registered new user %s", username)
    login(request, user)
    return JsonResponse({"userName": username, "status": "Authenticated"})


def backend_error():
    return JsonResponse(
        {"status": 502, "message": "The dealership service is unavailable"},
        status=502)


# Return all dealerships, or only those in one state
def get_dealerships(request, state="All"):
    endpoint = "/fetchDealers"
    if state != "All":
        endpoint += "/" + quote(state, safe='')
    dealerships = get_request(endpoint)
    if dealerships is None:
        return backend_error()
    return JsonResponse({"status": 200, "dealers": dealerships})


# Return the details of one dealer
def get_dealer_details(request, dealer_id):
    dealer = get_request(f"/fetchDealer/{dealer_id}")
    if dealer is None:
        return backend_error()
    if not dealer:
        return JsonResponse(
            {"status": 404, "message": "Dealer not found"}, status=404)
    return JsonResponse({"status": 200, "dealer": dealer})


# Return the reviews of a dealer, each with its sentiment
def get_dealer_reviews(request, dealer_id):
    reviews = get_request(f"/fetchReviews/dealer/{dealer_id}")
    if reviews is None:
        return backend_error()
    for review in reviews:
        result = analyze_review_sentiments(review['review'])
        # Fall back to neutral if the analyzer cannot be reached
        review['sentiment'] = result['sentiment'] if result else "neutral"
    return JsonResponse({"status": 200, "reviews": reviews})


# Submit a review on behalf of a logged in user
@csrf_exempt
@require_POST
def add_review(request):
    if not request.user.is_authenticated:
        return JsonResponse(
            {"status": 403, "message": "Unauthorized"}, status=403)

    try:
        data = json.loads(request.body)
    except ValueError:
        data = None
    required = ['name', 'dealership', 'review', 'purchase',
                'purchase_date', 'car_make', 'car_model', 'car_year']
    if not isinstance(data, dict) or any(
            data.get(field) in (None, "") for field in required):
        return JsonResponse(
            {"status": 400, "message": "Missing review fields"}, status=400)

    if post_review(data) is None:
        return backend_error()
    return JsonResponse({"status": 200})


# Return the car makes and models for the review form
def get_cars(request):
    if not CarModel.objects.exists():
        initiate()
    cars = CarModel.objects.select_related('car_make').values_list(
        'name', 'car_make__name').distinct().order_by('car_make__name', 'name')
    return JsonResponse({"CarModels": [
        {"CarModel": model, "CarMake": make} for model, make in cars]})
