const { readData, verifyToken } = require('./utils');

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') return { statusCode: 405, body: 'Not Allowed' };

  const userToken = verifyToken(event.headers.authorization);
  if (!userToken) return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };

  const searchName = event.queryStringParameters.username;
  if (!searchName) return { statusCode: 400, body: JSON.stringify({ error: 'Missing username parameter' }) };

  try {
    const users = readData('users.json');
    const userFound = users.find(u => u.username === searchName);

    if (userFound) {
      return { 
        statusCode: 200, 
        body: JSON.stringify({ user: { username: userFound.username } }) 
      };
    } else {
      return { 
        statusCode: 404, 
        body: JSON.stringify({ error: 'User not found' }) 
      };
    }
  } catch (error) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Server Error' }) };
  }
};
