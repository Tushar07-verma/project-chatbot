const { readData, verifyToken } = require('./utils');

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') return { statusCode: 405, body: 'Not Allowed' };

  const userToken = verifyToken(event.headers.authorization);
  if (!userToken) return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };

  const peer = event.queryStringParameters.user;
  if (!peer) return { statusCode: 400, body: JSON.stringify({ error: 'Missing user parameter' }) };

  try {
    const chats = readData('chats.json');
    const me = userToken.username;
    
    const messages = chats.filter(c => 
      (c.sender === me && c.receiver === peer) || 
      (c.sender === peer && c.receiver === me)
    );

    return { statusCode: 200, body: JSON.stringify({ messages }) };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Server Error' }) };
  }
};
