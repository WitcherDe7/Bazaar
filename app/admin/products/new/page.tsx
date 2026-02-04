import { createClient } from "@/lib/supabase/server"
import { ProductForm } from "@/components/admin/product-form"

export default async function NewProductPage() {
  const supabase = await createClient()
  const { data: categories } = await supabase.from("categories").select("*")

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="font-serif text-3xl font-bold">Add New Product</h1>
        <p className="text-muted-foreground">Create a new product for your store</p>
      </div>

      <ProductForm categories={categories || []} />
    </div>
  )
}
