const mongoose = require('mongoose');

async function testMongoDB() {
  try {
    console.log('🧪 Testing MongoDB connection...');
    
    const MONGODB_URI = 'mongodb://127.0.0.1:27017/authapp';
    console.log('Connecting to:', MONGODB_URI);
    
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('✅ MongoDB Connected!');
    console.log('Database name:', mongoose.connection.name);
    
    // List all databases
    const adminDb = mongoose.connection.db.admin();
    const databases = await adminDb.listDatabases();
    console.log('📊 Available databases:');
    databases.databases.forEach(db => {
      console.log(`- ${db.name} (Size: ${db.sizeOnDisk} bytes)`);
    });
    
    // Check if our database exists
    const currentDb = mongoose.connection.db;
    const collections = await currentDb.listCollections().toArray();
    console.log('📁 Collections in authapp:');
    collections.forEach(collection => {
      console.log(`- ${collection.name}`);
    });
    
    // Test User model
    const User = mongoose.model('User', new mongoose.Schema({
      username: String,
      email: String,
      password: String
    }));
    
    const userCount = await User.countDocuments();
    console.log(`👥 Number of users in database: ${userCount}`);
    
    if (userCount > 0) {
      const users = await User.find().limit(3);
      console.log('Sample users:');
      users.forEach(user => {
        console.log(`- ${user.username} (${user.email})`);
      });
    }
    
    await mongoose.connection.close();
    console.log('✅ Test completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('💡 Make sure MongoDB is running:');
    console.log('   Windows: net start MongoDB');
    console.log('   macOS: brew services start mongodb-community');
    console.log('   Linux: sudo systemctl start mongod');
  }
}

testMongoDB();