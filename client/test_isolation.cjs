const axios = require('axios');

async function runTests() {
  const api = axios.create({ baseURL: 'http://localhost:5000/api' });
  
  try {
    console.log('\n--- Logging in as Campus Cafe Vendor ---');
    const login1 = await api.post('/auth/login', { email: 'campuscafe@demo.com', password: 'Vendor@123' });
    const token1 = login1.data.token;
    console.log('Login successful');

    const shop1 = await api.get('/shops/my-shop', { headers: { Authorization: `Bearer ${token1}` } });
    console.log('My Shop:', shop1.data.name);

    console.log('\n--- Logging in as Food Court Vendor ---');
    const login2 = await api.post('/auth/login', { email: 'foodcourt@demo.com', password: 'Vendor@123' });
    const token2 = login2.data.token;
    console.log('Login successful');

    const shop2 = await api.get('/shops/my-shop', { headers: { Authorization: `Bearer ${token2}` } });
    console.log('My Shop:', shop2.data.name);

    console.log('\n--- Vendor 1 Attempting to update Vendor 2 Shop ---');
    try {
      await api.put(`/shops/${shop2.data._id}`, { isOpen: false }, { headers: { Authorization: `Bearer ${token1}` } });
      console.log('FAILED: Vendor 1 updated Vendor 2 shop!');
    } catch (e) {
      console.log('SUCCESS: Blocked -', e.response.data.message);
    }
    
    console.log('\n--- Vendor 1 attempting to add menu item ---');
    const addMenu = await api.post('/menu', { name: 'Test Item', price: 10 }, { headers: { Authorization: `Bearer ${token1}` } });
    console.log(`Menu added. Which shop did it go to? ${addMenu.data.shopId === shop1.data._id ? 'Campus Cafe (Correct)' : 'Wrong Shop'}`);

  } catch (error) {
    console.error('Test Failed:', error.response ? error.response.data : error.message);
  }
}

runTests();
