const http = require('http');

const PORT = process.env.PORT || 3001;
const HOST = 'localhost';

const options = {
  hostname: HOST,
  port: PORT,
  path: '/api/entity3?entity1Id=test',
  method: 'GET',
  timeout: 2000
};

const req = http.request(options, (res) => {
  console.log(`Server is running. Status: ${res.statusCode}`);
  console.log(`Response headers:`, res.headers);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log(`   Response body:`, data);
    process.exit(0);
  });
});

req.on('error', (error) => {
  console.error(`Server is not responding:`, error.message);
  console.error(`Make sure the server is running on port ${PORT}`);
  process.exit(1);
});

req.on('timeout', () => {
  console.error(`Request timeout`);
  req.destroy();
  process.exit(1);
});

req.end();

