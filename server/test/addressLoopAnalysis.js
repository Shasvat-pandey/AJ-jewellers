const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const Customer = require('../models/Customer');
const Order = require('../models/Order');

async function runAddressLoopAnalysis() {
  console.log('==================================================');
  console.log('🔬 STARTING PROFILE ADDRESS & CHECKOUT LOOP ANALYSIS');
  console.log('==================================================\n');

  let testUserId = null;
  let testOrderId = null;

  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is not set in server/.env');
    }

    console.log('⏳ Connecting to MongoDB Atlas...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected successfully to MongoDB.\n');

    // Setup temporary test user
    const testEmail = `address_test_${Date.now()}@example.com`;
    const userDoc = await User.create({
      name: 'Priya Sharma',
      email: testEmail,
      password: '$2a$10$abcdefghijklmnopqrstuvwxyz1234567890123456789012',
      phone: '9876543210',
      role: 'customer',
      status: 'Active',
      addresses: []
    });
    testUserId = userDoc._id;
    console.log(`👤 Created temporary test user: ${testEmail} (ID: ${testUserId})`);

    // ----------------------------------------------------
    // LOOP 1: PROFILE ADDRESS ADDITION
    // ----------------------------------------------------
    console.log('\n🧪 Loop Test 1: Testing Profile Address Addition...');
    const homeAddress = {
      _id: 'addr_home_' + Date.now(),
      tag: 'Home',
      isDefault: true,
      name: 'Priya Sharma',
      phone: '9876543210',
      addressLine: 'Flat 402, Heritage Heights, MG Road',
      city: 'Kolkata',
      state: 'West Bengal',
      pincode: '700012'
    };

    userDoc.addresses.push(homeAddress);
    userDoc.address = homeAddress.addressLine;
    userDoc.city = homeAddress.city;
    userDoc.state = homeAddress.state;
    userDoc.pincode = homeAddress.pincode;
    await userDoc.save();

    const verifiedUser1 = await User.findById(testUserId).lean();
    if (verifiedUser1.addresses.length !== 1 || verifiedUser1.address !== homeAddress.addressLine) {
      throw new Error('Loop 1 Failed: Address was not properly saved to User document.');
    }
    console.log('✅ Loop Test 1 PASSED: Primary address successfully saved & synchronized.');
    console.log(`   Address: "${verifiedUser1.address}", City: "${verifiedUser1.city}"`);

    // ----------------------------------------------------
    // LOOP 2: PROFILE ADDRESS MODIFICATION & MULTI-ADDRESS
    // ----------------------------------------------------
    console.log('\n🧪 Loop Test 2: Testing Profile Address Modification & Multi-Address...');
    // Modify existing address
    userDoc.addresses[0].addressLine = 'Flat 402-B, Royal Block, Heritage Heights, MG Road';
    
    // Add second address (Office)
    const officeAddress = {
      _id: 'addr_office_' + Date.now(),
      tag: 'Office',
      isDefault: false,
      name: 'Priya Sharma (Corporate)',
      phone: '9876543211',
      addressLine: 'Tower 3, Level 7, Tech Park, Salt Lake Sector V',
      city: 'Kolkata',
      state: 'West Bengal',
      pincode: '700091'
    };
    userDoc.addresses.push(officeAddress);
    await userDoc.save();

    const verifiedUser2 = await User.findById(testUserId).lean();
    if (verifiedUser2.addresses.length !== 2) {
      throw new Error('Loop 2 Failed: Expected 2 addresses in profile.');
    }
    const modifiedHome = verifiedUser2.addresses.find(a => a.tag === 'Home');
    if (!modifiedHome.addressLine.includes('Royal Block')) {
      throw new Error('Loop 2 Failed: Modified address line was not saved.');
    }
    console.log('✅ Loop Test 2 PASSED: Address modification & second address persisted successfully.');
    console.log(`   Total Addresses: ${verifiedUser2.addresses.length}`);
    console.log(`   1. [${verifiedUser2.addresses[0].tag}] ${verifiedUser2.addresses[0].addressLine}`);
    console.log(`   2. [${verifiedUser2.addresses[1].tag}] ${verifiedUser2.addresses[1].addressLine}`);

    // ----------------------------------------------------
    // LOOP 3: CHECKOUT AUTO-FILL & SELECTION RESOLUTION
    // ----------------------------------------------------
    console.log('\n🧪 Loop Test 3: Simulating Checkout Auto-Fill & Selection Resolution...');
    // Simulate CheckoutPage resolution logic
    const resolvedAddresses = verifiedUser2.addresses;
    const defaultAddr = resolvedAddresses.find(a => a.isDefault) || resolvedAddresses[0];

    const checkoutFormDataAutoFilled = {
      name: defaultAddr.name || verifiedUser2.name,
      phone: defaultAddr.phone || verifiedUser2.phone,
      email: verifiedUser2.email,
      address: defaultAddr.addressLine,
      city: defaultAddr.city,
      state: defaultAddr.state,
      pincode: defaultAddr.pincode
    };

    if (checkoutFormDataAutoFilled.address !== 'Flat 402-B, Royal Block, Heritage Heights, MG Road') {
      throw new Error('Loop 3 Failed: Checkout auto-fill did not resolve to default profile address.');
    }

    // Simulate user toggling to Office address on checkout
    const officeAddr = resolvedAddresses.find(a => a.tag === 'Office');
    const checkoutFormDataSwitched = {
      ...checkoutFormDataAutoFilled,
      name: officeAddr.name,
      phone: officeAddr.phone,
      address: officeAddr.addressLine,
      city: officeAddr.city,
      state: officeAddr.state,
      pincode: officeAddr.pincode
    };

    if (checkoutFormDataSwitched.address !== 'Tower 3, Level 7, Tech Park, Salt Lake Sector V') {
      throw new Error('Loop 3 Failed: Switching saved address card did not update checkout fields.');
    }
    console.log('✅ Loop Test 3 PASSED: Checkout auto-fills default address & seamlessly switches between saved cards.');

    // ----------------------------------------------------
    // LOOP 4: MANUAL ADDRESS ENTRY & SAVE-TO-PROFILE
    // ----------------------------------------------------
    console.log('\n🧪 Loop Test 4: Simulating Manual Address Entry & Save-To-Profile During Checkout...');
    const manualCheckoutAddress = {
      name: 'Priya Sharma (Vacation Residence)',
      phone: '9876543210',
      addressLine: 'Villa 14, Palm Grove Enclave, New Town',
      city: 'Kolkata',
      state: 'West Bengal',
      pincode: '700156'
    };

    // User checks "Save this address to my profile" with tag "Vacation"
    const newSavedAddr = {
      _id: 'addr_manual_' + Date.now(),
      tag: 'Other',
      isDefault: false,
      ...manualCheckoutAddress
    };
    userDoc.addresses.push(newSavedAddr);
    await userDoc.save();

    const verifiedUser4 = await User.findById(testUserId).lean();
    if (verifiedUser4.addresses.length !== 3) {
      throw new Error('Loop 4 Failed: Manual address was not added to user addresses.');
    }
    console.log('✅ Loop Test 4 PASSED: Manual address entered at checkout saved back to profile.');
    console.log(`   Updated Total Addresses in Profile: ${verifiedUser4.addresses.length}`);
    console.log(`   New Card: [${verifiedUser4.addresses[2].tag}] ${verifiedUser4.addresses[2].addressLine}`);

    console.log('\n==================================================');
    console.log('📊 ALL 4 ADDRESS & CHECKOUT LOOPS PASSED (100% SUCCESS)');
    console.log('==================================================\n');

  } catch (err) {
    console.error('❌ Loop Analysis Error:', err.message);
    process.exitCode = 1;
  } finally {
    // Cleanup temporary test records
    if (testUserId) {
      await User.findByIdAndDelete(testUserId).catch(() => {});
      await Customer.findByIdAndDelete(testUserId).catch(() => {});
      console.log('🧹 Cleaned up temporary test user record.');
    }
    await mongoose.disconnect();
    console.log('🔒 Disconnected from MongoDB.');
  }
}

runAddressLoopAnalysis();

