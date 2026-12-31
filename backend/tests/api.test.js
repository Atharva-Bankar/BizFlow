const test = require('node:test');
const assert = require('node:assert/strict');
const scenario = require('./http.cjs');

test('Bizflow: disposable full-stack API', async t => {
  const {api, login, password, base, data:{customer, employee, service, invoice,users}} = await scenario(t);
  const admin = await login('admin'), staff = await login('staff'), owner = await login('customer');
  const other = await api('/auth/register', null, {
    email:'new@example.test', name:'Taylor Demo', role:'admin', password,
  },201);
  assert.equal(other.user.role, 'customer');
  await t.test('authentication, CRM, catalogue, profiles and role checks', async () => {
    await api('/customers',null,undefined,401);
    await api('/customers',owner,undefined,403);
    const row={name:'Casey Demo',email:'casey@example.test'};
    const created=await api('/customers',staff,row,201);
    await api('/customers',staff,row,400);
    await api('/customers/'+created.customer._id,admin);
    await api('/customers/'+created.customer._id,admin,undefined,200,'DELETE');
    await api('/customers/'+created.customer._id,admin,undefined,404);
    assert.ok((await api('/services',owner)).services.length);
    assert.equal((await api('/employees',staff)).employees[0].salary,undefined);
    assert.equal((await api('/tasks',staff)).tasks.length,1);
    await api('/dashboard/stats',admin);
    await api('/audit-logs',admin);
  });
  await t.test('search, private notices and independent broadcast reads',async()=>{
    const result=await api('/search?q=Demo',owner);
    assert.equal(result.totalCount,0);
    assert.ok((await api('/search?q=Demo',staff)).results.customers.length);
    const Notification = require('../models/Notification');
    const [notice]=await Notification.create([{user:users.customer.id,title:'Private',message:'Example'},
      {title:'Admin notice',message:'Example'}]);
    await api('/notifications/'+notice.id+'/read',other.token,{},404,'PUT');
    await api('/notifications/read-all',other.token,{},200,'PUT');
    assert.equal((await api('/notifications',other.token)).notifications.length,0);
    assert.equal((await api('/notifications',owner)).unreadCount,1);
    assert.equal((await api('/notifications',admin)).unreadCount,1);
    await api('/notifications/read-all',admin,{},200,'PUT');
    assert.equal((await api('/notifications',admin)).unreadCount,0);
  });
  await t.test('socket rejects anonymous clients, isolates rooms, and pushes admin broadcasts only to admins',async()=>{
    const { io }=require('../../frontend/node_modules/socket.io-client');
    for(const token of [null,owner]){
      const client=io(base,{auth:{token},reconnection:false,timeout:3000});
      try {
        const ok=await new Promise(resolve=>client.once('connect',()=>resolve(true)).once('connect_error',()=>resolve(false)));
        assert.equal(ok,!!token);
        if(ok){
          client.emit('join', users.admin.id);
          await new Promise(resolve=>setTimeout(resolve,100));
          const rooms=require('../server').io.sockets.sockets.get(client.id).rooms;
          assert.ok(rooms.has(users.customer.id));
          assert.ok(!rooms.has(users.admin.id));
          assert.ok(!rooms.has('role:admin'));
        }
      }finally{client.close()}
    }
    const adminSocket = io(base, { auth: { token: admin }, reconnection: false, timeout: 3000 });
    const customerSocket = io(base, { auth: { token: owner }, reconnection: false, timeout: 3000 });
    try {
      await Promise.all([
        new Promise((res, rej) => adminSocket.once('connect', res).once('connect_error', rej)),
        new Promise((res, rej) => customerSocket.once('connect', res).once('connect_error', rej)),
      ]);
      const adminGot = [];
      const customerGot = [];
      adminSocket.on('notification:new', (n) => adminGot.push(n));
      customerSocket.on('notification:new', (n) => customerGot.push(n));
      await api('/invoices', staff, { customer: customer.id, items: [{ description: 'Socket check', quantity: 1, price: 25 }] }, 201);
      await new Promise((r) => setTimeout(r, 150));
      assert.ok(adminGot.some((n) => n.type === 'invoice'));
      assert.equal(customerGot.length, 0);
    } finally {
      adminSocket.close();
      customerSocket.close();
    }
  });
  await t.test('owner scope, price, invalid status, concurrent overlapping slots and cancellation',async()=>{
    const slot={service:service.id,date:'2099-04-21',time:'09:00'};
    await api('/bookings',other.token,{...slot,customer:customer.id},403);
    await api('/bookings',other.token,{...slot,status:'completed'},403);
    await api('/bookings',owner,{...slot,price:1},400);
    await api('/bookings',owner,{...slot,time:'25:00'},400);
    const attempts=await Promise.all(['09:00','09:15'].map(time=>fetch(base+'/api/bookings',{
      method:'POST',headers:{Authorization:`Bearer ${owner}`,'Content-Type':'application/json'},
      body:JSON.stringify({...slot,time}),
    })));
    assert.deepEqual(attempts.map(r=>r.status).sort(),[201,409]);
    const id=(await attempts.find(r=>r.ok).json()).booking._id;
    await api('/bookings/'+id,other.token,undefined,404);
    await api('/bookings/'+id,staff,{status:'cancelled'},200,'PUT');
    await api('/bookings',owner,slot,201);
    assert.equal((await api('/bookings',other.token)).bookings.length,0);
  });
  await t.test('invoice/PDF ownership and financial reconciliation',async()=>{
    const path='/invoices/'+invoice.id;
    await api(path,other.token,undefined,404);
    await api(path+'/pdf',other.token,undefined,404);
    await api(path+'/pdf',owner);
    assert.equal((await api('/payments',other.token)).payments.length,0);
    const {invoice:doc}=await api('/invoices',staff,{customer:customer.id,
      items:[{description:'Review',quantity:2,price:50}],taxRate:18},201);
    assert.equal(doc.total,118);
    const body={invoice:doc._id,amount:118};
    await api('/payments',owner,body,403);
    const {payment}=await api('/payments',staff,body,201);
    await api('/payments',staff,body,400);
    await api('/payments/'+payment._id,admin,{amount:119},400,'PUT');
    const check=async()=> (await api('/invoices/'+doc._id,owner)).invoice;
    assert.equal((await check()).paidAmount,118);
    await api('/payments/'+payment._id,admin,{status:'refunded'},200,'PUT');
    assert.equal((await check()).paidAmount,0);
    const responses=await Promise.all([1,2].map(()=>fetch(base+'/api/payments',{
      method:'POST',headers:{Authorization:`Bearer ${admin}`,'Content-Type':'application/json'},
      body:JSON.stringify(body),
    })));
    assert.deepEqual(responses.map(r=>r.status).sort(),[201,400]);
    assert.equal((await check()).paymentStatus,'paid');
    await api('/invoices/'+doc._id,admin,undefined,400,'DELETE');
    await api('/invoices',staff,{customer:customer.id,items:[{description:'X',quantity:1,price:100}],taxRate:150},400);
    await api('/invoices',staff,{customer:customer.id,items:[{description:'X',quantity:1,price:100}],discount:150},400);

    // Zero-value invoice stays pending when edited (not erroneously flipped to paid)
    const {invoice:zeroInv}=await api('/invoices',staff,{customer:customer.id,
      items:[{description:'Complimentary',quantity:1,price:0}]},201);
    assert.equal(zeroInv.paymentStatus,'pending');
    const {invoice:editedZero}=await api('/invoices/'+zeroInv._id,staff,{notes:'Updated zero invoice'},200,'PUT');
    assert.equal(editedZero.paymentStatus,'pending');
    const {invoice:discountedZero}=await api('/invoices/'+zeroInv._id,staff,{
      items:[{description:'Discounted',quantity:1,price:100}],discount:100
    },200,'PUT');
    assert.equal(discountedZero.total,0);
    assert.equal(discountedZero.paymentStatus,'pending');
    await api('/invoices/'+zeroInv._id,admin,undefined,200,'DELETE');
  });
  await t.test('orders enforce backend math, tasks protect assignedBy, and invoices verify linked refs', async () => {
    const otherCust = (await api('/customers', staff, { name: 'Jordan Demo', email: 'jordan@example.test' }, 201)).customer;
    const { order } = await api('/orders', staff, {
      customer: customer.id,
      items: [{ name: 'Print Pack', quantity: 3, price: 25.5 }],
      totalAmount: 1,
    }, 201);
    assert.equal(order.totalAmount, 76.5);
    assert.match(order.orderNumber, /^ORD-[A-F0-9]{10}$/);
    await api('/orders/' + order._id, staff, { customer: otherCust._id }, 400, 'PUT');
    await api('/orders', staff, { customer: customer.id, items: [] }, 400);
    await api('/invoices', staff, {
      customer: otherCust._id,
      order: order._id,
      items: [{ description: 'Wrong ref', quantity: 1, price: 10 }],
    }, 400);
    // Order linked to an invoice cannot be deleted
    const { invoice: linkedInv } = await api('/invoices', staff, {
      customer: customer.id,
      order: order._id,
      items: [{ description: 'Linked order invoice', quantity: 1, price: 76.5 }],
    }, 201);
    await api('/orders/' + order._id, admin, undefined, 409, 'DELETE');
    const { task } = await api('/tasks', admin, {
      title: 'Audit test',
      assignedTo: employee.id,
      assignedBy: users.customer.id,
      priority: 'high',
    }, 201);
    assert.equal(task.assignedBy._id, users.admin.id);
    await api('/tasks/' + task._id, admin, { assignedBy: users.customer.id }, 200, 'PUT');
    const fetchedTasks = (await api('/tasks', admin)).tasks;
    assert.equal(fetchedTasks.find(row => row._id === task._id).assignedBy._id, users.admin.id);
    await api('/tasks/' + task._id, admin, undefined, 200, 'DELETE');
    // Still blocked even after invoice is soft-deleted (preserves historical reference)
    await api('/invoices/' + linkedInv._id, admin, undefined, 200, 'DELETE');
    await api('/orders/' + order._id, admin, undefined, 409, 'DELETE');
    const { order: freeOrder } = await api('/orders', staff, {
      customer: customer.id,
      items: [{ name: 'Freebie Pack', quantity: 1, price: 10 }],
    }, 201);
    await api('/orders/' + freeOrder._id, admin, undefined, 200, 'DELETE');
    await api('/customers/' + otherCust._id, admin, undefined, 200, 'DELETE');
  });
  await t.test('reports exclude soft-deleted/pending/cancelled records and regex search is safe', async () => {
    const Expense = require('../models/Expense');
    const today = new Date();
    const beforeExp = (await api('/reports/expenses?filter=year', admin)).totalExpenses;
    const beforeCust = (await api('/reports/customers?filter=year', admin)).totalCustomers;
    const [approved, pending, deleted] = await Expense.create([
      { title: 'Approved Test', category: 'utilities', amount: 250, date: today, status: 'approved' },
      { title: 'Pending Test', category: 'utilities', amount: 999, date: today, status: 'pending' },
      { title: 'Deleted Test', category: 'utilities', amount: 777, date: today, status: 'approved', isDeleted: true },
    ]);
    assert.equal((await api('/reports/expenses?filter=year', admin)).totalExpenses, beforeExp + 250);
    const deletedCust = (await api('/customers', staff, { name: 'Ghost Demo', email: 'ghost@example.test' }, 201)).customer;
    await api('/customers/' + deletedCust._id, admin, undefined, 200, 'DELETE');
    assert.equal((await api('/reports/customers?filter=year', admin)).totalCustomers, beforeCust);
    const dash = await api('/dashboard/revenue?period=monthly', admin);
    const dashExpTotal = dash.expenseCategories.reduce((s, row) => s + row.total, 0);
    assert.equal(dashExpTotal, beforeExp + 250);
    await Expense.deleteMany({ _id: { $in: [approved._id, pending._id, deleted._id] } });

    const weird = encodeURIComponent('([.*+?^${}|\\])');
    assert.equal((await api('/search?q=' + weird, staff)).totalCount, 0);
    assert.equal((await api('/customers?search=' + weird, staff)).customers.length, 0);
    assert.equal((await api('/invoices?search=' + weird, staff)).invoices.length, 0);
    assert.equal((await api('/audit-logs?search=' + weird, admin)).logs.length, 0);
    const bookingHits = await api('/search?q=Studio', staff);
    assert.ok(bookingHits.results.bookings.length >= 1);
  });
});
