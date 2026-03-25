const { readData, writeData, verifyToken } = require('./utils');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Not Allowed' };

  const userToken = verifyToken(event.headers.authorization);
  if (!userToken) return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };

  try {
    const { receiver, message } = JSON.parse(event.body);
    if (!receiver || !message) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Receiver and message required' }) };
    }

    const chats = readData('chats.json');
    chats.push({
      sender: userToken.username,
      receiver,
      message,
      timestamp: new Date().toISOString()
    });
    
    writeData('chats.json', chats);
    return { statusCode: 201, body: JSON.stringify({ message: 'Sent' }) };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Server Error' }) };
  }
};
