const express = require('express');
const Note = require('../models/Note');
const Expense = require('../models/Expense');
const CustomerRecord = require('../models/CustomerRecord');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// Notes & Reminders
router.get('/notes', async (req, res) => {
  const notes = await Note.find().sort({ createdAt: -1 });
  res.json(notes);
});
router.post('/notes', async (req, res) => {
  const note = await Note.create(req.body);
  res.status(201).json(note);
});
router.patch('/notes/:id', async (req, res) => {
  const note = await Note.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(note);
});
router.delete('/notes/:id', async (req, res) => {
  await Note.findByIdAndDelete(req.params.id);
  res.json({ message: 'Deleted' });
});

// Expenses
router.get('/expenses', async (req, res) => {
  const expenses = await Expense.find().sort({ date: -1, createdAt: -1 });
  res.json(expenses);
});
router.post('/expenses', async (req, res) => {
  const expense = await Expense.create(req.body);
  res.status(201).json(expense);
});
router.delete('/expenses/:id', async (req, res) => {
  await Expense.findByIdAndDelete(req.params.id);
  res.json({ message: 'Deleted' });
});

// Customer Pending Payments (Khata / Udhaar)
router.get('/customers', async (req, res) => {
  const records = await CustomerRecord.find().sort({ isSettled: 1, createdAt: -1 });
  res.json(records);
});
router.post('/customers', async (req, res) => {
  const record = await CustomerRecord.create(req.body);
  res.status(201).json(record);
});
router.patch('/customers/:id', async (req, res) => {
  const record = await CustomerRecord.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(record);
});
router.delete('/customers/:id', async (req, res) => {
  await CustomerRecord.findByIdAndDelete(req.params.id);
  res.json({ message: 'Deleted' });
});

module.exports = router;
