
from flask import Flask, jsonify
from flask_cors import CORS

app = Flask(__name__)

CORS(app, resources={
    r"/api/*": {
        "origins": "http://localhost:5173"
    }
})


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "Wayfare Backend is running!"
    })


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "success",
        "message": "Backend is working"
    })


if __name__ == "__main__":
    app.run(debug=True, port=5000)
