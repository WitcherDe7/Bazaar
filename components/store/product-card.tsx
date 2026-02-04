"use client"

import React from "react"

import Image from "next/image"
import Link from "next/link"
import { Heart, ShoppingCart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useCart, useWishlist } from "@/components/providers/store-provider"
import type { Product } from "@/lib/types"
import { cn } from "@/lib/utils"

interface ProductCardProps {
  product: Product
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart()
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist()
  
  const inWishlist = isInWishlist(product.id)
  const discount = product.compare_at_price
    ? Math.round(((product.compare_at_price - product.price) / product.compare_at_price) * 100)
    : 0

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault()
    if (inWishlist) {
      removeFromWishlist(product.id)
    } else {
      addToWishlist(product.id)
    }
  }

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault()
    addToCart(product.id)
  }

  return (
    <Card className="group overflow-hidden border-0 shadow-sm transition-shadow hover:shadow-md">
      <Link href={`/products/${product.slug}`}>
        <div className="relative aspect-square overflow-hidden bg-muted">
          {product.images && product.images[0] ? (
            <Image
              src={product.images[0] || "/placeholder.svg"}
              alt={product.name}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              No Image
            </div>
          )}
          
          {discount > 0 && (
            <Badge className="absolute left-3 top-3 bg-destructive text-destructive-foreground">
              -{discount}%
            </Badge>
          )}
          
          {product.featured && (
            <Badge className="absolute right-3 top-3 bg-accent text-accent-foreground">
              Featured
            </Badge>
          )}
          
          <Button
            variant="secondary"
            size="icon"
            className={cn(
              "absolute right-3 bottom-3 opacity-0 transition-opacity group-hover:opacity-100",
              inWishlist && "opacity-100 text-destructive"
            )}
            onClick={handleWishlistToggle}
          >
            <Heart className={cn("h-4 w-4", inWishlist && "fill-current")} />
            <span className="sr-only">
              {inWishlist ? "Remove from wishlist" : "Add to wishlist"}
            </span>
          </Button>
        </div>
        
        <CardContent className="p-4">
          <div className="mb-2">
            {product.category && (
              <span className="text-xs text-muted-foreground">
                {product.category.name}
              </span>
            )}
          </div>
          
          <h3 className="font-medium leading-tight line-clamp-2">{product.name}</h3>
          
          <div className="mt-2 flex items-center gap-2">
            <span className="text-lg font-bold">
              ${product.price.toFixed(2)}
            </span>
            {product.compare_at_price && (
              <span className="text-sm text-muted-foreground line-through">
                ${product.compare_at_price.toFixed(2)}
              </span>
            )}
          </div>
          
          <Button
            className="mt-3 w-full"
            size="sm"
            onClick={handleAddToCart}
            disabled={product.quantity === 0}
          >
            <ShoppingCart className="mr-2 h-4 w-4" />
            {product.quantity === 0 ? "Out of Stock" : "Add to Cart"}
          </Button>
        </CardContent>
      </Link>
    </Card>
  )
}
