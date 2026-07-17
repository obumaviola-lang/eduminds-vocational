# app/weather_service.py
"""
Weather service for EduMinds.

Fetches current weather conditions for Yenagoa, Bayelsa (Nigeria) from the
OpenWeatherMap API and uses the Gemini AI service to produce a context-aware
vocational learning tip for the day.

All API credentials are read strictly from environment variables via
``os.getenv`` so that no secrets are embedded in source code.
"""

import logging
import os

import requests

from app.ai_service import generate_weather_advice

logger = logging.getLogger(__name__)

_LOCATION = "Yenagoa, Bayelsa"
_LOCATION_QUERY = "Yenagoa,NG"
_OW_URL = "https://api.openweathermap.org/data/2.5/weather"


def fetch_bayelsa_weather() -> dict:
    """Return current weather for Yenagoa/Bayelsa and an AI vocational tip.

    The weather reading is fetched from OpenWeatherMap when the environment
    variable ``OPENWEATHER_API_KEY`` is present.  If the key is absent or the
    upstream request fails the function falls back to representative mock data
    so the endpoint always returns a successful response.

    Returns:
        dict with keys:
            location (str): Human-readable city/state name.
            condition (str): Weather condition label (e.g. "Rain", "Clear").
            description (str): Detailed description (e.g. "light rain").
            temperature_c (float): Temperature in degrees Celsius.
            humidity_percent (int): Relative humidity percentage.
            vocational_advice (str): AI-generated Vocational Focus for the day.
            source (str): Either ``"openweathermap"`` or ``"mock"``.
    """
    openweather_key = os.getenv("OPENWEATHER_API_KEY", "").strip()

    condition = "Clear"
    temperature_c = 29.0
    humidity = 75
    description = "clear sky"
    source = "mock"

    if openweather_key:
        try:
            resp = requests.get(
                _OW_URL,
                params={
                    "q": _LOCATION_QUERY,
                    "appid": openweather_key,
                    "units": "metric",
                },
                timeout=10,
            )
            resp.raise_for_status()
            data = resp.json()
            weather_list = data.get("weather", [{}])
            condition = weather_list[0].get("main", condition)
            description = weather_list[0].get("description", description)
            temperature_c = data.get("main", {}).get("temp", temperature_c)
            humidity = data.get("main", {}).get("humidity", humidity)
            source = "openweathermap"
        except requests.exceptions.Timeout:
            logger.warning("OpenWeather API timed out; using mock weather data.")
        except requests.exceptions.HTTPError as ex:
            logger.warning("OpenWeather API HTTP error: %s; using mock weather data.", ex)
        except Exception as ex:
            logger.warning("OpenWeather API error: %s; using mock weather data.", ex)

    vocational_advice = generate_weather_advice(condition, temperature_c, _LOCATION)

    return {
        "location": _LOCATION,
        "condition": condition,
        "description": description,
        "temperature_c": round(temperature_c, 1),
        "humidity_percent": humidity,
        "vocational_advice": vocational_advice,
        "source": source,
    }
