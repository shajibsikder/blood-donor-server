require('dotenv').config();
const { connectDB, collections, closeDB } = require('../src/config/db');

// Demo data for development and presentation.
// Demo users have example.com emails and cannot log in; they only make
// donor search and the admin user list look real. Every seeded document
// has seed: true, and re-running this script deletes the old seed first,
// so it is safe to run again.

function daysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

function dateString(days) {
  return daysFromNow(days).toISOString().slice(0, 10);
}

const demoUsers = [
  { name: 'Arif Hossain', email: 'arif.donor@example.com', role: 'donor', status: 'active', bloodGroup: 'A+', district: 'Dhaka', upazila: 'Savar' },
  { name: 'Fatema Begum', email: 'fatema.donor@example.com', role: 'donor', status: 'active', bloodGroup: 'O+', district: 'Dhaka', upazila: 'Keraniganj' },
  { name: 'Tanvir Ahmed', email: 'tanvir.donor@example.com', role: 'donor', status: 'active', bloodGroup: 'B+', district: 'Chattogram', upazila: 'Hathazari' },
  { name: 'Nusrat Jahan', email: 'nusrat.donor@example.com', role: 'donor', status: 'active', bloodGroup: 'AB+', district: 'Rajshahi', upazila: 'Paba' },
  { name: 'Rakibul Islam', email: 'rakibul.donor@example.com', role: 'donor', status: 'active', bloodGroup: 'O-', district: 'Khulna', upazila: 'Dumuria' },
  { name: 'Sharmin Akter', email: 'sharmin.donor@example.com', role: 'volunteer', status: 'active', bloodGroup: 'A-', district: 'Sylhet', upazila: 'Beanibazar' },
  { name: 'Mehedi Hasan', email: 'mehedi.donor@example.com', role: 'donor', status: 'active', bloodGroup: 'B-', district: 'Barishal', upazila: 'Bakerganj' },
  { name: 'Priya Das', email: 'priya.donor@example.com', role: 'donor', status: 'active', bloodGroup: 'AB-', district: 'Cumilla', upazila: 'Debidwar' },
  { name: 'Sakib Rahman', email: 'sakib.donor@example.com', role: 'donor', status: 'active', bloodGroup: 'A+', district: 'Narayanganj', upazila: 'Sonargaon' },
  { name: 'Ruma Khatun', email: 'ruma.donor@example.com', role: 'donor', status: 'blocked', bloodGroup: 'O+', district: 'Dhaka', upazila: 'Savar' },
].map((user, index) => ({
  ...user,
  image: '',
  emailVerified: false,
  seed: true,
  createdAt: daysFromNow(-(index + 2)),
  updatedAt: daysFromNow(-(index + 2)),
}));

