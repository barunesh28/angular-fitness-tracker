const http = require('http');
const { URL } = require('url');

const PORT = process.env.API_PORT || 3001;
const BASIC_AUTH_USERNAME = process.env.BASIC_AUTH_USERNAME || 'admin';
const BASIC_AUTH_PASSWORD = process.env.BASIC_AUTH_PASSWORD || 'admin123';

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload));
}

function unauthorized(res) {
  sendJson(
    res,
    401,
    { message: 'Unauthorized: valid Basic authentication credentials are required.' },
    { 'WWW-Authenticate': 'Basic realm="FitnessTrackerAPI"' }
  );
}

function isAuthorized(req) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Basic ')) {
    return false;
  }

  const encodedCredentials = authHeader.split(' ')[1];
  const decodedCredentials = Buffer.from(encodedCredentials, 'base64').toString('utf8');
  const separatorIndex = decodedCredentials.indexOf(':');

  if (separatorIndex === -1) {
    return false;
  }

  const username = decodedCredentials.substring(0, separatorIndex);
  const password = decodedCredentials.substring(separatorIndex + 1);

  return username === BASIC_AUTH_USERNAME && password === BASIC_AUTH_PASSWORD;
}

function getLocation(req) {
  const xForwardedFor = req.headers['x-forwarded-for'];
  const firstProxyIp = typeof xForwardedFor === 'string' ? xForwardedFor.split(',')[0].trim() : undefined;

  return firstProxyIp || req.socket.remoteAddress || 'unknown';
}

const server = http.createServer((req, res) => {
  const requestUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && requestUrl.pathname === '/openapi.json') {
    return sendJson(res, 200, require('./openapi.json'));
  }

  if (req.method === 'GET' && requestUrl.pathname === '/api/user-login-details') {
    if (!isAuthorized(req)) {
      return unauthorized(res);
    }

    return sendJson(res, 200, {
      userId: 'U-1001',
      username: BASIC_AUTH_USERNAME,
      loginTime: new Date().toISOString(),
      loginLocation: getLocation(req),
    });
  }

  return sendJson(res, 404, { message: 'Not Found' });
});

server.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`);
});
