import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts"

const data = [
  { month: "Jan", revenue: 45000 },
  { month: "Feb", revenue: 62000 },
  { month: "Mar", revenue: 58000 },
  { month: "Apr", revenue: 85000 },
  { month: "May", revenue: 92000 },
  { month: "Jun", revenue: 124500 }
]

function RevenueChart() {
  return (
    <div className="chart-card">

      <div className="card-header">
        <div>
          <h2>Revenue Overview</h2>
          <p>Monthly revenue performance</p>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={300}>

        <LineChart data={data}>

          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />

          <XAxis dataKey="month" />

          <YAxis />

          <Tooltip
            formatter={(value) => `₹${value.toLocaleString()}`}
          />

          <Line
            type="monotone"
            dataKey="revenue"
            stroke="var(--primary)"
            strokeWidth={3}
          />

        </LineChart>

      </ResponsiveContainer>

    </div>
  )
}

export default RevenueChart