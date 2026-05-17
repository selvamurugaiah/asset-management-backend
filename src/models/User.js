const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const ROLES = ['admin', 'manager', 'employee'];

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ROLES, default: 'employee' },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
    employeeId: { type: String, trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

UserSchema.methods.setPassword = async function (plain) {
  this.passwordHash = await bcrypt.hash(plain, 10);
};

UserSchema.methods.verifyPassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

UserSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

const User = mongoose.model('User', UserSchema);
User.ROLES = ROLES;
module.exports = User;
