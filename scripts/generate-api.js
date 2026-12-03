// Script tải Swagger spec từ backend và tự động sinh TypeScript API client
const https = require('https');
const http = require('http');
const fs = require('fs');
const { execSync } = require('child_process');

const swaggerUrl =
  process.env.SWAGGER_URL || 'https://localhost:5094/swagger/v1/swagger.json';

const runCodegen = () => {
  console.log('Generating TypeScript API client from swagger.json...');
  execSync(
    'npx openapi-typescript-codegen --input swagger.json --output src/services/generated --client fetch',
    { stdio: 'inherit' },
  );
  console.log('API client generated successfully in src/services/generated!');
};

const client = swaggerUrl.startsWith('https') ? https : http;
const options = swaggerUrl.startsWith('https')
  ? { agent: new https.Agent({ rejectUnauthorized: false }) }
  : {};

console.log(`Fetching Swagger schema from: ${swaggerUrl}`);

const req = client.get(swaggerUrl, options, (res) => {
  if (res.statusCode !== 200) {
    console.warn(`Server returned HTTP ${res.statusCode}.`);
    if (fs.existsSync('swagger.json')) {
      console.log('Falling back to existing local swagger.json file...');
      runCodegen();
      return;
    }
    process.exit(1);
  }

  let rawData = '';
  res.on('data', (chunk) => {
    rawData += chunk;
  });
  res.on('end', () => {
    fs.writeFileSync('swagger.json', rawData, 'utf-8');
    console.log('Saved swagger.json successfully.');
    runCodegen();
  });
});

req.on('error', (err) => {
  console.warn(`Cannot connect to live backend (${err.message}).`);
  if (fs.existsSync('swagger.json')) {
    console.log('Falling back to existing local swagger.json file...');
    runCodegen();
  } else {
    console.error('No local swagger.json found. Please start backend or provide swagger.json.');
    process.exit(1);
  }
});

