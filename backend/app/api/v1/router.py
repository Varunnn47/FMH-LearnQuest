from fastapi import APIRouter

from app.api.v1.endpoints import (
    auth,
    challenges,
    dashboard,
    gamification,
    health,
    projects,
    resources,
    roadmaps,
    users,
)

api_v1_router = APIRouter()
api_v1_router.include_router(health.router)
api_v1_router.include_router(auth.router)
api_v1_router.include_router(users.router)
api_v1_router.include_router(dashboard.router)
api_v1_router.include_router(roadmaps.router)
api_v1_router.include_router(projects.router)
api_v1_router.include_router(resources.router)
api_v1_router.include_router(challenges.router)
api_v1_router.include_router(gamification.router)
