"""Camada de rotas/controladores: recebe HTTP, delega ao modelo, devolve JSON."""
import os
from urllib.parse import quote

from flask import Blueprint, current_app, jsonify, request

from . import models
from .models import AppError

api = Blueprint("api", __name__)


@api.errorhandler(AppError)
def handle_app_error(err):
    return jsonify(error=err.message), err.status


def _body():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise models.Invalid("Envie um corpo JSON válido.")
    return data


@api.get("/shelves")
def shelves():
    return jsonify(models.list_shelves())


@api.get("/summary")
def summary():
    return jsonify(models.summary())


@api.get("/movements")
def movements():
    limit = request.args.get("limit", 30, type=int)
    return jsonify(models.list_movements(limit))


@api.post("/items")
def create_item():
    d = _body()
    item = models.create_item(d.get("shelf_id"), d.get("name"), d.get("quantity"), d.get("unit_price"))
    return jsonify(item), 201


@api.patch("/items/<int:item_id>")
def update_item(item_id):
    d = _body()
    return jsonify(models.update_item(item_id, d.get("name"), d.get("unit_price")))


@api.post("/items/<int:item_id>/movement")
def move_item(item_id):
    d = _body()
    return jsonify(models.move_item(item_id, d.get("kind"), d.get("quantity"), d.get("unit_price")))


@api.delete("/items/<int:item_id>")
def delete_item(item_id):
    models.delete_item(item_id)
    return "", 204


@api.get("/avatar")
def avatar_model():
    """Devolve o primeiro .glb/.gltf encontrado em frontend/models (ou null)."""
    folder = os.path.join(current_app.static_folder, "models")
    files = []
    if os.path.isdir(folder):
        files = sorted(f for f in os.listdir(folder) if f.lower().endswith((".glb", ".gltf")))
    return jsonify(url=f"models/{quote(files[0])}" if files else None)
