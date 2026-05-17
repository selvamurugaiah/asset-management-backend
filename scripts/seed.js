require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Department = require('../src/models/Department');
const Asset = require('../src/models/Asset');
const qr = require('../src/utils/qrGenerator');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to DB');

  // Departments
  const deptDefs = [
    { name: 'Quality', code: 'QA' },
    { name: 'Production', code: 'PR' },
    { name: 'IT', code: 'IT' },
    { name: 'Maintenance', code: 'MNT' },
  ];
  const depts = {};
  for (const d of deptDefs) {
    let dep = await Department.findOne({ code: d.code });
    if (!dep) dep = await Department.create(d);
    depts[d.code] = dep;
  }
  console.log(`Departments: ${Object.keys(depts).join(', ')}`);

  // Admin user
  let admin = await User.findOne({ email: 'admin@example.com' });
  if (!admin) {
    admin = new User({
      name: 'Admin',
      email: 'admin@example.com',
      role: 'admin',
      department: depts.IT._id,
    });
    await admin.setPassword('admin123');
    await admin.save();
    console.log('Created admin@example.com / admin123');
  }

  // Manager
  let manager = await User.findOne({ email: 'manager@example.com' });
  if (!manager) {
    manager = new User({
      name: 'Quality Manager',
      email: 'manager@example.com',
      role: 'manager',
      department: depts.QA._id,
    });
    await manager.setPassword('manager123');
    await manager.save();
    console.log('Created manager@example.com / manager123');
  }

  // Employee
  let employee = await User.findOne({ email: 'kumar@example.com' });
  if (!employee) {
    employee = new User({
      name: 'Mr. Kumar',
      email: 'kumar@example.com',
      role: 'employee',
      department: depts.QA._id,
      employeeId: 'EMP-101',
    });
    await employee.setPassword('emp123');
    await employee.save();
    console.log('Created kumar@example.com / emp123');
  }

  // Sample assets
  const sampleAssets = [
    {
      assetCode: 'TW-001',
      name: 'Torque Wrench',
      category: 'Tools',
      department: depts.QA._id,
      serialNumber: 'TW2024-0001',
      location: 'QA Lab Bench 3',
      value: 12500,
      condition: 'good',
    },
    {
      assetCode: 'TD-14',
      name: 'Testing Device',
      category: 'Equipment',
      department: depts.QA._id,
      serialNumber: 'TD-14-X',
      location: 'QA Lab',
      value: 85000,
      condition: 'new',
    },
    {
      assetCode: 'CAL-007',
      name: 'Digital Caliper',
      category: 'Measurement',
      department: depts.QA._id,
      serialNumber: 'CAL07-MIT',
      location: 'QA Tool Cabinet',
      value: 3500,
      condition: 'good',
    },
    {
      assetCode: 'DRL-210',
      name: 'Cordless Drill',
      category: 'Tools',
      department: depts.PR._id,
      serialNumber: 'BD-DRL-210',
      location: 'Production Floor 2',
      value: 6200,
      condition: 'good',
    },
    {
      assetCode: 'LTP-553',
      name: 'Dell Latitude Laptop',
      category: 'IT',
      department: depts.IT._id,
      serialNumber: 'DELL-553-AB',
      location: 'IT Room',
      value: 65000,
      condition: 'new',
    },
  ];

  for (const a of sampleAssets) {
    const exists = await Asset.findOne({ assetCode: a.assetCode });
    if (!exists) {
      const asset = await Asset.create(a);
      asset.qrCodePath = await qr.generate(asset.assetCode);
      await asset.save();
      console.log(`Created asset ${a.assetCode}`);
    }
  }

  await mongoose.disconnect();
  console.log('Seed complete.');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
