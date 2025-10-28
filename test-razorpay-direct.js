// Direct Razorpay API test
// Run with: node test-razorpay-direct.js

const https = require('https');

const KEY_ID = 'rzp_test_RYtAGR76DXVmPm';
const KEY_SECRET = 'w7tV7qaPZGlnoyhmImMaeIaN';

console.log('Testing Razorpay credentials...');
console.log('Key ID:', KEY_ID);
console.log('Key Secret length:', KEY_SECRET.length);
console.log('Key Secret:', KEY_SECRET);
console.log('---');

// Create Basic Auth string
const authString = Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString('base64');
console.log('Auth string:', authString);
console.log('---');

// Test 1: Fetch payment methods
console.log('Test 1: Fetching payment methods...');
const options = {
  hostname: 'api.razorpay.com',
  path: '/v1/methods',
  method: 'GET',
  headers: {
    'Authorization': `Basic ${authString}`,
    'Content-Type': 'application/json'
  }
};

const req = https.request(options, (res) => {
  console.log('Status Code:', res.statusCode);
  console.log('Headers:', JSON.stringify(res.headers, null, 2));
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('Response:', data);
    
    if (res.statusCode === 200) {
      console.log('\n✅ SUCCESS! Credentials are valid!');
      console.log('Your Razorpay integration is working correctly.');
    } else {
      console.log('\n❌ FAILED! Authentication error.');
      console.log('Please check your credentials.');
    }
  });
});

req.on('error', (e) => {
  console.error('Request error:', e);
});

req.end();

// Test 2: Create a test order
console.log('\n---');
console.log('Test 2: Creating a test order...');

const orderData = JSON.stringify({
  amount: 10000, // ₹100 in paise
  currency: 'INR',
  receipt: 'test_receipt_' + Date.now(),
  notes: {
    test: 'true'
  }
});

const orderOptions = {
  hostname: 'api.razorpay.com',
  path: '/v1/orders',
  method: 'POST',
  headers: {
    'Authorization': `Basic ${authString}`,
    'Content-Type': 'application/json',
    'Content-Length': orderData.length
  }
};

setTimeout(() => {
  const orderReq = https.request(orderOptions, (res) => {
    console.log('Order Status Code:', res.statusCode);
    
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      console.log('Order Response:', data);
      
      if (res.statusCode === 200) {
        console.log('\n✅ SUCCESS! Order created successfully!');
        const order = JSON.parse(data);
        console.log('Order ID:', order.id);
        console.log('Amount:', order.amount / 100, 'INR');
      } else {
        console.log('\n❌ FAILED! Could not create order.');
      }
    });
  });
  
  orderReq.on('error', (e) => {
    console.error('Order request error:', e);
  });
  
  orderReq.write(orderData);
  orderReq.end();
}, 2000);
