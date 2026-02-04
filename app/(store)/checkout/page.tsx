"use client"

import React from "react"
import { useState, useEffect } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useCart } from "@/components/providers/store-provider"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"
import Script from "next/script"

// Khalti types
interface KhaltiConfig {
  publicKey: string
  productIdentity: string
  productName: string
  productUrl?: string
  eventHandler: {
    onSuccess: (payload: any) => void
    onError: (error: any) => void
    onClose: () => void
  }
  paymentPreference?: string[]
}

declare global {
  interface Window {
    KhaltiCheckout: any
  }
}

export default function CheckoutPage() {
  const router = useRouter()
  const { items, totalPrice, clearCart, isLoading } = useCart()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<string>("khalti")
  const [khaltiLoaded, setKhaltiLoaded] = useState(false)
  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    email: "",
    street: "",
    city: "",
    state: "",
    zip: "",
    country: "Nepal",
    notes: ""
  })
  const [shouldRedirect, setShouldRedirect] = useState(false)

  // Redirect if cart is empty
  useEffect(() => {
    if (!isLoading && items.length === 0) {
      setShouldRedirect(true)
    }
  }, [items, isLoading])

  useEffect(() => {
    if (shouldRedirect) {
      router.push("/cart")
    }
  }, [shouldRedirect, router])

  // Pre-fill email if user is logged in
  useEffect(() => {
    const getUserEmail = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user?.email) {
        setFormData(prev => ({
          ...prev,
          email: user.email || "",
          full_name: user.user_metadata?.full_name || ""
        }))
      }
    }
    getUserEmail()
  }, [])

  // Initialize Khalti when component mounts
  useEffect(() => {
    if (khaltiLoaded) {
      initializeKhalti()
    }
  }, [khaltiLoaded])

  const initializeKhalti = () => {
    console.log("Khalti is ready to use")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate form
    if (!formData.full_name.trim() || !formData.phone.trim()) {
      toast.error("Please enter your name and phone number")
      return
    }

    if (!formData.street.trim() || !formData.city.trim()) {
      toast.error("Please enter your complete shipping address")
      return
    }

    if (paymentMethod === "khalti") {
      await processKhaltiPayment()
    } else {
      await processCashOnDelivery()
    }
  }

  const processCashOnDelivery = async () => {
    setIsSubmitting(true)
    try {
      const orderId = await createOrder("pending", "cash_on_delivery")
      if (orderId) {
        await clearCart()
        toast.success("Order placed successfully! Pay with cash on delivery.")
        router.push(`/account/orders/${orderId}`)
      }
    } catch (error) {
      console.error("COD Error:", error)
      toast.error("Failed to place order. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const processKhaltiPayment = async () => {
    if (!window.KhaltiCheckout) {
      toast.error("Payment system is loading. Please try again.")
      return
    }

    setIsSubmitting(true)
    try {
      // First create a pending order
      const orderId = await createOrder("pending", "khalti")
      if (!orderId) {
        throw new Error("Failed to create order")
      }

      // Configure Khalti
      const config: KhaltiConfig = {
        publicKey: process.env.NEXT_PUBLIC_KHALTI_PUBLIC_KEY || "test_public_key_dc74e0fd57cb46cd93832aee0a390234",
        productIdentity: orderId,
        productName: `Order #${orderId.substring(0, 8)}`,
        productUrl: window.location.origin,
        eventHandler: {
          onSuccess: async (payload: any) => {
            await handleKhaltiSuccess(payload, orderId)
          },
          onError: (error: any) => {
            console.error("Khalti Error:", error)
            toast.error("Payment failed. Please try again.")
            setIsSubmitting(false)
          },
          onClose: () => {
            console.log("Khalti widget closed")
            setIsSubmitting(false)
          }
        },
        paymentPreference: ["KHALTI", "EBANKING", "MOBILE_BANKING", "CONNECT_IPS", "SCT"],
      }

      // Open Khalti checkout (amount in paisa)
      const checkout = new window.KhaltiCheckout(config)
      checkout.show({ amount: Math.round(totalPrice * 100) })
      
    } catch (error) {
      console.error("Payment initiation error:", error)
      toast.error("Failed to initiate payment")
      setIsSubmitting(false)
    }
  }

  const handleKhaltiSuccess = async (payload: any, orderId: string) => {
    try {
      const supabase = createClient()
      
      // Verify payment with your backend
      const verifyResponse = await fetch('/api/khalti/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: payload.token,
          amount: payload.amount,
          orderId: orderId,
        }),
      })

      const verification = await verifyResponse.json()

      if (verification.success) {
        // Update order status to processing (since you don't have 'paid' status)
        const { error: updateError } = await supabase
          .from("orders")
          .update({
            status: "processing",
            updated_at: new Date().toISOString(),
          })
          .eq("id", orderId)

        if (updateError) throw updateError

        await clearCart()
        toast.success("Payment successful! Order confirmed.")
        router.push(`/account/orders/${orderId}`)
      } else {
        throw new Error("Payment verification failed")
      }
    } catch (error) {
      console.error("Payment success handling error:", error)
      toast.error("Payment verification failed. Please contact support.")
      
      // Update order status to cancelled
      const supabase = createClient()
      await supabase
        .from("orders")
        .update({
          status: "cancelled",
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId)
    } finally {
      setIsSubmitting(false)
    }
  }

  const createOrder = async (status: string, paymentMethod: string): Promise<string | null> => {
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        toast.error("Please sign in to complete checkout")
        router.push("/auth/login?redirect=/checkout")
        return null
      }

      // Calculate values for order
      const subtotal = totalPrice
      const tax = 0 // You can calculate tax if needed
      const shipping = 0 // Free shipping
      const total = subtotal + tax + shipping

      // Create shipping_address JSON object matching your schema
      const shipping_address = {
        full_name: formData.full_name,
        phone: formData.phone,
        email: formData.email,
        street: formData.street,
        city: formData.city,
        state: formData.state,
        zip: formData.zip,
        country: formData.country
      }

      // Create billing_address (same as shipping for now)
      const billing_address = { ...shipping_address }

      // Create order
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
          user_id: user.id,
          status: status,
          subtotal: subtotal,
          tax: tax,
          shipping: shipping,
          total: total,
          shipping_address: shipping_address,
          billing_address: billing_address,
          notes: formData.notes
        })
        .select()
        .single()

      if (orderError) {
        console.error("Order creation error:", orderError)
        throw orderError
      }

      // Create order items matching your order_items schema
      const orderItems = items.map((item) => ({
        order_id: order.id,
        product_id: item.product_id,
        product_name: item.product?.name || "Unknown Product",
        product_image: item.product?.images?.[0] || null,
        quantity: item.quantity,
        price: item.product?.price || 0,
        total: (item.product?.price || 0) * item.quantity
      }))

      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(orderItems)

      if (itemsError) {
        console.error("Order items error:", itemsError)
        throw itemsError
      }

      return order.id
    } catch (error) {
      console.error("Order creation error:", error)
      toast.error("Failed to create order")
      return null
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="font-serif text-3xl font-bold">Checkout</h1>
        <div className="mt-8 h-96 animate-pulse rounded-lg bg-muted" />
      </div>
    )
  }

  if (shouldRedirect || items.length === 0) {
    return null
  }

  return (
    <>
      {/* Khalti Script */}
      <Script
        src="https://khalti.s3.ap-south-1.amazonaws.com/KPG/dist/2020.12.17.0.0.0/khalti-checkout.iffe.js"
        strategy="afterInteractive"
        onLoad={() => setKhaltiLoaded(true)}
      />

      <div className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="font-serif text-3xl font-bold">Checkout</h1>

        <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-2">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="full_name">Full Name *</Label>
                  <Input
                    id="full_name"
                    required
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="phone">Phone Number *</Label>
                    <Input
                      id="phone"
                      required
                      type="tel"
                      placeholder="98XXXXXXXX"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Shipping Address</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="street">Street Address *</Label>
                  <Input
                    id="street"
                    required
                    value={formData.street}
                    onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="city">City *</Label>
                    <Input
                      id="city"
                      required
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="state">State/Province</Label>
                    <Input
                      id="state"
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="zip">ZIP Code</Label>
                    <Input
                      id="zip"
                      value={formData.zip}
                      onChange={(e) => setFormData({ ...formData, zip: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="country">Country</Label>
                    <Input
                      id="country"
                      required
                      value={formData.country}
                      onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="notes">Order Notes (Optional)</Label>
                  <Input
                    id="notes"
                    placeholder="Special instructions, delivery preferences, etc."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup
                  value={paymentMethod}
                  onValueChange={setPaymentMethod}
                  className="space-y-3"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="khalti" id="khalti" />
                    <Label htmlFor="khalti" className="cursor-pointer">
                      <div className="flex items-center gap-2">
                        <div className="relative h-6 w-6">
                          <Image
                            src="/khalti-logo.png"
                            alt="Khalti"
                            fill
                            className="object-contain"
                            unoptimized
                          />
                        </div>
                        <span>Khalti Digital Wallet</span>
                      </div>
                      <p className="text-sm text-muted-foreground ml-8">
                        Pay securely with Khalti
                      </p>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="cash_on_delivery" id="cod" />
                    <Label htmlFor="cod" className="cursor-pointer">
                      Cash on Delivery
                      <p className="text-sm text-muted-foreground">
                        Pay when your order arrives
                      </p>
                    </Label>
                  </div>
                </RadioGroup>

                {paymentMethod === "khalti" && (
                  <div className="mt-4 rounded-lg bg-blue-50 p-4">
                    <div className="flex items-center gap-2">
                      <div className="relative h-8 w-8">
                        <Image
                          src="/khalti-logo.png"
                          alt="Khalti"
                          fill
                          className="object-contain"
                          unoptimized
                        />
                      </div>
                      <div>
                        <p className="font-medium">Khalti Payment</p>
                        <p className="text-sm text-muted-foreground">
                          You will be redirected to Khalti for secure payment
                        </p>
                      </div>
                    </div>
                    <div className="mt-2 text-sm">
                      <p>• Supports all Nepali banks</p>
                      <p>• Instant payment confirmation</p>
                      <p>• Secure and encrypted</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div>
            <Card>
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {items.map((item: any) => (
                  <div key={item.id} className="flex gap-3">
                    <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md bg-muted">
                      {item.product?.images?.[0] ? (
                        <Image
                          src={item.product.images[0] || "/placeholder.svg"}
                          alt={item.product.name}
                          fill
                          className="object-cover"
                          sizes="64px"
                        />
                      ) : item.product?.image_url ? (
                        <Image
                          src={item.product.image_url || "/placeholder.svg"}
                          alt={item.product.name}
                          fill
                          className="object-cover"
                          sizes="64px"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                          No Image
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium line-clamp-1">{item.product?.name}</p>
                      <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                      <p className="text-sm text-muted-foreground">
                        Rs. {item.product?.price?.toFixed(2) || "0.00"} each
                      </p>
                    </div>
                    <p className="font-medium">
                      Rs. {((item.product?.price || 0) * item.quantity).toFixed(2)}
                    </p>
                  </div>
                ))}

                <Separator />

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>Rs. {totalPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shipping</span>
                    <span>Rs. 0.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tax</span>
                    <span>Rs. 0.00</span>
                  </div>
                  {paymentMethod === "khalti" && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Khalti Fee</span>
                      <span>Included</span>
                    </div>
                  )}
                </div>

                <Separator />

                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span>Rs. {totalPrice.toFixed(2)}</span>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  disabled={isSubmitting || (paymentMethod === "khalti" && !khaltiLoaded)}
                >
                  {isSubmitting ? (
                    "Processing..."
                  ) : paymentMethod === "khalti" ? (
                    <div className="flex items-center gap-2">
                      <div className="relative h-5 w-5">
                        <Image
                          src="/khalti-logo.png"
                          alt="Khalti"
                          fill
                          className="object-contain"
                          unoptimized
                        />
                      </div>
                      <span>Pay with Khalti</span>
                    </div>
                  ) : (
                    "Place Order (Cash on Delivery)"
                  )}
                </Button>

                <p className="text-center text-sm text-muted-foreground">
                  {paymentMethod === "khalti" 
                    ? "Secure payment powered by Khalti"
                    : "You'll pay when your order arrives"}
                </p>
              </CardContent>
            </Card>
          </div>
        </form>
      </div>
    </>
  )
}