const mongoose = require('mongoose');

async function resetDatabase() {
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/authapp');
    console.log('Connected to MongoDB');
    
    // Drop the database
    await mongoose.connection.db.dropDatabase();
    console.log('Database dropped');
    
    // Recreate with sample data
    const User = mongoose.model('User', new mongoose.Schema({
      username: String,
      email: String,
      password: String
    }));
    
    // Add sample user
    await User.create({
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123'
    });
    
    console.log('Sample user created');
    console.log('Database reset completed!');
    
    await mongoose.connection.close();
  } catch (error) {
    console.error('Error:', error);
  }
}

resetDatabase();