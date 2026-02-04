"use client"

import { createContext, useContext, useCallback, type ReactNode } from "react"
import useSWR, { mutate } from "swr"
import { createClient } from "@/lib/supabase/client"
import type { CartItem, WishlistItem, CartContext, WishlistContext } from "@/lib/types"
import { toast } from "sonner"

const CartContext = createContext<CartContext | null>(null)
const WishlistContext = createContext<WishlistContext | null>(null)

export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error("useCart must be used within a StoreProvider")
  }
  return context
}

export function useWishlist() {
  const context = useContext(WishlistContext)
  if (!context) {
    throw new Error("useWishlist must be used within a StoreProvider")
  }
  return context
}

// Helper function to parse cart items from JSONB
function parseCartItems(itemsJson: any[], userId: string): CartItem[] {
  if (!itemsJson || !Array.isArray(itemsJson)) return []
  
  return itemsJson.map((item, index) => ({
    id: `temp-${index}`, // Temporary ID since items are in JSONB
    user_id: userId,
    product_id: item.product_id,
    product: item.product || null,
    quantity: item.quantity || 1,
    created_at: new Date().toISOString()
  }))
}

async function fetchCart(): Promise<CartItem[]> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []
  
  // Fetch the user's active cart
  const { data: cartData, error: cartError } = await supabase
    .from("carts")
    .select("*")
    .eq("user_id", user.id)
    .eq("status", "active")
    .single()
  
  if (cartError) {
    // If no active cart exists, return empty array
    if (cartError.code === "PGRST116") {
      return []
    }
    throw cartError
  }
  
  if (!cartData || !cartData.items || !Array.isArray(cartData.items)) {
    return []
  }
  
  // Extract product IDs from cart items
  const productIds = cartData.items
    .filter((item: { product_id: any }) => item.product_id)
    .map((item: { product_id: any }) => item.product_id)
  
  if (productIds.length === 0) {
    return parseCartItems(cartData.items, user.id)
  }
  
  // Fetch product details
  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("*")
    .in("id", productIds)
  
  if (productsError) {
    console.error("Error fetching products:", productsError)
    return parseCartItems(cartData.items, user.id)
  }
  
  // Combine cart items with product data
  const productsMap = new Map(products?.map(p => [p.id, p]) || [])
  
  const cartItems = cartData.items.map((item: { product_id: any; quantity: any }, index: any) => ({
    id: `${cartData.id}-${index}`, // Composite ID
    user_id: user.id,
    product_id: item.product_id,
    product: productsMap.get(item.product_id) || null,
    quantity: item.quantity || 1,
    created_at: cartData.created_at
  }))
  
  return cartItems
}

