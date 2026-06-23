const { MongoMemoryServer } = require('mongodb-memory-server');
const { startServer } = require('./index');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User } = require('./models');

async function launch() {
  console.log('Starting In-Memory MongoDB instance...');
  const mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  console.log(`In-Memory MongoDB is running. Connection URI: ${mongoUri}`);
  
  await startServer(5000, mongoUri);

  // Seed default admin
  const passwordHash = await bcrypt.hash('secure_password_123', 10);
  await User.create({
    name: 'Admin User',
    email: 'admin@codementor.ai',
    phone: '+919999999999',
    passwordHash,
    role: 'admin'
  });
  console.log('Seeded default admin user: email="admin@codementor.ai", password="secure_password_123"');
}

launch().catch(err => {
  console.error('Failed to boot application with memory database:', err);
  process.exit(1);
});
