const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const path = require('path');

async function testUpload() {
  try {
    const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'student@demo.com',
      password: 'Student@123'
    });
    const token = loginRes.data.token;
    console.log('Login successful, token obtained');

    const dummyImagePath = path.join(__dirname, 'test.png');

    const form = new FormData();
    form.append('image', fs.createReadStream(dummyImagePath));

    // Notice we do NOT set Content-Type header explicitly, we let FormData set it (or axios)
    const uploadRes = await axios.post('http://localhost:5000/api/profile/image', form, {
      headers: {
        Authorization: `Bearer ${token}`
        // in node.js, axios needs form.getHeaders() but in browser it does it automatically.
      }
    });

    console.log('Upload successful:', uploadRes.data);
  } catch (error) {
    console.error('Upload failed:');
    if (error.response) {
      console.error(error.response.status, error.response.data);
    } else {
      console.error(error.message);
    }
  }
}

testUpload();