async function fetchWishlist(): Promise<WishlistItem[]> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []
  
  const { data, error } = await supabase
    .from("wishlists")
    .select("*, product:products(*)")
    .eq("user_id", user.id)
  
  if (error) throw error
  return data || []
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { data: cartItems = [], isLoading: cartLoading } = useSWR("cart", fetchCart)
  const { data: wishlistItems = [], isLoading: wishlistLoading } = useSWR("wishlist", fetchWishlist)

  const addToCart = useCallback(async (productId: string, quantity = 1) => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      toast.error("Please sign in to add items to cart")
      return
    }

    // First, get or create the user's active cart
    const { data: existingCart, error: fetchError } = await supabase
      .from("carts")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "active")
      .single()
    
    let cartId: string
    let currentItems: any[] = []
    
    if (fetchError && fetchError.code === "PGRST116") {
      // No active cart exists, create one
      const { data: newCart, error: createError } = await supabase
        .from("carts")
        .insert({
          user_id: user.id,
          items: [{ product_id: productId, quantity }],
          status: "active"
        })
        .select()
        .single()
      
      if (createError) {
        toast.error("Failed to create cart")
        return
      }
      
      cartId = newCart.id
      currentItems = newCart.items || []
    } else if (fetchError) {
      toast.error("Failed to fetch cart")
      return
    } else {
      cartId = existingCart.id
      currentItems = existingCart.items || []
      
      // Check if product already exists in cart
      const existingItemIndex = currentItems.findIndex(
        (item: any) => item.product_id === productId
      )
      
      if (existingItemIndex > -1) {
        // Update quantity for existing item
        currentItems[existingItemIndex].quantity += quantity
      } else {
        // Add new item
        currentItems.push({ product_id: productId, quantity })
      }
      
      // Update the cart
      const { error: updateError } = await supabase
        .from("carts")
        .update({ 
          items: currentItems,
          updated_at: new Date().toISOString()
        })
        .eq("id", cartId)
      
      if (updateError) {
        toast.error("Failed to update cart")
        return
      }
    }
    
    toast.success("Added to cart")
    mutate("cart")
  }, [])

  const removeFromCart = useCallback(async (productId: string) => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      toast.error("Please sign in to modify cart")
      return
    }
    
    // Get the user's active cart
    const { data: cart, error: fetchError } = await supabase
      .from("carts")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "active")
      .single()
    
    if (fetchError) {
      toast.error("Failed to fetch cart")
      return
    }
    
    // Remove the item from the items array
    const currentItems = cart.items || []
    const updatedItems = currentItems.filter(
      (item: any) => item.product_id !== productId
    )
    
    // Update the cart
    const { error } = await supabase
      .from("carts")
      .update({ 
        items: updatedItems,
        updated_at: new Date().toISOString()
      })
      .eq("id", cart.id)
    
    if (error) {
      toast.error("Failed to remove from cart")
      return
    }
    
    toast.success("Removed from cart")
    mutate("cart")
  }, [])

  const updateQuantity = useCallback(async (productId: string, quantity: number) => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      toast.error("Please sign in to modify cart")
      return
    }
    
    if (quantity <= 0) {
      await removeFromCart(productId)
      return
    }
    
    // Get the user's active cart
    const { data: cart, error: fetchError } = await supabase
      .from("carts")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "active")
      .single()
    
    if (fetchError) {
      toast.error("Failed to fetch cart")
      return
    }
    
    // Update quantity for the specific item
    const currentItems = cart.items || []
    const updatedItems = currentItems.map((item: any) => {
      if (item.product_id === productId) {
        return { ...item, quantity }
      }
      return item
    }).filter((item: any) => item.quantity > 0) // Remove items with quantity 0
    
    // Update the cart
    const { error } = await supabase
      .from("carts")
      .update({ 
        items: updatedItems,
        updated_at: new Date().toISOString()
      })
      .eq("id", cart.id)
    
    if (error) {
      toast.error("Failed to update quantity")
      return
    }
    
    mutate("cart")
  }, [removeFromCart])

  const clearCart = useCallback(async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) return
    
    // Get the user's active cart
    const { data: cart, error: fetchError } = await supabase
      .from("carts")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "active")
      .single()
    
    if (fetchError) {
      // If no cart exists, nothing to clear
      return
    }
    
    // Clear all items from the cart
    const { error } = await supabase
      .from("carts")
      .update({ 
        items: [],
        updated_at: new Date().toISOString()
      })
      .eq("id", cart.id)
    
    if (error) {
      toast.error("Failed to clear cart")
      return
    }
    
    toast.success("Cart cleared")
    mutate("cart")
  }, [])

  // Rest of the wishlist functions remain the same
  const addToWishlist = useCallback(async (productId: string) => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      toast.error("Please sign in to add items to wishlist")
      return
    }

    const { error } = await supabase
      .from("wishlists")
      .insert({ user_id: user.id, product_id: productId })
    
    if (error) {
      if (error.code === "23505") {
        toast.info("Already in wishlist")
      } else {
        toast.error("Failed to add to wishlist")
      }
      return
    }
    
    toast.success("Added to wishlist")
    mutate("wishlist")
  }, [])

  const removeFromWishlist = useCallback(async (productId: string) => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) return
    
    const { error } = await supabase
      .from("wishlists")
      .delete()
      .eq("user_id", user.id)
      .eq("product_id", productId)
    
    if (error) {
      toast.error("Failed to remove from wishlist")
      return
    }
    
    toast.success("Removed from wishlist")
    mutate("wishlist")
  }, [])

  const isInWishlist = useCallback((productId: string) => {
    return wishlistItems.some(item => item.product_id === productId)
  }, [wishlistItems])

  const totalItems = cartItems.reduce((acc, item) => acc + item.quantity, 0)
  const totalPrice = cartItems.reduce((acc, item) => {
    const price = item.product?.price || 0
    return acc + price * item.quantity
  }, 0)

  const cartValue: CartContext = {
    items: cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    isLoading: cartLoading,
    totalItems,
    totalPrice,
  }

  const wishlistValue: WishlistContext = {
    items: wishlistItems,
    addToWishlist,
    removeFromWishlist,
    isInWishlist,
    isLoading: wishlistLoading,
  }

  return (
    <CartContext.Provider value={cartValue}>
      <WishlistContext.Provider value={wishlistValue}>
        {children}
      </WishlistContext.Provider>
    </CartContext.Provider>
  )
}