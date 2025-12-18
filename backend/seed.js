const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

const seedUsers = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/alphagrid');
    console.log('Connected to MongoDB');

    // Clear existing users
    await User.deleteMany({});

    // Create sample users
    const users = [
      {
        email: 'clinician@alphagrid.com',
        password: 'password123',
        name: 'Dr. Sarah Johnson',
        role: 'clinician'
      },
      {
        email: 'reviewer@alphagrid.com',
        password: 'password123',
        name: 'Dr. Michael Chen',
        role: 'reviewer'
      },
      {
        email: 'admin@alphagrid.com',
        password: 'password123',
        name: 'Admin User',
        role: 'admin'
      }
    ];

    for (const userData of users) {
      const user = new User(userData);
      await user.save();
      console.log(`✅ Created user: ${user.email} (${user.role})`);
    }

    console.log('\n🎉 Seed completed successfully!');
    console.log('\nLogin credentials:');
    console.log('Clinician: clinician@alphagrid.com / password123');
    console.log('Reviewer: reviewer@alphagrid.com / password123');
    console.log('Admin: admin@alphagrid.com / password123');

    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seedUsers();


