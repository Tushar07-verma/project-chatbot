const { readData, verifyToken } = require('./utils');

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') return { statusCode: 405, body: 'Not Allowed' };

  const adminToken = verifyToken(event.headers.authorization);
  if (!adminToken || adminToken.role !== 'admin') {
    return { statusCode: 403, body: JSON.stringify({ error: 'Forbidden' }) };
  }

  try {
    const users = readData('users.json');
    const safeUsers = users.map(u => ({ username: u.username }));
    
    return { statusCode: 200, body: JSON.stringify({ users: safeUsers }) };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Server Error' }) };
  }
};
