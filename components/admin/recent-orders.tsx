import Link from "next/link"
import { Badge } from "@/components/ui/badge"

interface Order {
  id: string
  created_at: string
  status: string
  total: number
  subtotal: number
  shipping: number
  tax: number
  shipping_address: any
  payment_method?: string
  paid_at?: string
}

interface RecentOrdersProps {
  orders: Order[]
}

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 hover:bg-yellow-100",
  processing: "bg-blue-100 text-blue-800 hover:bg-blue-100",
  shipped: "bg-purple-100 text-purple-800 hover:bg-purple-100",
  delivered: "bg-green-100 text-green-800 hover:bg-green-100",
  cancelled: "bg-red-100 text-red-800 hover:bg-red-100",
}

export function RecentOrders({ orders }: RecentOrdersProps) {
  if (orders.length === 0) {
    return (
      <p className="text-center text-muted-foreground py-8">
        No pending orders
      </p>
    )
  }

  return (
    <div className="space-y-3">
      {orders.map((order) => {
        // Extract customer name from shipping_address JSON
        const shippingAddress = order.shipping_address
        const customerName = shippingAddress?.full_name || shippingAddress?.name || "Customer"
        
        return (
          <Link
            key={order.id}
            href={`/admin/orders/${order.id}`}
            className="flex items-center justify-between rounded-md border p-4 transition-colors hover:bg-muted"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-1">
                <p className="font-medium truncate">
                  Order #{order.id.slice(0, 8).toUpperCase()}
                </p>
                <Badge className={`${statusColors[order.status]} capitalize text-xs`}>
                  {order.status}
                </Badge>
              </div>
              <div className="text-sm text-muted-foreground space-y-1">
                <p className="truncate">{customerName}</p>
                <p>
                  {new Date(order.created_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                  {' • '}
                  {new Date(order.created_at).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
                {order.payment_method && (
                  <p className="text-xs">
                    Paid via {order.payment_method === 'khalti' ? 'Khalti' : 
                              order.payment_method === 'cash_on_delivery' ? 'Cash on Delivery' : 
                              order.payment_method}
                  </p>
                )}
              </div>
            </div>
            <div className="text-right ml-4">
              <p className="font-bold text-lg">
                Rs. {order.total?.toFixed(2) || "0.00"}
              </p>
              <div className="text-xs text-muted-foreground mt-1">
                <div>Items: Rs. {order.subtotal?.toFixed(2) || "0.00"}</div>
                <div>Shipping: Rs. {order.shipping?.toFixed(2) || "0.00"}</div>
              </div>
            </div>
          </Link>
        )
      })}
    </div>
  )
}