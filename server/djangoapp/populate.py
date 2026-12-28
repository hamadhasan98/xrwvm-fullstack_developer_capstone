import json
from pathlib import Path

from django.db import transaction

from .models import CarMake, CarModel

CAR_RECORDS = (Path(__file__).resolve().parent.parent
               / 'database' / 'data' / 'car_records.json')

MAKE_DESCRIPTIONS = {
    'Audi': 'German maker of premium cars',
    'Kia': 'South Korean maker of value-focused cars',
    'Mercedes': 'German maker of luxury cars',
    'Nissan': 'Japanese maker of cars and SUVs',
    'Toyota': 'Japanese maker known for reliability',
}


@transaction.atomic
def initiate():
    # Skip if the cars are already loaded, to avoid duplicates
    if CarModel.objects.exists():
        print("Car data already present, nothing to add")
        return

    types = {label: value for value, label in CarModel.CAR_TYPES}
    records = json.loads(CAR_RECORDS.read_text(encoding='utf-8'))['cars']
    for record in records:
        make, _ = CarMake.objects.get_or_create(
            name=record['make'],
            defaults={'description': MAKE_DESCRIPTIONS.get(
                record['make'], record['make'])})
        car = CarModel(
            car_make=make,
            dealer_id=record['dealer_id'],
            name=record['model'],
            type=types[record['bodyType']],
            year=record['year'],
            mileage=record['mileage'])
        car.full_clean()
        car.save()
    print(f"Added {len(records)} car models")
