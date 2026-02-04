import { Suspense } from "react"
import { createClient } from "@/lib/supabase/server"
import { ProductCard } from "@/components/store/product-card"
import { ProductFilters } from "@/components/store/product-filters"
import { Skeleton } from "@/components/ui/skeleton"

interface ProductsPageProps {
  searchParams: Promise<{
    category?: string
    search?: string
    sort?: string
    featured?: string
    minPrice?: string
    maxPrice?: string
  }>
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams
  const supabase = await createClient()

  let query = supabase
    .from("products")
    .select("*, category:categories(*)")
    .eq("status", "active")

  if (params.category) {
    const { data: category } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", params.category)
      .single()
    
    if (category) {
      query = query.eq("category_id", category.id)
    }
  }

  if (params.search) {
    query = query.ilike("name", `%${params.search}%`)
  }

  if (params.featured === "true") {
    query = query.eq("featured", true)
  }

  if (params.minPrice) {
    query = query.gte("price", parseFloat(params.minPrice))
  }

  if (params.maxPrice) {
    query = query.lte("price", parseFloat(params.maxPrice))
  }

  switch (params.sort) {
    case "price-asc":
      query = query.order("price", { ascending: true })
      break
    case "price-desc":
      query = query.order("price", { ascending: false })
      break
    case "newest":
      query = query.order("created_at", { ascending: false })
      break
    default:
      query = query.order("created_at", { ascending: false })
  }

  const { data: products } = await query
  const { data: categories } = await supabase.from("categories").select("*")

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-col gap-8 lg:flex-row">
        <aside className="lg:w-64">
          <Suspense fallback={<Skeleton className="h-96 w-full" />}>
            <ProductFilters categories={categories || []} />
          </Suspense>
        </aside>
        
        <div className="flex-1">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="font-serif text-2xl font-bold md:text-3xl">
              {params.category
                ? categories?.find(c => c.slug === params.category)?.name || "Products"
                : params.search
                ? `Search: "${params.search}"`
                : params.featured === "true"
                ? "Featured Products"
                : "All Products"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {products?.length || 0} products
            </p>
          </div>
          
          {products && products.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <p className="text-lg font-medium">No products found</p>
              <p className="mt-2 text-muted-foreground">
                Try adjusting your filters or search terms
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
