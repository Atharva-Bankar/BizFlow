const Booking = require('../models/Booking');
const Customer = require('../models/Customer');
const Service = require('../models/Service');
const Employee = require('../models/Employee');
const { fail, customerScope, fields } = require('../utils/access');

function minutes(time) {
  if (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) fail(400, 'Invalid time');
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
}

async function schedule(req, current) {
  const scope = await customerScope(req.user);
  const input = fields(req.body, ['customer', 'employee', 'service', 'date', 'time', 'status', 'notes']);
  if (scope.customer) {
    if (input.customer && String(scope.customer) !== input.customer) fail(403, 'Book for yourself only');
    if (input.employee || (input.status && input.status !== 'pending')) fail(403, 'Staff action only');
    input.customer = scope.customer;
    input.status = 'pending';
  }
  const values = { ...current?.toObject(), ...input };
  const { customer, employee, service, time, notes, status = 'pending' } = values;
  const date = new Date(values.date);
  if (!Number.isFinite(+date) || (input.date !== undefined &&
      (typeof input.date !== 'string' || date.toISOString().slice(0, 10) !== input.date.slice(0, 10)))) {
    fail(400, 'Invalid booking date');
  }
  date.setUTCHours(0, 0, 0, 0);
  const start = minutes(time);
  if ((!current || +current.date !== +date || time !== current.time) &&
      +date + (start - 330) * 60000 <= Date.now()) fail(400, 'Choose a future time (IST)');

  const client = await Customer.findOne({ _id: customer, isDeleted: false, status: 'active' });
  const offer = await Service.findOne({ _id: service, isDeleted: false, status: 'active' });
  if (!client || !offer) fail(400, 'Choose an active customer and service');
  if (employee && !await Employee.exists({ _id: employee, isDeleted: false, status: 'active' })) {
    fail(400, 'Choose an active employee');
  }
  const sameService = current?.service.equals(offer._id);
  const duration = sameService ? current.duration : offer.duration;
  const price = sameService ? current.price : offer.price;
  if (!Number.isInteger(duration) || duration < 1 || start + duration > 1440) fail(400, 'Invalid time range');
  if (req.body.price != null && Number(req.body.price) !== price) fail(400, 'Price must match the service');
  if (!Booking.schema.path('status').enumValues.includes(status)) fail(400, 'Invalid status');

  const slots = [];
  if (status !== 'cancelled') {
    const resource = employee ? { employee } : { employee: null, service };
    // Legacy appointments have no slot keys. Check them too before using the unique index.
    const rows = await Booking.find({
      isDeleted: false, status: { $ne: 'cancelled' },
      date: { $gte: date, $lt: new Date(+date + 86400000) },
      ...(current && { _id: { $ne: current._id } }), $or: [{ customer }, resource],
    }).select('time duration');
    if (rows.some(b => minutes(b.time) < start + duration && minutes(b.time) + (b.duration || 1) > start)) {
      fail(409, 'Time slot already booked');
    }
    // Atomic, including simultaneous requests. Unassigned services have one slot per minute.
    for (let t = start; t < start + duration; t++) {
      const key = `${+date}:${t}:`;
      slots.push(`${key}customer:${client.id}`, key + (employee ? `employee:${employee}` : `service:${offer.id}`));
    }
  }
  const booking = current || new Booking();
  booking.set({ customer: client._id, service: offer._id, employee: employee || null, date, time,
    duration, price, status, notes, slots: slots.length ? slots : undefined });
  try {
    await booking.save();
  } catch (err) {
    if (err.code === 11000 || err.name === 'VersionError') fail(409, 'Booking changed or slot unavailable');
    throw err;
  }
  return booking.populate([
    { path: 'customer', select: 'name email' }, { path: 'service', select: 'name price' },
    { path: 'employee', select: 'name' },
  ]);
}
module.exports = schedule;
