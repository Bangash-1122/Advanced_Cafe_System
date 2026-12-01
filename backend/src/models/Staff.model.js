import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  status: { type: String, enum: ['PRESENT', 'LATE', 'LEAVE', 'HALF_DAY'], default: 'PRESENT' },
  checkIn: { type: String, default: '09:00' },
  checkOut: { type: String, default: '17:00' },
});

const staffSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['OWNER', 'MANAGER', 'CASHIER', 'WAITER', 'KITCHEN'],
      required: true,
    },
    phone: {
      type: String,
      default: '',
    },
    shift: {
      type: String,
      enum: ['Morning (08:00 - 16:00)', 'Evening (16:00 - 00:00)', 'Full Day'],
      default: 'Morning (08:00 - 16:00)',
    },
    monthlySalary: {
      type: Number,
      required: true,
      default: 3000,
    },
    advancesTaken: {
      type: Number,
      default: 0,
    },
    salaryPaidThisMonth: {
      type: Boolean,
      default: false,
    },
    attendance: [attendanceSchema],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

staffSchema.virtual('netSalaryDue').get(function () {
  return Math.max(0, this.monthlySalary - (this.advancesTaken || 0));
});

export const Staff = mongoose.model('Staff', staffSchema);
