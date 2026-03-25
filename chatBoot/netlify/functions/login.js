const { readData, generateToken, hashPassword } = require('./utils');

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' };

  try {
    const { username, password } = JSON.parse(event.body);
    const users = readData('users.json');
    
    const user = users.find(u => u.username === username);
    if (!user) {
      return { statusCode: 401, body: JSON.stringify({ error: 'Invalid credentials' }) };
    }

    // Verify hashing consistently with Python (SHA256)
    const hashedPassword = hashPassword(password);
    if (hashedPassword !== user.password) {
      return { statusCode: 401, body: JSON.stringify({ error: 'Invalid credentials' }) };
    }

    const token = generateToken({ username });

    return { 
      statusCode: 200, 
      body: JSON.stringify({ message: 'Login successful', token }) 
    };
  } catch (error) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Internal Server Error' }) };
  }
};
