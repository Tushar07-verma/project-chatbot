const { readData, writeData, hashPassword } = require('./utils');

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' };

  try {
    const { username, password } = JSON.parse(event.body);
    
    if (!username || !password) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Username and password required' }) };
    }

    const users = readData('users.json');
    if (users.find(u => u.username === username)) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Username already exists' }) };
    }

    // Hash consistently with Python server (SHA256)
    const hashedPassword = hashPassword(password);
    users.push({ username, password: hashedPassword });
    
    writeData('users.json', users);

    return { 
      statusCode: 201, 
      body: JSON.stringify({ message: 'Registration successful' }) 
    };
  } catch (error) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Internal Server Error' }) };
  }
};
