const bookings = [
  {
    customer: "Rahul Sharma",
    service: "Website Development",
    amount: "₹15,000",
    status: "Completed"
  },
  {
    customer: "Priya Patil",
    service: "UI/UX Design",
    amount: "₹8,500",
    status: "In Progress"
  },
  {
    customer: "Amit Shah",
    service: "SEO Service",
    amount: "₹6,000",
    status: "Pending"
  },
  {
    customer: "Neha Joshi",
    service: "Web Maintenance",
    amount: "₹4,500",
    status: "Completed"
  }
]

function RecentBookings() {
  return (
    <div className="table-card">

      <div className="card-header">
        <div>
          <h2>Recent Bookings</h2>
          <p>Latest customer bookings</p>
        </div>
      </div>

      <table>

        <thead>
          <tr>
            <th>Customer</th>
            <th>Service</th>
            <th>Amount</th>
            <th>Status</th>
          </tr>
        </thead>

        <tbody>

          {bookings.map((booking, index) => (
            <tr key={index}>

              <td>{booking.customer}</td>

              <td>{booking.service}</td>

              <td>{booking.amount}</td>

              <td>
                <span className="status">
                  {booking.status}
                </span>
              </td>

            </tr>
          ))}

        </tbody>

      </table>

    </div>
  )
}

export default RecentBookings