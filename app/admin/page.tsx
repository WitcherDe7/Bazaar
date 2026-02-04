// app/admin/page.tsx
import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DollarSign, Package, ShoppingCart, Users, TrendingUp, TrendingDown } from "lucide-react"
import { RecentOrders } from "@/components/admin/recent-orders"
import { SalesChart } from "@/components/admin/sales-chart"

export default async function AdminDashboardPage() {
  const supabase = await createClient()

  try {
    // Fetch all data in parallel
    const [
      productsResult,
      ordersResult,
      usersResult,
      allOrdersResult,
      pendingOrdersResult
    ] = await Promise.all([
      // Get total products count
      supabase
        .from("products")
        .select("*", { count: "exact", head: true }),
      
      // Get total orders count
      supabase
        .from("orders")
        .select("*", { count: "exact", head: true }),
      
      // Get total users count
      supabase
        .from("profiles")
        .select("*", { count: "exact", head: true }),
      
      // Get all orders for revenue calculation
      supabase
        .from("orders")
        .select("total, created_at, status"),
      
      // Get recent pending orders
      supabase
        .from("orders")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(5)
    ])

    // Destructure results
    const { count: totalProducts } = productsResult
    const { count: totalOrders } = ordersResult
    const { count: totalUsers } = usersResult
    const { data: ordersData, error: ordersError } = allOrdersResult
    const { data: pendingOrders, error: pendingOrdersError } = pendingOrdersResult

    // Handle potential errors
    if (ordersError) {
      console.error("Error fetching orders:", ordersError)
    }

    if (pendingOrdersError) {
      console.error("Error fetching pending orders:", pendingOrdersError)
    }

    // Calculate total revenue - using 'total' column
    const totalRevenue = ordersData?.reduce((acc, order) => acc + (Number(order.total) || 0), 0) || 0

    // Calculate completed/delivered revenue (excluding pending/cancelled orders)
    const completedRevenue = ordersData
      ?.filter(order => order.status === 'delivered' || order.status === 'shipped')
      ?.reduce((acc, order) => acc + (Number(order.total) || 0), 0) || 0

    const stats = [
      {
        title: "Total Revenue",
        value: `$${completedRevenue.toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
        description: "From completed orders",
        icon: DollarSign,
        trend: "+12.5%",
        trendUp: true,
      },
      {
        title: "Orders",
        value: totalOrders?.toString() || "0",
        description: "Total orders placed",
        icon: ShoppingCart,
        trend: "+8.2%",
        trendUp: true,
      },
      {
        title: "Products",
        value: totalProducts?.toString() || "0",
        description: "Active products",
        icon: Package,
        trend: "+2",
        trendUp: true,
      },
      {
        title: "Customers",
        value: totalUsers?.toString() || "0",
        description: "Registered users",
        icon: Users,
        trend: "+15.3%",
        trendUp: true,
      },
    ]

    return (
      <div className="p-6">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here&apos;s an overview of your store.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <stat.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <div className="flex items-center text-xs text-muted-foreground">
                  {stat.trendUp ? (
                    <TrendingUp className="mr-1 h-3 w-3 text-accent" />
                  ) : (
                    <TrendingDown className="mr-1 h-3 w-3 text-destructive" />
                  )}
                  <span className={stat.trendUp ? "text-accent" : "text-destructive"}>
                    {stat.trend}
                  </span>
                  <span className="ml-1">{stat.description}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts and Recent Orders */}
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Sales Overview</CardTitle>
              <CardDescription>Monthly revenue for the current year</CardDescription>
            </CardHeader>
            <CardContent>
              <SalesChart />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Orders</CardTitle>
              <CardDescription>Latest pending orders requiring attention</CardDescription>
            </CardHeader>
            <CardContent>
              <RecentOrders orders={pendingOrders || []} />
            </CardContent>
          </Card>
        </div>
      </div>
    )
  } catch (error) {
    console.error("Error in AdminDashboard:", error)
    
    // Return error state
    return (
      <div className="p-6">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Error loading dashboard data. Please try again.</p>
        </div>
        <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-8 text-center">
          <h2 className="text-xl font-semibold text-destructive">Unable to load data</h2>
          <p className="mt-2 text-muted-foreground">
            There was an error fetching dashboard information. Please check your connection and try again.
          </p>
        </div>
      </div>
    )
  }
}