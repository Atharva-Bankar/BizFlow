// Invoked only by local.cjs after it starts a disposable replica set.
module.exports = async function fixtures(password) {
  const User = require('./models/User');
  const users = {};
  for (const [role, name] of Object.entries({admin:'Morgan Demo', staff:'Robin Demo', customer:'Alex Demo'})) {
    users[role] = await User.create({ name, role, email: `${role}@example.test`, password });
  }
  const customer = await require('./models/Customer').create({
    user:users.customer.id, name:users.customer.name, email:users.customer.email,
  });
  const employee = await require('./models/Employee').create({
    user:users.staff.id, name:users.staff.name, email:users.staff.email, position:'Designer', department:'Studio',
  });
  const [service] = await require('./models/Service').create([
    { name:'Studio consultation', price:1500, duration:60, category:'Advisory' },
    { name:'Design review', price:900, duration:45, category:'Design' },
  ]);
  await require('./models/Task').create({
    title:'Prepare client brief', assignedTo:employee.id, assignedBy:users.admin.id,
  });
  await require('./services/scheduling')({
    user:users.admin, body:{customer:customer.id,service:service.id,employee:employee.id,
      date:new Date(Date.now()+86400000*3).toISOString().slice(0,10),time:'11:00',status:'confirmed'},
  });
  const invoice = await require('./models/Invoice').create({
    customer:customer.id, items:[{description:service.name, quantity:1, price:1500, total:1500}],
    subtotal:1500, total:1500, paidAmount:500, dueDate:new Date(Date.now()+7*86400000),
  });
  await require('./models/Payment').create({
    customer:customer.id,invoice:invoice.id,amount:500,paymentMethod:'card',status:'paid',
  });
  return {users, customer, service, employee, invoice};
};
