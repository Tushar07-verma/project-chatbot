const { readData, verifyToken } = require('./utils');

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') return { statusCode: 405, body: 'Not Allowed' };

  const token = verifyToken(event.headers.authorization);
  if (!token) return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };

  const isAdminReq = event.queryStringParameters && event.queryStringParameters.admin === 'true';

  try {
    const chats = readData('chats.json');

    if (isAdminReq) {
      if (token.role !== 'admin') {
        return { statusCode: 403, body: JSON.stringify({ error: 'Forbidden' }) };
      }
      return { statusCode: 200, body: JSON.stringify({ chats }) };
    } else {
      const myUsername = token.username;
      const myChats = chats.filter(c => c.sender === myUsername || c.receiver === myUsername);
      return { statusCode: 200, body: JSON.stringify({ chats: myChats }) };
    }
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Server Error' }) };
  }
};
