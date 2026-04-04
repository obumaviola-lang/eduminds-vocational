#!/usr/bin/env python3
"""Run authenticated admin tasks against the EduMinds FastAPI backend.

Examples:
    # Create 5 sewing courses
    python scripts/admin_task_runner.py --task create-sewing-courses --count 5

    # Create an admin broadcast for a skill
    python scripts/admin_task_runner.py \
        --task create-broadcast \
        --skill-id 1 \
        --title "New class update" \
        --content "Live session starts on Monday."

    # Enroll the authenticated user in a course
    python scripts/admin_task_runner.py --task enroll-self-in-course --course-id 1
"""

from __future__ import annotations

import argparse
import getpass
import os
import sys
from typing import Any, Dict, Optional

import httpx


DEFAULT_BASE_URL = "https://eduminds-backend-b3emb3dsd5defebz.azurewebsites.net"


def login(client: httpx.Client, base_url: str, username: str, password: str) -> str:
    """Authenticate via /login and return the bearer token."""
    response = client.post(
        f"{base_url}/login",
        data={"username": username, "password": password},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    if response.status_code != 200:
        raise RuntimeError(
            f"Login failed ({response.status_code}): {response.text.strip() or 'no response body'}"
        )

    payload = response.json()
    token = payload.get("access_token")
    if not token:
        raise RuntimeError("Login response did not include access_token")
    return token


def auth_headers(token: str) -> Dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def create_course(client: httpx.Client, base_url: str, token: str, payload: Dict[str, Any]) -> httpx.Response:
    """Create a course via POST /courses."""
    return client.post(
        f"{base_url}/courses",
        json=payload,
        headers=auth_headers(token),
    )


def get_courses(client: httpx.Client, base_url: str) -> list[Dict[str, Any]]:
    response = client.get(f"{base_url}/api/courses")
    if response.status_code != 200:
        raise RuntimeError(
            f"Failed to fetch courses ({response.status_code}): "
            f"{response.text.strip() or 'no response body'}"
        )
    payload = response.json()
    if not isinstance(payload, list):
        raise RuntimeError("Unexpected /api/courses response format")
    return payload


def resolve_course_id(
    client: httpx.Client,
    base_url: str,
    course_id: Optional[int],
    course_name: Optional[str],
) -> int:
    if course_id is not None:
        return course_id
    if not course_name:
        raise RuntimeError("Provide either --course-id or --course-name")

    courses = get_courses(client, base_url)
    normalized = course_name.strip().lower()
    matches = [c for c in courses if str(c.get("name", "")).strip().lower() == normalized]
    if not matches:
        raise RuntimeError(f"No course found with name '{course_name}'")
    if len(matches) > 1:
        ids = ", ".join(str(c.get("id")) for c in matches)
        raise RuntimeError(f"Multiple courses match '{course_name}'. Use --course-id. Matches: {ids}")

    return int(matches[0]["id"])


def task_create_sewing_courses(client: httpx.Client, base_url: str, token: str, count: int) -> int:
    """Create N sewing courses as an admin operation example."""
    created = 0
    for i in range(1, count + 1):
        payload = {
            "name": f"Sewing Course {i}",
            "description": f"Hands-on sewing fundamentals module {i}.",
            "is_free": True,
            "is_featured": False,
            "price_ngn": 0.0,
            "price_usd": 0.0,
        }
        response = create_course(client, base_url, token, payload)

        if response.status_code == 201:
            created += 1
            item = response.json()
            print(f"[CREATED] id={item.get('id')} name={item.get('name')}")
            continue

        if response.status_code == 409:
            print(f"[SKIPPED] {payload['name']} already exists")
            continue

        print(
            f"[FAILED] {payload['name']} -> {response.status_code}: "
            f"{response.text.strip() or 'no response body'}"
        )

    return created


def task_create_broadcast(
    client: httpx.Client,
    base_url: str,
    token: str,
    skill_id: int,
    title: str,
    content: str,
    video_url: Optional[str],
) -> int:
    payload: Dict[str, Any] = {
        "skill_id": str(skill_id),
        "title": title,
        "content": content,
    }
    if video_url:
        payload["video_url"] = video_url

    response = client.post(
        f"{base_url}/admin/broadcast",
        data=payload,
        headers=auth_headers(token),
    )
    if response.status_code != 200:
        raise RuntimeError(
            f"Broadcast creation failed ({response.status_code}): "
            f"{response.text.strip() or 'no response body'}"
        )

    item = response.json()
    print(f"[CREATED] broadcast id={item.get('id')} title={item.get('title')}")
    return 1


def task_enroll_self_in_course(
    client: httpx.Client,
    base_url: str,
    token: str,
    course_id: Optional[int],
    course_name: Optional[str],
) -> int:
    resolved_course_id = resolve_course_id(client, base_url, course_id, course_name)
    response = client.post(
        f"{base_url}/courses/{resolved_course_id}/enroll",
        headers=auth_headers(token),
    )
    if response.status_code != 200:
        raise RuntimeError(
            f"Enrollment failed ({response.status_code}): {response.text.strip() or 'no response body'}"
        )

    payload = response.json()
    print(
        f"[DONE] course_id={resolved_course_id} enrollment_id={payload.get('enrollment_id')} "
        f"message={payload.get('message')}"
    )
    return 1


def task_update_course_pricing(
    client: httpx.Client,
    base_url: str,
    token: str,
    course_id: Optional[int],
    course_name: Optional[str],
    price_ngn: float,
    price_usd: float,
    is_free: bool,
    pricing_path: str,
) -> int:
    resolved_course_id = resolve_course_id(client, base_url, course_id, course_name)
    resolved_path = pricing_path.format(course_id=resolved_course_id)
    endpoint = f"{base_url}{resolved_path if resolved_path.startswith('/') else '/' + resolved_path}"

    response = client.put(
        endpoint,
        json={
            "price_ngn": price_ngn,
            "price_usd": price_usd,
            "is_free": is_free,
        },
        headers=auth_headers(token),
    )
    if response.status_code in (404, 405):
        raise RuntimeError(
            "Pricing update endpoint was not found on this deployment. "
            "Pass --pricing-path to match your deployed route (for example /admin/courses/{course_id}/pricing)."
        )
    if response.status_code >= 400:
        raise RuntimeError(
            f"Pricing update failed ({response.status_code}): {response.text.strip() or 'no response body'}"
        )

    print(
        f"[DONE] updated pricing for course_id={resolved_course_id} "
        f"(price_ngn={price_ngn}, price_usd={price_usd}, is_free={is_free})"
    )
    return 1


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Run authenticated admin tasks against EduMinds backend")
    parser.add_argument("--base-url", default=DEFAULT_BASE_URL, help="Backend base URL")
    parser.add_argument("--username", default="obumaniebisu", help="Admin username (or email)")
    parser.add_argument(
        "--password",
        default=os.getenv("ADMIN_PASSWORD"),
        help="Admin password (or set ADMIN_PASSWORD env var)",
    )
    parser.add_argument(
        "--task",
        default="create-sewing-courses",
        choices=[
            "create-sewing-courses",
            "create-broadcast",
            "enroll-self-in-course",
            "update-course-pricing",
        ],
        help="Task to execute after authentication",
    )
    parser.add_argument("--count", type=int, default=5, help="Number of courses to create")
    parser.add_argument("--skill-id", type=int, help="Skill ID for broadcast tasks")
    parser.add_argument("--title", help="Broadcast title")
    parser.add_argument("--content", help="Broadcast content")
    parser.add_argument("--video-url", default=None, help="Optional broadcast video URL")
    parser.add_argument("--course-id", type=int, help="Course ID for enrollment/pricing tasks")
    parser.add_argument("--course-name", help="Course name for enrollment/pricing tasks")
    parser.add_argument("--price-ngn", type=float, default=0.0, help="Course price in NGN")
    parser.add_argument("--price-usd", type=float, default=0.0, help="Course price in USD")
    parser.add_argument(
        "--is-free",
        action="store_true",
        help="Mark course as free for update-course-pricing task",
    )
    parser.add_argument(
        "--pricing-path",
        default="/admin/courses/{course_id}/pricing",
        help=(
            "Path template for pricing update endpoint. Must include {course_id}. "
            "Used only for update-course-pricing task."
        ),
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    password = args.password or getpass.getpass("Admin password: ")
    base_url = args.base_url.rstrip("/")

    try:
        with httpx.Client(timeout=30.0, follow_redirects=True) as client:
            token = login(client, base_url, args.username, password)
            print("[OK] Authenticated successfully")

            if args.task == "create-sewing-courses":
                created = task_create_sewing_courses(client, base_url, token, args.count)
                print(f"[DONE] Created {created}/{args.count} course(s)")
                return 0

            if args.task == "create-broadcast":
                if args.skill_id is None or not args.title or not args.content:
                    raise RuntimeError("create-broadcast requires --skill-id, --title, and --content")
                task_create_broadcast(
                    client=client,
                    base_url=base_url,
                    token=token,
                    skill_id=args.skill_id,
                    title=args.title,
                    content=args.content,
                    video_url=args.video_url,
                )
                return 0

            if args.task == "enroll-self-in-course":
                task_enroll_self_in_course(
                    client=client,
                    base_url=base_url,
                    token=token,
                    course_id=args.course_id,
                    course_name=args.course_name,
                )
                return 0

            if args.task == "update-course-pricing":
                task_update_course_pricing(
                    client=client,
                    base_url=base_url,
                    token=token,
                    course_id=args.course_id,
                    course_name=args.course_name,
                    price_ngn=args.price_ngn,
                    price_usd=args.price_usd,
                    is_free=args.is_free,
                    pricing_path=args.pricing_path,
                )
                return 0

            print(f"Unsupported task: {args.task}")
            return 2
    except httpx.RequestError as exc:
        print(f"Network error: {exc}")
        return 1
    except Exception as exc:  # noqa: BLE001
        print(f"Error: {exc}")
        return 1


if __name__ == "__main__":
    sys.exit(main())