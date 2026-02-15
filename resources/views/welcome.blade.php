<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>City Mall - API</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            margin: 0;
            padding: 20px;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .container {
            background: white;
            padding: 40px;
            border-radius: 20px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            text-align: center;
            max-width: 600px;
        }
        h1 {
            color: #333;
            margin-bottom: 20px;
            font-size: 2.5em;
        }
        .api-info {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 10px;
            margin: 20px 0;
            text-align: left;
        }
        .endpoint {
            background: #e9ecef;
            padding: 10px;
            border-radius: 5px;
            margin: 10px 0;
            font-family: 'Courier New', monospace;
        }
        .status {
            display: inline-block;
            padding: 5px 15px;
            background: #28a745;
            color: white;
            border-radius: 20px;
            font-weight: bold;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🛍️ City Mall API</h1>
        <div class="status">✅ Backend Running</div>
        
        <div class="api-info">
            <h3>📡 API Endpoints</h3>
            <div class="endpoint">GET /api/health</div>
            <div class="endpoint">GET /api/products</div>
            <div class="endpoint">POST /api/auth/send-otp</div>
            <div class="endpoint">POST /api/auth/verify-otp</div>
        </div>
        
        <p><strong>🚀 Frontend:</strong> Run <code>cd frontend && npm run dev</code></p>
        <p><strong>📚 Documentation:</strong> Check README.md for complete setup</p>
    </div>
</body>
</html>
