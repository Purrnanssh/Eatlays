const fs = require('fs');
const path = require('path');

async function testUpload() {
  try {
    const loginRes = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@demo.com', password: 'Student@123' })
    });
    
    if (!loginRes.ok) {
        throw new Error('Login failed: ' + loginRes.statusText);
    }
    
    const loginData = await loginRes.json();
    const token = loginData.token;
    console.log('Login successful, token obtained');

    const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
    let body = '--' + boundary + '\r\n';
    body += 'Content-Disposition: form-data; name="image"; filename="dummy.txt"\r\n';
    body += 'Content-Type: text/plain\r\n\r\n';
    body += 'This is a test file.\r\n';
    body += '--' + boundary + '--\r\n';

    const uploadRes = await fetch('http://localhost:5000/api/profile/image', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': `multipart/form-data; boundary=${boundary}`
      },
      body: body
    });

    const resText = await uploadRes.text();
    console.log('Upload status:', uploadRes.status);
    console.log('Upload response:', resText);
  } catch (error) {
    console.error('Error:', error);
  }
}

testUpload();