const demoRequests = [
  {
    requesterName: 'Arif Hossain', requesterEmail: 'arif.donor@example.com',
    recipientName: 'Abdul Karim', recipientDistrict: 'Dhaka', recipientUpazila: 'Savar',
    hospitalName: 'Dhaka Medical College Hospital', fullAddress: 'Ward 5, Dhaka Medical College Hospital, Dhaka',
    bloodGroup: 'A+', donationDate: dateString(2), donationTime: '10:00',
    requestMessage: 'My father needs A+ blood before his surgery. Please help if you can.',
    donationStatus: 'pending', donorName: '', donorEmail: '', createdAt: daysFromNow(-1),
  },
  {
    requesterName: 'Fatema Begum', requesterEmail: 'fatema.donor@example.com',
    recipientName: 'Salma Khatun', recipientDistrict: 'Dhaka', recipientUpazila: 'Keraniganj',
    hospitalName: 'Dhaka Medical College Hospital', fullAddress: 'Emergency unit, Dhaka Medical College Hospital, Dhaka',
    bloodGroup: 'O+', donationDate: dateString(1), donationTime: '14:30',
    requestMessage: 'Urgent O+ blood needed for my mother after delivery.',
    donationStatus: 'pending', donorName: '', donorEmail: '', createdAt: daysFromNow(-1),
  },
  {
    requesterName: 'Tanvir Ahmed', requesterEmail: 'tanvir.donor@example.com',
    recipientName: 'Mohammad Rafiq', recipientDistrict: 'Chattogram', recipientUpazila: 'Hathazari',
    hospitalName: 'Chattogram Medical College Hospital', fullAddress: 'Ward 12, Chattogram Medical College Hospital, Chattogram',
    bloodGroup: 'B+', donationDate: dateString(3), donationTime: '09:00',
    requestMessage: 'B+ blood needed for my uncle, a road accident patient.',
    donationStatus: 'pending', donorName: '', donorEmail: '', createdAt: daysFromNow(-2),
  },
  {
    requesterName: 'Nusrat Jahan', requesterEmail: 'nusrat.donor@example.com',
    recipientName: 'Ayesha Siddika', recipientDistrict: 'Rajshahi', recipientUpazila: 'Paba',
    hospitalName: 'Rajshahi Medical College Hospital', fullAddress: 'Ward 8, Rajshahi Medical College Hospital, Rajshahi',
    bloodGroup: 'AB+', donationDate: dateString(4), donationTime: '11:00',
    requestMessage: 'AB+ blood needed for my sister before her operation.',
    donationStatus: 'pending', donorName: '', donorEmail: '', createdAt: daysFromNow(-3),
  },
  {
    requesterName: 'Rakibul Islam', requesterEmail: 'rakibul.donor@example.com',
    recipientName: 'Jamal Uddin', recipientDistrict: 'Khulna', recipientUpazila: 'Dumuria',
    hospitalName: 'Khulna Medical College Hospital', fullAddress: 'Ward 3, Khulna Medical College Hospital, Khulna',
    bloodGroup: 'O-', donationDate: dateString(1), donationTime: '16:00',
    requestMessage: 'Rare O- blood needed urgently for my grandfather.',
    donationStatus: 'inprogress', donorName: 'Fatema Begum', donorEmail: 'fatema.donor@example.com',
    createdAt: daysFromNow(-4),
  },
  {
    requesterName: 'Sharmin Akter', requesterEmail: 'sharmin.donor@example.com',
    recipientName: 'Rehana Parvin', recipientDistrict: 'Sylhet', recipientUpazila: 'Beanibazar',
    hospitalName: 'Sylhet MAG Osmani Medical College Hospital', fullAddress: 'Ward 6, Sylhet MAG Osmani Medical College Hospital, Sylhet',
    bloodGroup: 'A-', donationDate: dateString(2), donationTime: '10:30',
    requestMessage: 'A- blood needed for a thalassemia patient, my cousin.',
    donationStatus: 'inprogress', donorName: 'Arif Hossain', donorEmail: 'arif.donor@example.com',
    createdAt: daysFromNow(-5),
  },
  {
    requesterName: 'Mehedi Hasan', requesterEmail: 'mehedi.donor@example.com',
    recipientName: 'Nasir Uddin', recipientDistrict: 'Barishal', recipientUpazila: 'Bakerganj',
    hospitalName: 'Sher-e-Bangla Medical College Hospital', fullAddress: 'Ward 4, Sher-e-Bangla Medical College Hospital, Barishal',
    bloodGroup: 'B-', donationDate: dateString(-2), donationTime: '12:00',
    requestMessage: 'B- blood needed for my brother after an accident.',
    donationStatus: 'done', donorName: 'Tanvir Ahmed', donorEmail: 'tanvir.donor@example.com',
    createdAt: daysFromNow(-6),
  },
  {
    requesterName: 'Priya Das', requesterEmail: 'priya.donor@example.com',
    recipientName: 'Anjali Rani Das', recipientDistrict: 'Cumilla', recipientUpazila: 'Debidwar',
    hospitalName: 'Cumilla Medical College Hospital', fullAddress: 'Ward 7, Cumilla Medical College Hospital, Cumilla',
    bloodGroup: 'AB-', donationDate: dateString(-3), donationTime: '15:00',
    requestMessage: 'AB- blood needed for my mother during her treatment.',
    donationStatus: 'done', donorName: 'Nusrat Jahan', donorEmail: 'nusrat.donor@example.com',
    createdAt: daysFromNow(-7),
  },
  {
    requesterName: 'Sakib Rahman', requesterEmail: 'sakib.donor@example.com',
    recipientName: 'Harun Mia', recipientDistrict: 'Narayanganj', recipientUpazila: 'Sonargaon',
    hospitalName: 'Narayanganj General Hospital', fullAddress: 'Ward 2, Narayanganj General Hospital, Narayanganj',
    bloodGroup: 'A+', donationDate: dateString(-1), donationTime: '09:30',
    requestMessage: 'A+ blood was needed for my neighbour, but the family managed it.',
    donationStatus: 'canceled', donorName: 'Arif Hossain', donorEmail: 'arif.donor@example.com',
    createdAt: daysFromNow(-8),
  },
].map((request) => ({ ...request, seed: true, updatedAt: request.createdAt }));

const demoFunds = [
  { name: 'Arif Hossain', email: 'arif.donor@example.com', amount: 500 },
  { name: 'Fatema Begum', email: 'fatema.donor@example.com', amount: 1000 },
  { name: 'Tanvir Ahmed', email: 'tanvir.donor@example.com', amount: 300 },
  { name: 'Nusrat Jahan', email: 'nusrat.donor@example.com', amount: 2000 },
  { name: 'Sharmin Akter', email: 'sharmin.donor@example.com', amount: 750 },
].map((fund, index) => ({
  ...fund,
  tranId: `SEED${Date.now()}${index}`,
  status: 'paid',
  seed: true,
  createdAt: daysFromNow(-(index + 1)),
  paidAt: daysFromNow(-(index + 1)),
}));

async function seed() {
  const db = await connectDB();
  if (!db) {
    console.error('❌ Cannot seed: check MONGODB_URI in your .env file.');
    process.exit(1);
  }

  const { users, donationRequests, funds } = collections();

  // Remove the previous seed so re-running does not create duplicates.
  await Promise.all([
    users.deleteMany({ seed: true }),
    donationRequests.deleteMany({ seed: true }),
    funds.deleteMany({ seed: true }),
  ]);

  await users.insertMany(demoUsers);
  await donationRequests.insertMany(demoRequests);
  await funds.insertMany(demoFunds);

  console.log(
    `✅ Seed complete: ${demoUsers.length} demo users, ${demoRequests.length} donation requests, ${demoFunds.length} paid funds.`
  );
  await closeDB();
}

seed().catch(async (error) => {
  console.error('❌ Seed failed:', error.message);
  await closeDB();
  process.exit(1);
});
