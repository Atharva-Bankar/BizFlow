const Customer = require('../models/Customer');

const fail = (statusCode, message) => {
  throw Object.assign(new Error(message), { statusCode });
};

// Never infer ownership from editable contact details or from a request parameter.
async function customerScope(user) {
  if (user.role !== 'customer') return {};
  const profile = await Customer.findOne({ user: user._id, isDeleted: false, status: 'active' });
  if (!profile) fail(403, 'No active customer profile linked. Contact the business.');
  return { customer: profile._id };
}

function fields(input, allowed) {
  return Object.fromEntries(allowed.filter(k => Object.hasOwn(input, k)).map(k => [k, input[k]]));
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { fail, customerScope, fields, escapeRegex };
