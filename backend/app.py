"""Flask application entry point for EV Battery Intelligence backend."""

import logging
from flask import Flask, jsonify
from flask_cors import CORS

from config import Config
from database import DatabaseError, fetch_one
from routes.battery import battery_bp
from routes.charging import charging_bp
from routes.explorer import explorer_bp
from routes.overview import overview_bp
from routes.range import range_bp

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("ev_battery_api")


def create_app() -> Flask:
    """Create and configure the Flask application."""
    app = Flask(__name__)
    CORS(app, resources={r"/api/*": {"origins": Config.CORS_ORIGINS}})

    app.register_blueprint(overview_bp)
    app.register_blueprint(battery_bp)
    app.register_blueprint(range_bp)
    app.register_blueprint(charging_bp)
    app.register_blueprint(explorer_bp)

    @app.get("/api/health")
    def health_check():
        counts = {}
        for tname in sorted(Config.ALLOWED_TABLES):
            row = fetch_one(f'SELECT COUNT(*) AS cnt FROM "{tname}"')
            counts[tname] = int(row["cnt"])
        return jsonify(
            {
                "status": "ok",
                "service": "EV Battery Intelligence API",
                "database": str(Config.DB_PATH.name),
                "mode": "read-only",
                "tables": counts,
                "total_records": sum(counts.values()),
            }
        )

    @app.errorhandler(DatabaseError)
    def handle_db_error(err):
        logger.exception("Database error: %s", err)
        return jsonify({"error": "Database connection or query error"}), 500

    @app.errorhandler(404)
    def handle_not_found(_err):
        return jsonify({"error": "Endpoint not found"}), 404

    @app.errorhandler(500)
    def handle_internal_error(err):
        logger.exception("Unhandled server error: %s", err)
        return jsonify({"error": "Internal server error"}), 500

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host=Config.HOST, port=Config.PORT, debug=Config.DEBUG)
