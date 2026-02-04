import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Eye, Package, AlertCircle } from "lucide-react"

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 hover:bg-yellow-100",
  processing: "bg-blue-100 text-blue-800 hover:bg-blue-100",
  shipped: "bg-purple-100 text-purple-800 hover:bg-purple-100",
  delivered: "bg-green-100 text-green-800 hover:bg-green-100",
  cancelled: "bg-red-100 text-red-800 hover:bg-red-100",
}

export default async function AdminOrdersPage() {
  const supabase = await createClient()

  const { data: orders, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error fetching orders:", error)
    return (
      <div className="p-6">
        <Card>
          <CardContent className="py-12 text-center">
            <AlertCircle className="mx-auto h-12 w-12 text-red-500" />
            <h2 className="mt-4 text-lg font-medium">Error Loading Orders</h2>
            <p className="mt-2 text-muted-foreground">
              Failed to load orders. Please try again.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Helper function to extract customer info from shipping_address
  const getCustomerInfo = (shippingAddress: any) => {
    if (!shippingAddress) return { name: "Unknown", email: "" }
    
    return {
      name: shippingAddress.full_name || "Customer",
      email: shippingAddress.email || "",
      phone: shippingAddress.phone || ""
    }
  }

  // Group orders by status for quick filtering
  const pendingOrders = orders?.filter(order => order.status === 'pending') || []
  const processingOrders = orders?.filter(order => order.status === 'processing') || []
  const shippedOrders = orders?.filter(order => order.status === 'shipped') || []

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Orders</h1>
        <p className="text-muted-foreground">Manage customer orders and shipments</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold">{pendingOrders.length}</p>
              </div>
              <div className="rounded-full bg-yellow-100 p-3">
                <Package className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Processing</p>
                <p className="text-2xl font-bold">{processingOrders.length}</p>
              </div>
              <div className="rounded-full bg-blue-100 p-3">
                <Package className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Shipped</p>
                <p className="text-2xl font-bold">{shippedOrders.length}</p>
              </div>
              <div className="rounded-full bg-purple-100 p-3">
                <Package className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>All Orders ({orders?.length || 0})</CardTitle>
            <div className="flex gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/admin/orders?status=pending">Pending</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/admin/orders?status=processing">Processing</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/admin/orders?status=shipped">Shipped</Link>
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[140px]">Order ID</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="w-[120px]">Date</TableHead>
                  <TableHead className="w-[100px]">Payment</TableHead>
                  <TableHead className="w-[120px] text-right">Total</TableHead>
                  <TableHead className="w-[120px]">Status</TableHead>
                  <TableHead className="w-[80px] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders?.map((order) => {
                  const customer = getCustomerInfo(order.shipping_address)
                  
                  return (
                    <TableRow key={order.id} className="group hover:bg-muted/50">
                      <TableCell className="font-mono text-sm font-medium">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium truncate max-w-[200px]">
                            {customer.name}
                          </p>
                          <div className="text-sm text-muted-foreground space-y-1">
                            {customer.email && (
                              <p className="truncate max-w-[200px]">{customer.email}</p>
                            )}
                            {customer.phone && (
                              <p className="text-xs">{customer.phone}</p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>
                            {new Date(order.created_at).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric'
                            })}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(order.created_at).toLocaleTimeString('en-US', {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {order.payment_method === 'khalti' ? (
                            <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">
                              Khalti
                            </Badge>
                          ) : order.payment_method === 'cash_on_delivery' ? (
                            <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-100">
                              COD
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-bold">
                        Rs. {order.total?.toFixed(2) || "0.00"}
                      </TableCell>
                      <TableCell>
                        <Badge className={`${statusColors[order.status]} capitalize`}>
                          {order.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                            <Link href={`/admin/orders/${order.id}`}>
                              <Eye className="h-4 w-4" />
                              <span className="sr-only">View order</span>
                            </Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>

            {(!orders || orders.length === 0) && (
              <div className="py-12 text-center">
                <Package className="mx-auto h-12 w-12 text-muted-foreground opacity-50" />
                <h3 className="mt-4 text-lg font-medium">No orders found</h3>
                <p className="mt-2 text-muted-foreground">
                  When customers place orders, they will appear here.
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}