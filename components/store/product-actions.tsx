"use client"

import { useState } from "react"
import { Heart, Minus, Plus, ShoppingCart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useCart, useWishlist } from "@/components/providers/store-provider"
import type { Product } from "@/lib/types"
import { cn } from "@/lib/utils"

interface ProductActionsProps {
  product: Product
}

export function ProductActions({ product }: ProductActionsProps) {
  const [quantity, setQuantity] = useState(1)
  const { addToCart } = useCart()
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist()
  
  const inWishlist = isInWishlist(product.id)
  const maxQuantity = Math.min(product.quantity, 10)

  const handleAddToCart = () => {
    addToCart(product.id, quantity)
  }

  const handleWishlistToggle = () => {
    if (inWishlist) {
      removeFromWishlist(product.id)
    } else {
      addToWishlist(product.id)
    }
  }

  return (
    <div className="mt-8 space-y-4">
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium">Quantity:</span>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setQuantity(Math.max(1, quantity - 1))}
            disabled={quantity <= 1}
          >
            <Minus className="h-4 w-4" />
          </Button>
          <span className="w-12 text-center font-medium">{quantity}</span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setQuantity(Math.min(maxQuantity, quantity + 1))}
            disabled={quantity >= maxQuantity}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      <div className="flex gap-4">
        <Button
          className="flex-1"
          size="lg"
          onClick={handleAddToCart}
          disabled={product.quantity === 0}
        >
          <ShoppingCart className="mr-2 h-5 w-5" />
          {product.quantity === 0 ? "Out of Stock" : "Add to Cart"}
        </Button>
        
        <Button
          variant="outline"
          size="lg"
          onClick={handleWishlistToggle}
          className={cn(inWishlist && "text-destructive border-destructive")}
        >
          <Heart className={cn("h-5 w-5", inWishlist && "fill-current")} />
          <span className="sr-only">
            {inWishlist ? "Remove from wishlist" : "Add to wishlist"}
          </span>
        </Button>
      </div>
    </div>
  )
}
