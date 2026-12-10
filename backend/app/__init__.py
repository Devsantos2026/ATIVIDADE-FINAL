import os

from flask import Flask

from . import db
from .routes import api
from .seed import seed_if_empty

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))


def create_app(config=None):
    app = Flask(__name__, static_folder=os.path.join(ROOT, "frontend"), static_url_path="")
    app.config.from_mapping(
        DATABASE=os.environ.get("ESTOQUE_DB", os.path.join(ROOT, "instance", "estoque.db")),
        SEED_DEMO_ITEMS=True,
    )
    if config:
        app.config.update(config)

    os.makedirs(os.path.dirname(app.config["DATABASE"]), exist_ok=True)
    db.init_app(app)
    app.register_blueprint(api, url_prefix="/api")

    @app.get("/")
    def index():
        return app.send_static_file("index.html")

    with app.app_context():
        db.init_db()
        seed_if_empty(app.config["SEED_DEMO_ITEMS"])

    return app
