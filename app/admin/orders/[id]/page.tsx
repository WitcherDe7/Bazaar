import { notFound } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, Package, Truck, CheckCircle, Clock, MapPin, CreditCard, User, Phone, Mail } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { OrderStatusSelect } from "@/components/admin/order-status-select"

const statusIcons: Record<string, any> = {
  pending: Clock,
  processing: Package,
  shipped: Truck,
  delivered: CheckCircle,
  cancelled: Package,
}

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 hover:bg-yellow-100",
  processing: "bg-blue-100 text-blue-800 hover:bg-blue-100",
  shipped: "bg-purple-100 text-purple-800 hover:bg-purple-100",
  delivered: "bg-green-100 text-green-800 hover:bg-green-100",
  cancelled: "bg-red-100 text-red-800 hover:bg-red-100",
}

interface OrderDetailPageProps {
  params: Promise<{ id: string }>
}

export default async function OrderDetailPage({ params }: OrderDetailPageProps) {
  const { id } = await params
  const supabase = await createClient()

  // Fetch order with order items
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select(`
      *,
      order_items (*)
    `)
    .eq("id", id)
    .single()

  if (!order || orderError) {
    notFound()
  }

  // Parse shipping address from JSONB
  const shippingAddress = order.shipping_address as {
    full_name: string
    phone: string
    email?: string
    street: string
    city: string
    state: string
    zip: string
    country: string
  } || {}

  const StatusIcon = statusIcons[order.status] || Package

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Button asChild variant="ghost">
            <Link href="/admin/orders">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Orders
            </Link>
          </Button>
          <Badge className={`${statusColors[order.status]} text-sm px-4 py-2 capitalize`}>
            <StatusIcon className="mr-2 h-4 w-4" />
            {order.status}
          </Badge>
        </div>
        
        <div>
          <h1 className="text-3xl font-bold">
            Order #{order.id.slice(0, 8).toUpperCase()}
          </h1>
          <div className="text-muted-foreground space-y-1">
            <p>
              Placed on {new Date(order.created_at).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </p>
            {order.payment_method && (
              <p className="text-sm">
                Paid via {order.payment_method === 'khalti' ? 'Khalti' : 
                          order.payment_method === 'cash_on_delivery' ? 'Cash on Delivery' : 
                          order.payment_method}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column - Order Items & Status Update */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Items */}
          <Card>
            <CardHeader>
              <CardTitle>Order Items ({order.order_items?.length || 0})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {order.order_items?.map((item: any) => (
                  <div key={item.id} className="flex gap-4">
                    <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md bg-muted">
                      {item.product_image ? (
                        <Image
                          src={item.product_image || "/placeholder.svg"}
                          alt={item.product_name}
                          fill
                          className="object-cover"
                          sizes="64px"
                          unoptimized
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                          No Image
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between">
                        <div>
                          <p className="font-medium">{item.product_name}</p>
                          <div className="text-sm text-muted-foreground space-y-1">
                            <p>Qty: {item.quantity} × Rs. {item.price.toFixed(2)}</p>
                            <p>Product ID: {item.product_id?.slice(0, 8) || 'N/A'}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg">
                            Rs. {item.total.toFixed(2)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Rs. {item.price.toFixed(2)} each
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              <Separator className="my-6" />
              
              {/* Order Summary */}
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">Rs. {order.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span className="font-medium">Rs. {order.shipping.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax</span>
                  <span className="font-medium">Rs. {order.tax.toFixed(2)}</span>
                </div>
                <Separator />
                <div className="flex justify-between text-xl font-bold">
                  <span>Total</span>
                  <span>Rs. {order.total.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Status Update */}
          <Card>
            <CardHeader>
              <CardTitle>Update Order Status</CardTitle>
            </CardHeader>
            <CardContent>
              <OrderStatusSelect orderId={order.id} currentStatus={order.status} />
              <div className="mt-4 text-sm text-muted-foreground">
                <p>Last updated: {new Date(order.updated_at).toLocaleDateString()}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Customer & Shipping Info */}
        <div className="space-y-6">
          {/* Customer Information */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <User className="h-5 w-5 text-muted-foreground" />
              <CardTitle>Customer Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Name</p>
                <p className="font-medium flex items-center gap-2">
                  <User className="h-4 w-4" />
                  {shippingAddress?.full_name || "Not specified"}
                </p>
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground">Phone</p>
                <p className="font-medium flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  {shippingAddress?.phone || "Not provided"}
                </p>
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="font-medium flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  {shippingAddress?.email || order.user_id?.slice(0, 8) || "Not provided"}
                </p>
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground">User ID</p>
                <p className="font-mono text-sm">{order.user_id || "Guest"}</p>
              </div>
            </CardContent>
          </Card>

          {/* Shipping Address */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <MapPin className="h-5 w-5 text-muted-foreground" />
              <CardTitle>Shipping Address</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="font-medium">{shippingAddress?.street || "Not specified"}</p>
                <p className="text-muted-foreground">
                  {shippingAddress?.city || ""}
                  {shippingAddress?.state && `, ${shippingAddress.state}`}
                  {shippingAddress?.zip && ` ${shippingAddress.zip}`}
                </p>
                <p className="text-muted-foreground">{shippingAddress?.country || ""}</p>
                
                {order.shipping !== undefined && order.shipping > 0 && (
                  <div className="pt-4 border-t">
                    <p className="text-sm text-muted-foreground">Shipping Cost</p>
                    <p className="font-medium">Rs. {order.shipping.toFixed(2)}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Payment Information */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <CreditCard className="h-5 w-5 text-muted-foreground" />
              <CardTitle>Payment Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Payment Method</p>
                <Badge className={
                  order.payment_method === 'khalti' ? 'bg-blue-100 text-blue-800' :
                  order.payment_method === 'cash_on_delivery' ? 'bg-gray-100 text-gray-800' :
                  'bg-gray-100 text-gray-800'
                }>
                  {order.payment_method === 'khalti' ? 'Khalti' : 
                   order.payment_method === 'cash_on_delivery' ? 'Cash on Delivery' : 
                   order.payment_method || 'Not specified'}
                </Badge>
              </div>
              
              {order.paid_at && (
                <div>
                  <p className="text-sm text-muted-foreground">Paid On</p>
                  <p>{new Date(order.paid_at).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}</p>
                </div>
              )}
              
              {order.payment_id && (
                <div>
                  <p className="text-sm text-muted-foreground">Payment ID</p>
                  <p className="text-xs font-mono break-all">{order.payment_id}</p>
                </div>
              )}
              
              {order.payment_details && (
                <div>
                  <p className="text-sm text-muted-foreground">Payment Details</p>
                  <pre className="text-xs bg-muted p-2 rounded overflow-auto max-h-32">
                    {JSON.stringify(order.payment_details, null, 2)}
                  </pre>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Order Notes */}
          {order.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Order Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-muted/50 p-3 rounded">
                  <p className="text-muted-foreground">{order.notes}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href={`mailto:${shippingAddress?.email}`} aria-disabled={!shippingAddress?.email}>
                  <Mail className="mr-2 h-4 w-4" />
                  Email Customer
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href={`tel:${shippingAddress?.phone}`} aria-disabled={!shippingAddress?.phone}>
                  <Phone className="mr-2 h-4 w-4" />
                  Call Customer
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href={`/admin/orders/print/${order.id}`}>
                  <span className="mr-2">📄</span>
                  Print Invoice
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}