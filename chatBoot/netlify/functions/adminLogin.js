const { generateToken } = require('./utils');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Not Allowed' };

  try {
    const { username, password } = JSON.parse(event.body);
    
    if (username === 'tushar' && password === 'verma') {
      const token = generateToken({ username, role: 'admin' });
      return { statusCode: 200, body: JSON.stringify({ token }) };
    } else {
      return { statusCode: 401, body: JSON.stringify({ error: 'Invalid admin credentials' }) };
    }
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Server Error' }) };
  }
};
