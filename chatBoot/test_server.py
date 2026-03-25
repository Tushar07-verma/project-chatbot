from flask import Flask, request, jsonify, send_from_directory, redirect
import json
import os
from datetime import datetime
import hashlib
import base64

app = Flask(__name__, static_folder='public', static_url_path='')

DATA_DIR = os.path.join(os.path.dirname(__file__), 'data')
USERS_FILE = os.path.join(DATA_DIR, 'users.json')
CHATS_FILE = os.path.join(DATA_DIR, 'chats.json')

# Ensure files exist
os.makedirs(DATA_DIR, exist_ok=True)
for f in [USERS_FILE, CHATS_FILE]:
    if not os.path.exists(f):
        with open(f, 'w') as fh:
            json.dump([], fh)

def read_data(filepath):
    with open(filepath, 'r') as f:
        try: return json.load(f)
        except: return []

def write_data(filepath, data):
    with open(filepath, 'w') as f:
        json.dump(data, f, indent=2)

# Very basic JWT simulation to match the frontend expectations
def generate_token(username, role='user'):
    payload = {"username": username, "role": role}
    # Base64 encode it so the frontend atob() successfully parses it
    encoded = base64.b64encode(json.dumps(payload).encode()).decode()
    return f"header.{encoded}.signature"

def verify_token(req):
    auth = req.headers.get("Authorization")
    if not auth: return None
    try:
        token = auth.split(" ")[1]
        payload = token.split(".")[1]
        decoded = base64.b64decode(payload).decode()
        return json.loads(decoded)
    except:
        return None

# Routes to serve static HTML files
@app.route('/')
def index():
    return send_from_directory('public', 'index.html')

@app.route('/admin-tushar-786')
def admin_secret():
    return send_from_directory('public', 'admin.html')

@app.route('/<path:path>')
def serve_static(path):
    if os.path.exists(os.path.join('public', path)):
        return send_from_directory('public', path)
    return send_from_directory('public', 'index.html')

# API Routes mimicking Netlify Functions
@app.route('/api/register', methods=['POST'])
def register():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    users = read_data(USERS_FILE)
    if any(u['username'] == username for u in users):
        return jsonify({"error": "Username already exists"}), 400
    
    # basic hash
    hashed = hashlib.sha256(password.encode()).hexdigest()
    users.append({"username": username, "password": hashed})
    write_data(USERS_FILE, users)
    return jsonify({"message": "Registration successful"}), 201

@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    users = read_data(USERS_FILE)
    hashed = hashlib.sha256(password.encode()).hexdigest()
    user = next((u for u in users if u['username'] == username and u['password'] == hashed), None)
    
    if not user:
        return jsonify({"error": "Invalid credentials"}), 401
    
    return jsonify({"message": "Login successful", "token": generate_token(username)}), 200

@app.route('/api/searchUser', methods=['GET'])
def search_user():
    token = verify_token(request)
    if not token: return jsonify({"error": "Unauthorized"}), 401
    
    username = request.args.get('username')
    users = read_data(USERS_FILE)
    if any(u['username'] == username for u in users):
        return jsonify({"user": {"username": username}}), 200
    return jsonify({"error": "User not found"}), 404

@app.route('/api/getChats', methods=['GET'])
def get_chats():
    token = verify_token(request)
    if not token: return jsonify({"error": "Unauthorized"}), 401
    
    chats = read_data(CHATS_FILE)
    if request.args.get('admin') == 'true':
        if token.get('role') != 'admin':
            return jsonify({"error": "Forbidden"}), 403
        return jsonify({"chats": chats}), 200
        
    username = token.get('username')
    my_chats = [c for c in chats if c['sender'] == username or c['receiver'] == username]
    return jsonify({"chats": my_chats}), 200

@app.route('/api/getMessages', methods=['GET'])
def get_messages():
    token = verify_token(request)
    if not token: return jsonify({"error": "Unauthorized"}), 401
    
    peer = request.args.get('user')
    me = token.get('username')
    chats = read_data(CHATS_FILE)
    
    messages = [c for c in chats if (c['sender'] == me and c['receiver'] == peer) or (c['sender'] == peer and c['receiver'] == me)]
    return jsonify({"messages": messages}), 200

@app.route('/api/sendMessage', methods=['POST'])
def send_message():
    token = verify_token(request)
    if not token: return jsonify({"error": "Unauthorized"}), 401
    
    data = request.json
    receiver = data.get('receiver')
    message = data.get('message')
    
    chats = read_data(CHATS_FILE)
    chats.append({
        "sender": token.get('username'),
        "receiver": receiver,
        "message": message,
        "timestamp": datetime.utcnow().isoformat() + "Z"
    })
    write_data(CHATS_FILE, chats)
    return jsonify({"message": "Sent"}), 201

# Admin Routes
@app.route('/api/adminLogin', methods=['POST'])
def admin_login():
    data = request.json
    if data.get('username') == 'tushar' and data.get('password') == 'verma':
        return jsonify({"token": generate_token('tushar', 'admin')}), 200
    return jsonify({"error": "Invalid admin credentials"}), 401

@app.route('/api/getUsers', methods=['GET'])
def get_users():
    token = verify_token(request)
    if not token or token.get('role') != 'admin':
        return jsonify({"error": "Forbidden"}), 403
    
    users = read_data(USERS_FILE)
    safe_users = [{"username": u["username"]} for u in users]
    return jsonify({"users": safe_users}), 200

if __name__ == '__main__':
    app.run(port=8000, debug=True)
