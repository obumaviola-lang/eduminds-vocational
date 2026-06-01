"""Compatibility export for decoupled backend pathing.

The canonical SQLAlchemy model is defined in app.models and re-exported here
so code using backend/app paths can import the same runtime model class.
"""

from app.models import StudentAnalytics, StudentEventType

__all__ = ["StudentAnalytics", "StudentEventType"]
