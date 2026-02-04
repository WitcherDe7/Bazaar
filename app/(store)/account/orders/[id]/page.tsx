import { notFound, redirect } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, Package, Truck, CheckCircle, Clock, MapPin, CreditCard } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"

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
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login?redirect=/account/orders")
  }

  // Fetch order with order items
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select(`
      *,
      order_items (*)
    `)
    .eq("id", id)
    .eq("user_id", user.id)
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Button asChild variant="ghost" className="mb-2">
            <Link href="/account/orders">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Orders
            </Link>
          </Button>
          <h1 className="text-2xl font-bold">Order #{order.id.slice(0, 8).toUpperCase()}</h1>
          <p className="text-sm text-muted-foreground">
            Placed on {new Date(order.created_at).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </p>
        </div>
        <Badge className={`${statusColors[order.status]} text-sm px-4 py-2 capitalize`}>
          <StatusIcon className="mr-2 h-4 w-4" />
          {order.status}
        </Badge>
      </div>

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column - Order Items */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Order Items</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {order.order_items?.map((item: any) => (
                  <div key={item.id} className="flex gap-4">
                    <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-md bg-muted">
                      {item.product_image ? (
                        <Image
                          src={item.product_image || "/placeholder.svg"}
                          alt={item.product_name}
                          fill
                          className="object-cover"
                          sizes="80px"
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
                          <p className="text-sm text-muted-foreground">
                            Qty: {item.quantity} × Rs. {item.price.toFixed(2)}
                          </p>
                        </div>
                        <p className="font-bold text-lg">
                          Rs. {item.total.toFixed(2)}
                        </p>
                      </div>
                      {item.product_id && (
                        <Button asChild variant="link" className="h-auto p-0">
                          <Link href={`/products/${item.product_id}`}>
                            View Product
                          </Link>
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Order Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>Rs. {order.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span>Rs. {order.shipping.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax</span>
                  <span>Rs. {order.tax.toFixed(2)}</span>
                </div>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span className="text-xl">Rs. {order.total.toFixed(2)}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Order Details */}
        <div className="space-y-6">
          {/* Shipping Address */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <MapPin className="h-5 w-5 text-muted-foreground" />
              <CardTitle>Shipping Address</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1">
                <p className="font-medium">{shippingAddress?.full_name || "Not specified"}</p>
                <p className="text-muted-foreground">{shippingAddress?.street || ""}</p>
                <p className="text-muted-foreground">
                  {shippingAddress?.city || ""}
                  {shippingAddress?.state && `, ${shippingAddress.state}`}
                  {shippingAddress?.zip && ` ${shippingAddress.zip}`}
                </p>
                <p className="text-muted-foreground">{shippingAddress?.country || ""}</p>
                <div className="mt-4 space-y-1 text-sm">
                  <p className="font-medium">Contact Information</p>
                  <p className="text-muted-foreground">
                    Phone: {shippingAddress?.phone || "Not provided"}
                  </p>
                  {shippingAddress?.email && (
                    <p className="text-muted-foreground">
                      Email: {shippingAddress.email}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Information */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <CreditCard className="h-5 w-5 text-muted-foreground" />
              <CardTitle>Payment Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">Payment Method</p>
                  <p className="font-medium">
                    {order.payment_method === 'khalti' ? 'Khalti' : 
                     order.payment_method === 'cash_on_delivery' ? 'Cash on Delivery' : 
                     order.payment_method || 'Not specified'}
                  </p>
                </div>
                
                {order.paid_at && (
                  <div>
                    <p className="text-sm text-muted-foreground">Paid On</p>
                    <p>{new Date(order.paid_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    })}</p>
                  </div>
                )}
                
                {order.payment_id && (
                  <div>
                    <p className="text-sm text-muted-foreground">Payment ID</p>
                    <p className="text-xs font-mono break-all">{order.payment_id}</p>
                  </div>
                )}
                
                {order.status === 'pending' && order.payment_method === 'khalti' && (
                  <Button asChild className="w-full mt-2">
                    <Link href={`/checkout?retry_order=${order.id}`}>
                      Complete Payment
                    </Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Order Notes */}
          {order.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Order Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">{order.notes}</p>
              </CardContent>
            </Card>
          )}

          {/* Help Section */}
          <Card className="bg-muted/50">
            <CardContent className="p-4">
              <div className="space-y-3">
                <p className="font-medium">Need help with your order?</p>
                <div className="space-y-2 text-sm">
                  <p className="text-muted-foreground">
                    • Track your shipment with the tracking number provided
                  </p>
                  <p className="text-muted-foreground">
                    • Contact support for order modifications
                  </p>
                  <p className="text-muted-foreground">
                    • Returns accepted within 30 days of delivery
                  </p>
                </div>
                <Button asChild variant="outline" className="w-full mt-2">
                  <Link href="/contact">Contact Support</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Order Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Order Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-green-100 p-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
              </div>
              <div>
                <p className="font-medium">Order Placed</p>
                <p className="text-sm text-muted-foreground">
                  {new Date(order.created_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
            </div>
            
            {order.paid_at && (
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-green-100 p-2">
                  <CreditCard className="h-4 w-4 text-green-600" />
                </div>
                <div>
                  <p className="font-medium">Payment Received</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(order.paid_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>
            )}
            
            {/* Add more timeline items based on order status */}
            {['processing', 'shipped', 'delivered'].includes(order.status) && (
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-blue-100 p-2">
                  <Package className="h-4 w-4 text-blue-600" />
                </div>
                <div>
                  <p className="font-medium capitalize">{order.status}</p>
                  <p className="text-sm text-muted-foreground">
                    {order.status === 'processing' && 'Your order is being prepared'}
                    {order.status === 'shipped' && 'Your order is on the way'}
                    {order.status === 'delivered' && 'Your order has been delivered'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}